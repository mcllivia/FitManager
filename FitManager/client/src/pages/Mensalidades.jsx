import { useEffect, useState } from 'react';
import { Plus, RefreshCw, CreditCard, Trash2 } from 'lucide-react';
import { api, getUser } from '../services/api';
import { Badge, Card, Header, Modal, Empty } from '../components/UI';
import { Form } from '../components/CrudPage';
import { brl, dt, hoje } from '../utils/format';
export default function Mensalidades() {
  const [rows, setRows] = useState([]); const [refs, setRefs] = useState({}); const [f, setF] = useState(''); const [pay, setPay] = useState(null); const [novo, setNovo] = useState(null); const [err, setErr] = useState('');
  const can = ['admin', 'recep'].includes(getUser().perfil);
  const load = () => api.get('/negocio/mensalidades-status').then(setRows);
  useEffect(() => { load(); ['alunos', 'planos'].forEach(r => api.get('/' + r).then(d => setRefs(p => ({ ...p, [r]: d })))); }, []);
  const cnt = s => rows.filter(r => r.status === s), soma = l => l.reduce((a, r) => a + r.liquido - r.pago, 0);
  const vis = rows.filter(r => !f || r.status === f);
  const doPay = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); try { await api.post(`/negocio/mensalidades/${pay.id}/pagar`, d); setPay(null); setErr(''); load(); } catch (x) { setErr(x.message); } };
  const renovar = async r => { try { await api.post(`/negocio/mensalidades/${r.id}/renovar`, {}); load(); } catch (x) { setErr(x.message); } };
  const criar = async d => { const p = refs.planos.find(x => x.id == d.plano_id); await api.post('/mensalidades', { ...d, valor: p.preco, pago: 0 }); setNovo(null); load(); };
  return <div><Header title="Mensalidades">{can && <button className="btn" onClick={() => setNovo({ vencimento: hoje(), desconto: 0 })}><Plus size={16} /> Nova mensalidade</button>}</Header>
    {err && <div className="error" onClick={() => setErr('')}>{err}</div>}
    <div className="grid g4" style={{ marginBottom: 16 }}><Card icon={CreditCard} label={`Pagas (${cnt('paga').length})`} value={brl(cnt('paga').reduce((a, r) => a + r.pago, 0))} /><Card tone="amb" icon={CreditCard} label={`Pendentes (${cnt('pendente').length})`} value={brl(soma(cnt('pendente')))} /><Card tone="red" icon={CreditCard} label={`Atrasadas (${cnt('atrasada').length})`} value={brl(soma(cnt('atrasada')))} /></div>
    <div className="tabs">{[['', 'Todas'], ['pendente', 'Pendentes'], ['atrasada', 'Atrasadas'], ['paga', 'Pagas']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}</div>
    <div className="table-wrap">{vis.length ? <table><thead><tr><th>Aluno</th><th>Plano</th><th>Vencimento</th><th>Valor</th><th>Desconto</th><th>Pago</th><th>Forma</th><th>Status</th><th /></tr></thead><tbody>
      {vis.map(r => <tr key={r.id}><td>{r.aluno}</td><td>{r.plano}</td><td>{dt(r.vencimento)}</td><td>{brl(r.valor)}</td><td>{brl(r.desconto)}</td><td>{brl(r.pago)}</td><td>{r.forma || '-'}</td><td><Badge s={r.status} /></td>
        <td className="actions">{can && <>{r.status !== 'paga' && <button className="btn sm" onClick={() => setPay(r)}>Receber</button>}{r.status === 'paga' && <button className="icon" title="Renovar plano" onClick={() => renovar(r)}><RefreshCw size={16} /></button>}<button className="icon danger" onClick={async () => { if (confirm('Excluir mensalidade?')) { await api.del('/mensalidades/' + r.id); load(); } }}><Trash2 size={16} /></button></>}</td></tr>)}</tbody></table> : <Empty />}</div>
    {pay && <Modal title={`Receber - ${pay.aluno}`} onClose={() => setPay(null)}><form className="form" onSubmit={doPay} style={{ gridTemplateColumns: '1fr' }}>
      <p className="muted">Saldo devedor: <b>{brl(pay.liquido - pay.pago)}</b> (aceita pagamento parcial)</p>
      <label>Valor<input name="valor" type="number" step="0.01" defaultValue={(pay.liquido - pay.pago).toFixed(2)} required /></label>
      <label>Forma de pagamento<select name="forma">{['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito'].map(x => <option key={x}>{x}</option>)}</select></label>
      {err && <div className="error">{err}</div>}<button className="btn">Confirmar pagamento</button></form></Modal>}
    {novo && <Modal title="Nova mensalidade" onClose={() => setNovo(null)}><Form refs={refs} initial={novo} onSave={criar} onCancel={() => setNovo(null)} fields={[{ k: 'aluno_id', label: 'Aluno', type: 'select', ref: 'alunos', req: 1 }, { k: 'plano_id', label: 'Plano', type: 'select', ref: 'planos', req: 1 }, { k: 'vencimento', label: 'Vencimento', type: 'date', req: 1 }, { k: 'desconto', label: 'Desconto (R$)', type: 'money' }]} /></Modal>}
  </div>;
}
