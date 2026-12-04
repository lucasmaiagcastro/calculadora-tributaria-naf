import { useState } from "react";
import api from "../services/api";
import ParametrosCalculo from "../components/ParametrosCalculo";

export default function Sobre() {
  const [formData, setFormData] = useState({ nome: "", email: "", mensagem: "" });
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setRetorno(null);

    try {
      const { data } = await api.post("/send-email", formData);
      setRetorno({
        ok: true,
        texto: data.simulado
          ? "Mensagem registrada, mas o envio de e-mail não está configurado neste ambiente."
          : "Mensagem enviada com sucesso ao NAF!",
      });
      setFormData({ nome: "", email: "", mensagem: "" });
    } catch (error) {
      console.error("Erro ao enviar mensagem ao NAF:", error);
      setRetorno({ ok: false, texto: error.response?.data?.error || "Houve um erro ao enviar a mensagem. Tente novamente." });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="flex-grow flex flex-col items-center py-10 px-4 md:px-6">
      <section className="w-full max-w-6xl text-center mb-10">
        <h1 className="text-3xl font-bold text-naf-blue mb-3">Sobre a Calculadora</h1>
        <p className="text-gray-700 font-medium text-lg max-w-3xl mx-auto">
          Projeto do Núcleo de Apoio Contábil e Fiscal (NAF) da Unichristus que compara a carga tributária de profissionais autônomos como Pessoa Física (IRPF) e como Pessoa Jurídica (Simples Nacional). Os valores são estimativas para apoio à decisão e não substituem a orientação de um contador.
        </p>
      </section>

      <ParametrosCalculo />

      <section className="w-full max-w-2xl bg-white rounded-3xl shadow-lg border border-naf-gray/20 p-8 mb-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-naf-blue">Fale com o NAF</h2>
          <p className="text-sm text-gray-700 mt-1">Sua situação é muito complexa? Envie uma mensagem para nossa equipe.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contato-nome" className="block text-sm font-medium text-naf-blue mb-1">Nome Completo</label>
              <input id="contato-nome" type="text" name="nome" value={formData.nome} onChange={handleChange} required className="w-full border border-gray-500 px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition" />
            </div>
            <div>
              <label htmlFor="contato-email" className="block text-sm font-medium text-naf-blue mb-1">E-mail</label>
              <input id="contato-email" type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full border border-gray-500 px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition" />
            </div>
          </div>
          <div>
            <label htmlFor="contato-mensagem" className="block text-sm font-medium text-naf-blue mb-1">Sua Mensagem / Dúvida</label>
            <textarea id="contato-mensagem" name="mensagem" value={formData.mensagem} onChange={handleChange} required rows="3" className="w-full border border-gray-500 px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-red outline-none transition resize-none"></textarea>
          </div>
          <button
            type="submit"
            disabled={enviando}
            className="cursor-pointer w-full bg-naf-blue text-white py-3 rounded-xl hover:bg-[#0c1825] transition-colors text-base font-bold shadow-md disabled:opacity-70 disabled:cursor-wait"
          >
            {enviando ? "Enviando para o NAF..." : "Enviar Mensagem"}
          </button>
          <p role="status" className={`text-sm font-bold text-center ${retorno?.ok ? "text-green-800" : "text-naf-red"}`}>
            {retorno?.texto}
          </p>
        </form>
      </section>
    </main>
  );
}
