import { Database } from "bun:sqlite";
import { readdir, readFile } from "fs/promises";
import { join } from "path";

const DB_PATH = "sqlite.db";
const MIGRATIONS_DIR = join(import.meta.dir, "../../drizzle");

const db = new Database(DB_PATH);
db.run("PRAGMA journal_mode = WAL");
db.run("PRAGMA foreign_keys = ON");

// Create migrations tracking table
db.run(`
  CREATE TABLE IF NOT EXISTS __drizzle_migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )
`);

// Get already applied migrations
const applied = db
  .query("SELECT hash FROM __drizzle_migrations")
  .all()
  .map((row: any) => row.hash);

// Read and sort migration files
const files = (await readdir(MIGRATIONS_DIR))
  .filter((f) => f.endsWith(".sql"))
  .sort();

console.log(`Found ${files.length} migration(s), ${applied.length} already applied`);

let newMigrations = 0;
for (const file of files) {
  const hash = file.replace(".sql", "");
  if (applied.includes(hash)) {
    continue;
  }

  const sql = await readFile(join(MIGRATIONS_DIR, file), "utf-8");

  // Split by Drizzle's statement breakpoint marker
  const statements = sql
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);

  db.transaction(() => {
    for (const stmt of statements) {
      db.run(stmt);
    }
    db.run(
      "INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)",
      [hash, Date.now()]
    );
  })();

  console.log(`✓ Applied: ${file}`);
  newMigrations++;
}

if (newMigrations === 0) {
  console.log("No new migrations to apply.");
} else {
  console.log(`Applied ${newMigrations} new migration(s).`);
}

db.close();