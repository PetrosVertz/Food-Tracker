// Brakes (wrangler.jsonc "ratelimits"): so many requests a minute from one internet address, or from one person. Cloudflare counts them in its
// memory; no address is ever stored. They come before any work and before the database, whose free day has 100,000 writes for everybody.
import { ApiError } from './http.js';

// A home connection with the new kind of address (IPv6) owns millions of them: its first four parts are the connection.
export const lineOf = ip => { if (!ip || !ip.includes(':')) return ip; const g = ip.split('::')[0].split(':'); while (g.length < 4) g.push('0'); return g.slice(0, 4).join(':'); };
const under = async (env, name, key) => !env[name] || (await env[name].limit({ key: String(key || 'unknown') })).success;
export async function brake(env, name, key) { if (!await under(env, name, key)) throw new ApiError(429, 'slow_down'); }
/** may this refusal still be written down? Only the first ten a minute of one address or person are, so refusals cannot fill the day */
export const seldom = (env, key) => under(env, 'BRAKE_COUNT', key);
export const BRAKES = ['BRAKE_DOOR', 'BRAKE_SIGNIN', 'BRAKE_ADDRESS', 'BRAKE_PERSON', 'BRAKE_COUNT'];
