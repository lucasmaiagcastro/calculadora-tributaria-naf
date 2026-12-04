const prisma = require('../config/prisma');
const { ANO_PADRAO } = require('../config/constantes');
const AppError = require('../utils/AppError');
const parametroService = require('./parametroService');
const { calcularComparativo } = require('./calculoService');
const { validarSimulacao, validarId } = require('../validators/simulacaoValidator');

const INCLUIR_PROFISSAO = { profissao: { select: { id: true, codigo: true, nome: true, usaFatorR: true } } };

function resumo(simulacao) {
  return {
    id: simulacao.id,
    ano: simulacao.ano,
    profissao: simulacao.profissao,
    rendaMensal: simulacao.rendaMensal,
    custosMensais: simulacao.custosMensais,
    folhaPagamento: simulacao.folhaPagamento,
    fatorR: simulacao.fatorR,
    anexo: simulacao.anexo,
    impostoPF: simulacao.impostoPF,
    impostoPJ: simulacao.impostoPJ,
    rendaLiquidaPF: simulacao.rendaLiquidaPF,
    rendaLiquidaPJ: simulacao.rendaLiquidaPJ,
    melhorOpcao: simulacao.melhorOpcao,
    diferencaRendaLiquida: simulacao.economiaMensal,
    criadaEm: simulacao.createdAt,
  };
}

// Comparativo completo: o resultado calculado fica guardado na própria simulação (campo memoria).
function detalhe(simulacao) {
  return { ...resumo(simulacao), ...simulacao.memoria };
}

const simulacaoService = {
  async criar(corpo) {
    const profissoes = await parametroService.listarProfissoes();
    const parametros = await parametroService.buscarDoAno(ANO_PADRAO);
    if (parametros.length === 0) {
      throw AppError.naoEncontrado(`Não há parâmetros tributários cadastrados para o ano ${ANO_PADRAO}.`);
    }

    const rendaMaxima = parametros.find((p) => p.codigo === 'renda_maxima').valor;
    const entrada = validarSimulacao(corpo, profissoes, rendaMaxima);
    const { profissao, rendaMensal, custosMensais, folhaPagamento } = entrada;

    const resultado = calcularComparativo({ profissao, parametros, rendaMensal, custosMensais, folhaPagamento });

    const gravada = await prisma.simulacao.create({
      data: {
        profissaoId: profissao.id,
        ano: ANO_PADRAO,
        rendaMensal,
        custosMensais,
        folhaPagamento: resultado.entrada.folhaPagamento,
        fatorR: resultado.fatorR,
        anexo: resultado.anexo,
        impostoPF: resultado.pf.totalImpostos,
        impostoPJ: resultado.pj.totalImpostos,
        rendaLiquidaPF: resultado.pf.rendaLiquida,
        rendaLiquidaPJ: resultado.pj.rendaLiquida,
        melhorOpcao: resultado.melhorOpcao,
        economiaMensal: resultado.diferencaRendaLiquida,
        memoria: { entrada: resultado.entrada, pf: resultado.pf, pj: resultado.pj },
      },
      include: INCLUIR_PROFISSAO,
    });

    return detalhe(gravada);
  },

  async listar() {
    const simulacoes = await prisma.simulacao.findMany({
      orderBy: { createdAt: 'desc' },
      include: INCLUIR_PROFISSAO,
    });
    return simulacoes.map(resumo);
  },

  async buscar(idInformado) {
    const id = validarId(idInformado);
    const simulacao = await prisma.simulacao.findUnique({ where: { id }, include: INCLUIR_PROFISSAO });
    if (!simulacao) throw AppError.naoEncontrado(`Simulação ${id} não encontrada.`);
    return detalhe(simulacao);
  },

  async remover(idInformado) {
    const id = validarId(idInformado);
    const existente = await prisma.simulacao.findUnique({ where: { id }, select: { id: true } });
    if (!existente) throw AppError.naoEncontrado(`Simulação ${id} não encontrada.`);
    await prisma.simulacao.delete({ where: { id } });
    return { mensagem: `Simulação ${id} removida com sucesso.`, id };
  },
};

module.exports = simulacaoService;
