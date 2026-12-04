echo "Gerando o cliente do Prisma..."
npx prisma generate

echo "Executando migrações do Prisma..."
npx prisma migrate deploy

echo "Carregando profissões e parâmetros tributários..."
npx prisma db seed

echo "Iniciando o servidor Express..."
npm start
