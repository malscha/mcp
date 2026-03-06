import BetterSqlite3 from "better-sqlite3";
import { mkdirSync } from "fs";
import { dirname } from "path";

export class Database {
  private readonly db: BetterSqlite3.Database;

  constructor(dbPath: string) {
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new BetterSqlite3(dbPath);
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS store (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  set(key: string, value: string): void {
    this.db
      .prepare(
        `INSERT INTO store (key, value, updated_at)
         VALUES (?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET
           value      = excluded.value,
           updated_at = CURRENT_TIMESTAMP`
      )
      .run(key, value);
  }

  get(key: string): string | null {
    const row = this.db
      .prepare("SELECT value FROM store WHERE key = ?")
      .get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  delete(key: string): boolean {
    const result = this.db
      .prepare("DELETE FROM store WHERE key = ?")
      .run(key);
    return result.changes > 0;
  }

  listKeys(): string[] {
    const rows = this.db
      .prepare("SELECT key FROM store ORDER BY key")
      .all() as { key: string }[];
    return rows.map((r) => r.key);
  }
}
