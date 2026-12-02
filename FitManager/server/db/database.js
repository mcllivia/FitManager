import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(dir, '..', process.env.DB_FILE || './db/fitmanager.sqlite');
fs.mkdirSync(path.dirname(file), { recursive: true });
const raw = new DatabaseSync(file);
raw.exec('PRAGMA journal_mode = WAL');
raw.exec('PRAGMA foreign_keys = ON');
// camada fina com a mesma API usada no projeto (prepare/exec/transaction)
export const db = {
  exec: sql => raw.exec(sql),
  prepare: sql => raw.prepare(sql),
  transaction: fn => (...a) => { raw.exec('BEGIN'); try { const r = fn(...a); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } }
};

const FORMAS = "('Pix','Dinheiro','Cartão de crédito','Cartão de débito')";
db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, senha TEXT NOT NULL, perfil TEXT NOT NULL CHECK (perfil IN ('admin','recep','personal')), personal_id INTEGER REFERENCES personais(id) ON DELETE SET NULL, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS planos (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL UNIQUE, preco REAL NOT NULL CHECK (preco >= 0), duracao_meses INTEGER NOT NULL CHECK (duracao_meses >= 1), demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS personais (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, cpf TEXT UNIQUE, telefone TEXT, email TEXT, especialidade TEXT, cref TEXT, horarios TEXT, valor_aula REAL DEFAULT 0 CHECK (valor_aula >= 0), comissao REAL DEFAULT 0, status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','inativo')), demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS nutricionistas (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, cpf TEXT UNIQUE, telefone TEXT, email TEXT, crn TEXT, status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','inativo')), demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS alunos (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, cpf TEXT NOT NULL UNIQUE, telefone TEXT, email TEXT, endereco TEXT, nascimento TEXT, foto TEXT, matricula TEXT NOT NULL, plano_id INTEGER REFERENCES planos(id) ON DELETE SET NULL, personal_id INTEGER REFERENCES personais(id) ON DELETE SET NULL, nutricionista_id INTEGER REFERENCES nutricionistas(id) ON DELETE SET NULL, status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','inativo','inadimplente')), obs TEXT, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS mensalidades (id INTEGER PRIMARY KEY AUTOINCREMENT, aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE, plano_id INTEGER REFERENCES planos(id) ON DELETE SET NULL, valor REAL NOT NULL CHECK (valor >= 0), desconto REAL NOT NULL DEFAULT 0 CHECK (desconto >= 0), pago REAL NOT NULL DEFAULT 0 CHECK (pago >= 0), vencimento TEXT NOT NULL, pago_em TEXT, forma TEXT CHECK (forma IS NULL OR forma IN ${FORMAS}), demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS aulas (id INTEGER PRIMARY KEY AUTOINCREMENT, personal_id INTEGER NOT NULL REFERENCES personais(id) ON DELETE CASCADE, aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE, data TEXT NOT NULL, hora TEXT, realizada INTEGER NOT NULL DEFAULT 0 CHECK (realizada IN (0,1)), demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS treinos (id INTEGER PRIMARY KEY AUTOINCREMENT, aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE, nome TEXT NOT NULL, divisao TEXT NOT NULL DEFAULT 'A' CHECK (divisao IN ('A','B','C','D','E')), exercicios TEXT NOT NULL DEFAULT '[]', criado TEXT, revisao TEXT, obs TEXT, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS dietas (id INTEGER PRIMARY KEY AUTOINCREMENT, aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE, objetivo TEXT NOT NULL CHECK (objetivo IN ('emagrecimento','hipertrofia','manutenção')), refeicoes TEXT NOT NULL DEFAULT '[]', data TEXT, obs TEXT, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS avaliacoes (id INTEGER PRIMARY KEY AUTOINCREMENT, aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE, data TEXT NOT NULL, peso REAL NOT NULL CHECK (peso > 0), altura REAL NOT NULL CHECK (altura > 0), gordura REAL CHECK (gordura IS NULL OR gordura >= 0), abdomen REAL, braco REAL, perna REAL, peitoral REAL, obs TEXT, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS produtos (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, descricao TEXT, categoria TEXT NOT NULL, foto TEXT, preco_compra REAL NOT NULL DEFAULT 0 CHECK (preco_compra >= 0), preco_venda REAL NOT NULL CHECK (preco_venda >= 0), estoque INTEGER NOT NULL DEFAULT 0 CHECK (estoque >= 0), estoque_min INTEGER NOT NULL DEFAULT 5 CHECK (estoque_min >= 0), demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS vendas (id INTEGER PRIMARY KEY AUTOINCREMENT, aluno_id INTEGER REFERENCES alunos(id) ON DELETE SET NULL, itens TEXT NOT NULL, subtotal REAL NOT NULL, desconto REAL NOT NULL DEFAULT 0 CHECK (desconto >= 0), total REAL NOT NULL CHECK (total >= 0), forma TEXT NOT NULL CHECK (forma IN ${FORMAS}), data TEXT NOT NULL, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS lancamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL CHECK (tipo IN ('receita','despesa')), descricao TEXT NOT NULL, categoria TEXT, valor REAL NOT NULL CHECK (valor > 0), data TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pago' CHECK (status IN ('pago','pendente')), origem TEXT, origem_id INTEGER, demo INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS atividades (id INTEGER PRIMARY KEY AUTOINCREMENT, texto TEXT NOT NULL, data TEXT NOT NULL, demo INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_mens_aluno ON mensalidades(aluno_id); CREATE INDEX IF NOT EXISTS idx_mens_venc ON mensalidades(vencimento);
CREATE INDEX IF NOT EXISTS idx_alunos_nome ON alunos(nome); CREATE INDEX IF NOT EXISTS idx_lanc_data ON lancamentos(data);
CREATE INDEX IF NOT EXISTS idx_aulas_personal ON aulas(personal_id); CREATE INDEX IF NOT EXISTS idx_aval_aluno ON avaliacoes(aluno_id);
`);
