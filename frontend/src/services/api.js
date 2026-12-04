import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Mensagem exibível ao usuário a partir de uma falha de requisição à API.
export function mensagemDeErro(erro) {
  if (erro.response?.data?.mensagem) return erro.response.data.mensagem;
  if (erro.response?.data?.error) return erro.response.data.error;
  if (!erro.response) return 'Não foi possível conectar ao servidor. Verifique se a API está em execução.';
  return 'Ocorreu um erro inesperado. Tente novamente.';
}

export default api;
