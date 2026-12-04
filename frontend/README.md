# Calculadora Tributária NAF - Front-end

Aplicação de página única (SPA) em React da Calculadora Tributária do NAF (Unichristus). Ela **não calcula nada**: envia os dados informados pelo usuário à API e exibe o resultado recebido (totais de impostos, renda líquida, regime mais vantajoso e a memória de cálculo). As profissões e os parâmetros tributários exibidos também vêm da API.

## Tecnologias

* React 19 (componentes funcionais e hooks) e Vite
* React Router DOM 7: rotas, layout compartilhado e redirecionamentos
* **Context API** para o estado compartilhado e as chamadas à API
* axios, Tailwind CSS 4, Recharts (gráfico) e html2pdf.js (relatório em PDF)

## Como executar

Pela raiz do repositório, com o Docker (`docker compose up --build`), o front-end sobe em http://localhost:5173 junto com a API e o banco. Para executar **somente o front-end**, com a API já em execução:

```bash
cd frontend
npm install
npm run dev
```

O servidor de desenvolvimento usa a porta 5173 (ou a definida em `FRONTEND_PORT`). Por padrão, o front-end consulta a API em `http://localhost:3000`. Para outro endereço, crie o arquivo `.env` a partir do modelo:

```bash
cp .env.example .env     # e ajuste VITE_API_URL
```

| Script | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build de produção (porta 4173) |
| `npm run lint` | ESLint (também executado no CI) |

## Rotas

| Rota | Tela |
|---|---|
| `/` | Formulário: profissão (lista vinda da API), renda, custos e, para médico e dentista, o pró-labore/folha do Fator R |
| `/comparativo` | Resultado: frase "Pessoa Física/Jurídica é mais vantajosa", totais de impostos, rendas líquidas, gráfico, memória de cálculo, PDF, e-mail e vídeo. Sem dados, redireciona para `/` |
| `/historico` | Simulações gravadas: reabrir, excluir, comparar até 3 lado a lado e exportar em CSV |
| `/faq`, `/sobre` | Dúvidas frequentes; explicação dos cálculos (com as faixas e alíquotas lidas de `/api/parametros`) e contato com o NAF |
| `/inicio`, `/login`, `/cadastro`, `/recuperar-senha` | Páginas de apresentação e acesso (opcionais: nenhuma rota exige login) |
| `*` | Página 404 personalizada |

O menu aparece em todas as páginas. Depois de calcular, o resultado é restaurado após um F5 consultando a simulação pelo `id` guardado na sessão.

## Estado e comunicação com a API (Context API)

O `SimulacaoProvider` (`src/context/`) envolve a aplicação e concentra todas as chamadas à API, sem repasse de propriedades entre componentes:

* **Recursos:** `profissoes`, `parametros`, `simulacao` (a atual), `historico` e `comparacao` (seleção de até 3). Cada um tem `dados`, `status` (`ocioso`, `carregando`, `sucesso` ou `erro`) e `erro`.
* **Ações:** `simular`, `abrirSimulacao`, `limparSimulacao`, `carregarHistorico`, `excluirSimulacao`, `alternarComparacao` e `limparComparacao`.
* O hook `useSimulacao()` dá acesso ao contexto; as telas refletem os estados de carregamento ("Calculando...", "Carregando o histórico...") e exibem as mensagens de erro da API com `role="alert"`.

## Estrutura (`src/`)

```
src/
├── App.jsx                 # rotas
├── context/                # SimulacaoContext, SimulacaoProvider, useSimulacao
├── Pages/                  # Formulario, Comparativo, Historico, Faq, Sobre, NotFound, Landing, Login, Cadastro, RecuperarSenha
├── components/             # Layout, Navbar, Footer, ThemeToggle, GraficoComparativo, MemoriaCalculo,
│                           # ComparacaoSimulacoes, ParametrosCalculo
├── services/api.js         # cliente axios e mensagens de erro
├── utils/                  # formatar.js (moeda, percentuais) e csv.js
└── index.css               # Tailwind e as cores do tema escuro
```

## Acessibilidade e responsividade

* Utilizável a partir de **320 px** sem rolagem horizontal; tabelas largas rolam dentro do próprio contêiner.
* Todo campo tem rótulo associado; erros e avisos usam `role="alert"` ou `role="status"`; link "Ir para o conteúdo principal"; foco visível em todos os elementos; contraste AA nos dois temas.
* Na exclusão do histórico, o foco é conduzido (confirmação, cancelamento com `Esc` e aviso ao concluir).
* Lighthouse no build de produção (04/12/2026): Desempenho, Acessibilidade e Boas práticas em **100** em todas as rotas, nos temas claro e escuro.

## Tema claro/escuro

O botão no menu alterna a classe `dark` do `<html>` e salva a escolha em `localStorage`; na primeira visita vale a preferência do sistema. O bloco do relatório (`#resultado-comparativo`) fica sempre claro, para o PDF não mudar.

## Relatório em PDF

O `html2pdf.js` captura o bloco `#resultado-comparativo`: cabeçalho NAF/Unichristus com data e hora, regime mais vantajoso, gráfico de impostos e renda líquida, memória de cálculo e aviso de estimativas. Dentro desse bloco só são usadas cores em hexadecimal, porque o `html2canvas` não lê as cores `oklch` do Tailwind 4.
