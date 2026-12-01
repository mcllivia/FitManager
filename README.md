# FitManager — Sistema de Gestão de Academias

React + Vite (front) · Node.js + Express (API) · SQLite · Recharts · Lucide React.

## Requisitos
- Node.js **22.13 ou superior** (https://nodejs.org), inclusive o Node 24. O banco usa o SQLite embutido no Node: não precisa de Visual Studio, Python nem compilação.

## Instalação e execução (terminal do VS Code)
```bash
npm install
npm run install:all     # instala dependências da raiz, do servidor e do cliente
npm run dev             # inicia API (porta 3001) + front (porta 5173)
```
Acesse: **http://localhost:5173**

### Modo produção (um único servidor)
```bash
npm run build
npm start
```
Acesse: **http://localhost:3001**

### Configuração (opcional)
Copie `.env.example` para `server/.env` e troque o `JWT_SECRET` antes de usar em produção.

## Credenciais de demonstração
| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@fitmanager.com | admin123 |
| Recepcionista | recepcao@fitmanager.com | recep123 |
| Personal trainer | personal@fitmanager.com | personal123 |

Os dados fictícios (10 alunos, 3 personais, 4 planos, 10 produtos, mensalidades, vendas, receitas e despesas) são criados na primeira execução.
Para removê-los: **Usuários e Acessos → Remover dados de demonstração** (os usuários de acesso são mantidos; crie seu administrador e exclua os usuários demo).
Para recomeçar do zero, apague `server/db/fitmanager.sqlite`.

## Permissões (validadas no servidor)
- **Administrador**: tudo (Financeiro, Relatórios, Usuários, Planos, Personais).
- **Recepcionista**: alunos, mensalidades, loja, agenda e avaliações; leitura em planos/personais. Sem financeiro.
- **Personal trainer**: alunos (leitura), treinos, dietas, avaliações e agenda.

## Regras de negócio
- Pagamento de mensalidade (inclusive parcial) mantém **um único** lançamento de receita por mensalidade (sem duplicar).
- Venda na loja baixa o estoque e gera receita; o cancelamento devolve o estoque e remove a receita.
- Mensalidade vencida e não paga torna o aluno **inadimplente** automaticamente; ao quitar, volta a **ativo**.
- Pagamentos a personais entram como despesa no financeiro.
- Relatórios: exportação em CSV e PDF (botão "PDF / Imprimir" → "Salvar como PDF").

## Estrutura
```
server/  index.js · db/(database.js, seed.js) · routes/(auth, crud, negocio) · utils/
client/src/  pages/ · components/ · services/api.js · utils/format.js · styles/global.css
```

## Acesso livre (modo local)
A tela de login tem o botão **Entrar sem senha**, que entra como administrador. Para desativar (obrigatório em produção), crie `server/.env` com `ACESSO_LIVRE=false`.
