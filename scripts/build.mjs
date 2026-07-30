import {
  cp,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const sourceDirectory = path.join(projectDirectory, "public");
const outputDirectory = path.join(projectDirectory, "dist");
const checkOnly = process.argv.includes("--check");

const githubFileLimit = 100 * 1024 * 1024;
const cloudflareFileLimit = 25 * 1024 * 1024;
const cloudflareFileCountLimit = 20_000;
const textExtensions = new Set([".css", ".html", ".js"]);
const assetExtensions =
  "(?:css|gif|html|ico|jpe?g|js|mp4|png|svg|ttf|webm|webp|woff2?)";

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

async function collectFiles(directory, relativeDirectory = "") {
  const entries = await readdir(path.join(directory, relativeDirectory), {
    withFileTypes: true,
  });
  const files = [];

  for (const entry of entries) {
    const relativePath = path.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(directory, relativePath)));
    } else if (entry.isFile()) {
      files.push(relativePath);
    }
  }

  return files;
}

function extractReferences(contents, extension) {
  const references = new Set();
  const patterns = [];

  if (extension === ".html") {
    patterns.push(/\b(?:href|poster|src)=["']([^"'#]+)["']/gi);
  }

  if (extension === ".css") {
    patterns.push(/url\(\s*["']?([^"')]+)["']?\s*\)/gi);
  }

  if (extension === ".js") {
    patterns.push(
      new RegExp(
        `["']([^"'?#]+\\.${assetExtensions})(?:[?#][^"']*)?["']`,
        "gi",
      ),
    );
  }

  for (const pattern of patterns) {
    for (const match of contents.matchAll(pattern)) {
      references.add(match[1]);
    }
  }

  return references;
}

function normalizeReference(reference, sourceFile) {
  if (
    /^(?:data:|https?:|blob:|mailto:|tel:|#)/i.test(reference) ||
    reference.startsWith("//")
  ) {
    return null;
  }

  const withoutSuffix = reference.split(/[?#]/, 1)[0].replaceAll("\\", "/");
  const decoded = decodeURIComponent(withoutSuffix);

  if (decoded.startsWith("/")) {
    return path.posix.normalize(decoded.slice(1));
  }

  const sourceExtension = path.posix.extname(toPosix(sourceFile)).toLowerCase();
  const baseDirectory =
    sourceExtension === ".js" ? "" : path.posix.dirname(toPosix(sourceFile));
  return path.posix.normalize(path.posix.join(baseDirectory, decoded));
}

async function validateSite() {
  const files = await collectFiles(sourceDirectory);
  const exactPaths = new Set(files.map(toPosix));
  const errors = [];
  let totalBytes = 0;

  if (!exactPaths.has("index.html")) {
    errors.push("缺少 public/index.html。");
  }

  if (files.length > cloudflareFileCountLimit) {
    errors.push(
      `文件数量 ${files.length} 超过 Cloudflare Pages 的 ${cloudflareFileCountLimit} 个文件上限。`,
    );
  }

  for (const relativePath of files) {
    const absolutePath = path.join(sourceDirectory, relativePath);
    const metadata = await stat(absolutePath);
    const displayPath = toPosix(relativePath);
    totalBytes += metadata.size;

    if (metadata.size > githubFileLimit) {
      errors.push(`${displayPath} 超过 GitHub 的 100 MiB 单文件限制。`);
    }
    if (metadata.size > cloudflareFileLimit) {
      errors.push(`${displayPath} 超过 Cloudflare Pages 的 25 MiB 单文件限制。`);
    }

    const extension = path.extname(relativePath).toLowerCase();
    if (!textExtensions.has(extension)) {
      continue;
    }

    const contents = await readFile(absolutePath, "utf8");
    if (
      /file:\/\/|(?:^|["'(\s])[A-Za-z]:[\\/]|(?:localhost|127\.0\.0\.1)(?=[:/])/im.test(
        contents,
      )
    ) {
      errors.push(`${displayPath} 含有本机专用地址或绝对文件路径。`);
    }

    for (const reference of extractReferences(contents, extension)) {
      const normalized = normalizeReference(reference, relativePath);
      if (!normalized) {
        continue;
      }
      if (normalized.startsWith("../")) {
        errors.push(`${displayPath} 的资源路径越过了发布目录：${reference}`);
      } else if (!exactPaths.has(normalized)) {
        const caseInsensitiveMatch = [...exactPaths].find(
          (candidate) => candidate.toLowerCase() === normalized.toLowerCase(),
        );
        if (caseInsensitiveMatch) {
          errors.push(
            `${displayPath} 的路径大小写不一致：${reference}（实际为 ${caseInsensitiveMatch}）`,
          );
        } else {
          errors.push(`${displayPath} 引用了不存在的资源：${reference}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error("站点检查失败：");
    for (const error of errors) {
      console.error(`- ${error}`);
    }
    process.exitCode = 1;
    return null;
  }

  return { fileCount: files.length, totalBytes };
}

const result = await validateSite();
if (!result) {
  process.exit();
}

const sizeInMiB = (result.totalBytes / 1024 / 1024).toFixed(2);
console.log(`站点检查通过：${result.fileCount} 个文件，${sizeInMiB} MiB。`);

if (!checkOnly) {
  await rm(outputDirectory, { recursive: true, force: true });
  await mkdir(outputDirectory, { recursive: true });
  await cp(sourceDirectory, outputDirectory, { recursive: true });
  console.log(`已生成 Cloudflare 发布目录：${outputDirectory}`);
}
