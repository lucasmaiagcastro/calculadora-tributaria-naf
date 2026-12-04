const arredondar = (valor) => Math.round((valor + Number.EPSILON) * 100) / 100;

function indexar(parametros) {
  const porCodigo = new Map(parametros.map((p) => [p.codigo, p]));
  const faixasIrpf = parametros
    .filter((p) => p.codigo.startsWith('irpf_faixa_'))
    .sort((a, b) => a.ordem - b.ordem);

  const valor = (codigo) => {
    const parametro = porCodigo.get(codigo);
    if (!parametro || parametro.valor === null) {
      throw new Error(`Parâmetro tributário ausente: ${codigo}`);
    }
    return parametro.valor;
  };

  const registro = (codigo) => {
    const parametro = porCodigo.get(codigo);
    if (!parametro) throw new Error(`Parâmetro tributário ausente: ${codigo}`);
    return parametro;
  };

  return { valor, registro, faixasIrpf };
}

// IRPF pela tabela progressiva mensal: base x alíquota menos a parcela a deduzir.
function imposto(base, faixas) {
  const faixa = faixas.find((f) => f.faixaMax === null || base <= f.faixaMax);
  const bruto = faixa.aliquota > 0 ? base * faixa.aliquota - faixa.deducao : 0;
  return { faixa, valor: arredondar(Math.max(bruto, 0)) };
}

// Valor reduzido pela Lei 15.270/2025: zera o imposto até o limite de isenção e decresce linearmente até o limite superior.
function calcularReducao(rendimento, impostoTabela, p) {
  if (rendimento <= p.valor('redutor_isencao_ate')) return impostoTabela;
  if (rendimento >= p.valor('redutor_limite_superior')) return 0;
  const reducao = p.valor('redutor_constante') - p.valor('redutor_coeficiente') * rendimento;
  return arredondar(Math.min(Math.max(reducao, 0), impostoTabela));
}

// IRRF mensal sobre um rendimento, pela modalidade indicada nas diretivas: despesas acima do desconto simplificado usam deduções.
function calcularIrpf(rendimento, despesas, p, rotulo) {
  const descontoSimplificado = p.valor('desconto_simplificado');
  const porDeducoes = despesas > descontoSimplificado;
  const base = arredondar(Math.max(rendimento - (porDeducoes ? despesas : descontoSimplificado), 0));
  const tabela = imposto(base, p.faixasIrpf);
  const reducao = calcularReducao(rendimento, tabela.valor, p);

  const itens = [
    {
      tributo: `${rotulo} (${porDeducoes ? 'deduções' : 'desconto simplificado'})`,
      base,
      aliquota: tabela.faixa.aliquota,
      deducao: tabela.faixa.deducao,
      valor: tabela.valor,
    },
  ];

  if (reducao > 0) {
    itens.push({
      tributo: 'Redutor do IRPF (Lei 15.270/2025)',
      base: rendimento,
      aliquota: null,
      deducao: null,
      valor: -reducao,
    });
  }

  return { valor: arredondar(tabela.valor - reducao), itens };
}

function calcularPF(entrada, p) {
  const irpf = calcularIrpf(entrada.rendaMensal, entrada.custosMensais, p, 'IRPF');
  return { imposto: irpf.valor, memoria: irpf.itens };
}

function calcularPJ(entrada, profissao, p) {
  const { rendaMensal, folhaPagamento } = entrada;
  let fatorR = null;
  let simples;
  let proLabore;

  if (profissao.usaFatorR) {
    fatorR = folhaPagamento / rendaMensal;
    const regra = fatorR >= p.valor(`fator_r_limite_${profissao.codigo}`)
      ? p.registro(`simples_fator_r_maior_${profissao.codigo}`)
      : p.registro(`simples_fator_r_menor_${profissao.codigo}`);
    simples = regra;
    proLabore = folhaPagamento;
  } else {
    simples = p.registro(`simples_${profissao.codigo}`);
    proLabore = rendaMensal * p.valor('pro_labore_percentual');
  }

  // O pró-labore nunca fica abaixo de um salário mínimo.
  const proLaboreBase = arredondar(Math.max(proLabore, p.valor('salario_minimo')));
  const inssAliquota = p.valor('inss_aliquota');
  const irrf = calcularIrpf(proLaboreBase, 0, p, 'IRRF sobre o pró-labore');

  const memoria = [
    {
      tributo: `Simples Nacional (DAS), Anexo ${simples.texto}`,
      base: rendaMensal,
      aliquota: simples.aliquota,
      deducao: null,
      valor: arredondar(rendaMensal * simples.aliquota),
    },
    {
      tributo: 'INSS sobre o pró-labore',
      base: proLaboreBase,
      aliquota: inssAliquota,
      deducao: null,
      valor: arredondar(proLaboreBase * inssAliquota),
    },
    ...irrf.itens,
  ];

  const somaCbsIbs = p.valor('cbs_ibs_somam_no_total') === 1;
  for (const [codigo, nome] of [['cbs_aliquota', 'CBS'], ['ibs_aliquota', 'IBS']]) {
    const aliquota = p.valor(codigo);
    memoria.push({
      tributo: `${nome} (alíquota de transição de 2026)`,
      base: rendaMensal,
      aliquota,
      deducao: null,
      valor: arredondar(rendaMensal * aliquota),
      informativo: !somaCbsIbs,
    });
  }

  const imposto = arredondar(memoria.filter((item) => !item.informativo).reduce((total, item) => total + item.valor, 0));

  return {
    imposto,
    fatorR: fatorR === null ? null : Math.round(fatorR * 1e6) / 1e6,
    anexo: profissao.usaFatorR ? simples.texto : null,
    proLaboreBase,
    memoria,
  };
}

// Comparativo completo de PF e PJ. Toda a regra de cálculo fica aqui; o front-end apenas exibe o resultado.
function calcularComparativo({ profissao, parametros, rendaMensal, custosMensais, folhaPagamento }) {
  const p = indexar(parametros);
  const entrada = { rendaMensal, custosMensais, folhaPagamento: profissao.usaFatorR ? folhaPagamento : null };

  const pf = calcularPF(entrada, p);
  const pj = calcularPJ({ rendaMensal, folhaPagamento }, profissao, p);

  const melhorOpcao = pj.imposto < pf.imposto ? 'PJ' : 'PF';

  return {
    entrada,
    fatorR: pj.fatorR,
    anexo: pj.anexo,
    pf: { imposto: pf.imposto, aliquotaEfetiva: aliquotaEfetiva(pf.imposto, rendaMensal), memoria: pf.memoria },
    pj: {
      imposto: pj.imposto,
      aliquotaEfetiva: aliquotaEfetiva(pj.imposto, rendaMensal),
      proLaboreBase: pj.proLaboreBase,
      memoria: pj.memoria,
    },
    melhorOpcao,
    economiaMensal: arredondar(Math.abs(pf.imposto - pj.imposto)),
  };
}

function aliquotaEfetiva(imposto, renda) {
  return Math.round((imposto / renda) * 1e6) / 1e6;
}

module.exports = { calcularComparativo };
