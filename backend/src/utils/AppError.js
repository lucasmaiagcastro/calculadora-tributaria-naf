// Erro previsto da API: carrega o status HTTP e a mensagem exibida ao cliente.
class AppError extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }

  static requisicaoInvalida(mensagem, detalhes) {
    return new AppError(400, mensagem, detalhes);
  }

  static naoEncontrado(mensagem) {
    return new AppError(404, mensagem);
  }
}

module.exports = AppError;
