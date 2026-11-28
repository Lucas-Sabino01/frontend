import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, "..");

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");

const IGNORE_DIRS = new Set(["node_modules", "dist", ".git"]);
const TARGET_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".html"]);
const PRESERVE_PRAGMA_RE = /\/\/\/\s*<(?:reference|amd-)|@(?:ts-ignore|ts-expect-error|ts-nocheck|ts-check)|eslint-disable/;

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, out);
    } else if (fullPath !== __filename && TARGET_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      out.push(fullPath);
    }
  }
  return out;
}

function scanJsTriviaComments(trivia) {
  const ranges = [];
  let i = 0;
  while (i < trivia.length) {
    if (trivia[i] === "/" && trivia[i + 1] === "/") {
      let end = i + 2;
      while (end < trivia.length && trivia[end] !== "\n" && trivia[end] !== "\r") end++;
      ranges.push({ pos: i, end });
      i = end;
    } else if (trivia[i] === "/" && trivia[i + 1] === "*") {
      let end = i + 2;
      while (end < trivia.length && !(trivia[end] === "*" && trivia[end + 1] === "/")) end++;
      end = Math.min(trivia.length, end + 2);
      ranges.push({ pos: i, end });
      i = end;
    } else {
      i++;
    }
  }
  return ranges;
}

function applyRemovals(code, removals) {
  if (removals.length === 0) return code;
  const sorted = removals.slice().sort((a, b) => b.start - a.start);
  let out = code;

  for (const r of sorted) {
    const s = r.start;
    const e = r.end;

    let lineStart = s;
    while (lineStart > 0 && (out[lineStart - 1] === " " || out[lineStart - 1] === "\t")) {
      lineStart--;
    }
    const isAtLineStart = lineStart === 0 || out[lineStart - 1] === "\n";

    let lineEnd = e;
    while (lineEnd < out.length && (out[lineEnd] === " " || out[lineEnd] === "\t")) {
      lineEnd++;
    }
    const hasCrlf = out[lineEnd] === "\r" && out[lineEnd + 1] === "\n";
    const hasLf = out[lineEnd] === "\n";
    const isAtLineEnd = lineEnd === out.length || hasCrlf || hasLf;

    if (isAtLineStart && isAtLineEnd) {
      if (hasCrlf) lineEnd += 2;
      else if (hasLf) lineEnd += 1;
      out = out.slice(0, lineStart) + out.slice(lineEnd);
    } else if (isAtLineEnd) {
      out = out.slice(0, lineStart) + out.slice(lineEnd);
    } else {
      const needSpace =
        s > 0 &&
        e < out.length &&
        !/\s/.test(out[s - 1]) &&
        !/\s/.test(out[e]);
      out = out.slice(0, s) + (needSpace ? " " : "") + out.slice(e);
    }
  }

  return out;
}

function collapseBlankLines(code, eol) {
  return code.replace(/(?:\r?\n){3,}/g, `${eol}${eol}`);
}

function stripTsOrJs(code, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const kind =
    ext === ".tsx"
      ? ts.ScriptKind.TSX
      : ext === ".jsx"
        ? ts.ScriptKind.JSX
        : ext === ".ts"
          ? ts.ScriptKind.TS
          : ts.ScriptKind.JS;

  const sf = ts.createSourceFile(filePath, code, ts.ScriptTarget.Latest, true, kind);
  const removals = [];
  const seenStarts = new Set();

  function addRemoval(start, end) {
    if (seenStarts.has(start)) return;
    seenStarts.add(start);
    removals.push({ start, end });
  }

  function collectTriviaBefore(fullStart, start) {
    if (start <= fullStart) return;
    const trivia = code.slice(fullStart, start);
    for (const r of scanJsTriviaComments(trivia)) {
      const raw = trivia.slice(r.pos, r.end);
      if (!PRESERVE_PRAGMA_RE.test(raw)) {
        addRemoval(fullStart + r.pos, fullStart + r.end);
      }
    }
  }

  function visit(node) {
    if (ts.isJsxExpression(node) && !node.expression) {
      collectTriviaBefore(node.getFullStart(), node.getStart(sf));
      const start = node.getStart(sf);
      const end = node.getEnd();
      const raw = code.slice(start, end);
      if (!PRESERVE_PRAGMA_RE.test(raw)) {
        addRemoval(start, end);
      }
      return;
    }

    const children = node.getChildren(sf);
    if (children.length === 0) {
      if (node.kind !== ts.SyntaxKind.JsxText) {
        collectTriviaBefore(node.getFullStart(), node.getStart(sf));
      }
      return;
    }

    for (const child of children) {
      visit(child);
    }
  }

  visit(sf);

  if (removals.length === 0) {
    return { next: code, removed: 0 };
  }

  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  const stripped = collapseBlankLines(applyRemovals(code, removals), eol);

  const checkSf = ts.createSourceFile(filePath, stripped, ts.ScriptTarget.Latest, true, kind);
  if (checkSf.parseDiagnostics && checkSf.parseDiagnostics.length > 0) {
    const diag = checkSf.parseDiagnostics[0];
    throw new Error(`Parse diagnostic in ${filePath}: ${ts.flattenDiagnosticMessageText(diag.messageText, " ")}`);
  }

  return { next: stripped, removed: removals.length };
}

function stripCss(code) {
  const removals = [];
  let i = 0;
  let inSingle = false;
  let inDouble = false;

  while (i < code.length) {
    const ch = code[i];
    if (inSingle) {
      if (ch === "\\") i += 2;
      else {
        if (ch === "'") inSingle = false;
        i++;
      }
    } else if (inDouble) {
      if (ch === "\\") i += 2;
      else {
        if (ch === '"') inDouble = false;
        i++;
      }
    } else if (ch === "'") {
      inSingle = true;
      i++;
    } else if (ch === '"') {
      inDouble = true;
      i++;
    } else if (ch === "/" && code[i + 1] === "*") {
      let end = i + 2;
      while (end < code.length && !(code[end] === "*" && code[end + 1] === "/")) {
        end++;
      }
      end = Math.min(code.length, end + 2);
      const raw = code.slice(i, end);
      if (!PRESERVE_PRAGMA_RE.test(raw)) {
        removals.push({ start: i, end });
      }
      i = end;
    } else {
      i++;
    }
  }

  if (removals.length === 0) {
    return { next: code, removed: 0 };
  }

  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  return {
    next: collapseBlankLines(applyRemovals(code, removals), eol),
    removed: removals.length,
  };
}

function stripHtml(code) {
  const removals = [];
  let i = 0;

  while (i < code.length) {
    if (code.startsWith("<!--", i)) {
      const closeIdx = code.indexOf("-->", i + 4);
      const end = closeIdx === -1 ? code.length : closeIdx + 3;
      removals.push({ start: i, end });
      i = end;
    } else if (code[i] === "<" && /^<(script|style)\b/i.test(code.slice(i, i + 10))) {
      const match = code.slice(i).match(/^<(script|style)\b[^>]*>/i);
      if (match) {
        const tag = match[1].toLowerCase();
        const closeRe = new RegExp(`</${tag}\\s*>`, "i");
        const bodyStart = i + match[0].length;
        const closeMatch = closeRe.exec(code.slice(bodyStart));
        i = closeMatch ? bodyStart + closeMatch.index + closeMatch[0].length : code.length;
      } else {
        i++;
      }
    } else {
      i++;
    }
  }

  if (removals.length === 0) {
    return { next: code, removed: 0 };
  }

  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  return {
    next: collapseBlankLines(applyRemovals(code, removals), eol),
    removed: removals.length,
  };
}

function processFile(filePath) {
  const code = fs.readFileSync(filePath, "utf8");
  const ext = path.extname(filePath).toLowerCase();

  if (ext === ".css") return stripCss(code);
  if (ext === ".html") return stripHtml(code);
  return stripTsOrJs(code, filePath);
}

const files = collectFiles(FRONTEND_ROOT);
let modifiedFiles = 0;
let totalRemoved = 0;

for (const filePath of files) {
  const { next, removed } = processFile(filePath);
  if (removed > 0) {
    modifiedFiles++;
    totalRemoved += removed;
    const rel = path.relative(FRONTEND_ROOT, filePath).replaceAll("\\", "/");
    console.log(`${DRY_RUN ? "[dry-run] " : ""}${rel}: ${removed} comentário(s)`);
    if (!DRY_RUN) {
      fs.writeFileSync(filePath, next, "utf8");
    }
  }
}

console.log(
  `\nResumo (${DRY_RUN ? "simulação" : "aplicado"}): ${totalRemoved} comentário(s) removido(s) em ${modifiedFiles} arquivo(s) analisando ${files.length} arquivos.`
);
