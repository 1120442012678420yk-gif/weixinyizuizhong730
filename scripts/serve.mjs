import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const rootDirectory = existsSync(path.join(projectDirectory, "dist"))
  ? path.join(projectDirectory, "dist")
  : path.join(projectDirectory, "public");
const port = Number.parseInt(process.env.PORT ?? "4173", 10);

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".webp": "image/webp",
};

const securityHeaders = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: blob:; media-src 'self'; font-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

const server = createServer(async (request, response) => {
  try {
    const requestUrl = new URL(request.url ?? "/", "http://127.0.0.1");
    const decodedPath = decodeURIComponent(requestUrl.pathname);
    const requestedPath = decodedPath === "/" ? "index.html" : decodedPath.slice(1);
    let filePath = path.resolve(rootDirectory, requestedPath);

    if (
      filePath !== rootDirectory &&
      !filePath.startsWith(`${rootDirectory}${path.sep}`)
    ) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    let metadata;
    try {
      metadata = await stat(filePath);
    } catch {
      filePath = path.join(rootDirectory, "index.html");
      metadata = await stat(filePath);
    }

    if (!metadata.isFile()) {
      response.writeHead(404).end("Not Found");
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      ...securityHeaders,
      "Content-Length": metadata.size,
      "Content-Type": contentTypes[extension] ?? "application/octet-stream",
    });
    createReadStream(filePath).pipe(response);
  } catch (error) {
    response.writeHead(500).end("Internal Server Error");
    console.error(error);
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`本地预览：http://127.0.0.1:${port}/`);
  console.log(`正在提供：${rootDirectory}`);
});
