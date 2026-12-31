// Only for your computer. Replaces Google with a page of test accounts.
// This file is not part of the published site: wrangler.jsonc publishes src/index.js.
import { createSite } from '../src/site.js';

const local = (url) => ['localhost', '127.0.0.1'].includes(url.hostname);

const site = createSite({
  authUrl: async (env, url, attempt) => `${url.origin}/test/accounts?state=${attempt.state}`,
  identify: async (env, url) => (local(url) && url.searchParams.get('account') ? `test:${url.searchParams.get('account')}` : null),
});

function accounts(url) {
  const state = encodeURIComponent(url.searchParams.get('state') || '');
  const link = (account, text) => `<li><a href="/api/google?state=${state}&account=${account}">${text}</a></li>`;
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Test accounts</title>
<style>body{font:18px/1.6 system-ui;max-width:560px;margin:48px auto;padding:0 24px}li{margin:12px 0}</style>
<h1>Test accounts</h1><p>This page only exists on your computer. On the real site, Google appears here.</p>
<ul>${link('one', 'Test account 1')}${link('two', 'Test account 2')}${link(crypto.randomUUID(), 'A new account')}</ul>
<p><a href="/api/google?state=${state}&error=access_denied">Cancel</a></p></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!local(url)) return new Response('Only works on localhost', { status: 403 });
    if (url.pathname === '/test/accounts') return accounts(url);
    return site.fetch(request, env, ctx);
  },
};
