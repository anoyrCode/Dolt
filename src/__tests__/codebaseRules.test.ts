import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";

const ROOT = join(__dirname, "..", "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" || name === "__mocks__" ? [] : sourceFiles(full);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

const files = [...sourceFiles(join(ROOT, "app")), ...sourceFiles(join(ROOT, "src"))];

function namesImportedFromReactNative(source: string): string[] {
  const names: string[] = [];
  for (const match of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*"react-native"/g)) {
    for (const part of match[1].split(",")) {
      const name = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0];
      if (name) names.push(name);
    }
  }
  return names;
}

function filesImporting(name: string, allowedFile: string): string[] {
  return files
    .filter((file) => !file.endsWith(allowedFile))
    .filter((file) => namesImportedFromReactNative(readFileSync(file, "utf8")).includes(name))
    .map((file) => relative(ROOT, file));
}

describe("codebase rules", () => {
  it("renders all text through the app's Text component (Inter, §19)", () => {
    expect(filesImporting("Text", join("components", "ui", "Text.tsx"))).toEqual([]);
  });

  it("uses Touchable for every pressable control (§32)", () => {
    expect(filesImporting("Pressable", join("components", "ui", "Touchable.tsx"))).toEqual([]);
  });
});
