import bcrypt from 'bcryptjs';
import { db } from './database.js';
import { hoje, addMeses, addDias } from '../utils/helpers.js';
export function seed() {
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) return;
  const ins = (t, o) => { const k = Object.keys(o); return db.prepare(`INSERT INTO ${t} (${k.join(',')},demo) VALUES (${k.map(() => '?').join(',')},1)`).run(...Object.values(o)).lastInsertRowid; };
  const u = (nome, email, senha, perfil, pid) => db.prepare('INSERT INTO users (nome,email,senha,perfil,personal_id) VALUES (?,?,?,?,?)').run(nome, email, bcrypt.hashSync(senha, 10), perfil, pid || null);
  const planos = [['Mensal', 99.9, 1], ['Trimestral', 269.9, 3], ['Semestral', 499.9, 6], ['Anual', 899.9, 12]].map(([nome, preco, d]) => ins('planos', { nome, preco, duracao_meses: d }));
  const pers = [['Rafael Moreira', 'Musculação', '012345-G/SP', 60], ['Camila Duarte', 'Funcional', '023456-G/SP', 55], ['Bruno Teixeira', 'Emagrecimento', '034567-G/SP', 50]].map(([nome, especialidade, cref, valor_aula], i) => ins('personais', { nome, cpf: `111.222.333-0${i}`, telefone: `(11) 9${i}000-1111`, email: `${nome.split(' ')[0].toLowerCase()}@demo.com`, especialidade, cref, horarios: 'Seg a Sex, 06h às 14h', valor_aula, status: 'ativo' }));
  const nut = ins('nutricionistas', { nome: 'Dra. Helena Prado', cpf: '444.555.666-77', telefone: '(11) 98888-2222', email: 'helena@demo.com', crn: 'CRN3-12345', status: 'ativo' });
  u('Administrador Demo', 'admin@fitmanager.com', 'admin123', 'admin'); u('Recepção Demo', 'recepcao@fitmanager.com', 'recep123', 'recep'); u('Rafael Moreira', 'personal@fitmanager.com', 'personal123', 'personal', pers[0]);
  const nomes = ['Ana Souza', 'Carlos Lima', 'Beatriz Alves', 'Diego Martins', 'Fernanda Costa', 'Gustavo Rocha', 'Helena Dias', 'Igor Ferreira', 'Julia Mendes', 'Lucas Barbosa'];
  const alunos = nomes.map((nome, i) => {
    const plano = planos[i % 4], mat = addMeses(hoje(), -(i % 6));
    const id = ins('alunos', { nome, cpf: `${100 + i}.${200 + i}.${300 + i}-0${i}`, telefone: `(11) 9${1000 + i}-${2000 + i}`, email: `${nome.split(' ')[0].toLowerCase()}@email.com`, endereco: `Rua das Flores, ${100 + i} - São Paulo/SP`, nascimento: `199${i}-0${(i % 9) + 1}-1${i}`, matricula: mat, plano_id: plano, personal_id: pers[i % 3], nutricionista_id: i % 2 ? nut : null, status: 'ativo', obs: 'Aluno de demonstração' });
    for (let k = 0; k < 3; k++) {
      const venc = addMeses(addDias(hoje(), (i % 4 === 3 ? -12 : 5 + i)), -2 + k), pago = (k < 2 || i % 3 === 0) && !(i % 4 === 3 && k === 2) ? 99.9 : (i === 5 && k === 2 ? 40 : 0);
      const mid = ins('mensalidades', { aluno_id: id, plano_id: planos[0], valor: 99.9, desconto: 0, pago, vencimento: venc, pago_em: pago ? venc : null, forma: pago ? 'Pix' : null });
      if (pago) ins('lancamentos', { tipo: 'receita', descricao: `Mensalidade - ${nome}`, categoria: 'Mensalidades', valor: pago, data: venc, status: 'pago', origem: 'mensalidade', origem_id: mid });
    }
    ins('avaliacoes', { aluno_id: id, data: addMeses(hoje(), -2), peso: 80 + i, altura: 1.75, gordura: 24 - i / 2, abdomen: 90 - i, braco: 33, perna: 58, peitoral: 100, obs: '' });
    ins('avaliacoes', { aluno_id: id, data: hoje(), peso: 77 + i, altura: 1.75, gordura: 21 - i / 2, abdomen: 86 - i, braco: 34, perna: 59, peitoral: 101, obs: 'Boa evolução' });
    ins('treinos', { aluno_id: id, nome: 'Hipertrofia', divisao: 'A', exercicios: JSON.stringify([{ nome: 'Supino reto', series: 4, reps: '10', descanso: '60s', carga: '40kg' }, { nome: 'Crucifixo', series: 3, reps: '12', descanso: '45s', carga: '14kg' }]), criado: hoje(), revisao: addMeses(hoje(), 2), obs: '' });
    ins('aulas', { personal_id: pers[i % 3], aluno_id: id, data: addDias(hoje(), -i), hora: '07:00', realizada: i % 2 });
    return id;
  });
  ins('dietas', { aluno_id: alunos[1], objetivo: 'hipertrofia', data: hoje(), obs: '', refeicoes: JSON.stringify([{ tipo: 'Café da manhã', alimentos: 'Ovos mexidos + pão integral', qtd: '3 ovos / 2 fatias', kcal: 420, prot: 28, carb: 35, gord: 18 }, { tipo: 'Almoço', alimentos: 'Frango, arroz e feijão', qtd: '150g / 4 col / 2 conchas', kcal: 650, prot: 45, carb: 80, gord: 12 }]) });
  const prods = [['Whey Protein 900g', 'Whey protein', 90, 159.9, 12], ['Creatina 300g', 'Creatina', 55, 99.9, 3], ['Pré-treino 300g', 'Pré-treino', 60, 119.9, 8], ['Multivitamínico 60 cáps', 'Vitaminas', 25, 54.9, 15], ['Barra de proteína', 'Barras de proteína', 4, 9.9, 40], ['Camiseta Dry Fit', 'Camisetas', 30, 79.9, 20], ['Short Treino', 'Shorts', 35, 89.9, 14], ['Legging Cintura Alta', 'Leggings', 50, 129.9, 10], ['Regata Performance', 'Regatas', 25, 69.9, 2], ['Luva de Treino', 'Acessórios de academia', 20, 49.9, 9]].map(([nome, categoria, c, v, estoque]) => ins('produtos', { nome, descricao: nome + ' - produto de demonstração', categoria, preco_compra: c, preco_venda: v, estoque, estoque_min: 5 }));
  [[0, 2], [1, 1], [5, 3]].forEach(([p, q], i) => {
    const total = [159.9 * 2, 99.9, 79.9 * 3][i], v = ins('vendas', { aluno_id: alunos[i], itens: JSON.stringify([{ produto_id: prods[p], nome: ['Whey Protein 900g', 'Creatina 300g', 'Camiseta Dry Fit'][i], qtd: [2, 1, 3][i], preco: [159.9, 99.9, 79.9][i], custo: 0 }]), subtotal: total, desconto: 0, total, forma: 'Cartão de crédito', data: addDias(hoje(), -i * 3) });
    ins('lancamentos', { tipo: 'receita', descricao: `Venda #${v}`, categoria: 'Loja', valor: total, data: addDias(hoje(), -i * 3), status: 'pago', origem: 'venda', origem_id: v });
  });
  [['Aluguel', 4500, 'Fixa'], ['Energia elétrica', 1200, 'Fixa'], ['Manutenção de equipamentos', 650, 'Manutenção'], ['Limpeza', 800, 'Fixa']].forEach(([d, v, c], i) => ins('lancamentos', { tipo: 'despesa', descricao: d, categoria: c, valor: v, data: addDias(hoje(), -i * 4), status: 'pago' }));
  ins('lancamentos', { tipo: 'despesa', descricao: 'Internet', categoria: 'Fixa', valor: 200, data: addDias(hoje(), 6), status: 'pendente' });
  ins('lancamentos', { tipo: 'receita', descricao: 'Patrocínio evento', categoria: 'Outros', valor: 500, data: addDias(hoje(), 10), status: 'pendente' });
  ins('atividades', { texto: 'Dados de demonstração carregados', data: new Date().toISOString() });
}
