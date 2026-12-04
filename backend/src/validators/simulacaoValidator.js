const AppError = require('../utils/AppError');

// Aceita nomes alternativos para os campos, para tolerar clientes diferentes do front-end oficial.
const ALIASES = {
  profissao: ['profissao', 'profissaoId', 'codigoProfissao'],
  rendaMensal: ['rendaMensal', 'renda'],
  custosMensais: ['custosMensais', 'custos'],
  folhaPagamento: ['folhaPagamento', 'proLabore', 'folha'],
};

function ler(corpo, campo) {
  const chave = ALIASES[campo].find((nome) => corpo[nome] !== undefined && corpo[nome] !== null && corpo[nome] !== '');
  return chave === undefined ? undefined : corpo[chave];
}

function numero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor.replace(',', '.'));
  return NaN;
}

function localizarProfissao(identificador, profissoes) {
  if (identificador === undefined) return undefined;
  const texto = String(identificador).trim().toLowerCase();
  return profissoes.find((p) => p.codigo === texto || String(p.id) === texto);
}

function validarSimulacao(corpo, profissoes, rendaMaxima) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw AppError.requisicaoInvalida('O corpo da requisição deve ser um objeto JSON.');
  }

  const erros = [];

  const profissao = localizarProfissao(ler(corpo, 'profissao'), profissoes);
  if (!profissao) {
    const validas = profissoes.map((p) => p.codigo).join(', ');
    erros.push(`Profissão inexistente ou não informada. Valores aceitos: ${validas}.`);
  }

  const rendaMensal = numero(ler(corpo, 'rendaMensal'));
  const rendaBruta = ler(corpo, 'rendaMensal');
  if (rendaBruta === undefined || Number.isNaN(rendaMensal)) {
    erros.push('A renda mensal é obrigatória e deve ser um número.');
  } else if (rendaMensal <= 0) {
    erros.push('A renda mensal deve ser maior que zero.');
  } else if (rendaMensal > rendaMaxima) {
    erros.push(`A renda mensal não pode ultrapassar R$ ${rendaMaxima.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}.`);
  }

  const custosBrutos = ler(corpo, 'custosMensais');
  const custosMensais = custosBrutos === undefined ? 0 : numero(custosBrutos);
  if (Number.isNaN(custosMensais)) {
    erros.push('Os custos mensais devem ser um número.');
  } else if (custosMensais < 0) {
    erros.push('Os custos mensais não podem ser negativos.');
  }

  let folhaPagamento = null;
  if (profissao && profissao.usaFatorR) {
    const folhaBruta = ler(corpo, 'folhaPagamento');
    folhaPagamento = numero(folhaBruta);
    if (folhaBruta === undefined || Number.isNaN(folhaPagamento)) {
      erros.push(`A folha de pagamento/pró-labore é obrigatória para a profissão "${profissao.nome}" (Fator R).`);
    } else if (folhaPagamento < 0) {
      erros.push('A folha de pagamento/pró-labore não pode ser negativa.');
    } else if (!Number.isNaN(rendaMensal) && folhaPagamento > rendaMensal) {
      erros.push('A folha de pagamento/pró-labore não pode ser maior que a renda mensal.');
    }
  }

  if (erros.length > 0) {
    throw AppError.requisicaoInvalida(erros[0], erros);
  }

  return { profissao, rendaMensal, custosMensais, folhaPagamento };
}

function validarId(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    throw AppError.requisicaoInvalida('O identificador da simulação deve ser um número inteiro positivo.');
  }
  return id;
}

module.exports = { validarSimulacao, validarId };
