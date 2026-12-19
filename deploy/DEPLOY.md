# NOVA'ni VPS'ga deploy qilish (qadamma-qadam)

- Sayt: **https://novauz.online**
- API va admin panel: **https://api.novauz.online** (admin: `https://api.novauz.online/admin`)
- VPS: Hostinger, `189.31.40.217` (NexHire turgan server)

Har bir qadamda qaysi terminalda ishlashingiz yozilgan:
**[Mac]** — Mac'dagi Terminal yoki VS Code terminali.
**[VPS]** — `ssh` orqali kirilgan server terminali.

Buyruqlarni **bittadan** nusxalab ishga tushiring va natijasini ko'rib, keyingisiga o'ting.

---

## 1-qadam. DNS (Spaceship saytida)

Spaceship → **novauz.online** → **DNS / Nameservers** → **Advanced DNS** (yoki "DNS records").
Eski "parking" yozuvlarini (A yoki CNAME `@`, `www`) o'chirib, 3 ta **A** yozuvini qo'shing:

| Type | Host | Value | TTL |
|------|------|-------|-----|
| A | `@` | `189.31.40.217` | Auto |
| A | `www` | `189.31.40.217` | Auto |
| A | `api` | `189.31.40.217` | Auto |

Tekshirish **[Mac]** (3 tasi ham `189.31.40.217` chiqishi kerak; 5–30 daqiqa kutish mumkin):

```bash
dig +short novauz.online www.novauz.online api.novauz.online
```

---

## 2-qadam. Kodni GitHub'ga yuborish [Mac]

Backend (`develop` branchiga):

```bash
cd ~/Desktop/"NOVA backent"
```

```bash
git push origin security-review:develop
```

Frontend (`master` branchiga):

```bash
cd ~/Desktop/NOVA
```

```bash
git push origin security-review:master
```

> Backendning `master` branchida boshqa, aloqasiz kod turibdi, shuning uchun backend `develop` dan deploy qilinadi.

---

## 3-qadam. Serverga kirish [Mac]

```bash
ssh -o ServerAliveInterval=60 javlon@189.31.40.217
```

Bundan keyingi buyruqlar **[VPS]** da.

---

## 4-qadam. Kodni serverga yuklab olish [VPS]

```bash
cd ~ && git clone https://github.com/javlon01n/Nova.git nova && cd nova && git checkout develop
```

```bash
cd ~ && git clone https://github.com/javlon01n/Nova-frontend.git nova-web
```

> Agar parol so'rasa: VPS'dagi GitHub token NOVA repolariga ruxsat bermagan bo'ladi. GitHub → Settings → Developer settings → Fine-grained tokens → `nexhire-vps` → Repository access ga `Nova` va `Nova-frontend` ni qo'shing.

---

## 5-qadam. Backend `.env` [VPS]

Avval ikkita yangi maxfiy kalit yarating (natijasini nusxalab oling):

```bash
openssl rand -hex 32
```

```bash
openssl rand -hex 32
```

Faylni oching:

```bash
cd ~/nova && nano .env
```

Ichiga quyidagini yozing (`<...>` joylarini o'zingiznikiga almashtiring):

```
MONGO_URL=<Mac'dagi .env dagi MONGO_URL ning o'zi>
SECRET_TOKEN=<1-openssl natijasi>
SESSION_SECRET=<2-openssl natijasi>
CORS_ORIGINS=https://novauz.online,https://www.novauz.online
```

Saqlash: `Ctrl+O`, `Enter`, chiqish: `Ctrl+X`. Keyin faylni faqat o'zingiz o'qiydigan qiling:

```bash
chmod 600 .env
```

Rasmlar papkasi container ichidagi foydalanuvchiga tegishli bo'lishi kerak:

```bash
mkdir -p uploads/members uploads/products && sudo chown -R 1000:1000 uploads
```

---

## 6-qadam. Backendni ishga tushirish [VPS]

```bash
cd ~/nova && docker compose up -d --build
```

Tekshirish (`MongoDB connection succeed` chiqishi kerak; chiqish uchun `Ctrl+C`):

```bash
docker compose logs -f api
```

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3010/admin/login
```

`200` chiqsa backend ishlayapti.

---

## 7-qadam. Frontendni ishga tushirish [VPS]

```bash
cd ~/nova-web && echo "REACT_APP_API_URL=https://api.novauz.online" > .env
```

```bash
docker compose up -d --build
```

(Birinchi build 3–5 daqiqa oladi.)

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3011/
```

`200` chiqsa frontend ishlayapti.

---

## 8-qadam. Nginx (domenni containerlarga ulash) [VPS]

```bash
sudo cp ~/nova/deploy/nova.nginx.conf /etc/nginx/sites-available/nova.conf
```

```bash
sudo ln -s /etc/nginx/sites-available/nova.conf /etc/nginx/sites-enabled/nova.conf
```

```bash
sudo nginx -t
```

`syntax is ok` va `test is successful` chiqsa:

```bash
sudo systemctl reload nginx
```

Endi `http://novauz.online` brauzerda ochilishi kerak (hali HTTPS emas).

---

## 9-qadam. HTTPS (bepul SSL sertifikat) [VPS]

> 1-qadamdagi DNS ishlay boshlagandan keyingina qiling.

```bash
sudo certbot --nginx -d novauz.online -d www.novauz.online -d api.novauz.online
```

"Redirect HTTP to HTTPS" so'rasa, **2 (Redirect)** ni tanlang.

---

## 10-qadam. Tekshirish (brauzerda)

1. https://novauz.online — sayt ochiladi, mahsulotlar va rasmlar ko'rinadi.
2. Ro'yxatdan o'tish / login ishlaydi, savatga qo'shib buyurtma berish mumkin.
3. https://api.novauz.online/admin — admin panelga eski admin nick va paroli bilan kiriladi.

---

## Keyinchalik yangilash

Mac'da o'zgartirib, commit va push qiling (backend → `develop`, frontend → `master`). Keyin **[VPS]** da:

```bash
cd ~/nova && bash deploy.sh
```

```bash
cd ~/nova-web && bash deploy.sh
```

> `deploy.sh` ni **faqat VPS'da** ishlating, Mac'da emas.

## Muammo bo'lsa

- Loglar: `cd ~/nova && docker compose logs --tail=100 api`
- Containerlar holati: `docker ps`
- Nginx xatolari: `sudo tail -50 /var/log/nginx/error.log`
