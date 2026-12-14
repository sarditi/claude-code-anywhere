// Optional defense-in-depth: verify the Cloudflare Access JWT (Cf-Access-Jwt-Assertion)
// on each WebSocket upgrade. If CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD are unset, this is a
// no-op and we rely on the tunnel + Access gate alone.

import { createRemoteJWKSet, jwtVerify } from 'jose';

const TEAM_DOMAIN = process.env.CF_ACCESS_TEAM_DOMAIN; // e.g. yourteam.cloudflareaccess.com
const AUD = process.env.CF_ACCESS_AUD;                 // Access application AUD tag

let jwks = null;
if (TEAM_DOMAIN && AUD) {
  jwks = createRemoteJWKSet(new URL(`https://${TEAM_DOMAIN}/cdn-cgi/access/certs`));
}

export async function verifyAccessJwt(headers) {
  if (!jwks) return; // not configured
  const token = headers['cf-access-jwt-assertion'];
  if (!token) throw new Error('missing Cf-Access-Jwt-Assertion header');
  await jwtVerify(token, jwks, {
    issuer: `https://${TEAM_DOMAIN}`,
    audience: AUD,
  });
}
