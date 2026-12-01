import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { api } from '../services/api';
import { Header, Empty } from '../components/UI';
import { brl, dt, hoje, csv, imc } from '../utils/format';
const TIPOS = ['Alunos', 'Inadimplência', 'Faturamento', 'Despesas', 'Vendas', 'Produtos mais vendidos', 'Estoque', 'Desempenho financeiro', 'Evolução dos alunos'];
export default function Relatorios() {
  const [t, setT] = useState(TIPOS[0]); const [ini, setIni] = useState(hoje().slice(0, 8) + '01'); const [fim, setFim] = useState(hoje()); const [rows, setRows] = useState([]);
  useEffect(() => { (async () => {
    const [al, mens, lanc, vend, prod, av] = await Promise.all(['/alunos', '/negocio/mensalidades-status', '/lancamentos', '/negocio/vendas', '/produtos', '/avaliacoes'].map(u => api.get(u)));
    const nome = id => al.find(a => a.id === id)?.nome || '-', noPer = d => d >= ini && d <= fim;
    const fin = lanc.filter(l => l.status === 'pago' && noPer(l.data));
    const R = {
      'Alunos': al.map(a => ({ Nome: a.nome, CPF: a.cpf, Telefone: a.telefone, Matrícula: dt(a.matricula), Status: a.status })),
      'Inadimplência': mens.filter(m => m.status === 'atrasada').map(m => ({ Aluno: m.aluno, Vencimento: dt(m.vencimento), 'Valor em aberto': brl(m.liquido - m.pago), Plano: m.plano })),
      'Faturamento': fin.filter(l => l.tipo === 'receita').map(l => ({ Data: dt(l.data), Descrição: l.descricao, Categoria: l.categoria, Valor: brl(l.valor) })),
      'Despesas': fin.filter(l => l.tipo === 'despesa').map(l => ({ Data: dt(l.data), Descrição: l.descricao, Categoria: l.categoria, Valor: brl(l.valor) })),
      'Vendas': vend.filter(v => noPer(v.data)).map(v => ({ '#': v.id, Data: dt(v.data), Itens: v.itens.map(i => `${i.qtd}x ${i.nome}`).join(', '), Pagamento: v.forma, Total: brl(v.total) })),
      'Produtos mais vendidos': Object.values(vend.filter(v => noPer(v.data)).flatMap(v => v.itens).reduce((m, i) => { m[i.nome] ??= { Produto: i.nome, Quantidade: 0, Receita: 0 }; m[i.nome].Quantidade += i.qtd; m[i.nome].Receita += i.qtd * i.preco; return m; }, {})).sort((a, b) => b.Quantidade - a.Quantidade).map(x => ({ ...x, Receita: brl(x.Receita) })),
      'Estoque': prod.map(p => ({ Produto: p.nome, Categoria: p.categoria, Estoque: p.estoque, Mínimo: p.estoque_min, Situação: p.estoque <= p.estoque_min ? 'BAIXO' : 'OK', 'Valor em estoque': brl(p.estoque * p.preco_compra) })),
      'Desempenho financeiro': ['receita', 'despesa'].map(tp => ({ Tipo: tp === 'receita' ? 'Receitas' : 'Despesas', Total: brl(fin.filter(l => l.tipo === tp).reduce((s, l) => s + l.valor, 0)) })).concat([{ Tipo: 'Lucro', Total: brl(fin.reduce((s, l) => s + (l.tipo === 'receita' ? l.valor : -l.valor), 0)) }]),
      'Evolução dos alunos': al.map(a => { const l = av.filter(x => x.aluno_id === a.id).sort((x, y) => x.data.localeCompare(y.data)); const p = l[0], u = l.at(-1); return { Aluno: a.nome, Avaliações: l.length, 'Peso inicial': p?.peso ?? '-', 'Peso atual': u?.peso ?? '-', 'Variação (kg)': p && u ? (u.peso - p.peso).toFixed(1) : '-', 'IMC atual': u ? imc(u.peso, u.altura) : '-' }; })
    };
    setRows(R[t]);
  })(); }, [t, ini, fim]);
  return <div><Header title="Relatórios"><button className="btn ghost" onClick={() => csv(t.replace(/\s/g, '_'), rows)}><Download size={16} /> CSV</button><button className="btn" onClick={() => window.print()}><Printer size={16} /> PDF / Imprimir</button></Header>
    <div className="panel" style={{ marginBottom: 14 }}><div className="row"><select style={{ width: 240 }} value={t} onChange={e => setT(e.target.value)}>{TIPOS.map(x => <option key={x}>{x}</option>)}</select><label className="muted">De <input type="date" value={ini} onChange={e => setIni(e.target.value)} /></label><label className="muted">Até <input type="date" value={fim} onChange={e => setFim(e.target.value)} /></label></div></div>
    <div className="table-wrap"><h3 style={{ padding: '14px 14px 0' }}>{t} <span className="muted">({dt(ini)} a {dt(fim)})</span></h3>{rows.length ? <table><thead><tr>{Object.keys(rows[0]).map(k => <th key={k}>{k}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table> : <Empty />}</div></div>;
}
