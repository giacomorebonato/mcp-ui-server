import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { createFormEntry } from "./form-store";
import { startHTTPServer } from "./server";
import { openBrowser } from "./browser";

export function registerRenderFormTool(server: McpServer): void {
  server.tool(
    "render_form",
    "Render a structured input form in the browser. Opens a localhost form for the user to fill, then returns the submitted data.",
    {
      schema: z.record(z.unknown()).describe("JSON Schema defining the form fields"),
      uiOptions: z
        .object({
          title: z.string().optional().describe("Form title"),
          description: z.string().optional().describe("Form description"),
          submitLabel: z.string().optional().describe("Submit button label (default: Submit)"),
          cancelLabel: z.string().optional().describe("Cancel button label (default: Cancel)"),
          timeout: z.number().optional().describe("Timeout in seconds (default: 300)"),
        })
        .optional()
        .describe("UI customization options"),
    },
    async ({ schema, uiOptions }) => {
      const port = startHTTPServer();
      const { formId, promise } = createFormEntry(schema, uiOptions ?? {});

      const url = `http://localhost:${port}/${formId}`;
      const opened = await openBrowser(url);

      if (!opened) {
        return {
          content: [
            {
              type: "text",
              text: `Open this URL in your browser: ${url}`,
            },
          ],
        };
      }

      const formResult = await promise;

      if (formResult.action === "cancel") {
        return {
          content: [
            {
              type: "text",
              text: formResult.isError
                ? `Form input timed out.`
                : `Form input was cancelled.`,
            },
          ],
          isError: formResult.isError ?? false,
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ action: "accept", data: formResult.data }, null, 2),
          },
        ],
      };
    }
  );
}