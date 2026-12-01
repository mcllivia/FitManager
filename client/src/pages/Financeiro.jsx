import { useState, useMemo, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import CrudPage from '../components/CrudPage';
import { Card, Badge } from '../components/UI';
import { api } from '../services/api';
import { brl, dt, hoje, mesLabel } from '../utils/format';
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react';
export default function Financeiro() {
  const [ini, setIni] = useState(hoje().slice(0, 8) + '01'); const [fim, setFim] = useState(hoje().slice(0, 8) + '31'); const [all, setAll] = useState([]); const [tipo, setTipo] = useState('');
  useEffect(() => { api.get('/lancamentos').then(setAll); }, [ini, fim, tipo]);
  const per = all.filter(l => l.data >= ini && l.data <= fim), pg = per.filter(l => l.status === 'pago');
  const rec = pg.filter(l => l.tipo === 'receita').reduce((s, l) => s + l.valor, 0), des = pg.filter(l => l.tipo === 'despesa').reduce((s, l) => s + l.valor, 0);
  const apagar = per.filter(l => l.tipo === 'despesa' && l.status === 'pendente').reduce((s, l) => s + l.valor, 0), areceber = per.filter(l => l.tipo === 'receita' && l.status === 'pendente').reduce((s, l) => s + l.valor, 0);
  const cx = useMemo(() => { const m = {}; pg.forEach(l => { const k = l.data.slice(0, 7); m[k] ??= { mes: mesLabel(k), Receitas: 0, Despesas: 0 }; m[l.tipo === 'receita' ? 'Receitas' : 'Despesas'] += l.valor; }); return Object.entries(m).sort().map(([, v]) => v); }, [all, ini, fim]);
  return <div>
    <div className="grid g4" style={{ marginBottom: 14 }}><Card icon={TrendingUp} label="Receitas" value={brl(rec)} /><Card tone="red" icon={TrendingDown} label="Despesas" value={brl(des)} /><Card tone="blue" icon={Wallet} label="Fluxo de caixa / lucro" value={brl(rec - des)} /><Card tone="amb" icon={Wallet} label="A pagar / a receber" value={`${brl(apagar)} / ${brl(areceber)}`} /></div>
    <div className="panel" style={{ marginBottom: 14 }}><div className="row"><label className="muted">De <input type="date" value={ini} onChange={e => setIni(e.target.value)} /></label><label className="muted">Até <input type="date" value={fim} onChange={e => setFim(e.target.value)} /></label>
      <select style={{ width: 160 }} value={tipo} onChange={e => setTipo(e.target.value)}><option value="">Todos os tipos</option><option value="receita">Receitas</option><option value="despesa">Despesas</option></select></div>
      {cx.length > 0 && <ResponsiveContainer width="100%" height={200}><BarChart data={cx}><CartesianGrid stroke="#272b2f" vertical={false} /><XAxis dataKey="mes" stroke="#8b9298" /><YAxis stroke="#8b9298" /><Tooltip formatter={v => brl(v)} contentStyle={{ background: '#1b1e21', border: '1px solid #272b2f' }} /><Legend /><Bar dataKey="Receitas" fill="#c6ff3d" /><Bar dataKey="Despesas" fill="#ff5d5d" /></BarChart></ResponsiveContainer>}</div>
    <CrudPage key={ini + fim} title="Movimentações" endpoint="lancamentos" search={['descricao', 'categoria']} filter={r => r.data >= ini && r.data <= fim && (!tipo || r.tipo === tipo)} defaults={{ tipo: 'despesa', data: hoje(), status: 'pago' }}
      fields={[{ k: 'tipo', label: 'Tipo', type: 'select', options: [{ v: 'receita', l: 'Receita' }, { v: 'despesa', l: 'Despesa' }], req: 1 }, { k: 'descricao', label: 'Descrição', req: 1 }, { k: 'categoria', label: 'Categoria' }, { k: 'valor', label: 'Valor', type: 'money', req: 1 }, { k: 'data', label: 'Data / vencimento', type: 'date', req: 1 }, { k: 'status', label: 'Situação', type: 'select', options: [{ v: 'pago', l: 'Pago / recebido' }, { v: 'pendente', l: 'Pendente (conta a pagar/receber)' }] }]}
      columns={[{ label: 'Data', render: r => dt(r.data) }, { k: 'descricao', label: 'Descrição' }, { k: 'categoria', label: 'Categoria' }, { label: 'Tipo', render: r => <Badge s={r.tipo} /> }, { label: 'Valor', render: r => brl(r.valor) }, { label: 'Situação', render: r => <Badge s={r.status} /> }]}
      extra={(r, c) => r.status === 'pendente' && <button className="btn sm" onClick={async () => { await api.put('/lancamentos/' + r.id, { status: 'pago', data: hoje() }); c.reload(); setAll(await api.get('/lancamentos')); }}>Baixar</button>} />
  </div>;
}
