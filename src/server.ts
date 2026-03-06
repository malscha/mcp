import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import express from "express";

import { Config } from "./config.js";
import { Database } from "./database.js";
import { StorageTools } from "./tools/storage.js";

export class MCPServer {
  private readonly config: Config;
  private readonly mcp: McpServer;
  private readonly db: Database;

  constructor(config: Config) {
    this.config = config;
    this.mcp = new McpServer({ name: config.serverName, version: "1.0.0" });
    this.db = new Database(config.dbPath);
    this.registerTools();
  }

  private registerTools(): void {
    new StorageTools(this.mcp, this.db);
    // Add more tool groups here, e.g.:
    // new NotesTools(this.mcp, this.db);
    // new WeatherTools(this.mcp);
  }

  async run(): Promise<void> {
    if (this.config.transport === "stdio") {
      await this.runStdio();
    } else {
      await this.runSSE();
    }
  }

  private async runStdio(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.mcp.connect(transport);
  }

  private async runSSE(): Promise<void> {
    const { host, port } = this.config;
    const app = express();
    app.use(express.json());

    const transports: Record<string, SSEServerTransport> = {};

    app.get("/sse", async (_req, res) => {
      const transport = new SSEServerTransport("/messages", res);
      transports[transport.sessionId] = transport;
      res.on("close", () => delete transports[transport.sessionId]);
      await this.mcp.connect(transport);
    });

    app.post("/messages", async (req, res) => {
      const sessionId = req.query.sessionId as string;
      const transport = transports[sessionId];
      if (!transport) {
        res.status(404).json({ error: "Session not found" });
        return;
      }
      await transport.handlePostMessage(req, res);
    });

    app.listen(port, host, () => {
      console.log(`MCP server listening on http://${host}:${port}/sse`);
    });
  }
}
