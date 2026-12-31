// Small shared helpers: errors the app can translate, JSON answers, reading a body with a size limit.

export class ApiError extends Error {
  constructor(status, code, extra) { super(code); this.status = status; this.code = code; this.extra = extra; }
}

export const json = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

export async function readJson(req, maxBytes) {
  let chunks = [], size = 0;
  // too large: the rest is still read (and thrown away), because hanging up in the middle can break the phone's next request
  if (req.body) for await (const c of req.body) { size += c.byteLength; if (size > maxBytes) chunks = null; if (chunks) chunks.push(c); }
  if (!chunks) throw new ApiError(413, 'too_large');
  let body;
  try { body = JSON.parse(await new Blob(chunks).text()); } catch { throw new ApiError(400, 'bad_json'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'bad_json');
  return { body, size };
}

export const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
