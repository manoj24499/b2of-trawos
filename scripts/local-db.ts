// Dev-only local PostgreSQL (no system install). Data lives in ./.pgdata (gitignored).
// Run: npm run db:local   (keep it running while developing)
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";

const PORT = 5433;
const DATA = ".pgdata";

async function main() {
  const pg = new EmbeddedPostgres({ databaseDir: DATA, user: "postgres", password: "postgres", port: PORT, persistent: true });
  if (!existsSync(`${DATA}/PG_VERSION`)) await pg.initialise();
  await pg.start();
  try { await pg.createDatabase("little_scholars"); } catch { /* already exists */ }
  console.log(`Local Postgres ready: postgresql://postgres:postgres@localhost:${PORT}/little_scholars`);
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
main();
