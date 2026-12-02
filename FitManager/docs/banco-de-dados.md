# Modelo de dados — FitManager

Banco: **SQLite** (arquivo `server/db/fitmanager.sqlite`, criado automaticamente na primeira execução).
Esquema completo em [`schema.sql`](schema.sql). Chaves estrangeiras ativas (`PRAGMA foreign_keys = ON`).

```mermaid
erDiagram
  PLANOS ||--o{ ALUNOS : "contrata"
  PERSONAIS ||--o{ ALUNOS : "atende"
  NUTRICIONISTAS ||--o{ ALUNOS : "acompanha"
  ALUNOS ||--o{ MENSALIDADES : "paga"
  PLANOS ||--o{ MENSALIDADES : "base de preço"
  ALUNOS ||--o{ AULAS : "participa"
  PERSONAIS ||--o{ AULAS : "ministra"
  ALUNOS ||--o{ TREINOS : "possui"
  ALUNOS ||--o{ DIETAS : "possui"
  ALUNOS ||--o{ AVALIACOES : "realiza"
  ALUNOS |o--o{ VENDAS : "compra (opcional)"
  VENDAS ||--o| LANCAMENTOS : "gera receita"
  MENSALIDADES ||--o| LANCAMENTOS : "gera receita"
  PERSONAIS |o--o{ USERS : "login do personal"
```

## Tabelas
| Tabela | Finalidade | Principais restrições |
|---|---|---|
| `users` | Acesso ao sistema (senha com hash bcrypt) | e-mail `UNIQUE`; perfil `CHECK` (admin/recep/personal) |
| `planos` | Planos e preços | nome `UNIQUE`; preço ≥ 0; duração ≥ 1 mês |
| `alunos` | Cadastro de alunos | CPF `NOT NULL UNIQUE`; status `CHECK`; FKs para plano/personal/nutricionista (`ON DELETE SET NULL`) |
| `mensalidades` | Cobranças por aluno | FK aluno `ON DELETE CASCADE`; valores ≥ 0; forma de pagamento `CHECK` |
| `personais`, `nutricionistas` | Profissionais | CPF `UNIQUE`; status `CHECK` |
| `aulas` | Agenda do personal | FKs para personal e aluno (`CASCADE`) |
| `treinos`, `dietas` | Fichas e planos alimentares | FK aluno `CASCADE`; divisão A–E e objetivo com `CHECK`; itens em JSON |
| `avaliacoes` | Avaliação física | FK aluno `CASCADE`; peso e altura > 0 |
| `produtos` | Loja | estoque e preços ≥ 0 |
| `vendas` | Vendas da loja | total ≥ 0; forma `CHECK`; aluno opcional |
| `lancamentos` | Financeiro (receitas/despesas) | tipo e situação `CHECK`; valor > 0; `origem`/`origem_id` evitam lançamento duplicado |
| `atividades` | Log exibido no dashboard | — |

Índices em `mensalidades(aluno_id, vencimento)`, `alunos(nome)`, `lancamentos(data)`, `aulas(personal_id)` e `avaliacoes(aluno_id)`.

## Integridade e regras
- Excluir um aluno remove, em cascata, suas mensalidades, aulas, treinos, dietas e avaliações (e as receitas geradas por elas).
- Excluir plano, personal ou nutricionista **não** apaga alunos: o vínculo vira nulo.
- Vendas são gravadas dentro de uma **transação** (estoque + venda + receita; tudo ou nada).
- Dados de demonstração têm `demo = 1` e podem ser removidos pela tela *Usuários e Acessos*.
