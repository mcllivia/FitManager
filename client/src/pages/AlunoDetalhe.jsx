import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { api } from '../services/api';
import { Badge, Empty } from '../components/UI';
import { brl, dt, imc } from '../utils/format';
export default function AlunoDetalhe() {
  const { id } = useParams(); const [a, setA] = useState(null); const [D, setD] = useState({}); const [tab, setTab] = useState('pag'); const [ref, setRef] = useState({});
  useEffect(() => {
    api.get('/alunos/' + id).then(setA);
    api.get('/negocio/mensalidades-status').then(m => setD(p => ({ ...p, pag: m.filter(x => x.aluno_id == id) })));
    ['treinos', 'avaliacoes', 'dietas', 'aulas'].forEach(t => api.get(`/${t}?aluno_id=${id}`).then(r => setD(p => ({ ...p, [t]: r }))));
    ['planos', 'personais', 'nutricionistas'].forEach(t => api.get('/' + t).then(r => setRef(p => ({ ...p, [t]: r }))));
  }, [id]);
  if (!a) return <p className="muted">Carregando…</p>;
  const nm = (t, i) => ref[t]?.find(x => x.id == i)?.nome || '-';
  const av = [...(D.avaliacoes || [])].reverse().map(x => ({ data: dt(x.data), Peso: x.peso, 'IMC': imc(x.peso, x.altura), '% Gordura': x.gordura }));
  const tabs = [['pag', 'Pagamentos'], ['treinos', 'Treinos'], ['avaliacoes', 'Avaliações'], ['dietas', 'Dieta']];
  return <div><Link to="/alunos" className="row"><ArrowLeft size={16} /> Voltar</Link>
    <div className="panel" style={{ margin: '14px 0' }}><div className="row" style={{ gap: 18 }}>{a.foto ? <img className="avatar" style={{ width: 80, height: 80 }} src={a.foto} /> : <div className="avatar" style={{ width: 80, height: 80, fontSize: 30 }}>{a.nome[0]}</div>}
      <div style={{ flex: 1 }}><h1>{a.nome} <Badge s={a.status} /></h1><p className="muted">CPF {a.cpf} · {a.telefone} · {a.email}<br />{a.endereco} · Nascimento {dt(a.nascimento)} · Matrícula {dt(a.matricula)}</p>
        <p>Plano: <b>{nm('planos', a.plano_id)}</b> · Personal: <b>{nm('personais', a.personal_id)}</b> · Nutricionista: <b>{nm('nutricionistas', a.nutricionista_id)}</b></p>{a.obs && <p className="muted">Obs.: {a.obs}</p>}</div></div></div>
    <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'pag' && <div className="table-wrap">{D.pag?.length ? <table><thead><tr><th>Vencimento</th><th>Valor</th><th>Pago</th><th>Forma</th><th>Status</th></tr></thead><tbody>{D.pag.map(m => <tr key={m.id}><td>{dt(m.vencimento)}</td><td>{brl(m.liquido)}</td><td>{brl(m.pago)}</td><td>{m.forma || '-'}</td><td><Badge s={m.status} /></td></tr>)}</tbody></table> : <Empty />}</div>}
    {tab === 'treinos' && (D.treinos?.length ? D.treinos.map(t => <div className="panel" key={t.id} style={{ marginBottom: 12 }}><h3>Treino {t.divisao} - {t.nome} <span className="muted">criado {dt(t.criado)} · revisão {dt(t.revisao)}</span></h3>
      <div className="table-wrap"><table><thead><tr><th>Exercício</th><th>Séries</th><th>Reps</th><th>Descanso</th><th>Carga</th></tr></thead><tbody>{t.exercicios.map((e, i) => <tr key={i}><td>{e.nome}</td><td>{e.series}</td><td>{e.reps}</td><td>{e.descanso}</td><td>{e.carga}</td></tr>)}</tbody></table></div>{t.obs && <p className="muted">{t.obs}</p>}</div>) : <Empty />)}
    {tab === 'avaliacoes' && (D.avaliacoes?.length ? <><div className="panel" style={{ marginBottom: 12 }}><h3>Evolução</h3><ResponsiveContainer width="100%" height={240}><LineChart data={av}><CartesianGrid stroke="#272b2f" /><XAxis dataKey="data" stroke="#8b9298" /><YAxis stroke="#8b9298" /><Tooltip contentStyle={{ background: '#1b1e21', border: '1px solid #272b2f' }} /><Legend /><Line dataKey="Peso" stroke="#c6ff3d" strokeWidth={2} /><Line dataKey="% Gordura" stroke="#ffb547" strokeWidth={2} /><Line dataKey="IMC" stroke="#5db7ff" strokeWidth={2} /></LineChart></ResponsiveContainer></div>
      <div className="table-wrap"><table><thead><tr><th>Data</th><th>Peso</th><th>IMC</th><th>% Gordura</th><th>Abdômen</th><th>Braço</th><th>Perna</th><th>Peitoral</th><th>Δ peso</th></tr></thead><tbody>{D.avaliacoes.map((x, i, l) => { const prev = l[i + 1]; return <tr key={x.id}><td>{dt(x.data)}</td><td>{x.peso}</td><td>{imc(x.peso, x.altura)}</td><td>{x.gordura}</td><td>{x.abdomen}</td><td>{x.braco}</td><td>{x.perna}</td><td>{x.peitoral}</td><td>{prev ? (x.peso - prev.peso > 0 ? '+' : '') + (x.peso - prev.peso).toFixed(1) + ' kg' : '-'}</td></tr>; })}</tbody></table></div></> : <Empty />)}
    {tab === 'dietas' && (D.dietas?.length ? D.dietas.map(d => <div className="panel" key={d.id} style={{ marginBottom: 12 }}><h3>Objetivo: {d.objetivo} <span className="muted">· {dt(d.data)}</span></h3>
      <div className="table-wrap"><table><thead><tr><th>Refeição</th><th>Alimentos</th><th>Qtd.</th><th>kcal</th><th>P</th><th>C</th><th>G</th></tr></thead><tbody>{d.refeicoes.map((r, i) => <tr key={i}><td>{r.tipo}</td><td>{r.alimentos}</td><td>{r.qtd}</td><td>{r.kcal}</td><td>{r.prot}</td><td>{r.carb}</td><td>{r.gord}</td></tr>)}</tbody></table></div>
      <p><b>Total: {d.refeicoes.reduce((s, r) => s + (+r.kcal || 0), 0)} kcal</b></p>{d.obs && <p className="muted">{d.obs}</p>}</div>) : <Empty />)}
  </div>;
}
