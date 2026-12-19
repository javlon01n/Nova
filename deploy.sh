#!/bin/bash
# FAQAT VPS'da ishlatiladi (Mac'da emas!)
set -e
git reset --hard
git checkout develop
git pull origin develop

docker compose up -d --build
docker image prune -f
