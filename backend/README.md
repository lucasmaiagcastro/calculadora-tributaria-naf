# Calculadora Tributária NAF - API (back-end)

API REST em Node.js e Express que concentra **todas as regras de cálculo** da Calculadora Tributária do NAF (Unichristus): compara a renda líquida de um profissional autônomo como Pessoa Física (PF) e como Pessoa Jurídica (PJ), grava as simulações no PostgreSQL e devolve a memória de cálculo. O front-end apenas envia os dados e exibe o resultado.

## Tecnologias

* Node.js 20 ou superior e Express 4 (o contêiner usa Node 26)
* Prisma ORM 5 e PostgreSQL
* CORS habilitado, `dotenv` para as variáveis de ambiente
* Nodemailer (e-mails), bcryptjs e JSON Web Token (login e cadastro opcionais)

## Estrutura

```
backend/
├── prisma/
│   ├── schema.prisma        # modelos Profissao, ParametroTributario, Simulacao e User
│   ├── migrations/          # histórico versionado do banco (prisma migrate)
│   └── seed.js              # carga inicial: profissões e parâmetros de 2026
├── src/
│   ├── server.js            # configuração do Express, CORS, rotas e tratamento de erros
│   ├── routes/              # rotas: apiRoutes (/api), authRoutes, emailRoutes
│   ├── controllers/         # camada HTTP: lê a requisição e devolve a resposta
│   ├── services/            # regras de negócio: calculoService, simulacaoService, parametroService
│   ├── validators/          # validação da entrada de uma simulação
│   ├── middlewares/         # errorHandler (erro padronizado), authMiddleware, rateLimit
│   ├── config/              # clientes do Prisma e do Nodemailer, constantes
│   └── utils/AppError.js    # erro previsto com status HTTP
├── start.sh                 # usado no Docker: gera o cliente, migra, faz o seed e inicia
└── .env.example             # modelo das variáveis de ambiente
```

## Como executar

### Opção 1: Docker (recomendada)

Na **raiz** do repositório (o `docker-compose.yaml` sobe front-end, API e banco):

```bash
cp .env.example .env     # preencher POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, DATABASE_URL e JWT_SECRET
docker compose up --build
```

O `start.sh` já gera o cliente do Prisma, aplica as migrations e executa o seed antes de iniciar a API em http://localhost:3000. Se você já tinha os contêineres criados antes de atualizar o código, suba com `docker compose up --build -V` para renovar os módulos instalados.

### Opção 2: manual (sem Docker)

**1. Banco de dados.** Com o PostgreSQL instalado e em execução, crie o usuário e o banco (exemplo):

```bash
psql -U postgres -c "CREATE USER naf WITH PASSWORD 'senha_forte';"
psql -U postgres -c "CREATE DATABASE naf_db OWNER naf;"
```

**2. Dependências e configuração.**

```bash
cd backend
npm install
cp .env.example .env
```

Edite o `.env` com a sua conexão e uma chave para o JWT:

```
BACKEND_PORT=3000
DATABASE_URL=postgresql://naf:senha_forte@localhost:5432/naf_db?schema=public
JWT_SECRET=uma-chave-longa-e-aleatoria
```

**3. Migrations (cria as tabelas).**

```bash
npx prisma generate
npx prisma migrate deploy
```

**4. Carga inicial (seed).** Popula as 5 profissões e os 19 parâmetros tributários de 2026. Pode ser executado quantas vezes for preciso: ele atualiza os valores e não duplica registros.

```bash
npx prisma db seed
```

**5. Servidor.**

```bash
npm start
```

A API sobe em http://localhost:3000 (porta definida por `BACKEND_PORT`). Verifique com:

```bash
curl http://localhost:3000/health
```

> `npm start` usa o nodemon e reinicia ao salvar arquivos. O arquivo `.env` está no `.gitignore`; apenas o `.env.example` é versionado.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | Sim | String de conexão do PostgreSQL usada pelo Prisma |
| `JWT_SECRET` | Sim | Chave de assinatura dos tokens de login (o servidor não inicia sem ela) |
| `BACKEND_PORT` | Não | Porta da API (padrão 3000) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Não | Servidor SMTP. Sem `SMTP_HOST`, nenhum e-mail é enviado: o conteúdo é apenas registrado no log e a resposta traz `"simulado": true` |
| `NAF_EMAIL` | Não | Destino das mensagens do formulário "Fale com o NAF" |

## Modelo de dados

| Modelo | Função |
|---|---|
| `Profissao` | Profissões atendidas (`codigo`, `nome`, `usaFatorR`). Relaciona-se com os parâmetros e com as simulações |
| `ParametroTributario` | Faixas, alíquotas e demais parâmetros por `ano`. Pode pertencer a uma profissão (por exemplo, o anexo do Simples) ou valer para todas |
| `Simulacao` | Simulação gravada: entradas, totais de impostos, rendas líquidas, regime mais vantajoso e a memória de cálculo completa (JSON) |
| `User` | Usuários do login e cadastro opcionais |

Os modelos e relacionamentos estão em `prisma/schema.prisma`. Toda alteração de estrutura é uma migration em `prisma/migrations`.

## Regras de cálculo

Seguem as **Diretivas de Cálculo Tributário 2026** do NAF. Todos os valores vêm da tabela `parametros_tributarios`; trocar uma alíquota exige apenas atualizar o banco, sem alterar código.

**Pessoa Física**

1. Receita bruta = renda mensal.
2. INSS = receita × 20%.
3. Base do IRRF = receita − INSS − custos.
4. IRPF pela tabela simplificada de 2026: base até R$ 5.000 isenta; de R$ 5.000 a R$ 7.350, 15%; acima, 27,5% (sobre a base).
5. Renda líquida PF = receita − INSS − IR − custos.

**Pessoa Jurídica (Simples Nacional)**

1. Simples = receita × alíquota: **6%** (Anexo III) para psicólogo e arquiteto; **15%** (Anexo IV) para advogado; para médico e dentista, **6%** se o Fator R for igual ou superior a 28% (Anexo III) e **15,5%** se for menor (Anexo V). Fator R = folha de pagamento/pró-labore ÷ renda mensal.
2. Lucro bruto = receita − impostos sobre a receita; lucro líquido = lucro bruto − custos.
3. Imposto sobre distribuição de lucros: 10% sobre o que passar de R$ 50.000 de lucro líquido no mês.
4. Renda líquida PJ = lucro líquido − imposto sobre lucros.
5. A **CBS (0,9%)** e o **IBS (0,1%)** de transição de 2026 já estão incluídos no Simples Nacional: aparecem na memória de cálculo como informativos e não somam ao total.

**Comparação.** Se a renda líquida PF for maior que a da PJ, a resposta é "PF"; caso contrário, "PJ". A diferença de renda líquida entre os regimes também é devolvida.

Exemplo (psicólogo, renda R$ 10.000 e custos R$ 800): PF paga INSS de R$ 2.000 e IR de R$ 1.080 (total R$ 3.080; renda líquida R$ 6.120); PJ paga DAS de R$ 600 (renda líquida R$ 8.600). A PJ é mais vantajosa, com diferença de R$ 2.480.

Para alterar um parâmetro, por exemplo o INSS da PF (a API lê o banco a cada requisição, não há reinício):

```sql
UPDATE parametros_tributarios SET valor = 0.11 WHERE ano = 2026 AND codigo = 'inss_aliquota_pf';
```

Executar `npx prisma db seed` restaura os valores originais.

## Endpoints

Base: `http://localhost:3000`. Todas as respostas são JSON. Os endpoints `/api` são públicos.

| Método e rota | Descrição | Sucesso |
|---|---|---|
| `GET /health` | Verificação de funcionamento | 200 |
| `GET /api/profissoes` | Lista as profissões e se usam o Fator R | 200 |
| `GET /api/parametros?ano=2026` | Faixas, alíquotas e parâmetros do ano (padrão 2026) | 200 |
| `POST /api/simulacoes` | Calcula, compara PF x PJ e grava a simulação | 201 |
| `GET /api/simulacoes` | Lista as simulações gravadas (mais recentes primeiro) | 200 |
| `GET /api/simulacoes/{id}` | Retorna uma simulação com a memória de cálculo | 200 |
| `DELETE /api/simulacoes/{id}` | Remove uma simulação | 200 |

### GET /health

```bash
curl http://localhost:3000/health
```

```json
{ "status": "ok", "banco": "ok", "horario": "2026-12-04T19:50:05.603Z" }
```

### GET /api/profissoes

```bash
curl http://localhost:3000/api/profissoes
```

```json
[
  { "id": 1, "codigo": "psicologo", "nome": "Psicólogo(a)", "usaFatorR": false },
  { "id": 2, "codigo": "arquiteto", "nome": "Arquiteto(a)", "usaFatorR": false },
  { "id": 3, "codigo": "advogado", "nome": "Advogado(a)", "usaFatorR": false },
  { "id": 4, "codigo": "medico", "nome": "Médico(a)", "usaFatorR": true },
  { "id": 5, "codigo": "dentista", "nome": "Dentista", "usaFatorR": true }
]
```

### GET /api/parametros

```bash
curl "http://localhost:3000/api/parametros?ano=2026"
```

Resposta (trecho; `geral` tem 1 item, `pf` 4 e `pj` 14):

```json
{
  "ano": 2026,
  "geral": [
    { "codigo": "renda_maxima", "descricao": "Renda mensal máxima aceita pela calculadora (R$)", "valor": 15000,
      "faixaMin": null, "faixaMax": null, "aliquota": null, "deducao": null, "texto": null, "profissao": null }
  ],
  "pf": [
    { "codigo": "inss_aliquota_pf", "descricao": "INSS do contribuinte individual sobre a receita bruta (simplificação das diretivas)", "valor": 0.2,
      "faixaMin": null, "faixaMax": null, "aliquota": null, "deducao": null, "texto": null, "profissao": null },
    { "codigo": "irpf_faixa_1", "descricao": "Tabela simplificada do IRPF de 2026, faixa 1", "valor": null,
      "faixaMin": 0, "faixaMax": 5000, "aliquota": 0, "deducao": 0, "texto": null, "profissao": null }
  ],
  "pj": [
    { "codigo": "simples_psicologo", "descricao": "Simples Nacional, Anexo III (Psicólogo(a))", "valor": null,
      "faixaMin": null, "faixaMax": null, "aliquota": 0.06, "deducao": null, "texto": "III", "profissao": "psicologo" }
  ]
}
```

Um ano sem parâmetros cadastrados devolve 404; um ano inválido, 400.

### POST /api/simulacoes

Corpo da requisição:

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `profissao` | texto | Sim | Código da profissão (`psicologo`, `arquiteto`, `advogado`, `medico`, `dentista`) ou o `id` |
| `rendaMensal` | número | Sim | Maior que 0 e até R$ 15.000,00 |
| `custosMensais` | número | Não | Zero ou mais (padrão 0) |
| `folhaPagamento` | número | Só com Fator R | Folha/pró-labore mensal, de 0 até a renda (médico e dentista) |

A API também aceita os nomes alternativos `renda`, `custos`, `proLabore`/`folha` e `profissaoId`.

```bash
curl -X POST http://localhost:3000/api/simulacoes \
  -H "Content-Type: application/json" \
  -d '{"profissao":"psicologo","rendaMensal":10000,"custosMensais":800}'
```

Resposta `201 Created`:

```json
{
  "id": 1,
  "ano": 2026,
  "profissao": { "id": 1, "codigo": "psicologo", "nome": "Psicólogo(a)", "usaFatorR": false },
  "rendaMensal": 10000,
  "custosMensais": 800,
  "folhaPagamento": null,
  "fatorR": null,
  "anexo": null,
  "impostoPF": 3080,
  "impostoPJ": 600,
  "rendaLiquidaPF": 6120,
  "rendaLiquidaPJ": 8600,
  "melhorOpcao": "PJ",
  "diferencaRendaLiquida": 2480,
  "criadaEm": "2026-12-04T19:50:05.603Z",
  "entrada": { "rendaMensal": 10000, "custosMensais": 800, "folhaPagamento": null },
  "pf": {
    "totalImpostos": 3080,
    "rendaLiquida": 6120,
    "aliquotaEfetiva": 0.308,
    "memoria": [
      { "tipo": "apuracao",  "descricao": "Receita bruta (renda mensal)", "base": null, "aliquota": null, "valor": 10000 },
      { "tipo": "tributo",   "descricao": "INSS (contribuinte individual)", "base": 10000, "aliquota": 0.2, "valor": 2000 },
      { "tipo": "apuracao",  "descricao": "Base de cálculo do IRRF (receita - INSS - custos)", "base": null, "aliquota": null, "valor": 7200 },
      { "tipo": "tributo",   "descricao": "IRPF (faixa 15%)", "base": 7200, "aliquota": 0.15, "valor": 1080 },
      { "tipo": "apuracao",  "descricao": "Custos mensais", "base": null, "aliquota": null, "valor": 800 },
      { "tipo": "resultado", "descricao": "Renda líquida como PF (receita - INSS - IR - custos)", "base": null, "aliquota": null, "valor": 6120 }
    ]
  },
  "pj": {
    "totalImpostos": 600,
    "rendaLiquida": 8600,
    "lucroLiquido": 8600,
    "aliquotaEfetiva": 0.06,
    "memoria": [
      { "tipo": "apuracao",  "descricao": "Receita bruta (renda mensal)", "base": null, "aliquota": null, "valor": 10000 },
      { "tipo": "tributo",   "descricao": "Simples Nacional (DAS), Anexo III", "base": 10000, "aliquota": 0.06, "valor": 600 },
      { "tipo": "tributo",   "descricao": "CBS (alíquota de transição de 2026)", "base": 10000, "aliquota": 0.009, "valor": 90, "informativo": true },
      { "tipo": "tributo",   "descricao": "IBS (alíquota de transição de 2026)", "base": 10000, "aliquota": 0.001, "valor": 10, "informativo": true },
      { "tipo": "apuracao",  "descricao": "Lucro bruto (receita - impostos sobre a receita)", "base": null, "aliquota": null, "valor": 9400 },
      { "tipo": "apuracao",  "descricao": "Custos mensais", "base": null, "aliquota": null, "valor": 800 },
      { "tipo": "apuracao",  "descricao": "Lucro líquido (lucro bruto - custos)", "base": null, "aliquota": null, "valor": 8600 },
      { "tipo": "tributo",   "descricao": "Imposto sobre distribuição de lucros (excedente do limite)", "base": 0, "aliquota": 0.1, "valor": 0 },
      { "tipo": "resultado", "descricao": "Renda líquida como PJ (lucro líquido - imposto sobre lucros)", "base": null, "aliquota": null, "valor": 8600 }
    ]
  }
}
```

Os itens da memória têm `tipo` `tributo` (com base e alíquota), `apuracao` (etapa intermediária) ou `resultado`.

Exemplo com Fator R (médico, renda R$ 10.000 e folha de pagamento R$ 2.800, ou seja, Fator R de 28%):

```bash
curl -X POST http://localhost:3000/api/simulacoes \
  -H "Content-Type: application/json" \
  -d '{"profissao":"medico","rendaMensal":10000,"custosMensais":0,"folhaPagamento":2800}'
```

A resposta vem no mesmo formato, com `"folhaPagamento": 2800`, `"fatorR": 0.28`, `"anexo": "III"`, `impostoPF` 4200, `impostoPJ` 600, `rendaLiquidaPF` 5800, `rendaLiquidaPJ` 9400 e `diferencaRendaLiquida` 3600. Com folha de R$ 2.799 o Fator R fica abaixo de 28%, o anexo passa a ser `"V"` e o DAS usa 15,5%.

### GET /api/simulacoes

```bash
curl http://localhost:3000/api/simulacoes
```

Devolve a lista de resumos (sem a memória de cálculo), da mais recente para a mais antiga:

```json
[
  {
    "id": 2,
    "ano": 2026,
    "profissao": { "id": 4, "codigo": "medico", "nome": "Médico(a)", "usaFatorR": true },
    "rendaMensal": 10000,
    "custosMensais": 0,
    "folhaPagamento": 2800,
    "fatorR": 0.28,
    "anexo": "III",
    "impostoPF": 4200,
    "impostoPJ": 600,
    "rendaLiquidaPF": 5800,
    "rendaLiquidaPJ": 9400,
    "melhorOpcao": "PJ",
    "diferencaRendaLiquida": 3600,
    "criadaEm": "2026-12-04T19:50:05.623Z"
  }
]
```

### GET /api/simulacoes/{id}

```bash
curl http://localhost:3000/api/simulacoes/1
```

Devolve a simulação completa, no mesmo formato do `POST` (com `entrada`, `pf` e `pj` e as memórias de cálculo). Retorna 404 se o `id` não existir e 400 se não for um inteiro positivo.

### DELETE /api/simulacoes/{id}

```bash
curl -X DELETE http://localhost:3000/api/simulacoes/1
```

```json
{ "mensagem": "Simulação 1 removida com sucesso.", "id": 1 }
```

## Validação e erros

Toda resposta de erro tem o mesmo formato (`status`, `erro`, `mensagem` e, quando há várias falhas, `detalhes`):

```json
{
  "status": 400,
  "erro": "Requisição inválida",
  "mensagem": "A renda mensal deve ser maior que zero.",
  "detalhes": [
    "A renda mensal deve ser maior que zero.",
    "A folha de pagamento/pró-labore é obrigatória para a profissão \"Médico(a)\" (Fator R)."
  ]
}
```

| Status | Quando | Exemplo de mensagem |
|---|---|---|
| 400 | Renda ≤ 0 ou acima de R$ 15.000,00; custos negativos; profissão inexistente ou ausente; folha ausente (ou maior que a renda) quando há Fator R; `ano` ou `id` inválidos; JSON malformado | `A renda mensal não pode ultrapassar R$ 15.000,00.` |
| 404 | Recurso ou rota inexistente; ano sem parâmetros | `Simulação 999999 não encontrada.` |
| 500 | Erro não previsto, tratado por um middleware único | `Ocorreu um erro inesperado. Tente novamente mais tarde.` |

```json
{ "status": 404, "erro": "Recurso não encontrado", "mensagem": "Simulação 999999 não encontrada." }
```

## Outros endpoints

Mantidos da versão anterior; não fazem parte do contrato obrigatório.

| Rota | Descrição |
|---|---|
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | Cadastro, login (devolve um token JWT) e dados do usuário. Opcionais: nenhuma rota de `/api` exige login |
| `POST /send-email` | Mensagem ao NAF (`nome`, `email`, `mensagem`); limite de 10 requisições a cada 10 minutos por IP |
| `POST /send-email/resultado` | Envia por e-mail o resultado de uma simulação (`email`, `simulacaoId`); mesmo limite |

Sem `SMTP_HOST`, os e-mails não saem: a resposta traz `"simulado": true` e o conteúdo fica no log do servidor (`docker compose logs backend`).

## Qualidade

* O CI (`.github/workflows/ci.yml`) verifica a sintaxe dos arquivos da API, gera o cliente do Prisma e roda lint e build do front-end a cada push e pull request.
* Para conferir o cálculo manualmente, use os exemplos acima: os valores de cada etapa aparecem na memória de cálculo da resposta.
