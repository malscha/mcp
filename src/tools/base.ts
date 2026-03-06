import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export abstract class BaseTools {
  protected readonly server: McpServer;

  constructor(server: McpServer) {
    this.server = server;
  }

  protected abstract register(): void;
}
