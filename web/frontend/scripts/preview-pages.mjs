import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../out/", import.meta.url)));
const prefix = process.env.RESEARCH_BASE_PATH ?? "/sam";
const port = Number(process.env.RESEARCH_PREVIEW_PORT ?? 4173);
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2",
  ".svg": "image/svg+xml", ".ico": "image/x-icon",
};

await stat(resolve(root, "index.html"));
createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    if (prefix && url.pathname === prefix) {
      response.writeHead(308, { Location: prefix + "/" + url.search }).end();
      return;
    }
    if (!url.pathname.startsWith(prefix + "/")) throw new Error("Outside base path");
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    let file = resolve(root, "." + path);
    if (file !== root && !file.startsWith(root + sep)) throw new Error("Outside export");
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith("/")) {
        response.writeHead(308, { Location: url.pathname + "/" + url.search }).end();
        return;
      }
      file = resolve(file, "index.html");
    }
    const content = await readFile(file);
    response.writeHead(200, { "Content-Type": mime[extname(file)] ?? "application/octet-stream" });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch {
    response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    response.end(await readFile(resolve(root, "404.html"), "utf8"));
  }
}).listen(port, "127.0.0.1", () => console.log(`Static preview at http://127.0.0.1:${port}${prefix}/`));
