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
      const preloadMarker = 'rel="modulepreload"';
      const markerIndex = html.indexOf(preloadMarker);
      const tagStart = markerIndex >= 0 ? html.lastIndexOf('<link', markerIndex) : -1;
      const tagEnd = markerIndex >= 0 ? html.indexOf('>', markerIndex) : -1;
      const linkTag = tagStart >= 0 && tagEnd >= 0 ? html.slice(tagStart, tagEnd + 1) : '';
      const hrefStart = linkTag.indexOf('href="');
      const hrefEnd = hrefStart >= 0 ? linkTag.indexOf('"', hrefStart + 6) : -1;
      const entry = hrefStart >= 0 && hrefEnd > hrefStart ? linkTag.slice(hrefStart + 6, hrefEnd) : '';
      if (!entry.includes('index-') || !entry.endsWith('.js') || html.includes('<script type="module"')) return new Response(html, { status: normalized.status, headers: normalized.headers });
      const tag = '<script type="module" src="' + entry + '"></script>';
      const output = html.replace('</body>', tag + '</body>');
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
