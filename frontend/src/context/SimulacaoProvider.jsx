import { useCallback, useEffect, useMemo, useState } from "react";
import api, { mensagemDeErro } from "../services/api";
import { SimulacaoContext } from "./SimulacaoContext";

// Cada recurso da API tem os estados "ocioso", "carregando", "sucesso" e "erro".
const OCIOSO = { dados: null, status: "ocioso", erro: "" };
const CHAVE_ULTIMA_SIMULACAO = "ultimaSimulacaoId";
const MAXIMO_COMPARACAO = 3;
const RENDA_MAXIMA_PADRAO = 15000;

function lerUltimaSimulacao() {
  try {
    return sessionStorage.getItem(CHAVE_ULTIMA_SIMULACAO);
  } catch {
    return null;
  }
}

function guardarUltimaSimulacao(id) {
  try {
    if (id === null) sessionStorage.removeItem(CHAVE_ULTIMA_SIMULACAO);
    else sessionStorage.setItem(CHAVE_ULTIMA_SIMULACAO, String(id));
  } catch {
    // sem armazenamento disponível, o resultado só dura enquanto a página estiver aberta
  }
}

// Executa uma chamada à API e reflete carregamento, sucesso ou erro no estado indicado.
async function executar(definir, chamada, manterDados = false) {
  definir((atual) => ({ dados: manterDados ? atual.dados : null, status: "carregando", erro: "" }));
  try {
    const dados = await chamada();
    definir({ dados, status: "sucesso", erro: "" });
    return dados;
  } catch (erro) {
    definir((atual) => ({ dados: manterDados ? atual.dados : null, status: "erro", erro: mensagemDeErro(erro) }));
    return null;
  }
}

export function SimulacaoProvider({ children }) {
  const [profissoes, setProfissoes] = useState(OCIOSO);
  const [parametros, setParametros] = useState(OCIOSO);
  const [simulacao, setSimulacao] = useState(() =>
    lerUltimaSimulacao() ? { ...OCIOSO, status: "carregando" } : OCIOSO
  );
  const [historico, setHistorico] = useState(OCIOSO);
  const [comparacao, setComparacao] = useState({ ids: [], detalhes: {}, erro: "" });

  const carregarProfissoes = useCallback(
    () => executar(setProfissoes, async () => (await api.get("/api/profissoes")).data),
    []
  );

  const carregarParametros = useCallback(
    () => executar(setParametros, async () => (await api.get("/api/parametros")).data),
    []
  );

  const simular = useCallback(async (entrada) => {
    const resultado = await executar(setSimulacao, async () => (await api.post("/api/simulacoes", entrada)).data);
    if (resultado) guardarUltimaSimulacao(resultado.id);
    return Boolean(resultado);
  }, []);

  const abrirSimulacao = useCallback(async (id) => {
    const resultado = await executar(setSimulacao, async () => (await api.get(`/api/simulacoes/${id}`)).data);
    if (resultado) guardarUltimaSimulacao(resultado.id);
    return Boolean(resultado);
  }, []);

  const limparSimulacao = useCallback(() => {
    guardarUltimaSimulacao(null);
    setSimulacao(OCIOSO);
  }, []);

  const carregarHistorico = useCallback(
    () => executar(setHistorico, async () => (await api.get("/api/simulacoes")).data, true),
    []
  );

  // Devolve uma mensagem de erro, ou texto vazio quando a simulação foi removida.
  const excluirSimulacao = useCallback(async (id) => {
    try {
      await api.delete(`/api/simulacoes/${id}`);
    } catch (erro) {
      return mensagemDeErro(erro);
    }

    setHistorico((atual) => ({ ...atual, dados: (atual.dados ?? []).filter((item) => item.id !== id) }));
    setComparacao((atual) => {
      const detalhes = { ...atual.detalhes };
      delete detalhes[id];
      return { ids: atual.ids.filter((outro) => outro !== id), detalhes, erro: "" };
    });
    setSimulacao((atual) => {
      if (atual.dados?.id !== id) return atual;
      guardarUltimaSimulacao(null);
      return OCIOSO;
    });
    return "";
  }, []);

  // Marca ou desmarca uma simulação para a comparação lado a lado (até três).
  const alternarComparacao = useCallback(
    async (id) => {
      if (comparacao.ids.includes(id)) {
        setComparacao((atual) => ({ ...atual, ids: atual.ids.filter((outro) => outro !== id), erro: "" }));
        return;
      }
      if (comparacao.ids.length >= MAXIMO_COMPARACAO) {
        setComparacao((atual) => ({ ...atual, erro: `Selecione no máximo ${MAXIMO_COMPARACAO} simulações para comparar.` }));
        return;
      }

      const precisaBuscar = !comparacao.detalhes[id];
      setComparacao((atual) => ({
        ids: [...atual.ids, id],
        detalhes: precisaBuscar ? { ...atual.detalhes, [id]: { status: "carregando" } } : atual.detalhes,
        erro: "",
      }));
      if (!precisaBuscar) return;

      try {
        const { data } = await api.get(`/api/simulacoes/${id}`);
        setComparacao((atual) => ({ ...atual, detalhes: { ...atual.detalhes, [id]: { status: "sucesso", dados: data } } }));
      } catch (erro) {
        setComparacao((atual) => ({
          ...atual,
          detalhes: { ...atual.detalhes, [id]: { status: "erro", erro: mensagemDeErro(erro) } },
        }));
      }
    },
    [comparacao]
  );

  const limparComparacao = useCallback(() => setComparacao({ ids: [], detalhes: {}, erro: "" }), []);

  useEffect(() => {
    carregarProfissoes();
    carregarParametros();

    const ultima = lerUltimaSimulacao();
    if (ultima) {
      executar(setSimulacao, async () => (await api.get(`/api/simulacoes/${ultima}`)).data).then((resultado) => {
        if (!resultado) guardarUltimaSimulacao(null);
      });
    }
  }, [carregarProfissoes, carregarParametros]);

  const rendaMaxima = parametros.dados?.geral.find((p) => p.codigo === "renda_maxima")?.valor ?? RENDA_MAXIMA_PADRAO;

  const valor = useMemo(
    () => ({
      profissoes,
      parametros,
      simulacao,
      historico,
      comparacao,
      rendaMaxima,
      carregarProfissoes,
      carregarParametros,
      simular,
      abrirSimulacao,
      limparSimulacao,
      carregarHistorico,
      excluirSimulacao,
      alternarComparacao,
      limparComparacao,
    }),
    [
      profissoes, parametros, simulacao, historico, comparacao, rendaMaxima,
      carregarProfissoes, carregarParametros, simular, abrirSimulacao, limparSimulacao,
      carregarHistorico, excluirSimulacao, alternarComparacao, limparComparacao,
    ]
  );

  return <SimulacaoContext.Provider value={valor}>{children}</SimulacaoContext.Provider>;
}
