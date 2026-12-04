import { brl, percentual } from "../utils/formatar";

const dataHora = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const LINHAS = [
  { rotulo: "Data e hora", valor: (s) => dataHora(s.criadaEm) },
  { rotulo: "Profissão", valor: (s) => s.profissao.nome },
  { rotulo: "Renda mensal", valor: (s) => brl(s.rendaMensal) },
  { rotulo: "Custos mensais", valor: (s) => brl(s.custosMensais) },
  { rotulo: "Pró-labore/folha", valor: (s) => (s.folhaPagamento === null ? "—" : brl(s.folhaPagamento)) },
  { rotulo: "Fator R e anexo", valor: (s) => (s.anexo ? `${percentual(s.fatorR)} · Anexo ${s.anexo}` : "—") },
  { rotulo: "Total de impostos como PF", valor: (s) => brl(s.impostoPF) },
  { rotulo: "Total de impostos como PJ", valor: (s) => brl(s.impostoPJ) },
  { rotulo: "Renda líquida como PF", valor: (s) => brl(s.rendaLiquidaPF) },
  { rotulo: "Renda líquida como PJ", valor: (s) => brl(s.rendaLiquidaPJ) },
  { rotulo: "Regime mais vantajoso", valor: (s) => (s.melhorOpcao === "PJ" ? "Pessoa Jurídica (PJ)" : "Pessoa Física (PF)") },
  { rotulo: "Diferença de renda líquida", valor: (s) => brl(s.diferencaRendaLiquida) },
];

// Maior renda líquida entre os dois regimes de cada simulação (a do regime mais vantajoso).
const melhorRendaLiquida = (s) => Math.max(s.rendaLiquidaPF, s.rendaLiquidaPJ);

export default function ComparacaoSimulacoes({ selecionadas, detalhes, onLimpar }) {
  const prontas = selecionadas.map((id) => detalhes[id]?.dados).filter(Boolean);
  const maior = prontas.length > 1 ? Math.max(...prontas.map(melhorRendaLiquida)) : null;

  return (
    <section aria-labelledby="titulo-comparacao" className="mt-8 border-t border-gray-200 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 id="titulo-comparacao" className="text-xl font-bold text-naf-blue">Comparação lado a lado</h2>
        <button type="button" onClick={onLimpar} className="text-sm font-bold underline text-gray-700 hover:text-naf-blue cursor-pointer">
          Limpar seleção
        </button>
      </div>

      {selecionadas.length < 2 && (
        <p role="status" className="text-sm text-gray-700 mb-4">Selecione ao menos duas simulações para compará-las.</p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-inner">
        <table className="min-w-full text-sm text-gray-700">
          <caption className="sr-only">Comparação das simulações selecionadas</caption>
          <thead className="bg-[#132436] text-white text-xs uppercase tracking-wider">
            <tr>
              <th scope="col" className="py-3 px-4 text-left">Item</th>
              {selecionadas.map((id) => (
                <th key={id} scope="col" className="py-3 px-4 text-left">Simulação #{id}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {LINHAS.map((linha) => (
              <tr key={linha.rotulo}>
                <th scope="row" className="py-3 px-4 text-left font-semibold text-naf-blue whitespace-nowrap">{linha.rotulo}</th>
                {selecionadas.map((id) => {
                  const detalhe = detalhes[id];
                  if (!detalhe || detalhe.status === "carregando") {
                    return <td key={id} className="py-3 px-4 text-gray-600">Carregando...</td>;
                  }
                  if (detalhe.status === "erro") {
                    return <td key={id} className="py-3 px-4 text-naf-red">Indisponível</td>;
                  }
                  return <td key={id} className="py-3 px-4">{linha.valor(detalhe.dados)}</td>;
                })}
              </tr>
            ))}
            <tr className="bg-gray-50">
              <th scope="row" className="py-3 px-4 text-left font-semibold text-naf-blue whitespace-nowrap">Maior renda líquida</th>
              {selecionadas.map((id) => {
                const simulacao = detalhes[id]?.dados;
                if (!simulacao) return <td key={id} className="py-3 px-4">—</td>;
                const valor = melhorRendaLiquida(simulacao);
                return (
                  <td key={id} className="py-3 px-4 font-bold">
                    {brl(valor)}
                    {maior !== null && valor === maior && <span className="ml-2 text-xs text-green-700 uppercase">maior</span>}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
