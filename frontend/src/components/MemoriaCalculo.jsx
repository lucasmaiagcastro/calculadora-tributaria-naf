import { aliquotaPct, brl } from "../utils/formatar";

function Tabela({ titulo, itens, total }) {
  const temInformativo = itens.some((item) => item.informativo);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-[#374151] border border-[#e5e7eb]">
        <caption className="text-left font-bold text-[#132436] text-base mb-2">{titulo}</caption>
        <thead className="bg-[#132436] text-[#ffffff]">
          <tr>
            <th scope="col" className="py-2 px-3 text-left">Tributo</th>
            <th scope="col" className="py-2 px-3 text-right">Base de cálculo</th>
            <th scope="col" className="py-2 px-3 text-right">Alíquota</th>
            <th scope="col" className="py-2 px-3 text-right">Dedução</th>
            <th scope="col" className="py-2 px-3 text-right">Valor</th>
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => (
            <tr key={item.tributo} className={`border-t border-[#e5e7eb] ${item.informativo ? "text-[#4b5563] italic" : ""}`}>
              <th scope="row" className="py-2 px-3 text-left font-semibold">
                {item.tributo}
                {item.informativo && <span className="block text-xs font-normal">Informativo: não soma no total</span>}
              </th>
              <td className="py-2 px-3 text-right">{brl(item.base)}</td>
              <td className="py-2 px-3 text-right">{aliquotaPct(item.aliquota)}</td>
              <td className="py-2 px-3 text-right">{item.deducao ? brl(item.deducao) : "—"}</td>
              <td className="py-2 px-3 text-right font-semibold">{brl(item.valor)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-[#132436] bg-[#f3f4f6]">
            <th scope="row" colSpan={4} className="py-2 px-3 text-left">
              Total mensal{temInformativo ? " (sem os itens informativos)" : ""}
            </th>
            <td className="py-2 px-3 text-right font-bold text-[#132436]">{brl(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default function MemoriaCalculo({ pf, pj }) {
  return (
    <section className="mb-8">
      <h2 className="text-center font-bold text-[#132436] mb-4 uppercase tracking-wider text-sm">Memória de cálculo</h2>
      <div className="grid grid-cols-1 gap-6">
        <Tabela titulo="Pessoa Física (PF)" itens={pf.memoria} total={pf.imposto} />
        <Tabela titulo="Pessoa Jurídica (PJ)" itens={pj.memoria} total={pj.imposto} />
      </div>
    </section>
  );
}
