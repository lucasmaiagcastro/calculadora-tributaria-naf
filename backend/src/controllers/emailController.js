const prisma = require('../config/prisma');
const { enviarEmail } = require('../config/mailer');

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_NAF = process.env.NAF_EMAIL || 'naf@localhost';

const brl = (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const semQuebras = (texto) => texto.replace(/[\r\n]+/g, ' ').trim();

function descreverMemoria(regime, itens) {
  return itens.map((item) => {
    const aliquota = item.aliquota === null ? '' : ` x ${(item.aliquota * 100).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}%`;
    const informativo = item.informativo ? ' (informativo, não soma no total)' : '';
    return `- ${regime} | ${item.tributo}: base ${brl(item.base)}${aliquota} = ${brl(item.valor)}${informativo}`;
  });
}

const emailController = {
  contato: async (req, res) => {
    try {
      const { nome, email, mensagem } = req.body;

      if (typeof nome !== 'string' || typeof email !== 'string' || typeof mensagem !== 'string'
        || !nome.trim() || !mensagem.trim()) {
        return res.status(400).json({ error: "Nome, e-mail e mensagem são obrigatórios." });
      }
      if (!EMAIL_VALIDO.test(email.trim())) {
        return res.status(400).json({ error: "Informe um e-mail válido." });
      }
      if (nome.length > 100 || mensagem.length > 2000) {
        return res.status(400).json({ error: "Nome ou mensagem acima do tamanho permitido." });
      }

      const resultado = await enviarEmail({
        to: EMAIL_NAF,
        replyTo: email.trim(),
        subject: `Contato pela Calculadora Tributária: ${semQuebras(nome)}`,
        text: `Nome: ${semQuebras(nome)}\nE-mail: ${email.trim()}\n\n${mensagem}`,
      });

      return res.status(200).json({ message: "Mensagem enviada ao NAF.", ...resultado });
    } catch (error) {
      console.error("Erro ao enviar mensagem ao NAF:", error);
      return res.status(500).json({ error: "Não foi possível enviar a mensagem." });
    }
  },

  resultado: async (req, res) => {
    try {
      const { email, simulacaoId } = req.body;
      const id = Number(simulacaoId);

      if (typeof email !== 'string' || !EMAIL_VALIDO.test(email.trim()) || !Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "Informe um e-mail válido e a simulação a enviar." });
      }

      const simulacao = await prisma.simulacao.findUnique({ where: { id }, include: { profissao: true } });
      if (!simulacao) {
        return res.status(404).json({ error: "Simulação não encontrada." });
      }

      const { pf, pj } = simulacao.memoria;
      const linhas = [
        'Resultado da simulação tributária (valores estimativos, base 2026)',
        '',
        `Profissão: ${simulacao.profissao.nome}`,
        `Renda mensal: ${brl(simulacao.rendaMensal)}`,
        `Custos mensais: ${brl(simulacao.custosMensais)}`,
      ];
      if (simulacao.anexo) {
        linhas.push(
          `Pró-labore/folha mensal: ${brl(simulacao.folhaPagamento)}`,
          `Fator R: ${(simulacao.fatorR * 100).toFixed(2).replace('.', ',')}% (Anexo ${simulacao.anexo})`,
        );
      }
      linhas.push(
        '',
        `Imposto como Pessoa Física: ${brl(simulacao.impostoPF)}`,
        `Imposto como Pessoa Jurídica: ${brl(simulacao.impostoPJ)}`,
        `Opção mais vantajosa: ${simulacao.melhorOpcao === 'PJ' ? 'Pessoa Jurídica (PJ)' : 'Pessoa Física (PF)'}`,
        `Economia mensal: ${brl(simulacao.economiaMensal)}`,
        '',
        'Memória de cálculo',
        ...descreverMemoria('PF', pf.memoria),
        ...descreverMemoria('PJ', pj.memoria),
        '',
        'Esta simulação é uma estimativa e não substitui a orientação de um contador.',
        'NAF - Núcleo de Apoio Contábil e Fiscal - Unichristus',
      );

      const resultado = await enviarEmail({
        to: email.trim(),
        subject: 'Resultado da sua simulação tributária - NAF Unichristus',
        text: linhas.join('\n'),
      });

      return res.status(200).json({ message: "Resultado enviado por e-mail.", ...resultado });
    } catch (error) {
      console.error("Erro ao enviar resultado por e-mail:", error);
      return res.status(500).json({ error: "Não foi possível enviar o e-mail." });
    }
  },
};

module.exports = emailController;
