const prisma = require('../config/prisma');
const { ANO_PADRAO } = require('../config/constantes');
const AppError = require('../utils/AppError');

const GRUPOS = ['GERAL', 'PF', 'PJ'];

function formatar(parametro) {
  return {
    codigo: parametro.codigo,
    descricao: parametro.descricao,
    valor: parametro.valor,
    faixaMin: parametro.faixaMin,
    faixaMax: parametro.faixaMax,
    aliquota: parametro.aliquota,
    deducao: parametro.deducao,
    texto: parametro.texto,
    profissao: parametro.profissao ? parametro.profissao.codigo : null,
  };
}

function interpretarAno(valor) {
  if (valor === undefined) return ANO_PADRAO;
  const ano = Number(valor);
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
    throw AppError.requisicaoInvalida('O parâmetro "ano" deve ser um ano válido com quatro dígitos, por exemplo 2026.');
  }
  return ano;
}

const parametroService = {
  async listarProfissoes() {
    const profissoes = await prisma.profissao.findMany({
      where: { ativo: true },
      orderBy: { id: 'asc' },
      select: { id: true, codigo: true, nome: true, usaFatorR: true },
    });
    return profissoes;
  },

  // Lista bruta dos parâmetros do ano, usada também pelo motor de cálculo.
  async buscarDoAno(ano) {
    return prisma.parametroTributario.findMany({
      where: { ano },
      orderBy: [{ grupo: 'asc' }, { ordem: 'asc' }, { id: 'asc' }],
      include: { profissao: { select: { codigo: true } } },
    });
  },

  async consultar(anoInformado) {
    const ano = interpretarAno(anoInformado);
    const parametros = await this.buscarDoAno(ano);

    if (parametros.length === 0) {
      throw AppError.naoEncontrado(`Não há parâmetros tributários cadastrados para o ano ${ano}.`);
    }

    const resposta = { ano };
    for (const grupo of GRUPOS) {
      resposta[grupo.toLowerCase()] = parametros.filter((p) => p.grupo === grupo).map(formatar);
    }
    return resposta;
  },
};

module.exports = parametroService;
