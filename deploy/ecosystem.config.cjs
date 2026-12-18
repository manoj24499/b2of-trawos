// pm2 process. Secrets live in /srv/little-scholars/.env (loaded by Next itself), not here.
module.exports = {
  apps: [{
    name: "little-scholars",
    cwd: "/srv/little-scholars",
    script: "node_modules/next/dist/bin/next",
    args: "start -p 3200 -H 127.0.0.1",   // only nginx can reach it
    env: { NODE_ENV: "production" },
    max_memory_restart: "600M",
    kill_timeout: 8000,
  }],
};
