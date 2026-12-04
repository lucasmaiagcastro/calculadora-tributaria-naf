const express = require('express');
const profissaoController = require('../controllers/profissaoController');
const parametroController = require('../controllers/parametroController');
const simulacaoController = require('../controllers/simulacaoController');

const router = express.Router();

// GET /api/profissoes
router.get('/profissoes', profissaoController.listar);

// GET /api/parametros?ano=2026
router.get('/parametros', parametroController.consultar);

// POST /api/simulacoes, GET /api/simulacoes, GET e DELETE /api/simulacoes/:id
router.post('/simulacoes', simulacaoController.criar);
router.get('/simulacoes', simulacaoController.listar);
router.get('/simulacoes/:id', simulacaoController.buscar);
router.delete('/simulacoes/:id', simulacaoController.remover);

module.exports = router;
