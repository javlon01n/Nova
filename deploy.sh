#!/bin/bash
# FAQAT VPS'da ishlatiladi (Mac'da emas!)
set -e
git reset --hard
git checkout master
git pull origin master

docker compose up -d --build
docker image prune -f
