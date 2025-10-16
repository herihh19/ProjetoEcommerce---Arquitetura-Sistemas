#!/bin/sh
set -e

echo "Aguardando o banco de dados iniciar..."
sleep 5 

echo "Rodando migrações do Prisma..."
npx prisma migrate deploy

echo "Migrações finalizadas. Iniciando a aplicação..."
exec "$@"