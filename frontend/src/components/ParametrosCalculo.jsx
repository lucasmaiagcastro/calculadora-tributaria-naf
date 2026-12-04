import { useSimulacao } from "../context/useSimulacao";
import { aliquotaPct, brl } from "../utils/formatar";

// Altura aproximada da seção já carregada em cada largura, para a página não "pular" quando a API responde.
const ALTURA_RESERVADA = "min-h-[1450px] sm:min-h-[1100px] md:min-h-[1000px] lg:min-h-[690px] xl:min-h-[590px]";

function descreverFaixa(faixa, indice, total) {
  if (indice === 0) return `Até ${brl(faixa.faixaMax)}`;
  if (indice === total - 1) return `Acima de ${brl(faixa.faixaMin)}`;
  return `${brl(faixa.faixaMin)} a ${brl(faixa.faixaMax)}`;
}

function Icone() {
  return (
    <svg className="w-5 h-5 text-naf-blue mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

// Explicação dos cálculos montada com os parâmetros vigentes devolvidos pela API (nenhuma tabela fica fixa no código).
export default function ParametrosCalculo() {
  const { parametros, profissoes, carregarParametros } = useSimulacao();

  return (
    <section className={`w-full max-w-6xl bg-white rounded-3xl shadow-md border border-naf-gray/20 p-8 mb-12 ${parametros.status === "erro" ? "" : ALTURA_RESERVADA}`}>
      <h2 className="text-2xl font-bold text-naf-blue mb-6 border-b border-naf-gray/20 pb-4">Como os cálculos são feitos</h2>

      {parametros.status === "carregando" && (
        <p role="status" className="text-gray-700 font-medium animate-pulse">Carregando os parâmetros tributários...</p>
      )}

      {parametros.status === "erro" && (
        <p role="alert" className="text-naf-red font-semibold">
          {parametros.erro}{" "}
          <button type="button" onClick={carregarParametros} className="underline font-bold cursor-pointer">Tentar novamente</button>
        </p>
      )}

      {parametros.status === "sucesso" && <Conteudo parametros={parametros.dados} profissoes={profissoes.dados ?? []} />}
    </section>
  );
}

function Conteudo({ parametros, profissoes }) {
  const valorPF = (codigo) => parametros.pf.find((p) => p.codigo === codigo)?.valor;
  const valorPJ = (codigo) => parametros.pj.find((p) => p.codigo === codigo)?.valor;
  const registroPJ = (codigo) => parametros.pj.find((p) => p.codigo === codigo);
  const faixas = parametros.pf.filter((p) => p.codigo.startsWith("irpf_faixa_"));
  const semFatorR = profissoes.filter((p) => !p.usaFatorR);
  const comFatorR = profissoes.filter((p) => p.usaFatorR);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
      <div>
        <h3 className="text-lg font-bold text-naf-red mb-3">Pessoa Física (PF)</h3>
        <p className="text-sm text-gray-700 mb-3">
          A PF paga o IRPF pela tabela progressiva mensal. Se os seus <strong>custos</strong> superarem o desconto simplificado de <strong>{brl(valorPF("desconto_simplificado"))}</strong>, eles são abatidos da renda; caso contrário, aplica-se o desconto simplificado.
        </p>
        <p className="text-sm text-gray-700 mb-4">
          Depois entra o <strong>redutor da Lei 15.270/2025</strong>: o imposto é zerado para renda até <strong>{brl(valorPF("redutor_isencao_ate"))}</strong> e reduzido gradualmente até <strong>{brl(valorPF("redutor_limite_superior"))}</strong>, a partir de onde não há redução.
        </p>

        <div className="overflow-x-auto rounded-xl border border-naf-gray/30">
          <table className="min-w-full text-xs text-gray-700">
            <caption className="sr-only">Tabela progressiva mensal do IRPF</caption>
            <thead className="bg-naf-blue text-white">
              <tr>
                <th scope="col" className="py-2 px-3 text-left">Base (R$)</th>
                <th scope="col" className="py-2 px-3 text-left">Alíquota</th>
                <th scope="col" className="py-2 px-3 text-left">Deduzir (R$)</th>
              </tr>
            </thead>
            <tbody>
              {faixas.map((faixa, i) => (
                <tr key={faixa.codigo} className={i % 2 === 0 ? "bg-gray-50 border-b border-naf-gray/20" : "border-b border-naf-gray/20"}>
                  <td className="py-2 px-3">{descreverFaixa(faixa, i, faixas.length)}</td>
                  <td className="py-2 px-3 font-semibold">{faixa.aliquota ? aliquotaPct(faixa.aliquota) : "Isento"}</td>
                  <td className="py-2 px-3">{faixa.deducao ? brl(faixa.deducao) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold text-naf-red mb-3">Pessoa Jurídica (PJ)</h3>
        <p className="text-sm text-gray-700 mb-4">
          A PJ paga o <strong>DAS</strong> do Simples Nacional sobre o faturamento, o <strong>INSS</strong> sobre o pró-labore e o <strong>IRRF</strong> do pró-labore. Estas são as alíquotas vigentes:
        </p>
        <ul className="space-y-3 text-sm text-gray-700 bg-naf-light/50 p-5 rounded-xl border border-naf-gray/20">
          {semFatorR.map((profissao) => {
            const regra = registroPJ(`simples_${profissao.codigo}`);
            return (
              <li key={profissao.codigo} className="flex items-start gap-2">
                <Icone />
                <span><strong>{profissao.nome} (Anexo {regra?.texto}):</strong> {aliquotaPct(regra?.aliquota)} sobre o faturamento.</span>
              </li>
            );
          })}
          {comFatorR.map((profissao) => {
            const limite = valorPJ(`fator_r_limite_${profissao.codigo}`);
            const maior = registroPJ(`simples_fator_r_maior_${profissao.codigo}`);
            const menor = registroPJ(`simples_fator_r_menor_${profissao.codigo}`);
            return (
              <li key={profissao.codigo} className="flex items-start gap-2">
                <Icone />
                <span>
                  <strong>{profissao.nome} (Fator R):</strong> Fator R = pró-labore ÷ faturamento. Com {aliquotaPct(limite)} ou mais, Anexo {maior?.texto} ({aliquotaPct(maior?.aliquota)}); abaixo disso, Anexo {menor?.texto} ({aliquotaPct(menor?.aliquota)}).
                </span>
              </li>
            );
          })}
          <li className="flex items-start gap-2">
            <Icone />
            <span><strong>INSS e IRRF do pró-labore:</strong> INSS de {aliquotaPct(valorPJ("inss_aliquota"))} sobre o pró-labore, que é {aliquotaPct(valorPJ("pro_labore_percentual"))} do faturamento (ou o valor informado, nas profissões com Fator R), nunca abaixo do salário mínimo de {brl(parametros.geral.find((p) => p.codigo === "salario_minimo")?.valor)}.</span>
          </li>
          <li className="flex items-start gap-2">
            <Icone />
            <span><strong>CBS e IBS de transição (2026):</strong> {aliquotaPct(valorPJ("cbs_aliquota"))} e {aliquotaPct(valorPJ("ibs_aliquota"))} do faturamento, exibidos na memória de cálculo como informativos.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
