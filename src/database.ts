import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname } from "path";

export class Database {
  private db: SqlJsDatabase | null = null;
  private readonly dbPath: string;
  private initialized = false;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;

    const SQL = await initSqlJs();
    let fileData: Uint8Array | null = null;

    try {
      const buffer = readFileSync(this.dbPath);
      fileData = new Uint8Array(buffer);
    } catch {
      // File doesn't exist yet, will create new database
    }

    this.db = new SQL.Database(fileData);
    this.initSchema();
    this.initialized = true;
  }

  private initSchema(): void {
    if (!this.db) throw new Error("Database not initialized");
    this.db.run(`
      CREATE TABLE IF NOT EXISTS store (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    this.save();
  }

  private save(): void {
    if (!this.db) throw new Error("Database not initialized");
    const data = this.db.export();
    writeFileSync(this.dbPath, Buffer.from(data));
  }

  async set(key: string, value: string): Promise<void> {
    await this.ensureInitialized();
    if (!this.db) throw new Error("Database not initialized");

    this.db.run(
      `INSERT INTO store (key, value, updated_at)
       VALUES (?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(key) DO UPDATE SET
         value      = excluded.value,
         updated_at = CURRENT_TIMESTAMP`,
      [key, value]
    );
    this.save();
  }

  async get(key: string): Promise<string | null> {
    await this.ensureInitialized();
    if (!this.db) throw new Error("Database not initialized");

    const stmt = this.db.prepare("SELECT value FROM store WHERE key = ?");
    stmt.bind([key]);

    if (stmt.step()) {
      const row = stmt.getAsObject() as { value: string };
      stmt.free();
      return row.value;
    }
    stmt.free();
    return null;
  }

  async delete(key: string): Promise<boolean> {
    await this.ensureInitialized();
    if (!this.db) throw new Error("Database not initialized");

    const stmt = this.db.prepare("SELECT COUNT(*) as count FROM store WHERE key = ?");
    stmt.bind([key]);
    stmt.step();
    const beforeCount = (stmt.getAsObject() as { count: number }).count;
    stmt.free();

    this.db.run("DELETE FROM store WHERE key = ?", [key]);
    this.save();

    return beforeCount > 0;
  }

  async listKeys(): Promise<string[]> {
    await this.ensureInitialized();
    if (!this.db) throw new Error("Database not initialized");

    const stmt = this.db.prepare("SELECT key FROM store ORDER BY key");
    const keys: string[] = [];

    while (stmt.step()) {
      const row = stmt.getAsObject() as { key: string };
      keys.push(row.key);
    }
    stmt.free();
    return keys;
  }
}
