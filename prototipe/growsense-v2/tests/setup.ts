import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

/** Siapkan basis data uji: reset skema lalu terapkan db/schema.sql. */
export function siapkanDbUji() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL belum diatur");
  const sql = "DROP SCHEMA public CASCADE; CREATE SCHEMA public;\n" + readFileSync(path.join(__dirname, "../db/schema.sql"), "utf8");
  execSync(`psql "${url}" -v ON_ERROR_STOP=1 -q`, { input: sql, stdio: ["pipe", "ignore", "inherit"] });
  process.env.DATABASE_URL = url;
}
