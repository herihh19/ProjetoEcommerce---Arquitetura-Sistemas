FROM node:18

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# --- Linhas novas e importantes ---
# Copia o script de entrypoint para dentro do contêiner
COPY entrypoint.sh /app/entrypoint.sh
# Dá permissão de execução para o script
RUN chmod +x /app/entrypoint.sh
# ------------------------------------

# A porta que o serviço vai expor DENTRO do contêiner
EXPOSE 3000

# Define que o script de entrypoint deve ser executado na inicialização
ENTRYPOINT ["/app/entrypoint.sh"]
# Comando que o entrypoint vai executar no final (inicia a aplicação)
CMD ["npm", "start"]