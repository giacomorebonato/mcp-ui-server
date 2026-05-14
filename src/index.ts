import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerRenderFormTool } from "./tool";
import { setSPAHtml, stopHTTPServer } from "./server";

import spaHtml from "./spa-dist";

async function main() {
  const server = new McpServer(
    {
      name: "mcp-ui-server",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  setSPAHtml(spaHtml);
  registerRenderFormTool(server);

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error("mcp-ui-server running on stdio");

  process.on("SIGINT", () => {
    stopHTTPServer();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    stopHTTPServer();
    process.exit(0);
  });
}

main().catch(console.error);
