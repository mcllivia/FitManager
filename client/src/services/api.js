const base = '/api';
export const getUser = () => { try { return JSON.parse(localStorage.getItem('fm_user')); } catch { return null; } };
export const setSession = (token, user) => { localStorage.setItem('fm_token', token); localStorage.setItem('fm_user', JSON.stringify(user)); };
export const logout = () => { localStorage.removeItem('fm_token'); localStorage.removeItem('fm_user'); location.href = '/'; };
async function req(method, url, body) {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('fm_token') || '') }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !url.startsWith('/auth/login')) logout();
  if (!r.ok) throw new Error(d.erro || 'Erro na requisição');
  return d;
}
export const api = { get: u => req('GET', u), post: (u, b) => req('POST', u, b || {}), put: (u, b) => req('PUT', u, b), del: u => req('DELETE', u) };
