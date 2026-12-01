export const brl = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dt = s => (s ? s.slice(0, 10).split('-').reverse().join('/') : '-');
export const hoje = () => new Date().toISOString().slice(0, 10);
export const imc = (p, a) => (p && a ? +(p / (a * a)).toFixed(1) : null);
export const mesLabel = m => { const [y, mm] = m.split('-'); return ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+mm - 1] + '/' + y.slice(2); };
export function csv(nome, linhas) {
  if (!linhas.length) return;
  const k = Object.keys(linhas[0]), esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const txt = '\uFEFF' + [k.join(';'), ...linhas.map(l => k.map(c => esc(l[c])).join(';'))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = nome + '.csv'; a.click();
}
