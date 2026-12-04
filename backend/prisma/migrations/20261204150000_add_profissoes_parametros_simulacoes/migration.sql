-- CreateTable
CREATE TABLE "profissoes" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "usaFatorR" BOOLEAN NOT NULL DEFAULT false,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profissoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametros_tributarios" (
    "id" SERIAL NOT NULL,
    "ano" INTEGER NOT NULL,
    "grupo" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DOUBLE PRECISION,
    "faixaMin" DOUBLE PRECISION,
    "faixaMax" DOUBLE PRECISION,
    "aliquota" DOUBLE PRECISION,
    "deducao" DOUBLE PRECISION,
    "texto" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "profissaoId" INTEGER,

    CONSTRAINT "parametros_tributarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "simulacoes" (
    "id" SERIAL NOT NULL,
    "profissaoId" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "rendaMensal" DOUBLE PRECISION NOT NULL,
    "custosMensais" DOUBLE PRECISION NOT NULL,
    "folhaPagamento" DOUBLE PRECISION,
    "fatorR" DOUBLE PRECISION,
    "anexo" TEXT,
    "impostoPF" DOUBLE PRECISION NOT NULL,
    "impostoPJ" DOUBLE PRECISION NOT NULL,
    "melhorOpcao" TEXT NOT NULL,
    "economiaMensal" DOUBLE PRECISION NOT NULL,
    "memoria" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "simulacoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profissoes_codigo_key" ON "profissoes"("codigo");

-- CreateIndex
CREATE INDEX "parametros_tributarios_ano_grupo_idx" ON "parametros_tributarios"("ano", "grupo");

-- CreateIndex
CREATE UNIQUE INDEX "parametros_tributarios_ano_codigo_key" ON "parametros_tributarios"("ano", "codigo");

-- CreateIndex
CREATE INDEX "simulacoes_createdAt_idx" ON "simulacoes"("createdAt");

-- AddForeignKey
ALTER TABLE "parametros_tributarios" ADD CONSTRAINT "parametros_tributarios_profissaoId_fkey" FOREIGN KEY ("profissaoId") REFERENCES "profissoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulacoes" ADD CONSTRAINT "simulacoes_profissaoId_fkey" FOREIGN KEY ("profissaoId") REFERENCES "profissoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

