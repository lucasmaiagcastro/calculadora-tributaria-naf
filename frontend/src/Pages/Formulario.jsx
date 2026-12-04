import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSimulacao } from "../context/useSimulacao";
import { brl } from "../utils/formatar";

export default function Formulario() {
  const { profissoes, simulacao, simular, rendaMaxima, carregarProfissoes } = useSimulacao();

  const [escolhida, setEscolhida] = useState("");
  const [renda, setRenda] = useState("");
  const [custos, setCustos] = useState("");
  const [folha, setFolha] = useState("");
  const [erroRenda, setErroRenda] = useState("");
  const [erroFolha, setErroFolha] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [showTooltipRenda, setShowTooltipRenda] = useState(false);
  const [showTooltipCustos, setShowTooltipCustos] = useState(false);

  const navigate = useNavigate();

  const lista = profissoes.dados ?? [];
  const codigo = escolhida || lista[0]?.codigo || "";
  const usaFatorR = Boolean(lista.find((p) => p.codigo === codigo)?.usaFatorR);
  const calculando = simulacao.status === "carregando";

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleRendaChange = (e) => {
    const valor = parseFloat(e.target.value);
    if (valor > rendaMaxima) {
      setErroRenda(`O valor máximo permitido é ${brl(rendaMaxima)}`);
      setRenda(String(rendaMaxima));
    } else {
      setErroRenda("");
      setRenda(e.target.value);
    }
  };

  const calcularComparativo = async () => {
    const rendaNum = parseFloat(renda);
    const folhaNum = parseFloat(folha);

    let valido = true;
    if (Number.isNaN(rendaNum) || rendaNum <= 0) {
      setErroRenda("Informe a renda mensal, um valor maior que zero.");
      valido = false;
    }
    if (usaFatorR && (Number.isNaN(folhaNum) || folhaNum < 0 || folhaNum > rendaNum)) {
      setErroFolha("Informe o pró-labore/folha mensal, entre R$ 0,00 e o valor da renda.");
      valido = false;
    } else {
      setErroFolha("");
    }
    if (!valido) return;

    const sucesso = await simular({
      profissao: codigo,
      rendaMensal: rendaNum,
      custosMensais: custos === "" ? 0 : parseFloat(custos),
      folhaPagamento: usaFatorR ? folhaNum : undefined,
    });

    if (sucesso) navigate("/comparativo");
  };

  return (
    <div className="flex flex-col flex-grow bg-[#EFEFEF]">
      <main className="flex-grow flex flex-col items-center py-10 px-4">
        <div className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          <h1 className="text-3xl font-bold text-[#132436] mb-2">Descubra onde você paga menos impostos</h1>
          <p className="text-[#374151] font-medium max-w-xl mx-auto">
            Preencha os dados abaixo e o sistema fará um raio-x completo comparando o regime como Autônomo (PF) e como Empresa (PJ).
          </p>
        </div>

        <div
          className={`w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-gray-200 transition-all duration-[700ms] ease-out delay-[400ms] ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="w-full">
              <label htmlFor="profissao" className="block mb-2 text-sm font-medium text-[#132436]">Sua Profissão</label>
              <select
                id="profissao"
                value={codigo}
                onChange={(e) => setEscolhida(e.target.value)}
                disabled={profissoes.status !== "sucesso"}
                aria-busy={profissoes.status === "carregando"}
                className="w-full border border-gray-500 px-4 py-3 rounded-xl focus:ring-2 focus:ring-[#CD371F] outline-none transition cursor-pointer disabled:cursor-wait"
              >
                {profissoes.status === "carregando" && <option value="">Carregando profissões...</option>}
                {profissoes.status === "erro" && <option value="">Profissões indisponíveis</option>}
                {lista.map((profissao) => (
                  <option key={profissao.codigo} value={profissao.codigo}>{profissao.nome}</option>
                ))}
              </select>
              {profissoes.status === "erro" && (
                <p role="alert" className="text-[#CD371F] text-sm mt-1 font-medium">
                  {profissoes.erro}{" "}
                  <button type="button" onClick={carregarProfissoes} className="underline font-bold cursor-pointer">Tentar novamente</button>
                </p>
              )}
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label htmlFor="renda" className="text-sm font-medium text-[#132436]">Renda Mensal (R$)</label>
                <button
                  type="button"
                  aria-label="Ajuda sobre renda mensal"
                  aria-describedby="dica-renda"
                  className="text-gray-600 hover:text-[#132436] cursor-help"
                  onMouseEnter={() => setShowTooltipRenda(true)}
                  onMouseLeave={() => setShowTooltipRenda(false)}
                  onFocus={() => setShowTooltipRenda(true)}
                  onBlur={() => setShowTooltipRenda(false)}
                  onKeyDown={(e) => e.key === "Escape" && setShowTooltipRenda(false)}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                </button>
                <div id="dica-renda" role="tooltip" className={`${showTooltipRenda ? "" : "hidden"} absolute z-10 w-64 max-w-[calc(100vw-3rem)] p-3 text-sm text-white bg-[#132436] rounded-xl shadow-lg top-full left-0 mt-1`}>Sua receita bruta total prevista para o mês.</div>
              </div>
              <input
                id="renda"
                type="number"
                step="0.01"
                min="0"
                value={renda}
                aria-invalid={Boolean(erroRenda)}
                aria-describedby={erroRenda ? "renda-erro" : undefined}
                onChange={handleRendaChange}
                max={rendaMaxima}
                placeholder="Ex: 5000"
                className="w-full border border-gray-500 px-4 py-3 rounded-xl focus:ring-2 focus:ring-[#CD371F] outline-none transition"
              />
              {erroRenda && <p id="renda-erro" role="alert" className="text-[#CD371F] text-sm mt-1 font-medium">{erroRenda}</p>}
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label htmlFor="custos" className="text-sm font-medium text-[#132436]">Custos Dedutíveis (R$)</label>
                <button
                  type="button"
                  aria-label="Ajuda sobre custos dedutíveis"
                  aria-describedby="dica-custos"
                  className="text-gray-600 hover:text-[#132436] cursor-help"
                  onMouseEnter={() => setShowTooltipCustos(true)}
                  onMouseLeave={() => setShowTooltipCustos(false)}
                  onFocus={() => setShowTooltipCustos(true)}
                  onBlur={() => setShowTooltipCustos(false)}
                  onKeyDown={(e) => e.key === "Escape" && setShowTooltipCustos(false)}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                </button>
                <div id="dica-custos" role="tooltip" className={`${showTooltipCustos ? "" : "hidden"} absolute z-10 w-64 max-w-[calc(100vw-3rem)] p-3 text-sm text-white bg-[#132436] rounded-xl shadow-lg top-full left-0 mt-1`}>Despesas do seu negócio (aluguel, internet, etc). Usado apenas para abater a base da PF.</div>
              </div>
              <input
                id="custos"
                type="number"
                step="0.01"
                min="0"
                value={custos}
                onChange={(e) => setCustos(e.target.value)}
                placeholder="Ex: 800"
                className="w-full border border-gray-500 px-4 py-3 rounded-xl focus:ring-2 focus:ring-[#CD371F] outline-none transition"
              />
            </div>

            {usaFatorR && (
              <div className="w-full">
                <label htmlFor="pro-labore" className="block mb-2 text-sm font-medium text-[#132436]">Pró-labore / Folha de Pagamento Mensal (R$)</label>
                <input
                  id="pro-labore"
                  type="number"
                  step="0.01"
                  min="0"
                  value={folha}
                  aria-invalid={Boolean(erroFolha)}
                  aria-describedby={erroFolha ? "folha-erro" : undefined}
                  onChange={(e) => setFolha(e.target.value)}
                  placeholder="Ex: 1500"
                  className="w-full border border-gray-500 px-4 py-3 rounded-xl focus:ring-2 focus:ring-[#CD371F] outline-none transition"
                />
                {erroFolha && <p id="folha-erro" role="alert" className="text-[#CD371F] text-sm mt-1 font-medium">{erroFolha}</p>}
              </div>
            )}
          </div>

          <div className="px-6 md:px-8 pb-8">
            <button
              type="button"
              onClick={calcularComparativo}
              disabled={calculando || profissoes.status !== "sucesso"}
              className="w-full disabled:opacity-70 disabled:cursor-wait bg-[#CD371F] text-white font-bold py-4 rounded-xl hover:bg-[#a62b18] hover:scale-[1.01] transition-all duration-[400ms] ease-out shadow-md text-lg cursor-pointer"
            >
              {calculando ? "Calculando..." : "Analisar Vantagem Tributária"}
            </button>
            {simulacao.status === "erro" && (
              <p role="alert" className="text-[#CD371F] font-medium text-center mt-4">{simulacao.erro}</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
