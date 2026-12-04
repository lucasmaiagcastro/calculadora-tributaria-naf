const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const brl = (valor) => moeda.format(valor);

export const percentual = (valor) =>
  `${(valor * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

// Alíquota em percentual curto: 0,275 vira "27,5%" e 0,06 vira "6%".
export const aliquotaPct = (aliquota) =>
  aliquota === null || aliquota === undefined
    ? "—"
    : `${(aliquota * 100).toLocaleString("pt-BR", { maximumFractionDigits: 3 })}%`;
