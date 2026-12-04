const parametroService = require('../services/parametroService');

const parametroController = {
  consultar: async (req, res, next) => {
    try {
      const parametros = await parametroService.consultar(req.query.ano);
      res.status(200).json(parametros);
    } catch (erro) {
      next(erro);
    }
  },
};

module.exports = parametroController;
