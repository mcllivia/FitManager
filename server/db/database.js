import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(dir, '..', process.env.DB_FILE || './db/fitmanager.sqlite');
fs.mkdirSync(path.dirname(file), { recursive: true });
const raw = new DatabaseSync(file);
raw.exec('PRAGMA journal_mode = WAL');
// camada fina com a mesma API usada no projeto (prepare/exec/transaction)
export const db = {
  exec: sql => raw.exec(sql),
  prepare: sql => raw.prepare(sql),
  transaction: fn => (...a) => { raw.exec('BEGIN'); try { const r = fn(...a); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } }
};
const T = (n, cols) => db.exec(`CREATE TABLE IF NOT EXISTS ${n} (id INTEGER PRIMARY KEY AUTOINCREMENT, ${cols}, demo INTEGER DEFAULT 0)`);
T('users', 'nome TEXT, email TEXT UNIQUE, senha TEXT, perfil TEXT, personal_id INTEGER');
T('planos', 'nome TEXT, preco REAL, duracao_meses INTEGER');
T('personais', "nome TEXT, cpf TEXT, telefone TEXT, email TEXT, especialidade TEXT, cref TEXT, horarios TEXT, valor_aula REAL, comissao REAL DEFAULT 0, status TEXT DEFAULT 'ativo'");
T('nutricionistas', "nome TEXT, cpf TEXT, telefone TEXT, email TEXT, crn TEXT, status TEXT DEFAULT 'ativo'");
T('alunos', "nome TEXT, cpf TEXT, telefone TEXT, email TEXT, endereco TEXT, nascimento TEXT, foto TEXT, matricula TEXT, plano_id INTEGER, personal_id INTEGER, nutricionista_id INTEGER, status TEXT DEFAULT 'ativo', obs TEXT");
T('mensalidades', 'aluno_id INTEGER, plano_id INTEGER, valor REAL, desconto REAL DEFAULT 0, pago REAL DEFAULT 0, vencimento TEXT, pago_em TEXT, forma TEXT');
T('aulas', 'personal_id INTEGER, aluno_id INTEGER, data TEXT, hora TEXT, realizada INTEGER DEFAULT 0');
T('treinos', 'aluno_id INTEGER, nome TEXT, divisao TEXT, exercicios TEXT, criado TEXT, revisao TEXT, obs TEXT');
T('dietas', 'aluno_id INTEGER, objetivo TEXT, refeicoes TEXT, data TEXT, obs TEXT');
T('avaliacoes', 'aluno_id INTEGER, data TEXT, peso REAL, altura REAL, gordura REAL, abdomen REAL, braco REAL, perna REAL, peitoral REAL, obs TEXT');
T('produtos', 'nome TEXT, descricao TEXT, categoria TEXT, foto TEXT, preco_compra REAL, preco_venda REAL, estoque INTEGER DEFAULT 0, estoque_min INTEGER DEFAULT 5');
T('vendas', 'aluno_id INTEGER, itens TEXT, subtotal REAL, desconto REAL DEFAULT 0, total REAL, forma TEXT, data TEXT');
T('lancamentos', "tipo TEXT, descricao TEXT, categoria TEXT, valor REAL, data TEXT, status TEXT DEFAULT 'pago', origem TEXT, origem_id INTEGER");
T('atividades', 'texto TEXT, data TEXT');
