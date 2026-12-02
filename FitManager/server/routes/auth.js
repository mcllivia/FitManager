import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';
const SECRET = () => process.env.JWT_SECRET || 'dev-secret';
const r = Router();
const sign = u => jwt.sign({ id: u.id, nome: u.nome, perfil: u.perfil, personal_id: u.personal_id }, SECRET(), { expiresIn: '12h' });
export const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET()); next(); }
  catch { res.status(401).json({ erro: 'Sessão expirada. Faça login novamente.' }); }
};
export const only = (...p) => (req, res, next) => p.includes(req.user.perfil) ? next() : res.status(403).json({ erro: 'Sem permissão para esta ação.' });
const livre = () => process.env.ACESSO_LIVRE !== 'false';
r.get('/setup', (_, res) => res.json({ precisaCadastro: db.prepare('SELECT COUNT(*) c FROM users').get().c === 0, acessoLivre: livre() }));
// Modo local: entra como administrador sem senha. Desative com ACESSO_LIVRE=false no server/.env
r.post('/acesso-livre', (_, res) => {
  if (!livre()) return res.status(403).json({ erro: 'Acesso livre desativado.' });
  let u = db.prepare("SELECT * FROM users WHERE perfil='admin' ORDER BY id LIMIT 1").get();
  if (!u) { const id = db.prepare('INSERT INTO users (nome,email,senha,perfil) VALUES (?,?,?,?)').run('Administrador', 'admin@fitmanager.com', bcrypt.hashSync('admin123', 10), 'admin').lastInsertRowid; u = db.prepare('SELECT * FROM users WHERE id=?').get(id); }
  res.json({ token: sign(u), user: { id: u.id, nome: u.nome, perfil: u.perfil, personal_id: u.personal_id } });
});
r.post('/register-admin', (req, res) => {
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) return res.status(403).json({ erro: 'Administrador já cadastrado.' });
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha || senha.length < 6) return res.status(400).json({ erro: 'Preencha nome, e-mail e senha (mín. 6 caracteres).' });
  const id = db.prepare('INSERT INTO users (nome,email,senha,perfil) VALUES (?,?,?,?)').run(nome, email.toLowerCase(), bcrypt.hashSync(senha, 10), 'admin').lastInsertRowid;
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(id);
  res.json({ token: sign(u), user: { id, nome, perfil: 'admin' } });
});
r.post('/login', (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE email=?').get((req.body.email || '').toLowerCase());
  if (!u || !bcrypt.compareSync(req.body.senha || '', u.senha)) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  res.json({ token: sign(u), user: { id: u.id, nome: u.nome, perfil: u.perfil, personal_id: u.personal_id } });
});
r.get('/users', auth, only('admin'), (_, res) => res.json(db.prepare('SELECT id,nome,email,perfil FROM users').all()));
r.post('/users', auth, only('admin'), (req, res) => {
  const { nome, email, senha, perfil } = req.body;
  try { db.prepare('INSERT INTO users (nome,email,senha,perfil) VALUES (?,?,?,?)').run(nome, email.toLowerCase(), bcrypt.hashSync(senha, 10), perfil); res.json({ ok: true }); }
  catch { res.status(400).json({ erro: 'E-mail já cadastrado ou dados inválidos.' }); }
});
r.delete('/users/:id', auth, only('admin'), (req, res) => { if (+req.params.id === req.user.id) return res.status(400).json({ erro: 'Você não pode excluir a si mesmo.' }); db.prepare('DELETE FROM users WHERE id=?').run(req.params.id); res.json({ ok: true }); });
export default r;
