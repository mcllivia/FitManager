import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { api, getUser } from '../services/api';
import { Modal, Header, Empty } from './UI';

function ListEditor({ campo, value = [], onChange }) {
  const set = (i, k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return <div className="list-ed">{value.map((it, i) => <div className="list-row" key={i}>
    {campo.sub.map(s => <input key={s.k} placeholder={s.label} type={s.type || 'text'} value={it[s.k] ?? ''} onChange={e => set(i, s.k, e.target.value)} />)}
    <button type="button" className="icon danger" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={15} /></button></div>)}
    <button type="button" className="btn ghost" onClick={() => onChange([...value, {}])}><Plus size={14} /> Adicionar {campo.item || 'item'}</button></div>;
}
export function Form({ fields, initial, refs, onSave, onCancel }) {
  const [d, setD] = useState(initial); const [err, setErr] = useState('');
  const set = (k, v) => setD(p => ({ ...p, [k]: v }));
  const foto = (k, f) => { if (!f) return; const r = new FileReader(); r.onload = () => set(k, r.result); r.readAsDataURL(f); };
  const submit = async e => { e.preventDefault(); try { await onSave(d); } catch (x) { setErr(x.message); } };
  return <form onSubmit={submit} className="form">
    {fields.map(f => <label key={f.k} className={f.full || f.type === 'list' || f.type === 'textarea' ? 'full' : ''}>{f.label}{f.req && ' *'}
      {f.type === 'select' ? <select required={f.req} value={d[f.k] ?? ''} onChange={e => set(f.k, e.target.value)}><option value="">Selecione…</option>
        {(f.options || (refs[f.ref] || []).map(o => ({ v: o.id, l: o[f.refLabel || 'nome'] }))).map(o => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}</select>
        : f.type === 'textarea' ? <textarea rows={3} value={d[f.k] ?? ''} onChange={e => set(f.k, e.target.value)} />
        : f.type === 'list' ? <ListEditor campo={f} value={d[f.k]} onChange={v => set(f.k, v)} />
        : f.type === 'image' ? <div className="row">{d[f.k] && <img className="thumb" src={d[f.k]} />}<input type="file" accept="image/*" onChange={e => foto(f.k, e.target.files[0])} /></div>
        : <input required={f.req} type={f.type === 'money' || f.type === 'number' ? 'number' : f.type || 'text'} step={f.type === 'money' ? '0.01' : f.step || 'any'} min={f.min ?? (f.type === 'money' || f.type === 'number' ? 0 : undefined)} value={d[f.k] ?? ''} onChange={e => set(f.k, f.type === 'money' || f.type === 'number' ? (e.target.value === '' ? '' : +e.target.value) : e.target.value)} />}
    </label>)}
    {err && <div className="error full">{err}</div>}
    <div className="full row end"><button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button><button className="btn">Salvar</button></div></form>;
}
export default function CrudPage({ title, endpoint, fields, columns, writeRoles = ['admin'], search = ['nome'], defaults = {}, extra, query = '', header, filter }) {
  const [rows, setRows] = useState([]); const [refs, setRefs] = useState({}); const [q, setQ] = useState(''); const [edit, setEdit] = useState(null); const [msg, setMsg] = useState(''); const [ord, setOrd] = useState(null); const [filt, setFilt] = useState({});
  const can = writeRoles.includes(getUser().perfil);
  const load = useCallback(() => api.get(`/${endpoint}${query}`).then(setRows).catch(e => setMsg(e.message)), [endpoint, query]);
  useEffect(() => { load(); [...new Set(fields.filter(f => f.ref).map(f => f.ref))].forEach(r => api.get('/' + r).then(d => setRefs(p => ({ ...p, [r]: d })))); }, [load]);
  const lookup = (ref, id, k = 'nome') => (refs[ref] || []).find(o => o.id == id)?.[k] ?? '-';
  const ctx = { refs, lookup, reload: load, setMsg };
  const vis = rows.filter(r => (!q || search.some(k => String(r[k] ?? '').toLowerCase().includes(q.toLowerCase()))) && (!filter || filter(r)) && Object.entries(filt).every(([k, v]) => !v || String(r[k]) === v));
  if (ord) vis.sort((a, b) => (ord.d * (typeof a[ord.k] === 'number' ? a[ord.k] - b[ord.k] : String(a[ord.k] ?? '').localeCompare(String(b[ord.k] ?? ''), 'pt-BR'))));
  const save = async d => { edit.id ? await api.put(`/${endpoint}/${edit.id}`, d) : await api.post(`/${endpoint}`, d); setEdit(null); load(); };
  const del = async r => { if (confirm('Confirma a exclusão deste registro?')) { try { await api.del(`/${endpoint}/${r.id}`); load(); } catch (e) { setMsg(e.message); } } };
  return <div><Header title={title}>
    <div className="search"><Search size={16} /><input placeholder="Pesquisar…" value={q} onChange={e => setQ(e.target.value)} /></div>
    {fields.filter(f => f.filtro).map(f => <select key={f.k} style={{ width: 170 }} value={filt[f.k] || ''} onChange={e => setFilt({ ...filt, [f.k]: e.target.value })}><option value="">{f.label}: todos</option>{(f.options || (refs[f.ref] || []).map(o => ({ v: o.id, l: o.nome }))).map(o => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}</select>)}{header?.(ctx)}{can && <button className="btn" onClick={() => setEdit({ ...defaults })}><Plus size={16} /> Novo</button>}</Header>
    {msg && <div className="error" onClick={() => setMsg('')}>{msg}</div>}
    <div className="table-wrap">{vis.length ? <table><thead><tr>{columns.map(c => <th key={c.label} style={c.k ? { cursor: 'pointer' } : {}} title={c.k ? 'Ordenar' : ''} onClick={() => c.k && setOrd(o => ({ k: c.k, d: o?.k === c.k ? -o.d : 1 }))}>{c.label}{ord?.k === c.k ? (ord.d > 0 ? ' ▲' : ' ▼') : ''}</th>)}<th /></tr></thead><tbody>
      {vis.map(r => <tr key={r.id}>{columns.map(c => <td key={c.label} data-l={c.label}>{c.render ? c.render(r, ctx) : r[c.k] ?? '-'}</td>)}
        <td className="actions">{extra?.(r, ctx)}{can && <><button className="icon" title="Editar" onClick={() => setEdit(r)}><Pencil size={16} /></button><button className="icon danger" title="Excluir" onClick={() => del(r)}><Trash2 size={16} /></button></>}</td></tr>)}
    </tbody></table> : <Empty />}</div>
    {edit && <Modal title={(edit.id ? 'Editar ' : 'Novo(a) ') + title.toLowerCase()} onClose={() => setEdit(null)} wide><Form fields={fields} initial={edit} refs={refs} onSave={save} onCancel={() => setEdit(null)} /></Modal>}
  </div>;
}
