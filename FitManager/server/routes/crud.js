import { Router } from 'express';
import { db } from '../db/database.js';
import { auth, only } from './auth.js';
const JSONF = { treinos: ['exercicios'], dietas: ['refeicoes'], vendas: ['itens'] };
const CFG = {
  alunos: ['admin', 'recep'], planos: ['admin'], personais: ['admin'], nutricionistas: ['admin'],
  mensalidades: ['admin', 'recep'], aulas: ['admin', 'recep', 'personal'], treinos: ['admin', 'personal'],
  dietas: ['admin', 'personal'], avaliacoes: ['admin', 'recep', 'personal'], produtos: ['admin', 'recep'], lancamentos: ['admin']
};
const cols = t => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name).filter(n => !['id', 'demo'].includes(n));
const ser = (t, o) => { const x = { ...o }; (JSONF[t] || []).forEach(f => { if (x[f] !== undefined) x[f] = JSON.stringify(x[f]); }); return x; };
export const des = (t, o) => { const x = { ...o }; (JSONF[t] || []).forEach(f => { try { x[f] = JSON.parse(x[f] || '[]'); } catch { x[f] = []; } }); return x; };
export const log = texto => db.prepare('INSERT INTO atividades (texto,data) VALUES (?,?)').run(texto, new Date().toISOString());
const OBRIG = { alunos: ['nome', 'cpf', 'matricula'], planos: ['nome', 'preco', 'duracao_meses'], personais: ['nome'], nutricionistas: ['nome'], mensalidades: ['aluno_id', 'valor', 'vencimento'], aulas: ['personal_id', 'aluno_id', 'data'], treinos: ['aluno_id', 'nome'], dietas: ['aluno_id', 'objetivo'], avaliacoes: ['aluno_id', 'data', 'peso', 'altura'], produtos: ['nome', 'categoria', 'preco_venda'], lancamentos: ['tipo', 'descricao', 'valor', 'data'] };
const NUM = ['preco', 'duracao_meses', 'valor_aula', 'valor', 'desconto', 'pago', 'peso', 'altura', 'gordura', 'preco_compra', 'preco_venda', 'estoque', 'estoque_min'];
const ROTULO = { nome: 'Nome', cpf: 'CPF', matricula: 'Data de matrícula', preco: 'Preço', duracao_meses: 'Duração', aluno_id: 'Aluno', personal_id: 'Personal', valor: 'Valor', vencimento: 'Vencimento', data: 'Data', objetivo: 'Objetivo', peso: 'Peso', altura: 'Altura', categoria: 'Categoria', preco_venda: 'Preço de venda', tipo: 'Tipo', descricao: 'Descrição' };
// normaliza ('' vira null) e valida; devolve mensagem amigável ou null
function validar(t, d, parcial) {
  for (const k of Object.keys(d)) if (d[k] === '') d[k] = null;
  for (const k of OBRIG[t] || []) if ((!parcial || k in d) && (d[k] === undefined || d[k] === null)) return `Preencha o campo "${ROTULO[k] || k}".`;
  for (const k of NUM) if (d[k] != null && (isNaN(+d[k]) || +d[k] < 0)) return `O campo "${k.replace('_', ' ')}" deve ser um número válido, maior ou igual a zero.`;
  if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return 'Informe um e-mail válido.';
  if (t === 'alunos' && d.cpf && String(d.cpf).replace(/\D/g, '').length !== 11) return 'O CPF deve ter 11 dígitos.';
  if (t === 'avaliacoes' && d.altura && +d.altura > 3) return 'Informe a altura em metros (ex.: 1.75).';
  return null;
}
export function erroAmigavel(e) {
  const m = String(e?.message || '');
  if (m.includes('UNIQUE')) return [409, 'Já existe um registro com este valor (CPF, e-mail ou nome repetido).'];
  if (m.includes('FOREIGN KEY')) return [409, 'Operação não permitida: o registro está vinculado a outros dados ou o vínculo informado não existe.'];
  if (m.includes('CHECK') || m.includes('NOT NULL')) return [400, 'Dados inválidos. Revise os campos preenchidos.'];
  return null;
}
const seguro = fn => (req, res, next) => { try { fn(req, res, next); } catch (e) { const a = erroAmigavel(e); if (a) return res.status(a[0]).json({ erro: a[1] }); console.error(e); res.status(500).json({ erro: 'Erro interno. Tente novamente.' }); } };
const r = Router();
r.use(auth);
Object.entries(CFG).forEach(([t, perfis]) => {
  const campos = cols(t);
  r.get(`/${t}`, (req, res) => {
    let sql = `SELECT * FROM ${t}`; const w = [], p = [];
    for (const [k, v] of Object.entries(req.query)) if (campos.includes(k)) { w.push(`${k}=?`); p.push(v); }
    if (req.query.inicio && campos.includes('data')) { w.push('data>=?'); p.push(req.query.inicio); }
    if (req.query.fim && campos.includes('data')) { w.push('data<=?'); p.push(req.query.fim); }
    if (w.length) sql += ' WHERE ' + w.join(' AND ');
    const ord = campos.includes(req.query.ordenar) ? req.query.ordenar : 'id', dir = req.query.dir === 'asc' ? 'ASC' : 'DESC';
    res.json(db.prepare(sql + ` ORDER BY ${ord} ${dir}`).all(...p).map(o => des(t, o)));
  });
  r.get(`/${t}/:id`, (req, res) => { const o = db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(req.params.id); o ? res.json(des(t, o)) : res.status(404).json({ erro: 'Não encontrado.' }); });
  r.post(`/${t}`, only(...perfis), seguro((req, res) => {
    const dv = { ...req.body }, msg = validar(t, dv, false); if (msg) return res.status(400).json({ erro: msg });
    const d = ser(t, dv), k = campos.filter(f => d[f] !== undefined);
    const id = db.prepare(`INSERT INTO ${t} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`).run(...k.map(f => d[f])).lastInsertRowid;
    log(`Novo cadastro em ${t}: ${d.nome || d.descricao || '#' + id}`);
    res.json(des(t, db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(id)));
  }));
  r.put(`/${t}/:id`, only(...perfis), seguro((req, res) => {
    const dv = { ...req.body }, msg = validar(t, dv, true); if (msg) return res.status(400).json({ erro: msg });
    const d = ser(t, dv), k = campos.filter(f => d[f] !== undefined);
    if (k.length) db.prepare(`UPDATE ${t} SET ${k.map(f => f + '=?').join(',')} WHERE id=?`).run(...k.map(f => d[f]), req.params.id);
    res.json({ ok: true });
  }));
  r.delete(`/${t}/:id`, only(...perfis), seguro((req, res) => {
    if (t === 'alunos') db.prepare("DELETE FROM lancamentos WHERE origem='mensalidade' AND origem_id IN (SELECT id FROM mensalidades WHERE aluno_id=?)").run(req.params.id);
    if (t === 'mensalidades') db.prepare("DELETE FROM lancamentos WHERE origem='mensalidade' AND origem_id=?").run(req.params.id);
    db.prepare(`DELETE FROM ${t} WHERE id=?`).run(req.params.id); res.json({ ok: true });
  }));
});
export default r;
