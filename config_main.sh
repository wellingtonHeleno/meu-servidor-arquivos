#!/bin/bash
set -e

NOME_PM2="wef-arquivos"
ARQUIVO_APP="server.js"   # Altere se o nome do seu arquivo principal for outro

case "$1" in
  pull)
    echo "=== Atualizando repositório do Servidor de Arquivos ==="
    git pull origin main
    ;;

  build)
    echo "=== Instalando dependências ==="
    if [ -f "package-lock.json" ]; then
      npm ci
    else
      npm install
    fi

    mkdir -p public uploads

    echo "=== Reiniciando serviço no PM2 ($NOME_PM2) ==="
    if pm2 describe "$NOME_PM2" > /dev/null 2>&1; then
      pm2 restart "$NOME_PM2"
    else
      pm2 start "$ARQUIVO_APP" --name "$NOME_PM2"
      pm2 save
    fi
    echo "=== Servidor de arquivos atualizado com sucesso! ==="
    ;;

  *)
    echo "Uso: $0 {pull|build}"
    exit 1
    ;;
esac