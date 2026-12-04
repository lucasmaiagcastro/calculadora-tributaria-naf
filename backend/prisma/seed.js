const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const ANO = 2026;

const PROFISSOES = [
  { codigo: 'psicologo', nome: 'Psicólogo(a)', usaFatorR: false },
  { codigo: 'arquiteto', nome: 'Arquiteto(a)', usaFatorR: false },
  { codigo: 'advogado', nome: 'Advogado(a)', usaFatorR: false },
  { codigo: 'medico', nome: 'Médico(a)', usaFatorR: true },
  { codigo: 'dentista', nome: 'Dentista', usaFatorR: true },
];

// Alíquotas da 1ª faixa do Simples Nacional (receita de 12 meses até R$ 180.000,00).
const ALIQUOTA_ANEXO = { III: 0.06, IV: 0.045, V: 0.155 };

const FAIXAS_IRPF = [
  { faixaMin: 0, faixaMax: 2428.8, aliquota: 0, deducao: 0 },
  { faixaMin: 2428.8, faixaMax: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { faixaMin: 2826.65, faixaMax: 3751.05, aliquota: 0.15, deducao: 394.16 },
  { faixaMin: 3751.05, faixaMax: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { faixaMin: 4664.68, faixaMax: null, aliquota: 0.275, deducao: 908.73 },
];

function parametrosGerais() {
  return [
    { grupo: 'GERAL', codigo: 'renda_maxima', descricao: 'Renda mensal máxima aceita pela calculadora (R$)', valor: 15000 },
    { grupo: 'GERAL', codigo: 'salario_minimo', descricao: 'Salário mínimo vigente (R$)', valor: 1621 },
  ];
}

function parametrosPF() {
  const faixas = FAIXAS_IRPF.map((faixa, i) => ({
    grupo: 'PF',
    codigo: `irpf_faixa_${i + 1}`,
    descricao: `Tabela progressiva mensal do IRPF, faixa ${i + 1}`,
    ordem: i + 1,
    ...faixa,
  }));

  return [
    ...faixas,
    { grupo: 'PF', codigo: 'desconto_simplificado', descricao: 'Desconto simplificado mensal (R$), alternativo às despesas dedutíveis', valor: 607.2 },
    { grupo: 'PF', codigo: 'redutor_isencao_ate', descricao: 'Redutor do IRPF (Lei 15.270/2025): rendimento mensal até o qual o imposto é zerado (R$)', valor: 5000 },
    { grupo: 'PF', codigo: 'redutor_limite_superior', descricao: 'Redutor do IRPF: rendimento mensal a partir do qual não há redução (R$)', valor: 7350 },
    { grupo: 'PF', codigo: 'redutor_constante', descricao: 'Redutor do IRPF: constante da fórmula (R$) na faixa de transição', valor: 978.62 },
    { grupo: 'PF', codigo: 'redutor_coeficiente', descricao: 'Redutor do IRPF: coeficiente aplicado ao rendimento mensal na faixa de transição', valor: 0.133145 },
  ];
}

function parametrosPJ() {
  return [
    { grupo: 'PJ', codigo: 'pro_labore_percentual', descricao: 'Pró-labore presumido como percentual da receita mensal (profissões sem Fator R)', valor: 0.28 },
    { grupo: 'PJ', codigo: 'inss_aliquota', descricao: 'Alíquota do INSS sobre o pró-labore', valor: 0.11 },
    { grupo: 'PJ', codigo: 'cbs_aliquota', descricao: 'CBS: alíquota de transição de 2026 (LC 214/2025)', valor: 0.009 },
    { grupo: 'PJ', codigo: 'ibs_aliquota', descricao: 'IBS: alíquota de transição de 2026 (LC 214/2025)', valor: 0.001 },
    { grupo: 'PJ', codigo: 'cbs_ibs_somam_no_total', descricao: 'CBS e IBS entram no total devido em 2026? (1 = sim, 0 = apenas informativos)', valor: 0 },
  ];
}

// Parâmetros que dependem da profissão: anexo e alíquota do Simples Nacional e, quando há Fator R, o limite.
function parametrosPorProfissao(profissao) {
  if (profissao.usaFatorR) {
    return [
      { grupo: 'PJ', codigo: `fator_r_limite_${profissao.codigo}`, descricao: `Fator R mínimo para o Anexo III (${profissao.nome})`, valor: 0.28 },
      { grupo: 'PJ', codigo: `simples_fator_r_maior_${profissao.codigo}`, descricao: `Simples Nacional com Fator R igual ou superior ao limite (${profissao.nome})`, texto: 'III', aliquota: ALIQUOTA_ANEXO.III },
      { grupo: 'PJ', codigo: `simples_fator_r_menor_${profissao.codigo}`, descricao: `Simples Nacional com Fator R inferior ao limite (${profissao.nome})`, texto: 'V', aliquota: ALIQUOTA_ANEXO.V },
    ];
  }

  const anexo = profissao.codigo === 'advogado' ? 'IV' : 'III';
  return [
    { grupo: 'PJ', codigo: `simples_${profissao.codigo}`, descricao: `Simples Nacional, Anexo ${anexo} (${profissao.nome})`, texto: anexo, aliquota: ALIQUOTA_ANEXO[anexo] },
  ];
}

async function main() {
  const profissoes = {};
  for (const dados of PROFISSOES) {
    profissoes[dados.codigo] = await prisma.profissao.upsert({
      where: { codigo: dados.codigo },
      update: { nome: dados.nome, usaFatorR: dados.usaFatorR, ativo: true },
      create: dados,
    });
  }

  const parametros = [
    ...parametrosGerais(),
    ...parametrosPF(),
    ...parametrosPJ(),
    ...PROFISSOES.flatMap((p) => parametrosPorProfissao(p).map((param) => ({ ...param, profissaoId: profissoes[p.codigo].id }))),
  ];

  for (const parametro of parametros) {
    const dados = { ano: ANO, ordem: 0, ...parametro };
    await prisma.parametroTributario.upsert({
      where: { ano_codigo: { ano: ANO, codigo: dados.codigo } },
      update: dados,
      create: dados,
    });
  }

  console.log(`Seed concluído: ${PROFISSOES.length} profissões e ${parametros.length} parâmetros de ${ANO}.`);
}

main()
  .catch((erro) => {
    console.error('Falha ao executar o seed:', erro);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
