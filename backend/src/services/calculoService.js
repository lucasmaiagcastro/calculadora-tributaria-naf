// Regras de cálculo conforme as Diretivas de Cálculo Tributário 2026 do NAF/professor.
const arredondar = (valor) => Math.round((valor + Number.EPSILON) * 100) / 100;

function indexar(parametros) {
  const porCodigo = new Map(parametros.map((p) => [p.codigo, p]));
  const faixasIrpf = parametros
    .filter((p) => p.codigo.startsWith('irpf_faixa_'))
    .sort((a, b) => a.ordem - b.ordem);

  const registro = (codigo) => {
    const parametro = porCodigo.get(codigo);
    if (!parametro) throw new Error(`Parâmetro tributário ausente: ${codigo}`);
    return parametro;
  };

  const valor = (codigo) => {
    const { valor: numero } = registro(codigo);
    if (numero === null) throw new Error(`Parâmetro tributário sem valor: ${codigo}`);
    return numero;
  };

  return { valor, registro, faixasIrpf };
}

// Cada linha da memória de cálculo é um tributo (base e alíquota), uma etapa de apuração ou o resultado final.
const linha = (tipo, descricao, valor, base = null, aliquota = null, extra = {}) => ({ tipo, descricao, base, aliquota, valor, ...extra });

function descreverFaixa(faixa) {
  if (faixa.aliquota === 0) return 'isento';
  return `${(faixa.aliquota * 100).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}%`;
}

// Pessoa Física: INSS de 20% sobre a receita e IRPF pela tabela simplificada sobre (receita - INSS - custos).
function calcularPF(rendaMensal, custosMensais, p) {
  const aliquotaInss = p.valor('inss_aliquota_pf');
  const inss = arredondar(rendaMensal * aliquotaInss);
  const baseIr = arredondar(Math.max(rendaMensal - inss - custosMensais, 0));
  const faixa = p.faixasIrpf.find((f) => f.faixaMax === null || baseIr <= f.faixaMax);
  const ir = arredondar(Math.max(baseIr * faixa.aliquota - faixa.deducao, 0));
  const totalImpostos = arredondar(inss + ir);
  const rendaLiquida = arredondar(rendaMensal - inss - ir - custosMensais);

  return {
    totalImpostos,
    rendaLiquida,
    memoria: [
      linha('apuracao', 'Receita bruta (renda mensal)', rendaMensal),
      linha('tributo', 'INSS (contribuinte individual)', inss, rendaMensal, aliquotaInss),
      linha('apuracao', 'Base de cálculo do IRRF (receita - INSS - custos)', baseIr),
      linha('tributo', `IRPF (faixa ${descreverFaixa(faixa)})`, ir, baseIr, faixa.aliquota),
      linha('apuracao', 'Custos mensais', custosMensais),
      linha('resultado', 'Renda líquida como PF (receita - INSS - IR - custos)', rendaLiquida),
    ],
  };
}

// Pessoa Jurídica no Simples Nacional: DAS (e CBS/IBS) sobre a receita, lucro líquido e imposto sobre dividendos acima do limite.
function calcularPJ(rendaMensal, custosMensais, profissao, folhaPagamento, p) {
  let fatorR = null;
  let regra;

  if (profissao.usaFatorR) {
    fatorR = folhaPagamento / rendaMensal;
    regra = fatorR >= p.valor(`fator_r_limite_${profissao.codigo}`)
      ? p.registro(`simples_fator_r_maior_${profissao.codigo}`)
      : p.registro(`simples_fator_r_menor_${profissao.codigo}`);
  } else {
    regra = p.registro(`simples_${profissao.codigo}`);
  }

  const simples = arredondar(rendaMensal * regra.aliquota);
  const aliquotaCbs = p.valor('cbs_aliquota');
  const aliquotaIbs = p.valor('ibs_aliquota');
  const cbs = arredondar(rendaMensal * aliquotaCbs);
  const ibs = arredondar(rendaMensal * aliquotaIbs);
  const somamCbsIbs = p.valor('cbs_ibs_somam_no_total') === 1;

  const impostosSobreReceita = arredondar(simples + (somamCbsIbs ? cbs + ibs : 0));
  const lucroBruto = arredondar(rendaMensal - impostosSobreReceita);
  const lucroLiquido = arredondar(lucroBruto - custosMensais);

  const aliquotaDividendos = p.valor('dividendos_aliquota');
  const excedente = arredondar(Math.max(lucroLiquido - p.valor('dividendos_limite'), 0));
  const dividendos = arredondar(excedente * aliquotaDividendos);

  const totalImpostos = arredondar(impostosSobreReceita + dividendos);
  const rendaLiquida = arredondar(lucroLiquido - dividendos);

  return {
    fatorR: fatorR === null ? null : Math.round(fatorR * 1e6) / 1e6,
    anexo: profissao.usaFatorR ? regra.texto : null,
    totalImpostos,
    rendaLiquida,
    lucroLiquido,
    memoria: [
      linha('apuracao', 'Receita bruta (renda mensal)', rendaMensal),
      linha('tributo', `Simples Nacional (DAS), Anexo ${regra.texto}`, simples, rendaMensal, regra.aliquota),
      linha('tributo', 'CBS (alíquota de transição de 2026)', cbs, rendaMensal, aliquotaCbs, { informativo: !somamCbsIbs }),
      linha('tributo', 'IBS (alíquota de transição de 2026)', ibs, rendaMensal, aliquotaIbs, { informativo: !somamCbsIbs }),
      linha('apuracao', 'Lucro bruto (receita - impostos sobre a receita)', lucroBruto),
      linha('apuracao', 'Custos mensais', custosMensais),
      linha('apuracao', 'Lucro líquido (lucro bruto - custos)', lucroLiquido),
      linha('tributo', 'Imposto sobre distribuição de lucros (excedente do limite)', dividendos, excedente, aliquotaDividendos),
      linha('resultado', 'Renda líquida como PJ (lucro líquido - imposto sobre lucros)', rendaLiquida),
    ],
  };
}

const aliquotaEfetiva = (impostos, renda) => Math.round((impostos / renda) * 1e6) / 1e6;

// Comparativo completo de PF e PJ pela renda líquida. Toda a regra fica aqui; o front-end apenas exibe o resultado.
function calcularComparativo({ profissao, parametros, rendaMensal, custosMensais, folhaPagamento }) {
  const p = indexar(parametros);

  const pf = calcularPF(rendaMensal, custosMensais, p);
  const pj = calcularPJ(rendaMensal, custosMensais, profissao, folhaPagamento, p);

  return {
    entrada: { rendaMensal, custosMensais, folhaPagamento: profissao.usaFatorR ? folhaPagamento : null },
    fatorR: pj.fatorR,
    anexo: pj.anexo,
    pf: {
      totalImpostos: pf.totalImpostos,
      rendaLiquida: pf.rendaLiquida,
      aliquotaEfetiva: aliquotaEfetiva(pf.totalImpostos, rendaMensal),
      memoria: pf.memoria,
    },
    pj: {
      totalImpostos: pj.totalImpostos,
      rendaLiquida: pj.rendaLiquida,
      lucroLiquido: pj.lucroLiquido,
      aliquotaEfetiva: aliquotaEfetiva(pj.totalImpostos, rendaMensal),
      memoria: pj.memoria,
    },
    melhorOpcao: pf.rendaLiquida > pj.rendaLiquida ? 'PF' : 'PJ',
    diferencaRendaLiquida: arredondar(Math.abs(pf.rendaLiquida - pj.rendaLiquida)),
  };
}

module.exports = { calcularComparativo };
