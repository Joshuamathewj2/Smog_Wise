import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(process.cwd(), "src");

interface SourceFile {
  relPath: string;
  content: string;
  lineCount: number;
}

function collectSourceFiles(dir: string): SourceFile[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: SourceFile[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      const content = fs.readFileSync(full, "utf8");
      files.push({
        relPath: path.relative(process.cwd(), full).replace(/\\/g, "/"),
        content,
        lineCount: content.split(/\r?\n/).length,
      });
    }
  }
  return files;
}

/**
 * Unidirectional architectural layers (bottom -> top).
 * Lower layers must never import from higher layers.
 */
const LAYER_HEIGHT: readonly { prefix: string; height: number }[] = [
  { prefix: "src/types/", height: 0 },
  { prefix: "src/constants/", height: 1 },
  { prefix: "src/lib/", height: 2 },
  { prefix: "src/hooks/", height: 3 },
  { prefix: "src/components/", height: 4 },
  { prefix: "src/app/", height: 5 },
];

function getLayerHeight(relPath: string): number {
  const match = LAYER_HEIGHT.find((l) => relPath.startsWith(l.prefix));
  return match ? match.height : -1;
}

function resolveImportLayer(importerPath: string, specifier: string): number {
  if (specifier.startsWith("@/")) {
    return getLayerHeight(`src/${specifier.slice(2)}`);
  }
  if (specifier.startsWith(".")) {
    const resolved = path
      .normalize(path.join(path.dirname(importerPath), specifier))
      .replace(/\\/g, "/");
    return getLayerHeight(resolved);
  }
  return -1;
}

describe("SOLID Architectural & Code Quality Invariants", () => {
  const sourceFiles = collectSourceFiles(SRC_ROOT);

  it("keeps every TypeScript/TSX file in src/ at or under 250 lines and SmogWiseApp under 150 lines", () => {
    const oversized = sourceFiles.filter((f) => f.lineCount > 250);
    expect(oversized.map((f) => `${f.relPath} (${f.lineCount})`)).toEqual([]);

    const appRoot = sourceFiles.find((f) => f.relPath === "src/components/SmogWiseApp.tsx");
    expect(appRoot).toBeDefined();
    expect(appRoot!.lineCount).toBeLessThan(150);
  });

  it("requires every src/ module to open with a single-responsibility doc comment", () => {
    const undocumented = sourceFiles.filter((f) => !f.content.trimStart().startsWith("/**"));
    expect(undocumented.map((f) => f.relPath)).toEqual([]);
  });

  it("forbids explicit any, ts-ignore, and raw console calls in src/", () => {
    const violations: string[] = [];
    for (const file of sourceFiles) {
      if (/:\s*any\b|\bas\s+any\b/.test(file.content)) {
        violations.push(`${file.relPath}: explicit any`);
      }
      if (/@ts-ignore|@ts-nocheck/.test(file.content)) {
        violations.push(`${file.relPath}: ts-ignore`);
      }
      if (/\bconsole\.(log|warn|error|debug)\s*\(/.test(file.content)) {
        violations.push(`${file.relPath}: console call`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("enforces strict unidirectional layer imports (types -> constants -> lib -> hooks -> components -> app)", () => {
    const upwardImports: string[] = [];

    for (const file of sourceFiles) {
      const ownHeight = getLayerHeight(file.relPath);
      expect(ownHeight).toBeGreaterThanOrEqual(0);

      const importRegex = /from\s+["']([^"']+)["']/g;
      let match: RegExpExecArray | null;
      while ((match = importRegex.exec(file.content)) !== null) {
        const spec = match[1];
        const targetHeight = resolveImportLayer(file.relPath, spec);
        if (targetHeight > ownHeight) {
          upwardImports.push(`${file.relPath} (L${ownHeight}) -> ${spec} (L${targetHeight})`);
        }
      }
    }
    expect(upwardImports).toEqual([]);
  });
});
