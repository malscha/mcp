import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { Database } from "../database.js";
import { BaseTools } from "./base.js";

export class StorageTools extends BaseTools {
  private readonly db: Database;

  constructor(server: McpServer, db: Database) {
    super(server);
    this.db = db;
    this.register();
  }

  protected register(): void {
    this.server.tool(
      "storage_set",
      "Store a value under the given key (creates or overwrites).",
      { key: z.string(), value: z.string() },
      async ({ key, value }) => {
        await this.db.set(key, value);
        return { content: [{ type: "text", text: `Stored key '${key}'.` }] };
      }
    );

    this.server.tool(
      "storage_get",
      "Retrieve the value stored under the given key.",
      { key: z.string() },
      async ({ key }) => {
        const value = await this.db.get(key);
        const text = value !== null ? value : `Key '${key}' not found.`;
        return { content: [{ type: "text", text }] };
      }
    );

    this.server.tool(
      "storage_delete",
      "Delete the value stored under the given key.",
      { key: z.string() },
      async ({ key }) => {
        const deleted = await this.db.delete(key);
        const text = deleted ? `Deleted key '${key}'.` : `Key '${key}' not found.`;
        return { content: [{ type: "text", text }] };
      }
    );

    this.server.tool(
      "storage_list",
      "List all stored keys in alphabetical order.",
      {},
      async () => {
        const keys = await this.db.listKeys();
        const text = keys.length > 0 ? keys.join("\n") : "(no keys stored)";
        return { content: [{ type: "text", text }] };
      }
    );
  }
}
