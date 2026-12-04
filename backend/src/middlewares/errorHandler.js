const AppError = require('../utils/AppError');

const TITULOS = {
  400: 'Requisição inválida',
  404: 'Recurso não encontrado',
  500: 'Erro interno do servidor',
};

// Todas as respostas de erro da API seguem este formato: { status, erro, mensagem, detalhes? }.
function montarResposta(status, mensagem, detalhes) {
  const corpo = { status, erro: TITULOS[status] || 'Erro', mensagem };
  if (detalhes && detalhes.length) corpo.detalhes = detalhes;
  return corpo;
}

function rotaNaoEncontrada(req, res, next) {
  next(AppError.naoEncontrado(`Rota ${req.method} ${req.originalUrl} não encontrada.`));
}

// eslint-disable-next-line no-unused-vars
function tratarErros(erro, req, res, next) {
  if (erro instanceof AppError) {
    return res.status(erro.status).json(montarResposta(erro.status, erro.message, erro.detalhes));
  }

  // JSON malformado no corpo da requisição.
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json(montarResposta(400, 'O corpo da requisição não é um JSON válido.'));
  }

  console.error('Erro não previsto:', erro);
  return res.status(500).json(montarResposta(500, 'Ocorreu um erro inesperado. Tente novamente mais tarde.'));
}

module.exports = { rotaNaoEncontrada, tratarErros };
