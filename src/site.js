import { readChoice } from './choice.js';
import { countVote, logBlocked, readResults, useAttempt } from './counter.js';
import { accountCode, sign, random, verifySignature } from './crypto.js';
import { isHuman } from './antibot.js';

const COOKIE = 'cw_vote';
const LIFETIME = 600; // seconds to finish voting
const CACHE = 60; // seconds that results are reused
const MAX_FORM = 8192; // bytes; a real vote takes less than half

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

const cookie = (value, seconds) => `${COOKIE}=${value}; Path=/api; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;

/** Returns to the page in the chosen language, with the outcome of the attempt. */
function back(url, lang, vote) {
  return new Response(null, {
    status: 303,
    headers: { Location: `${url.origin}/${lang}/?vote=${vote}#vote`, 'Set-Cookie': cookie('', 0), 'Cache-Control': 'no-store' },
  });
}

function preferredLanguage(request) {
  for (const part of (request.headers.get('Accept-Language') || '').toLowerCase().split(',')) {
    const id = part.trim().slice(0, 2);
    if (['es', 'en', 'ja'].includes(id)) return id;
  }
  return 'en';
}

/**
 * Slows down bursts. The IP is used on the spot as the limit's label and is not stored.
 * The limit is generous because many people can share one IP.
 */
function ip(request) {
  const address = request.headers.get('CF-Connecting-IP') || 'local';
  if (!address.includes(':')) return address;
  // One IPv6 connection owns a huge range of addresses (a /64): all of them share the same limit.
  const [head, tail] = address.split('::').map((part) => part.split(':').filter(Boolean));
  const groups = tail ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail] : head;
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':');
}

/** Reads the form while counting its bytes, because the declared size can be missing. Returns null if it is too big. */
async function readForm(request) {
  const parts = [];
  let size = 0;
  for await (const part of request.body ?? []) {
    size += part.length;
    if (size > MAX_FORM) return null;
    parts.push(part);
  }
  return new Response(new Blob(parts), { headers: { 'Content-Type': request.headers.get('Content-Type') || '' } }).formData().catch(() => new FormData());
}

async function reject(request, env, ctx, kind) {
  // Logging rejections is limited too, so an attack cannot exhaust the database.
  // That is why the published figure is a minimum.
  const { success } = await env.LOG_LIMIT.limit({ key: ip(request) });
  if (success) ctx.waitUntil(logBlocked(env.DB, kind));
}

/** Step 1: receives the choice, checks it is not a bot and sends the person to Google. */
async function start(request, env, ctx, url, signIn) {
  if (request.headers.get('Origin') !== url.origin) return json({ error: 'origin' }, 403);
  const data = await readForm(request);
  if (!data) return json({ error: 'size' }, 413);
  const choice = readChoice(data);
  if (!choice) return json({ error: 'choice' }, 400);

  if (!(await env.VOTE_LIMIT.limit({ key: ip(request) })).success) {
    await reject(request, env, ctx, 'fast');
    return back(url, choice.lang, 'fast');
  }
  if (!(await isHuman(env, data.get('cf-turnstile-response'), url.hostname))) {
    await reject(request, env, ctx, 'bot');
    return back(url, choice.lang, 'bot');
  }

  // The choice travels in a signed cookie that lasts ten minutes. It is not stored anywhere else.
  const attempt = { ...choice, state: random(), nonce: random(), verifier: random(), expires: Date.now() + LIFETIME * 1000 };
  return new Response(null, {
    status: 303,
    headers: {
      Location: await signIn.authUrl(env, url, attempt),
      'Set-Cookie': cookie(await sign(env.VOTE_HMAC_KEY, attempt), LIFETIME),
      'Cache-Control': 'no-store',
    },
  });
}

/** Step 2: Google sends the person back here. The account is confirmed and the vote is counted. */
async function finish(request, env, ctx, url, signIn) {
  const value = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)cw_vote=([^;]+)/)?.[1];
  const attempt = value && (await verifySignature(env.VOTE_HMAC_KEY, value));
  if (!attempt || attempt.expires < Date.now() || attempt.state !== url.searchParams.get('state')) {
    return back(url, attempt?.lang || preferredLanguage(request), 'error');
  }
  if (url.searchParams.has('error')) return back(url, attempt.lang, 'cancelled');

  // Before asking Google: each attempt, and so each bot check, works only once.
  if (!(await useAttempt(env.DB, attempt))) return back(url, attempt.lang, 'error');

  const account = await signIn.identify(env, url, attempt);
  if (!account) return back(url, attempt.lang, 'error');

  const code = await accountCode(env.VOTE_HMAC_KEY, account);
  const counted = await countVote(env.DB, code, attempt, request.cf?.country);
  if (!counted) {
    await reject(request, env, ctx, 'repeat');
    return back(url, attempt.lang, 'repeat');
  }
  ctx.waitUntil(caches.default.delete(cacheKey(url)));
  return back(url, attempt.lang, 'ok');
}

const cacheKey = (url) => new Request(`${url.origin}/api/results`);

async function results(env, ctx, url) {
  let cached = await caches.default.match(cacheKey(url));
  if (!cached) {
    cached = Response.json(await readResults(env.DB), { headers: { 'Cache-Control': `public, max-age=${CACHE}` } });
    ctx.waitUntil(caches.default.put(cacheKey(url), cached.clone()));
  }
  return json({ ...(await cached.json()), turnstile: env.TURNSTILE_SITE_KEY });
}

export function createSite(signIn) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      const route = `${request.method} ${url.pathname}`;
      try {
        if (route === 'GET /' || route === 'HEAD /') {
          return new Response(null, { status: 302, headers: { Location: `/${preferredLanguage(request)}/`, Vary: 'Accept-Language', 'Cache-Control': 'no-store' } });
        }
        if (route === 'GET /api/results') return await results(env, ctx, url);
        if (route === 'POST /api/vote') return await start(request, env, ctx, url, signIn);
        if (route === 'GET /api/google') return await finish(request, env, ctx, url, signIn);
      } catch {
        // No details on purpose: nothing about the visit is logged.
        return url.pathname === '/api/results' ? json({ error: 'server' }, 500) : back(url, preferredLanguage(request), 'error');
      }
      if (url.pathname.startsWith('/api/')) return json({ error: 'route' }, 404);
      return env.ASSETS.fetch(request);
    },
  };
}
