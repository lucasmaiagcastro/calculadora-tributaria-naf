import { Bar, BarChart, CartesianGrid, Legend, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { brl } from "../utils/formatar";

const COR_IMPOSTOS = "#b91c1c";
const COR_RENDA_LIQUIDA = "#15803d";

export default function GraficoComparativo({ pf, pj }) {
  const dados = [
    { regime: "Pessoa Física (PF)", impostos: pf.totalImpostos, rendaLiquida: pf.rendaLiquida },
    { regime: "Pessoa Jurídica (PJ)", impostos: pj.totalImpostos, rendaLiquida: pj.rendaLiquida },
  ];
  const descricao = `Gráfico de barras: como PF, impostos de ${brl(pf.totalImpostos)} e renda líquida de ${brl(pf.rendaLiquida)}; como PJ, impostos de ${brl(pj.totalImpostos)} e renda líquida de ${brl(pj.rendaLiquida)}`;

  return (
    <figure className="mb-8">
      <figcaption className="text-center font-bold text-[#132436] mb-2 uppercase tracking-wider text-sm">
        Total de impostos e renda líquida: PF x PJ
      </figcaption>
      <div role="img" aria-label={descricao}>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={dados} margin={{ top: 24, right: 16, left: 16, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1d5db" />
            <XAxis dataKey="regime" tick={{ fill: "#132436", fontSize: 13 }} />
            <YAxis tickFormatter={(v) => brl(v)} tick={{ fill: "#374151", fontSize: 12 }} width={90} />
            <Legend wrapperStyle={{ color: "#132436", fontSize: 13 }} />
            <Bar dataKey="impostos" name="Total de impostos" fill={COR_IMPOSTOS} isAnimationActive={false} radius={[6, 6, 0, 0]} maxBarSize={70}>
              <LabelList dataKey="impostos" position="top" formatter={(v) => brl(v)} fill="#132436" fontSize={12} fontWeight={700} />
            </Bar>
            <Bar dataKey="rendaLiquida" name="Renda líquida" fill={COR_RENDA_LIQUIDA} isAnimationActive={false} radius={[6, 6, 0, 0]} maxBarSize={70}>
              <LabelList dataKey="rendaLiquida" position="top" formatter={(v) => brl(v)} fill="#132436" fontSize={12} fontWeight={700} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
