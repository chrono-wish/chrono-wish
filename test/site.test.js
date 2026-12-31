// Tests the real published site (src/index.js), not the development version.
// Google and Turnstile are replaced outside the site, where it reaches the internet.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { build } from 'esbuild';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { LANGS, page, privacyPage, privacyPath } from '../site/page.js';
import { PRIVACY } from '../site/privacy.js';
import { TEXTS } from '../site/texts.js';
import www from '../www/index.js';

const CLIENT = 'test-client';
const SITE = 'https://chronowish.test';
const LIMIT = 150; // attempts per minute in these tests
let mf, db, outgoing, trick;

async function internet(request) {
  const url = new URL(request.url);
  const body = new URLSearchParams(await request.text());
  outgoing.push({ url: url.href, body });
  if (url.host === 'challenges.cloudflare.com') {
    return Response.json({ success: body.get('response') === 'human', hostname: trick.domain || 'chronowish.test' });
  }
  if (url.host === 'oauth2.googleapis.com') {
    const [sub, nonce] = body.get('code').split('|');
    const data = { iss: 'https://accounts.google.com', aud: CLIENT, sub, nonce, exp: Date.now() / 1000 + 3600, ...trick.idToken };
    return Response.json({ id_token: `x.${Buffer.from(JSON.stringify(data)).toString('base64url')}.x` });
  }
  return new Response('removed', { status: 500 });
}

before(async () => {
  const { outputFiles } = await build({ entryPoints: ['src/index.js'], bundle: true, format: 'esm', write: false });
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, script: outputFiles[0].text, compatibilityDate: '2026-12-01',
    d1Databases: ['DB'], outboundService: internet, cf: { country: 'MX' },
    ratelimits: { VOTE_LIMIT: { namespace_id: '1', simple: { limit: LIMIT, period: 60 } }, LOG_LIMIT: { namespace_id: '2', simple: { limit: 1000, period: 60 } } },
    bindings: { GOOGLE_CLIENT_ID: CLIENT, GOOGLE_CLIENT_SECRET: 'secret', TURNSTILE_SITE_KEY: 'public', TURNSTILE_SECRET_KEY: 'secret', VOTE_HMAC_KEY: 'test-key-'.repeat(4) },
    serviceBindings: { ASSETS: () => new Response('page') },
  }));
  db = await mf.getD1Database('DB');
  const sql = readdirSync('migrations').sort().map((f) => readFileSync(`migrations/${f}`, 'utf8')).join('\n').replace(/--.*$/gm, '');
  for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run();
});
after(() => mf?.dispose());
beforeEach(async () => {
  outgoing = [];
  trick = {};
  for (const t of ['set_aside', 'votes', 'totals', 'days', 'voted', 'blocked', 'attempts']) await db.prepare(`DELETE FROM ${t}`).run();
});

const request = (path, options = {}) => mf.dispatchFetch(SITE + path, { redirect: 'manual', ...options });

function form({ wants = ['remake'], first = wants[0], cross, look, lang = 'es', check = 'human' } = {}) {
  const f = new URLSearchParams({ first, lang, 'cf-turnstile-response': check });
  wants.forEach((q) => f.append('wants', q));
  if (cross) f.set('cross', cross);
  if (look) f.set('look', look);
  return f;
}
const start = (data, origin = SITE) => request('/api/vote', { method: 'POST', body: form(data).toString(), headers: { Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' } });

async function returnFromGoogle(response, account, { cookie, state, code } = {}) {
  const google = new URL(response.headers.get('Location'));
  const c = cookie ?? response.headers.get('Set-Cookie').split(';')[0];
  const params = new URLSearchParams({ state: state ?? google.searchParams.get('state'), code: code ?? `${account}|${google.searchParams.get('nonce')}` });
  return request(`/api/google?${params}`, { headers: { Cookie: c } });
}
const vote = async (account, data) => returnFromGoogle(await start(data), account);
const outcome = (r) => new URL(r.headers.get('Location')).searchParams.get('vote');
const count = async (table) => (await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first('n'));
const total = async () => (await db.prepare('SELECT COALESCE(SUM(total), 0) AS n FROM totals').first('n'));
const blocked = (kind) => db.prepare('SELECT n FROM blocked WHERE kind = ?').bind(kind).first('n');
const wait = () => new Promise((r) => setTimeout(r, 150));

test('a normal vote is counted once', async () => {
  const r = await vote('ana', { wants: ['sequel', 'remaster'], first: 'remaster', cross: 'no' });
  assert.equal(outcome(r), 'ok');
  const { results: [v] } = await db.prepare('SELECT * FROM votes').all();
  assert.deepEqual([v.country, v.total, v.wants_sequel, v.wants_remake, v.wants_remaster, v.first_sequel, v.first_remaster, v.cross_no, v.cross_yes], ['MX', 1, 1, 0, 1, 0, 1, 1, 0]);
});

test('the same account cannot vote twice', async () => {
  await vote('ana');
  assert.equal(outcome(await vote('ana', { wants: ['sequel'] })), 'repeat');
  await wait();
  assert.deepEqual([await total(), await blocked('repeat')], [1, 1]);
});

test('twenty simultaneous attempts with one account add a single vote', async () => {
  const starts = await Promise.all(Array.from({ length: 20 }, () => start()));
  const outcomes = (await Promise.all(starts.map((r) => returnFromGoogle(r, 'ana')))).map(outcome);
  assert.deepEqual([outcomes.filter((f) => f === 'ok').length, await total(), await count('voted')], [1, 1, 1]);
});

test('different accounts add up separately', async () => {
  for (const c of ['ana', 'beto', 'carla']) assert.equal(outcome(await vote(c)), 'ok');
  assert.equal(await total(), 3);
});

test('one bot check cannot be reused with several accounts', async () => {
  const r = await start();
  const outcomes = (await Promise.all(['ana', 'beto', 'carla'].map((c) => returnFromGoogle(r, c)))).map(outcome);
  assert.deepEqual(outcomes.sort(), ['error', 'error', 'ok']);
  assert.equal(outcome(await returnFromGoogle(r, 'dora')), 'error');
  assert.deepEqual([await total(), outgoing.filter((o) => o.url.includes('oauth2')).length], [1, 1]);
});

test('used attempts are deleted once they expire', async () => {
  await db.prepare("INSERT INTO attempts VALUES ('old', 1)").run();
  await vote('ana');
  assert.deepEqual([await count('attempts'), await db.prepare("SELECT 1 FROM attempts WHERE state = 'old'").first()], [1, null]);
});

test('changing the address inside one IPv6 connection does not avoid the limit', async () => {
  const send = (address) => request('/api/vote', { method: 'POST', body: form().toString(), headers: { Origin: SITE, 'CF-Connecting-IP': address, 'Content-Type': 'application/x-www-form-urlencoded' } });
  // The limit restarts every minute: do not begin right before that.
  const left = 60000 - (Date.now() % 60000);
  if (left < 8000) await new Promise((r) => setTimeout(r, left));
  const outcomes = [];
  for (let i = 1; i <= LIMIT + 1; i++) outcomes.push(outcome(await send(i % 2 ? `2001:db8:0:1::${i.toString(16)}` : `2001:0db8:0:1:a:b:c:${i.toString(16)}`)));
  assert.equal(outcomes.at(-1), 'fast');
  assert.ok(!outcomes.slice(0, -1).includes('fast'));
  assert.notEqual(outcome(await send('2001:db8:0:2::1')), 'fast');
});

test('a form that is too big is rejected even if it hides its size', async () => {
  const big = `${form()}&x=${'a'.repeat(20000)}`;
  const headers = { Origin: SITE, 'Content-Type': 'application/x-www-form-urlencoded' };
  assert.equal((await request('/api/vote', { method: 'POST', body: big, headers })).status, 413);
  const body = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big)); c.close(); } });
  assert.equal((await request('/api/vote', { method: 'POST', body, headers, duplex: 'half' })).status, 413);
  assert.equal((await request('/api/vote', { method: 'POST', headers })).status, 400);
});

test('a bot never reaches Google', async () => {
  for (const check of ['robot', '', 'x'.repeat(3000)]) assert.equal(outcome(await start({ check })), 'bot');
  await wait();
  assert.deepEqual([await total(), await blocked('bot')], [0, 3]);
});

test('a bot check solved on another site is not accepted', async () => {
  trick.domain = 'other-site.test';
  assert.equal(outcome(await start()), 'bot');
});

test('made-up forms and submissions from other sites are rejected', async () => {
  for (const bad of [{ wants: ['other'] }, { wants: ['remake'], first: 'sequel' }, { lang: 'fr' }, { cross: 'maybe' }, { look: '4d' }, { wants: ['sequel'], look: '2d' }, { wants: [], first: 'remake' }]) assert.equal((await start(bad)).status, 400);
  assert.equal((await start({}, 'https://other-site.test')).status, 403);
});

test('ticking the same option several times counts once', async () => {
  await vote('ana', { wants: ['remake', 'remake', 'remake'] });
  assert.equal(await db.prepare('SELECT wants_remake FROM totals').first('wants_remake'), 1);
});

test('the choice, the state and the cookie cannot be tampered with', async () => {
  const r = await start();
  const cookie = r.headers.get('Set-Cookie').split(';')[0];
  const [body, signature] = cookie.slice('cw_vote='.length).split('.');
  const data = JSON.parse(Buffer.from(body, 'base64url'));
  const fake = Buffer.from(JSON.stringify({ ...data, wants: ['sequel'] })).toString('base64url');
  assert.equal(outcome(await returnFromGoogle(r, 'ana', { cookie: `cw_vote=${fake}.${signature}` })), 'error');
  assert.equal(outcome(await returnFromGoogle(r, 'ana', { state: 'other' })), 'error');
  assert.equal(outcome(await returnFromGoogle(r, 'ana', { cookie: '' })), 'error');
  assert.equal(await total(), 0);
});

test('Google tokens that are not for this attempt are rejected', async () => {
  for (const idToken of [{ aud: 'other-app' }, { iss: 'https://fake.test' }, { nonce: 'other' }, { exp: 1 }, { sub: undefined }]) {
    trick.idToken = idToken;
    assert.equal(outcome(await vote('ana')), 'error');
  }
  assert.equal(await total(), 0);
});

test('the test sign-in does not exist on the published site', async () => {
  const r = await start();
  const google = new URL(r.headers.get('Location'));
  assert.equal(google.host, 'accounts.google.com');
  const direct = await request(`/api/google?state=${google.searchParams.get('state')}&account=one`, { headers: { Cookie: r.headers.get('Set-Cookie').split(';')[0] } });
  assert.equal(outcome(direct), 'error');
  assert.equal(await (await request('/test/accounts')).text(), 'page');
});

test('Google is only asked for the identifier', async () => {
  const google = new URL((await start()).headers.get('Location'));
  assert.equal(google.searchParams.get('scope'), 'openid');
});

test('the account, the IP and the link between account and vote are not stored', async () => {
  await vote('account-secret-123');
  const everything = {};
  for (const t of ['voted', 'votes', 'totals', 'days', 'blocked', 'set_aside', 'attempts']) everything[t] = (await db.prepare(`SELECT * FROM ${t}`).all()).results;
  assert.doesNotMatch(JSON.stringify(everything), /account-secret-123|\d+\.\d+\.\d+\.\d+/);
  assert.deepEqual(Object.keys(everything.voted[0]), ['code']);
  assert.ok(!('code' in everything.votes[0]));
});

test('a group set aside leaves the count and is reported', async () => {
  await vote('ana', { cross: 'yes' });
  await vote('beto');
  await db.prepare("INSERT INTO set_aside SELECT hour, country, 'test' FROM votes").run();
  await (await mf.getCaches()).default.delete(`${SITE}/api/results`);
  const r = await (await request('/api/results')).json();
  assert.deepEqual([r.total, r.week, r.setAside, r.wants[1], r.cross[0], r.countries.length, r.others], [0, 0, 2, 0, 0, 0, 0]);
});

test('results add up correctly', async () => {
  await vote('ana', { wants: ['sequel', 'remake'], cross: 'yes' });
  await vote('beto', { wants: ['remake'], cross: 'unplayed' });
  await wait();
  const r = await (await request('/api/results')).json();
  assert.deepEqual([r.total, r.week, r.wants, r.first, r.cross, r.countries], [2, 2, [1, 2, 0, 0, 0], [1, 1, 0, 0, 0], [1, 0, 1], [['MX', 2]]]);
});

test('how the remake should look is counted separately and is optional', async () => {
  await vote('ana', { wants: ['sequel', 'remake'], look: 'hd2d' });
  await vote('beto', { wants: ['remake'], look: '3d' });
  await vote('carla', { wants: ['remake'] });
  await wait();
  const r = await (await request('/api/results')).json();
  assert.deepEqual([r.total, r.wants[1], r.look], [3, 3, [0, 1, 1, 0]]);
});

test('the home page picks the browser language', async () => {
  for (const [accepts, goes] of [['ja-JP,en;q=0.5', '/ja/'], ['es-MX', '/es/'], ['fr', '/en/']]) {
    assert.equal((await request('/', { headers: { 'Accept-Language': accepts } })).headers.get('Location'), goes);
  }
  assert.equal((await request('/', { method: 'HEAD' })).status, 302);
});

test('the three languages have the same texts', () => {
  const shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape(v[k])])) : typeof v);
  assert.deepEqual(shape(TEXTS.en), shape(TEXTS.es));
  assert.deepEqual(shape(TEXTS.ja), shape(TEXTS.es));
  assert.deepEqual(shape(PRIVACY.en), shape(PRIVACY.es));
  assert.deepEqual(shape(PRIVACY.ja), shape(PRIVACY.es));
});

test('each language links its privacy page in the footer and before going to Google', () => {
  for (const [id] of LANGS) {
    const home = page(id, {});
    assert.doesNotMatch(home, /undefined/);
    const link = `href="${privacyPath(id)}"`;
    assert.ok(home.slice(home.indexOf('<footer>')).includes(link));
    assert.ok(home.slice(home.indexOf('id="google"'), home.indexOf('</form>')).includes(link));
    const privacy = privacyPage(id, { contact: 'hello@example.test' });
    assert.match(privacy, /mailto:hello@example\.test/);
    assert.doesNotMatch(privacy, /\]\(|undefined/);
    assert.doesNotMatch(privacyPage(id, {}), /mailto:/);
  }
});

test('www always sends visitors to the same page on chronowish.com', () => {
  for (const [asks, goes] of [['/es/?a=1', '/es/?a=1'], ['//other-site.test/x', '//other-site.test/x'], ['/', '/']]) {
    const r = www.fetch(new Request(`http://www.chronowish.com${asks}`));
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('Location'), `https://chronowish.com${goes}`);
  }
});

test('the headers do not block sending the vote', () => {
  // With “no-referrer”, browsers send “Origin: null” and the server would reject every vote.
  const headers = readFileSync('dist/_headers', 'utf8');
  assert.match(headers, /Referrer-Policy: same-origin/);
  assert.match(headers, /form-action 'self' https:\/\/accounts\.google\.com/);
});
