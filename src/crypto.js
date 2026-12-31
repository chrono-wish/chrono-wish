const encoder = new TextEncoder();

const aBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deBase64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function hmacKey(secret) {
  if (!secret || secret.length < 32) throw new Error('VOTE_HMAC_KEY is missing or too short');
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export const random = () => aBase64(crypto.getRandomValues(new Uint8Array(32)));

export const fingerprint = async (s) => aBase64(await crypto.subtle.digest('SHA-256', encoder.encode(s)));

/**
 * Irreversible code for an account. The same account always gives the same code,
 * and without the secret key nobody can tell which account it came from.
 */
export async function accountCode(secret, account) {
  return aBase64(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(`account:${account}`)));
}

/** Signs an attempt's data so nobody can change it along the way. */
export async function sign(secret, data) {
  const body = aBase64(encoder.encode(JSON.stringify(data)));
  return `${body}.${aBase64(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(`cookie:${body}`)))}`;
}

export async function verifySignature(secret, value) {
  const [body, signature] = value.split('.');
  if (!body || !signature) return null;
  try {
    const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret), deBase64(signature), encoder.encode(`cookie:${body}`));
    return valid ? JSON.parse(new TextDecoder().decode(deBase64(body))) : null;
  } catch {
    return null;
  }
}
