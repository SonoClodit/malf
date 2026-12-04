import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      const contentType = normalized.headers.get("content-type") ?? "";
      if (!contentType.includes("text/html")) return normalized;
      const html = await normalized.text();
      const tags = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
      const entryTag = tags.find((tag) => /rel=["']modulepreload["']/i.test(tag) && /href=["'][^"']*index-[^"']+\.js["']/i.test(tag));
      const entry = entryTag?.match(/href=["']([^"']+)["']/i)?.[1];
      if (!entry || /<script\b[^>]*type=["']module["']/i.test(html)) return new Response(html, { status: normalized.status, headers: normalized.headers });
      const tag = String.fromCharCode(60) + 'script type="module" src="' + entry + '"' + String.fromCharCode(62) + String.fromCharCode(60) + '/script' + String.fromCharCode(62);
      const output = html.replace(/<\/body>/i, tag + '</body>');
      const headers = new Headers(normalized.headers);
      headers.delete('content-length'); headers.delete('content-encoding'); headers.delete('etag');
      return new Response(output, { status: normalized.status, headers });
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
