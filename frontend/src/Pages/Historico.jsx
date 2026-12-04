import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSimulacao } from "../context/useSimulacao";
import ComparacaoSimulacoes from "../components/ComparacaoSimulacoes";
import { brl, percentual } from "../utils/formatar";
import { baixarCsv, numeroCsv } from "../utils/csv";

const dataHora = (iso) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const MAXIMO_COMPARACAO = 3;

export default function Historico() {
  const {
    historico, comparacao, carregarHistorico, abrirSimulacao, excluirSimulacao, alternarComparacao, limparComparacao,
  } = useSimulacao();

  const [isVisible, setIsVisible] = useState(false);
  const [confirmando, setConfirmando] = useState(null);
  const [aviso, setAviso] = useState({ tipo: "", texto: "" });
  const focoPendente = useRef(null);
  const navigate = useNavigate();

  const simulacoes = historico.dados ?? [];

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    carregarHistorico();
  }, [carregarHistorico]);

  // O botão que tinha o foco deixa de existir ao confirmar ou cancelar. O foco vai para um elemento que continua na tela,
  // e só é aplicado depois que o React atualizou a página (efeito abaixo).
  useEffect(() => {
    if (!focoPendente.current) return;
    document.querySelector(focoPendente.current)?.focus();
    focoPendente.current = null;
  });

  const cancelarExclusao = (id) => {
    focoPendente.current = `button[aria-label="Excluir a simulação ${id}"]`;
    setConfirmando(null);
  };

  const reabrir = async (id) => {
    setAviso({ tipo: "", texto: "" });
    const sucesso = await abrirSimulacao(id);
    if (sucesso) navigate("/comparativo");
    else setAviso({ tipo: "erro", texto: "Não foi possível reabrir a simulação. Tente novamente." });
  };

  const excluir = async (id) => {
    const erro = await excluirSimulacao(id);
    focoPendente.current = "#aviso-historico";
    setConfirmando(null);
    setAviso(erro ? { tipo: "erro", texto: erro } : { tipo: "sucesso", texto: `Simulação #${id} excluída.` });
  };

  const exportarCsv = () => {
    const cabecalho = [
      "Data", "Profissão", "Renda (R$)", "Custos (R$)", "Pró-labore/folha (R$)", "Fator R (%)", "Anexo",
      "Impostos PF (R$)", "Impostos PJ (R$)", "Renda líquida PF (R$)", "Renda líquida PJ (R$)", "Mais vantajosa", "Diferença de renda líquida (R$)",
    ];
    const linhas = simulacoes.map((s) => [
      new Date(s.criadaEm).toLocaleString("pt-BR"),
      s.profissao.nome,
      numeroCsv(s.rendaMensal),
      numeroCsv(s.custosMensais),
      numeroCsv(s.folhaPagamento),
      s.fatorR === null ? "" : numeroCsv(s.fatorR * 100),
      s.anexo,
      numeroCsv(s.impostoPF),
      numeroCsv(s.impostoPJ),
      numeroCsv(s.rendaLiquidaPF),
      numeroCsv(s.rendaLiquidaPJ),
      s.melhorOpcao,
      numeroCsv(s.diferencaRendaLiquida),
    ]);
    baixarCsv("historico-simulacoes.csv", cabecalho, linhas);
  };

  const carregandoPrimeiraVez = historico.status === "carregando" && historico.dados === null;
  const falhou = historico.status === "erro" && historico.dados === null;

  return (
    <div className="flex flex-col flex-grow bg-[#EFEFEF]">
      <main className="flex-grow flex flex-col items-center py-10 px-4">
        <div className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-[#132436] mb-2">Suas Simulações Salvas</h1>
          <p className="text-[#374151] font-medium max-w-xl mx-auto">
            Reabra, exclua ou compare até três simulações lado a lado. A diferença é a de renda líquida entre PF e PJ.
          </p>
        </div>

        <div className={`w-full max-w-6xl min-h-[70vh] bg-white rounded-3xl shadow-xl border border-gray-200 p-6 md:p-8 transition-all duration-[700ms] ease-out delay-[400ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          {carregandoPrimeiraVez ? (
            <div role="status" className="text-center py-10 text-gray-700 font-medium animate-pulse">
              Carregando o histórico...
            </div>
          ) : falhou ? (
            <div role="alert" className="text-center py-10 text-naf-red font-semibold">
              <p>{historico.erro}</p>
              <button type="button" onClick={carregarHistorico} className="mt-3 underline font-bold cursor-pointer">Tentar novamente</button>
            </div>
          ) : simulacoes.length === 0 ? (
            <div className="text-center py-12">
              {aviso.texto && <p role={aviso.tipo === "erro" ? "alert" : "status"} className="mb-4 text-sm font-bold text-green-700">{aviso.texto}</p>}
              <svg aria-hidden="true" className="w-16 h-16 text-naf-gray/40 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-gray-700 font-medium text-lg">Você ainda não realizou nenhuma simulação.</p>
              <button onClick={() => navigate("/")} className="mt-4 px-6 py-2.5 bg-naf-red text-white font-bold rounded-xl hover:bg-[#a62b18] transition shadow-md cursor-pointer">
                Fazer Primeiro Cálculo
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-sm text-gray-700" aria-live="polite">
                  {comparacao.ids.length} de {MAXIMO_COMPARACAO} simulações selecionadas para comparar
                </p>
                <button
                  type="button"
                  onClick={exportarCsv}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#132436] text-white text-sm font-bold rounded-xl hover:bg-[#0c1825] transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" /></svg>
                  Exportar CSV
                </button>
              </div>

              {comparacao.erro && <p role="alert" className="mb-3 text-sm font-bold text-naf-red">{comparacao.erro}</p>}
              {aviso.texto && (
                <p id="aviso-historico" tabIndex={-1} role={aviso.tipo === "erro" ? "alert" : "status"} className={`mb-3 text-sm font-bold outline-none ${aviso.tipo === "erro" ? "text-naf-red" : "text-green-700"}`}>{aviso.texto}</p>
              )}

              <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-inner">
                <table className="min-w-full text-sm text-gray-700">
                  <caption className="sr-only">Histórico de simulações tributárias salvas</caption>
                  <thead className="bg-[#132436] text-white text-xs uppercase tracking-wider">
                    <tr>
                      <th scope="col" className="py-4 px-3 text-center">Comparar</th>
                      <th scope="col" className="py-4 px-3 text-left">Data</th>
                      <th scope="col" className="py-4 px-3 text-left">Profissão</th>
                      <th scope="col" className="py-4 px-3 text-left">Renda</th>
                      <th scope="col" className="py-4 px-3 text-left">Custos</th>
                      <th scope="col" className="py-4 px-3 text-left">Impostos PF</th>
                      <th scope="col" className="py-4 px-3 text-left">Impostos PJ</th>
                      <th scope="col" className="py-4 px-3 text-left">Renda líquida PF</th>
                      <th scope="col" className="py-4 px-3 text-left">Renda líquida PJ</th>
                      <th scope="col" className="py-4 px-3 text-left">Fator R</th>
                      <th scope="col" className="py-4 px-3 text-center">Mais vantajosa</th>
                      <th scope="col" className="py-4 px-3 text-right">Diferença</th>
                      <th scope="col" className="py-4 px-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {simulacoes.map((item) => {
                      const marcada = comparacao.ids.includes(item.id);
                      return (
                        <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="py-4 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={marcada}
                              onChange={() => alternarComparacao(item.id)}
                              aria-label={`Comparar a simulação ${item.id}, ${item.profissao.nome}, ${dataHora(item.criadaEm)}`}
                              className="w-5 h-5 cursor-pointer accent-[#132436]"
                            />
                          </td>
                          <td className="py-4 px-3 font-medium text-gray-600 whitespace-nowrap">{dataHora(item.criadaEm)}</td>
                          <td className="py-4 px-3 font-semibold text-naf-blue whitespace-nowrap">{item.profissao.nome}</td>
                          <td className="py-4 px-3 font-medium whitespace-nowrap">{brl(item.rendaMensal)}</td>
                          <td className="py-4 px-3 text-gray-600 whitespace-nowrap">{item.custosMensais ? brl(item.custosMensais) : "—"}</td>
                          <td className="py-4 px-3 text-[#CD371F] font-medium whitespace-nowrap">{brl(item.impostoPF)}</td>
                          <td className="py-4 px-3 text-[#CD371F] font-medium whitespace-nowrap">{brl(item.impostoPJ)}</td>
                          <td className="py-4 px-3 text-green-700 font-medium whitespace-nowrap">{brl(item.rendaLiquidaPF)}</td>
                          <td className="py-4 px-3 text-green-700 font-medium whitespace-nowrap">{brl(item.rendaLiquidaPJ)}</td>
                          <td className="py-4 px-3 text-gray-600 whitespace-nowrap">{item.anexo ? `${percentual(item.fatorR)} · Anexo ${item.anexo}` : "—"}</td>
                          <td className="py-4 px-3 text-center">
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${
                              item.melhorOpcao === "PJ"
                                ? "bg-green-50 text-green-700 border border-green-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}>
                              {item.melhorOpcao}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-right font-bold text-green-700 whitespace-nowrap">{brl(item.diferencaRendaLiquida)}</td>
                          <td className="py-4 px-3">
                            {confirmando === item.id ? (
                              <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={`Confirmar a exclusão da simulação ${item.id}`} onKeyDown={(e) => e.key === "Escape" && cancelarExclusao(item.id)}>
                                <button
                                  type="button"
                                  onClick={() => excluir(item.id)}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-naf-red text-white hover:bg-[#a62b18] cursor-pointer"
                                >
                                  Confirmar exclusão
                                </button>
                                <button
                                  type="button"
                                  autoFocus
                                  onClick={() => cancelarExclusao(item.id)}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg border border-gray-500 text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => reabrir(item.id)}
                                  aria-label={`Reabrir a simulação ${item.id}`}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#132436] text-white hover:bg-[#0c1825] cursor-pointer"
                                >
                                  Reabrir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmando(item.id)}
                                  aria-label={`Excluir a simulação ${item.id}`}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg border border-naf-red text-naf-red hover:bg-red-50 cursor-pointer"
                                >
                                  Excluir
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {comparacao.ids.length > 0 && (
                <ComparacaoSimulacoes selecionadas={comparacao.ids} detalhes={comparacao.detalhes} onLimpar={limparComparacao} />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
