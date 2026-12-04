import { aliquotaPct, brl } from "../utils/formatar";

// A memória de cálculo vem pronta da API: tributos (com base e alíquota), etapas de apuração e o resultado final.
function Tabela({ titulo, memoria, totalImpostos }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-[#374151] border border-[#e5e7eb]">
        <caption className="text-left font-bold text-[#132436] text-base mb-2">{titulo}</caption>
        <thead className="bg-[#132436] text-[#ffffff]">
          <tr>
            <th scope="col" className="py-2 px-3 text-left">Etapa / tributo</th>
            <th scope="col" className="py-2 px-3 text-right">Base de cálculo</th>
            <th scope="col" className="py-2 px-3 text-right">Alíquota</th>
            <th scope="col" className="py-2 px-3 text-right">Valor</th>
          </tr>
        </thead>
        <tbody>
          {memoria.map((item) => {
            const tributo = item.tipo === "tributo";
            const resultado = item.tipo === "resultado";
            return (
              <tr
                key={item.descricao}
                className={`border-t border-[#e5e7eb] ${resultado ? "bg-[#f0fdf4] font-bold text-[#132436]" : ""} ${item.informativo ? "text-[#4b5563] italic" : ""}`}
              >
                <th scope="row" className={`py-2 px-3 text-left ${tributo || resultado ? "font-semibold" : "font-normal"}`}>
                  {item.descricao}
                  {item.informativo && <span className="block text-xs font-normal">Informativo: já incluído no Simples Nacional</span>}
                </th>
                <td className="py-2 px-3 text-right">{item.base === null ? "—" : brl(item.base)}</td>
                <td className="py-2 px-3 text-right">{item.aliquota === null ? "—" : aliquotaPct(item.aliquota)}</td>
                <td className={`py-2 px-3 text-right ${tributo || resultado ? "font-semibold" : ""}`}>{brl(item.valor)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-[#132436] bg-[#f3f4f6]">
            <th scope="row" colSpan={3} className="py-2 px-3 text-left">Total de impostos</th>
            <td className="py-2 px-3 text-right font-bold text-[#132436]">{brl(totalImpostos)}</td>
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
        <Tabela titulo="Pessoa Física (PF)" memoria={pf.memoria} totalImpostos={pf.totalImpostos} />
        <Tabela titulo="Pessoa Jurídica (PJ)" memoria={pj.memoria} totalImpostos={pj.totalImpostos} />
      </div>
    </section>
  );
}
