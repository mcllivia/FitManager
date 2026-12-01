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
    res.json(db.prepare(sql + ' ORDER BY id DESC').all(...p).map(o => des(t, o)));
  });
  r.get(`/${t}/:id`, (req, res) => { const o = db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(req.params.id); o ? res.json(des(t, o)) : res.status(404).json({ erro: 'Não encontrado.' }); });
  r.post(`/${t}`, only(...perfis), (req, res) => {
    const d = ser(t, req.body), k = campos.filter(f => d[f] !== undefined);
    const id = db.prepare(`INSERT INTO ${t} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`).run(...k.map(f => d[f])).lastInsertRowid;
    log(`Novo cadastro em ${t}: ${d.nome || d.descricao || '#' + id}`);
    res.json(des(t, db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(id)));
  });
  r.put(`/${t}/:id`, only(...perfis), (req, res) => {
    const d = ser(t, req.body), k = campos.filter(f => d[f] !== undefined);
    if (k.length) db.prepare(`UPDATE ${t} SET ${k.map(f => f + '=?').join(',')} WHERE id=?`).run(...k.map(f => d[f]), req.params.id);
    res.json({ ok: true });
  });
  r.delete(`/${t}/:id`, only(...perfis), (req, res) => {
    if (t === 'alunos') ['mensalidades', 'treinos', 'dietas', 'avaliacoes', 'aulas'].forEach(x => db.prepare(`DELETE FROM ${x} WHERE aluno_id=?`).run(req.params.id));
    if (t === 'mensalidades') db.prepare("DELETE FROM lancamentos WHERE origem='mensalidade' AND origem_id=?").run(req.params.id);
    db.prepare(`DELETE FROM ${t} WHERE id=?`).run(req.params.id); res.json({ ok: true });
  });
});
export default r;
