const parametroService = require('../services/parametroService');

const profissaoController = {
  listar: async (req, res, next) => {
    try {
      const profissoes = await parametroService.listarProfissoes();
      res.status(200).json(profissoes);
    } catch (erro) {
      next(erro);
    }
  },
};

module.exports = profissaoController;
