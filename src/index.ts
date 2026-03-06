import { Config } from "./config.js";
import { MCPServer } from "./server.js";

const config = new Config();
const server = new MCPServer(config);
server.run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
