const simulacaoService = require('../services/simulacaoService');

const simulacaoController = {
  criar: async (req, res, next) => {
    try {
      res.status(201).json(await simulacaoService.criar(req.body));
    } catch (erro) {
      next(erro);
    }
  },

  listar: async (req, res, next) => {
    try {
      res.status(200).json(await simulacaoService.listar());
    } catch (erro) {
      next(erro);
    }
  },

  buscar: async (req, res, next) => {
    try {
      res.status(200).json(await simulacaoService.buscar(req.params.id));
    } catch (erro) {
      next(erro);
    }
  },

  remover: async (req, res, next) => {
    try {
      res.status(200).json(await simulacaoService.remover(req.params.id));
    } catch (erro) {
      next(erro);
    }
  },
};

module.exports = simulacaoController;
