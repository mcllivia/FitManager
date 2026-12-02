import { Router } from 'express';
import { db } from '../db/database.js';
import { auth, only } from './auth.js';
import { log, des } from './crud.js';
import { hoje, addMeses, addDias } from '../utils/helpers.js';
const r = Router();
r.use(auth);
const liquido = m => +(m.valor - (m.desconto || 0)).toFixed(2);
export const statusMens = m => (m.pago >= liquido(m) - 0.001 ? 'paga' : m.vencimento < hoje() ? 'atrasada' : 'pendente');
export function sincronizar() {
  const atrasados = new Set(db.prepare('SELECT * FROM mensalidades').all().filter(m => statusMens(m) === 'atrasada').map(m => m.aluno_id));
  db.prepare('SELECT id,status FROM alunos').all().forEach(a => {
    if (a.status === 'inativo') return;
    const novo = atrasados.has(a.id) ? 'inadimplente' : 'ativo';
    if (novo !== a.status) db.prepare('UPDATE alunos SET status=? WHERE id=?').run(novo, a.id);
  });
}
// espelha a mensalidade no financeiro (1 lançamento por mensalidade -> sem duplicar)
function espelhar(m) {
  const ex = db.prepare("SELECT id FROM lancamentos WHERE origem='mensalidade' AND origem_id=?").get(m.id);
  const al = db.prepare('SELECT nome FROM alunos WHERE id=?').get(m.aluno_id);
  if (m.pago > 0) {
    if (ex) db.prepare('UPDATE lancamentos SET valor=?,data=? WHERE id=?').run(m.pago, m.pago_em, ex.id);
    else db.prepare("INSERT INTO lancamentos (tipo,descricao,categoria,valor,data,status,origem,origem_id) VALUES ('receita',?,'Mensalidades',?,?,'pago','mensalidade',?)").run(`Mensalidade - ${al?.nome}`, m.pago, m.pago_em, m.id);
  }
}
r.post('/mensalidades/:id/pagar', only('admin', 'recep'), (req, res) => {
  const m = db.prepare('SELECT * FROM mensalidades WHERE id=?').get(req.params.id);
  if (!m) return res.status(404).json({ erro: 'Mensalidade não encontrada.' });
  const valor = +req.body.valor, falta = +(liquido(m) - m.pago).toFixed(2);
  if (!(valor > 0)) return res.status(400).json({ erro: 'Informe um valor válido.' });
  if (valor > falta + 0.001) return res.status(400).json({ erro: `Valor maior que o saldo devedor (R$ ${falta.toFixed(2)}).` });
  m.pago = +(m.pago + valor).toFixed(2); m.pago_em = hoje(); m.forma = req.body.forma || 'Pix';
  db.prepare('UPDATE mensalidades SET pago=?,pago_em=?,forma=? WHERE id=?').run(m.pago, m.pago_em, m.forma, m.id);
  espelhar(m); sincronizar(); log(`Pagamento de R$ ${valor.toFixed(2)} registrado (${m.forma})`);
  res.json({ ok: true });
});
r.post('/mensalidades/:id/renovar', only('admin', 'recep'), (req, res) => {
  const m = db.prepare('SELECT * FROM mensalidades WHERE id=?').get(req.params.id);
  const p = db.prepare('SELECT * FROM planos WHERE id=?').get(req.body.plano_id || m?.plano_id);
  if (!m || !p) return res.status(404).json({ erro: 'Dados não encontrados.' });
  const base = m.vencimento > hoje() ? m.vencimento : hoje();
  db.prepare('INSERT INTO mensalidades (aluno_id,plano_id,valor,desconto,vencimento) VALUES (?,?,?,?,?)').run(m.aluno_id, p.id, p.preco, +req.body.desconto || 0, addMeses(base, p.duracao_meses));
  db.prepare('UPDATE alunos SET plano_id=? WHERE id=?').run(p.id, m.aluno_id);
  log(`Plano ${p.nome} renovado`); res.json({ ok: true });
});
r.post('/vendas', only('admin', 'recep'), (req, res) => {
  const { itens = [], desconto = 0, forma = 'Pix', aluno_id = null } = req.body;
  if (!itens.length) return res.status(400).json({ erro: 'Carrinho vazio.' });
  try {
    const id = db.transaction(() => {
      let subtotal = 0; const lista = [];
      for (const i of itens) {
        const p = db.prepare('SELECT * FROM produtos WHERE id=?').get(i.produto_id);
        if (!p || p.estoque < i.qtd) throw new Error(`Estoque insuficiente: ${p?.nome || 'produto'}`);
        db.prepare('UPDATE produtos SET estoque=estoque-? WHERE id=?').run(i.qtd, p.id);
        subtotal += p.preco_venda * i.qtd; lista.push({ produto_id: p.id, nome: p.nome, qtd: i.qtd, preco: p.preco_venda, custo: p.preco_compra });
      }
      const total = Math.max(0, +(subtotal - desconto).toFixed(2));
      const vid = db.prepare('INSERT INTO vendas (aluno_id,itens,subtotal,desconto,total,forma,data) VALUES (?,?,?,?,?,?,?)').run(aluno_id, JSON.stringify(lista), subtotal, desconto, total, forma, hoje()).lastInsertRowid;
      db.prepare("INSERT INTO lancamentos (tipo,descricao,categoria,valor,data,status,origem,origem_id) VALUES ('receita',?,'Loja',?,?,'pago','venda',?)").run(`Venda #${vid}`, total, hoje(), vid);
      return vid;
    })();
    log(`Venda #${id} realizada`); res.json({ ok: true, id });
  } catch (e) { res.status(400).json({ erro: e.message }); }
});
r.get('/vendas', (_, res) => res.json(db.prepare('SELECT * FROM vendas ORDER BY id DESC').all().map(v => des('vendas', v))));
r.delete('/vendas/:id', only('admin'), (req, res) => {
  const v = db.prepare('SELECT * FROM vendas WHERE id=?').get(req.params.id);
  if (v) db.transaction(() => {
    JSON.parse(v.itens).forEach(i => db.prepare('UPDATE produtos SET estoque=estoque+? WHERE id=?').run(i.qtd, i.produto_id));
    db.prepare("DELETE FROM lancamentos WHERE origem='venda' AND origem_id=?").run(v.id);
    db.prepare('DELETE FROM vendas WHERE id=?').run(v.id);
  })();
  res.json({ ok: true });
});
r.get('/personais/:id/resumo', (req, res) => {
  const p = db.prepare('SELECT * FROM personais WHERE id=?').get(req.params.id);
  const realizadas = db.prepare('SELECT COUNT(*) c FROM aulas WHERE personal_id=? AND realizada=1').get(req.params.id).c;
  const pagos = db.prepare("SELECT * FROM lancamentos WHERE origem='personal' AND origem_id=? ORDER BY id DESC").all(req.params.id);
  const devido = +(realizadas * (p?.valor_aula || 0)).toFixed(2), pago = pagos.reduce((s, x) => s + x.valor, 0);
  res.json({ realizadas, devido, pago, saldo: +(devido - pago).toFixed(2), pagamentos: pagos });
});
r.post('/personais/:id/pagar', only('admin'), (req, res) => {
  const p = db.prepare('SELECT nome FROM personais WHERE id=?').get(req.params.id);
  if (!(+req.body.valor > 0)) return res.status(400).json({ erro: 'Valor inválido.' });
  db.prepare("INSERT INTO lancamentos (tipo,descricao,categoria,valor,data,status,origem,origem_id) VALUES ('despesa',?,'Personal trainers',?,?,'pago','personal',?)").run(`Pagamento de aulas - ${p?.nome}`, +req.body.valor, hoje(), req.params.id);
  res.json({ ok: true });
});
r.get('/dashboard', only('admin', 'recep'), (_, res) => {
  sincronizar();
  const mes = hoje().slice(0, 7), q = (s, ...a) => db.prepare(s).get(...a);
  const fat = q("SELECT COALESCE(SUM(valor),0) v FROM lancamentos WHERE tipo='receita' AND status='pago' AND data LIKE ?", mes + '%').v;
  const desp = q("SELECT COALESCE(SUM(valor),0) v FROM lancamentos WHERE tipo='despesa' AND status='pago' AND data LIKE ?", mes + '%').v;
  const mens = db.prepare('SELECT m.*, a.nome aluno FROM mensalidades m JOIN alunos a ON a.id=m.aluno_id').all().map(m => ({ ...m, status: statusMens(m) }));
  const limite = addDias(hoje(), 7);
  const proximas = mens.filter(m => m.status === 'pendente' && m.vencimento <= limite);
  const meses = [], novos = [];
  for (let i = 5; i >= 0; i--) {
    const k = addMeses(hoje().slice(0, 8) + '15', -i).slice(0, 7);
    meses.push({ mes: k, receita: q("SELECT COALESCE(SUM(valor),0) v FROM lancamentos WHERE tipo='receita' AND status='pago' AND data LIKE ?", k + '%').v, despesa: q("SELECT COALESCE(SUM(valor),0) v FROM lancamentos WHERE tipo='despesa' AND status='pago' AND data LIKE ?", k + '%').v });
    novos.push({ mes: k, alunos: q('SELECT COUNT(*) c FROM alunos WHERE matricula LIKE ?', k + '%').c });
  }
  res.json({
    total: q('SELECT COUNT(*) c FROM alunos').c, ativos: q("SELECT COUNT(*) c FROM alunos WHERE status='ativo'").c, inadimplentes: q("SELECT COUNT(*) c FROM alunos WHERE status='inadimplente'").c,
    proximas: new Set(proximas.map(m => m.aluno_id)).size, faturamento: fat, despesas: desp, lucro: fat - desp,
    planosVendidos: q('SELECT COUNT(*) c FROM mensalidades WHERE vencimento LIKE ?', mes + '%').c,
    produtosVendidos: db.prepare('SELECT itens FROM vendas WHERE data LIKE ?').all(mes + '%').reduce((s, v) => s + JSON.parse(v.itens).reduce((a, i) => a + i.qtd, 0), 0),
    meses, novos, atividades: db.prepare('SELECT * FROM atividades ORDER BY id DESC LIMIT 8').all(),
    pendentes: mens.filter(m => m.status !== 'paga').sort((a, b) => a.vencimento.localeCompare(b.vencimento)).slice(0, 8)
  });
});
r.get('/mensalidades-status', (_, res) => { sincronizar(); res.json(db.prepare('SELECT m.*, a.nome aluno, p.nome plano FROM mensalidades m JOIN alunos a ON a.id=m.aluno_id LEFT JOIN planos p ON p.id=m.plano_id ORDER BY m.vencimento DESC').all().map(m => ({ ...m, status: statusMens(m), liquido: liquido(m) }))); });
r.get('/demo', (_, res) => res.json({ temDemo: ['alunos', 'produtos', 'personais', 'lancamentos'].some(t => db.prepare(`SELECT COUNT(*) c FROM ${t} WHERE demo=1`).get().c > 0) }));
r.delete('/demo', only('admin'), (_, res) => {
  db.transaction(() => {
    ['mensalidades', 'treinos', 'dietas', 'avaliacoes', 'aulas'].forEach(t => db.prepare(`DELETE FROM ${t} WHERE demo=1 OR aluno_id IN (SELECT id FROM alunos WHERE demo=1)`).run());
    ['vendas', 'lancamentos', 'alunos', 'personais', 'nutricionistas', 'produtos', 'planos', 'atividades'].forEach(t => db.prepare(`DELETE FROM ${t} WHERE demo=1`).run());
  })();
  res.json({ ok: true });
});
export default r;
