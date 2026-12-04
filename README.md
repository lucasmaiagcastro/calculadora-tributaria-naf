# Calculadora Tributária NAF - Comparativo PF x PJ (2026.2)

Aplicação web full-stack desenvolvida para o **Núcleo de Apoio Contábil e Fiscal (NAF)** da Universidade Christus. Ela estima e compara a carga tributária mensal de profissionais autônomos como **Pessoa Física** (INSS e IRPF) e como **Pessoa Jurídica** (Simples Nacional), compara a **renda líquida** nos dois regimes e indica o mais vantajoso.

Nesta sprint (NP3) a aplicação passou a ter **front-end em React** e **back-end próprio em Node.js**, com persistência em PostgreSQL. A versão 2026.1 foi desenvolvida por Alisson Almeida de Oliveira; as evoluções de 2026.2 são de Lucas Maia.

## Funcionalidades

**Front-end (React)**
* Profissões carregadas da API: psicólogo, arquiteto, advogado, **médico e dentista (com Fator R)**. O campo de pró-labore/folha só aparece quando a profissão usa o Fator R.
* Navegação com React Router: `/` (formulário), `/comparativo` (resultado), `/historico`, `/faq` e `/sobre`, mais `/inicio`, `/login` e `/cadastro`. Menu em todas as páginas, página 404 personalizada e redirecionamento de `/comparativo` quando não há dados.
* Estado compartilhado com **Context API**: o contexto faz as chamadas à API e expõe os estados de carregamento, erro e sucesso.
* Histórico que lista as simulações da API, permite **reabrir**, **excluir** e **comparar até três lado a lado**, e exporta em **CSV**.
* **Relatório em PDF** com cabeçalho NAF/Unichristus, data e hora, gráfico, memória de cálculo (cada tributo com base e alíquota) e aviso de estimativas.
* **Tema claro/escuro** com a preferência salva, envio do resultado e de mensagens ao NAF por e-mail e vídeos conforme o resultado.
* Responsivo a partir de 320 px, com rótulos em todos os campos, erros anunciados a leitores de tela, navegação por teclado com foco visível e contraste AA.

**Back-end (Node.js, Express, Prisma, PostgreSQL)**
* API REST com `GET /health`, `GET /api/profissoes`, `GET /api/parametros`, `POST/GET /api/simulacoes` e `GET/DELETE /api/simulacoes/{id}`.
* Toda a regra de cálculo no servidor, com faixas e alíquotas lidas do banco (alterar uma alíquota não exige mudar código).
* Modelos `Profissao`, `ParametroTributario` e `Simulacao`, migrations versionadas e seed com os parâmetros de 2026.
* Validação de entrada (400), 404 e um middleware único de erro 500, todos no mesmo formato.

## Arquitetura

```
 Navegador (React 19 + Vite)  ──HTTP/JSON──▶  API (Node.js + Express)  ──Prisma──▶  PostgreSQL
 Router, Context API, Recharts                rotas, controllers, serviços           profissoes
 PDF (html2pdf.js), tema, CSV                 validação e erros padronizados         parametros_tributarios
                                              e-mails (Nodemailer, opcional)         simulacoes
```

```
.
├── backend/            # API: prisma/ (schema, migrations, seed) e src/ (routes, controllers, services...)
├── frontend/           # React: src/ (Pages, components, context, services, utils)
├── docs/               # relatório técnico
├── docker-compose.yaml # front-end, API e banco
└── .github/workflows/  # CI: lint, build e verificação de sintaxe
```

## Como executar

### Pré-requisitos

* **Docker** com Docker Compose v2 (caminho mais simples), ou **Node.js 20+** e **PostgreSQL** instalados.
* Git.

### Opção 1: Docker (recomendada)

```bash
git clone https://github.com/lucasmaiagcastro/calculadora-tributaria-naf.git
cd calculadora-tributaria-naf
cp .env.example .env
```

Edite o `.env` e preencha, no mínimo, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL` (com os mesmos valores, mantendo o host `database`) e `JWT_SECRET`. Depois:

```bash
docker compose up --build
```

Ao subir, a API gera o cliente do Prisma, aplica as migrations e executa o seed automaticamente: não há cadastro manual. Acesse:

| Serviço | Endereço |
|---|---|
| Aplicação | http://localhost:5173 |
| API | http://localhost:3000 (verifique em `/health`) |
| PostgreSQL | porta 5432 |

Ao adicionar dependências ao projeto, suba novamente com `docker compose up --build -V` para renovar os módulos dos contêineres. Para zerar o banco, `docker compose down -v`.

### Opção 2: manual, sem Docker

1. **Banco:** crie um usuário e um banco no PostgreSQL.
2. **API:** siga o passo a passo de [backend/README.md](backend/README.md) (`npm install`, `.env`, `npx prisma migrate deploy`, `npx prisma db seed`, `npm start`).
3. **Front-end:** siga [frontend/README.md](frontend/README.md) (`npm install` e `npm run dev`). Por padrão ele consulta a API em `http://localhost:3000`; para outro endereço, defina `VITE_API_URL`.

### Variáveis de ambiente (arquivo `.env` da raiz, usado pelo Docker Compose)

| Variável | Descrição |
|---|---|
| `FRONTEND_PORT`, `BACKEND_PORT`, `DATABASE_PORT` | Portas publicadas no computador (padrão 5173, 3000 e 5432) |
| `VITE_API_URL` | Endereço da API acessado pelo navegador |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Credenciais e nome do banco criado no contêiner |
| `DATABASE_URL` | Conexão do Prisma (host `database` dentro do Docker) |
| `JWT_SECRET` | Chave dos tokens de login (obrigatória) |
| `SMTP_*`, `MAIL_FROM`, `NAF_EMAIL` | Opcionais: sem `SMTP_HOST`, os e-mails não são enviados e o conteúdo fica no log da API |

O arquivo `.env` não é versionado; apenas o `.env.example`.

## Endpoints e regras de cálculo

A relação completa dos endpoints, com **exemplos de requisição e de resposta**, o formato de erro e as regras de cálculo passo a passo está em [backend/README.md](backend/README.md). Em resumo:

| Método e rota | Descrição |
|---|---|
| `GET /health` | Verificação de funcionamento |
| `GET /api/profissoes` | Profissões e se usam o Fator R |
| `GET /api/parametros?ano=2026` | Faixas, alíquotas e parâmetros do ano |
| `POST /api/simulacoes` | Calcula e grava a comparação PF x PJ |
| `GET /api/simulacoes`, `GET /api/simulacoes/{id}` | Lista e detalha simulações |
| `DELETE /api/simulacoes/{id}` | Remove uma simulação |

```bash
curl -X POST http://localhost:3000/api/simulacoes -H "Content-Type: application/json" \
  -d '{"profissao":"psicologo","rendaMensal":10000,"custosMensais":800}'
```

## Qualidade

* **CI** no GitHub Actions: instala, gera o cliente do Prisma e verifica a sintaxe da API; roda lint e build do front-end.
* **Lighthouse** (build de produção, 04/12/2026): Desempenho, Acessibilidade e Boas práticas em 100 em todas as rotas, nos temas claro e escuro, sem rolagem horizontal em 320 px.
* Lint do front-end: `cd frontend && npm run lint`.

## Documentação

* Relatório técnico: `docs/Especificacao_Tecnica_Calculadora_NAF.docx`.
* [backend/README.md](backend/README.md) e [frontend/README.md](frontend/README.md).

## Convenções

Commits, issues e pull requests seguem `[TIPO][MÓDULO] Verbo no infinitivo + descrição`, com uma branch por funcionalidade integrada à `main` por pull request.
