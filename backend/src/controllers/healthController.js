const prisma = require('../config/prisma');

const healthController = {
  verificar: async (req, res) => {
    let banco = 'ok';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (erro) {
      console.error('Falha ao consultar o banco no /health:', erro.message);
      banco = 'indisponivel';
    }

    res.status(200).json({ status: 'ok', banco, horario: new Date().toISOString() });
  },
};

module.exports = healthController;
