import type { Server } from "bun";
import { getFormEntry, type FormResult } from "./form-store";
import { validateSubmission } from "./schema";

let server: Server | null = null;
let spaHtml: string = "";

export function setSPAHtml(html: string): void {
  spaHtml = html;
}

export function getServerPort(): number {
  return server?.port ?? 0;
}

export function startHTTPServer(): number {
  if (server) return server.port;

  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0, // random available port
    async fetch(req) {
      const url = new URL(req.url);
      const pathname = url.pathname;

      // SPA: any single-segment path (excluding root and favicon)
      if (pathname.match(/^\/[^/]+$/) && pathname !== "/favicon.ico") {
        return new Response(spaHtml, {
          headers: { "Content-Type": "text/html" },
        });
      }

      // API: /api/form/{formId} — check AFTER SPA so /api doesn't match SPA
      const formApiMatch = pathname.match(/^\/api\/form\/(.+)$/);
      if (formApiMatch) {
        const formId = formApiMatch[1];
        const entry = getFormEntry(formId);
        if (!entry) {
          return new Response(JSON.stringify({ error: "Form not found or expired" }), {
            status: 410,
            headers: { "Content-Type": "application/json" },
          });
        }

        if (req.method === "GET") {
          return new Response(
            JSON.stringify({
              schema: entry.schema,
              uiOptions: entry.uiOptions,
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }

        if (req.method === "POST") {
          const body = await req.json();
          const data = body.data;

          const validation = validateSubmission(data, entry.schema);
          if (!validation.success) {
            return new Response(
              JSON.stringify({ errors: validation.errors }),
              { status: 422, headers: { "Content-Type": "application/json" } }
            );
          }

          const result: FormResult = { action: "accept", data: validation.data };
          entry.resolve(result);
          return new Response(JSON.stringify({ success: true }), {
            headers: { "Content-Type": "application/json" },
          });
        }

        if (req.method === "DELETE") {
          entry.resolve({ action: "cancel", data: null });
          return new Response(JSON.stringify({ success: true }), {
            headers: { "Content-Type": "application/json" },
          });
        }
      }

      return new Response("Not found", { status: 404 });
    },
  });

  return server.port;
}

export function stopHTTPServer(): void {
  if (server) {
    server.stop();
    server = null;
  }
}
