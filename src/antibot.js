/** Asks Cloudflare Turnstile whether the check was passed. Each token works only once. */
export async function isHuman(env, token, domain) {
  if (!token || typeof token !== 'string' || token.length > 2048) return false;
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
  });
  if (!response.ok) return false;
  const data = await response.json();
  // Cloudflare's test keys always answer with the domain example.com.
  const rightDomain = data.hostname === domain || ['localhost', '127.0.0.1'].includes(domain);
  return data.success === true && rightDomain;
}
