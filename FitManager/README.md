# FitManager — Sistema de Gestão de Academias

## 1. Objetivo
Aplicação web para uma academia gerenciar **alunos, planos e mensalidades, personal trainers, treinos, dietas, avaliações físicas, loja (suplementos e roupas) e financeiro**, com dashboard, relatórios e controle de acesso por perfil.

## 2. Funcionalidades
- **Login** com senha criptografada (bcrypt + JWT) e 3 perfis: Administrador, Recepcionista e Personal trainer (permissões validadas no servidor).
- **CRUD completo** (cadastrar, listar, editar, excluir) de: alunos, planos, mensalidades, personais, nutricionistas, aulas, treinos, dietas, avaliações, produtos e lançamentos financeiros.
- **Consultas úteis:** busca por nome/CPF, filtros (status, plano, categoria, período), ordenação clicando no título das colunas e relatórios por data.
- **Mensalidades:** pagamentos (inclusive parciais), descontos, renovação, atrasos e inadimplência automática.
- **Loja:** carrinho, desconto, baixa automática de estoque, alerta de estoque baixo e cancelamento de venda.
- **Financeiro integrado:** mensalidades e vendas alimentam o caixa sem duplicar lançamentos; contas a pagar/receber; gráficos.
- **Dashboard** com indicadores e gráficos; **relatórios** com exportação CSV e PDF.
- Layout responsivo (computador, tablet e celular), em português do Brasil.

## 3. Tecnologias
React + Vite · Node.js + Express · SQLite (módulo nativo `node:sqlite`) · Recharts · Lucide React · bcryptjs · JSON Web Token.

## 4. Pré-requisitos
- **Node.js 22.13 ou superior** (https://nodejs.org). Não é preciso instalar banco de dados, Python nem Visual Studio.
- Navegador atualizado.

## 5. Banco de dados
- SQLite, em arquivo único: `server/db/fitmanager.sqlite`.
- **Nenhuma configuração manual:** as tabelas, chaves e restrições são criadas automaticamente na primeira execução e os **dados de demonstração** são carregados em seguida.
- Modelo, diagrama e restrições: [`docs/banco-de-dados.md`](docs/banco-de-dados.md) · esquema SQL: [`docs/schema.sql`](docs/schema.sql).
- Para recomeçar do zero: pare o servidor e apague `server/db/fitmanager.sqlite*`.

## 6. Instalação e execução local
```bash
git clone https://github.com/SEU_USUARIO/FitManager.git
cd FitManager
npm install
npm run install:all
npm run dev
```
Abra **http://localhost:5173** (API em http://localhost:3001).

Modo produção (servidor único): `npm run build` e depois `npm start`, acessando http://localhost:3001.

Variáveis opcionais: copie `.env.example` para `server/.env` (`PORT`, `JWT_SECRET`, `DB_FILE`, `ACESSO_LIVRE`).

## 7. Credenciais de demonstração
| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@fitmanager.com | admin123 |
| Recepcionista | recepcao@fitmanager.com | recep123 |
| Personal trainer | personal@fitmanager.com | personal123 |

Dados fictícios incluídos: 10 alunos, 3 personais, 1 nutricionista, 4 planos, 10 produtos, mensalidades pagas/pendentes/atrasadas, vendas, receitas e despesas. Remova-os em **Usuários e Acessos → Remover dados de demonstração**.

A tela de login tem o botão **Entrar sem senha (modo local)**, para facilitar testes. Desative com `ACESSO_LIVRE=false` em `server/.env`.

## 8. Validação e tratamento de erros
- Cliente: campos obrigatórios, tipos (e-mail, data, número ≥ 0).
- Servidor: campos obrigatórios, CPF com 11 dígitos, e-mail válido, valores numéricos, unicidade (CPF/e-mail), integridade referencial e restrições `CHECK` do banco.
- As mensagens exibidas são compreensíveis (ex.: "Já existe um registro com este valor") e **não expõem detalhes técnicos, SQL ou credenciais**; erros internos são registrados apenas no console do servidor.

## 9. Estrutura
```
server/  index.js · db/(database.js, seed.js) · routes/(auth, crud, negocio) · utils/
client/src/  pages/ · components/ · services/api.js · utils/format.js · styles/global.css
docs/    banco-de-dados.md · schema.sql
```

## 10. Limitações conhecidas
- Pensado para uso local de uma única unidade; SQLite não é indicado para muitos acessos simultâneos.
- O módulo `node:sqlite` ainda é marcado como experimental pelo Node (aparece um aviso no terminal, sem impacto no uso).
- O PDF dos relatórios usa a impressão do navegador ("Salvar como PDF").
- Fotos são guardadas no próprio banco (base64); não há upload para pasta/nuvem.
- Não há recuperação de senha por e-mail, nem backup automático do banco.
- Treinos, dietas e avaliações usam formulários genéricos; não há notificações (e-mail/WhatsApp) para cobranças.
- Não há testes automatizados; a verificação foi feita manualmente e via chamadas à API.
