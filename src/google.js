import { fingerprint } from './crypto.js';

const callback = (url) => `${url.origin}/api/google`;

/** Google's address. Only “openid” is requested: no name, no email, no photo. */
export async function authUrl(env, url, attempt) {
  const target = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  target.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: callback(url),
    response_type: 'code',
    scope: 'openid',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: await fingerprint(attempt.verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return target.href;
}

/** Exchanges Google's permission for the account identifier (“sub”), or returns null. */
export async function identify(env, url, attempt) {
  const code = url.searchParams.get('code');
  if (!code) return null;
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code: code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: callback(url),
      grant_type: 'authorization_code',
      code_verifier: attempt.verifier,
    }),
  });
  if (!response.ok) return null;
  const { id_token: idToken } = await response.json();

  // The token comes straight from Google over HTTPS, so its content is checked and not its signature
  // (OpenID Connect Core, 3.1.3.7).
  const body = idToken?.split('.')[1];
  if (!body) return null;
  const data = JSON.parse(atob(body.replace(/-/g, '+').replace(/_/g, '/')));
  const valid =
    ['https://accounts.google.com', 'accounts.google.com'].includes(data.iss) &&
    data.aud === env.GOOGLE_CLIENT_ID &&
    data.nonce === attempt.nonce &&
    data.exp * 1000 > Date.now();
  return valid && data.sub ? `google:${data.sub}` : null;
}
