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

// Tabela simplificada do IRPF de 2026 das diretivas de cálculo: isenção até R$ 5.000,00 e alíquota única sobre a base de cada faixa.
const FAIXAS_IRPF = [
  { faixaMin: 0, faixaMax: 5000, aliquota: 0, deducao: 0 },
  { faixaMin: 5000, faixaMax: 7350, aliquota: 0.15, deducao: 0 },
  { faixaMin: 7350, faixaMax: null, aliquota: 0.275, deducao: 0 },
];

function parametrosGerais() {
  return [
    { grupo: 'GERAL', codigo: 'renda_maxima', descricao: 'Renda mensal máxima aceita pela calculadora (R$)', valor: 15000 },
  ];
}

function parametrosPF() {
  const faixas = FAIXAS_IRPF.map((faixa, i) => ({
    grupo: 'PF',
    codigo: `irpf_faixa_${i + 1}`,
    descricao: `Tabela simplificada do IRPF de 2026, faixa ${i + 1}`,
    ordem: i + 1,
    ...faixa,
  }));

  return [
    { grupo: 'PF', codigo: 'inss_aliquota_pf', descricao: 'INSS do contribuinte individual sobre a receita bruta (simplificação das diretivas)', valor: 0.2 },
    ...faixas,
  ];
}

function parametrosPJ() {
  return [
    { grupo: 'PJ', codigo: 'dividendos_limite', descricao: 'Lucro mensal distribuído acima do qual incide imposto sobre dividendos (R$)', valor: 50000 },
    { grupo: 'PJ', codigo: 'dividendos_aliquota', descricao: 'Alíquota sobre o excedente do lucro distribuído', valor: 0.1 },
    { grupo: 'PJ', codigo: 'cbs_aliquota', descricao: 'CBS: alíquota de transição de 2026 (LC 214/2025)', valor: 0.009 },
    { grupo: 'PJ', codigo: 'ibs_aliquota', descricao: 'IBS: alíquota de transição de 2026 (LC 214/2025)', valor: 0.001 },
    { grupo: 'PJ', codigo: 'cbs_ibs_somam_no_total', descricao: 'CBS e IBS somam ao total de impostos da PJ em 2026? (1 = sim, 0 = já incluídos no Simples Nacional, apenas informativos)', valor: 0 },
  ];
}

// Parâmetros que dependem da profissão. Psicólogo e arquiteto usam o Anexo III (6%); advogado, o Anexo IV (15%); médico e dentista dependem do Fator R.
function parametrosPorProfissao(profissao) {
  if (profissao.usaFatorR) {
    return [
      { grupo: 'PJ', codigo: `fator_r_limite_${profissao.codigo}`, descricao: `Fator R mínimo para o Anexo III (${profissao.nome})`, valor: 0.28 },
      { grupo: 'PJ', codigo: `simples_fator_r_maior_${profissao.codigo}`, descricao: `Simples Nacional com Fator R igual ou superior ao limite (${profissao.nome})`, texto: 'III', aliquota: 0.06 },
      { grupo: 'PJ', codigo: `simples_fator_r_menor_${profissao.codigo}`, descricao: `Simples Nacional com Fator R inferior ao limite (${profissao.nome})`, texto: 'V', aliquota: 0.155 },
    ];
  }

  const advogado = profissao.codigo === 'advogado';
  const anexo = advogado ? 'IV' : 'III';
  return [
    {
      grupo: 'PJ',
      codigo: `simples_${profissao.codigo}`,
      descricao: `Simples Nacional, Anexo ${anexo} (${profissao.nome})`,
      texto: anexo,
      aliquota: advogado ? 0.15 : 0.06,
    },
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

  // Remove parâmetros do ano que deixaram de existir nas diretivas, para o banco refletir exatamente o seed.
  const removidos = await prisma.parametroTributario.deleteMany({
    where: { ano: ANO, codigo: { notIn: parametros.map((p) => p.codigo) } },
  });

  console.log(`Seed concluído: ${PROFISSOES.length} profissões e ${parametros.length} parâmetros de ${ANO} (${removidos.count} obsoletos removidos).`);
}

main()
  .catch((erro) => {
    console.error('Falha ao executar o seed:', erro);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
