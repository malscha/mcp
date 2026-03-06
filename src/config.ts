export class Config {
  readonly serverName: string;
  readonly dbPath: string;
  readonly host: string;
  readonly port: number;
  readonly transport: "sse" | "stdio";

  constructor() {
    this.serverName = process.env.SERVER_NAME ?? "mcp-storage";
    this.dbPath = process.env.DB_PATH ?? "data/storage.db";
    this.host = process.env.HOST ?? "127.0.0.1";
    this.port = parseInt(process.env.PORT ?? "8000", 10);
    this.transport = (process.env.TRANSPORT ?? "sse") as "sse" | "stdio";
  }
}
