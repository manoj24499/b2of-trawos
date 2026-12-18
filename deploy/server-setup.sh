#!/usr/bin/env bash
# One-time setup on a fresh Ubuntu 22.04/24.04 server. Run as a sudo user:  bash server-setup.sh
set -euo pipefail
DB_PASS="${DB_PASS:?set DB_PASS to a new database password}"

sudo apt-get update
sudo apt-get install -y nginx postgresql postgresql-client certbot python3-certbot-nginx ufw git curl
# Node 22 LTS + pm2
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# Database: its own user, reachable only from this machine
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
CREATE USER littlescholars WITH PASSWORD '${DB_PASS}';
CREATE DATABASE little_scholars OWNER littlescholars;
SQL

# Firewall: SSH and web only (Postgres stays closed)
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw --force enable

sudo mkdir -p /srv/little-scholars /var/backups/little-scholars
sudo chown "$USER": /srv/little-scholars /var/backups/little-scholars
echo "Done. Next: put the code in /srv/little-scholars, create .env, then run deploy/deploy.sh"
