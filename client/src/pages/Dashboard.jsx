import { useEffect, useState } from 'react';
import { Users, UserCheck, UserX, CalendarClock, TrendingUp, TrendingDown, PiggyBank, Package, ShoppingBag } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import { api } from '../services/api';
import { Card, Badge, Header } from '../components/UI';
import { brl, dt, mesLabel } from '../utils/format';
export default function Dashboard() {
  const [d, setD] = useState(null); useEffect(() => { api.get('/negocio/dashboard').then(setD); }, []);
  if (!d) return <p className="muted">Carregando…</p>;
  const fm = d.meses.map(m => ({ ...m, mes: mesLabel(m.mes) })), nv = d.novos.map(m => ({ ...m, mes: mesLabel(m.mes) }));
  const tip = { contentStyle: { background: '#1b1e21', border: '1px solid #272b2f', borderRadius: 8 }, formatter: v => (typeof v === 'number' && v % 1 ? brl(v) : v) };
  return <div><Header title="Dashboard" /><div className="grid g4">
    <Card icon={Users} label="Total de alunos" value={d.total} /><Card icon={UserCheck} label="Alunos ativos" value={d.ativos} /><Card tone="red" icon={UserX} label="Inadimplentes" value={d.inadimplentes} /><Card tone="amb" icon={CalendarClock} label="Vencendo em 7 dias" value={d.proximas} />
    <Card icon={TrendingUp} label="Faturamento do mês" value={brl(d.faturamento)} /><Card tone="red" icon={TrendingDown} label="Despesas do mês" value={brl(d.despesas)} /><Card tone="blue" icon={PiggyBank} label="Lucro estimado" value={brl(d.lucro)} /><Card icon={Package} label="Planos no mês" value={d.planosVendidos} /><Card icon={ShoppingBag} label="Produtos vendidos (mês)" value={d.produtosVendidos} /></div>
    <div className="grid g2" style={{ marginTop: 14 }}>
      <div className="panel"><h3>Faturamento - últimos 6 meses</h3><ResponsiveContainer width="100%" height={240}><BarChart data={fm}><CartesianGrid stroke="#272b2f" vertical={false} /><XAxis dataKey="mes" stroke="#8b9298" /><YAxis stroke="#8b9298" /><Tooltip {...tip} /><Legend /><Bar dataKey="receita" name="Receita" fill="#c6ff3d" radius={[4, 4, 0, 0]} /><Bar dataKey="despesa" name="Despesa" fill="#ff5d5d" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="panel"><h3>Novos alunos</h3><ResponsiveContainer width="100%" height={240}><LineChart data={nv}><CartesianGrid stroke="#272b2f" vertical={false} /><XAxis dataKey="mes" stroke="#8b9298" /><YAxis allowDecimals={false} stroke="#8b9298" /><Tooltip {...tip} /><Line dataKey="alunos" name="Novos alunos" stroke="#c6ff3d" strokeWidth={3} dot /></LineChart></ResponsiveContainer></div>
      <div className="panel"><h3>Mensalidades pendentes</h3>{d.pendentes.length ? d.pendentes.map(m => <div className="list-item" key={m.id}><span>{m.aluno}<div className="muted">vence {dt(m.vencimento)}</div></span><span className="row">{brl(m.valor - m.desconto - m.pago)}<Badge s={m.status} /></span></div>) : <p className="muted">Nada pendente 🎉</p>}</div>
      <div className="panel"><h3>Últimas atividades</h3>{d.atividades.map(a => <div className="list-item" key={a.id}><span>{a.texto}</span><span className="muted">{dt(a.data)}</span></div>)}{!d.atividades.length && <p className="muted">Sem atividades.</p>}</div></div></div>;
}
