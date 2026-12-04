const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const calculoRoutes = require('./routes/calculoRoutes');
const emailRoutes = require('./routes/emailRoutes');
const apiRoutes = require('./routes/apiRoutes');
const healthController = require('./controllers/healthController');
const { rotaNaoEncontrada, tratarErros } = require('./middlewares/errorHandler');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET não definido. Configure a variável de ambiente antes de iniciar o servidor.');
  process.exit(1);
}

const app = express();
const PORT = process.env.BACKEND_PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', healthController.verificar);

app.use('/api', apiRoutes);
app.use('/api', rotaNaoEncontrada);

app.use('/auth', authRoutes);
app.use('/calculos', calculoRoutes);
app.use('/send-email', emailRoutes);

app.get('/', (req, res) => {
  res.json({ 
    status: "Sucesso",
    message: "Backend da Calculadora NAF rodando com Express no Docker!" 
  });
});

app.use(tratarErros);

app.listen(PORT, () => {
  console.log(`Servidor Express rodando na porta ${PORT}`);
});
