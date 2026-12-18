# Deploying Little Scholars (Ubuntu + nginx + pm2 + PostgreSQL)

Nothing here has been run against a real server yet. Do the steps in order and check each one.

## What you need first
- An Ubuntu 22.04/24.04 server with a sudo user, and a domain pointing at it (an `A` record).
- A real SMS provider. Until one is built the app will refuse to start in production by design.
  (A quick way to test everything else: temporarily set `SMS_PROVIDER` to anything other than empty or `console`
  in a staging copy. Codes then fail to send, so logins won't work, but the pages and admin will.)

## 1. One-time server setup
```
DB_PASS='choose-a-long-password' bash deploy/server-setup.sh
```
Installs nginx, PostgreSQL, Node 22, pm2, certbot, a firewall (SSH + web only) and creates the database.

## 2. Code and settings
```
git clone <your repo url> /srv/little-scholars
cd /srv/little-scholars
cp deploy/env.production.example .env && chmod 600 .env && nano .env
```
Fill in every value. `DATABASE_URL` uses the `DB_PASS` from step 1.

## 3. First release
```
bash deploy/deploy.sh
npx prisma db seed          # creates the program and your first admin (ADMIN_EMAIL / ADMIN_PASSWORD)
```
Then delete `ADMIN_PASSWORD` from `.env`. Start on boot: `pm2 startup` and run the command it prints.

## 4. HTTPS
```
sudo cp deploy/nginx.conf /etc/nginx/sites-available/little-scholars   # edit the domain first
sudo ln -s /etc/nginx/sites-available/little-scholars /etc/nginx/sites-enabled/
sudo certbot --nginx -d your.domain
sudo nginx -t && sudo systemctl reload nginx
```
Add the `limit_req_zone` line from the file to the `http {}` block in `/etc/nginx/nginx.conf`.

## 5. Nightly jobs
`crontab -e` and paste `deploy/cron.example`. Also copy `/var/backups/little-scholars` off the server and try one restore:
`pg_restore --clean --no-owner -d little_scholars_test file.dump`

## 6. Check it
- `https://your.domain/api/health` returns `{"ok":true}`.
- Sign in at `/admin/login`, set the real program dates, then pair the tablet at `/kiosk/pair` with `KIOSK_PAIR_CODE`.
- Do a full test with a real phone: register, check in at the kiosk, check out.

## Updating
`cd /srv/little-scholars && bash deploy/deploy.sh` (pulls, migrates, builds, backs up, reloads with no downtime).
Rollback: `git checkout <previous commit> && bash deploy/deploy.sh` (restore the backup too if a migration changed data).

## Notes
- The app listens on 127.0.0.1:3200 only; nginx is the single way in. Use a different port from the check-in app if both run on one machine.
- Photos live in the database, so backups include them.
- The monitor/uptime check should call `/api/health` (503 means the database is down).
