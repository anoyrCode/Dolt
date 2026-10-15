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

  it("never shouts a label in capitals (visual refresh §4.1)", () => {
    const offenders = files
      .filter((file) => /(^|[\s"'`])uppercase(?=[\s"'`]|$)/.test(readFileSync(file, "utf8")))
      .map((file) => relative(ROOT, file));
    expect(offenders).toEqual([]);
  });

  it("pairs every tint class with its dark-mode class (§21)", () => {
    const pairs = [
      ["bg-muted", "dark:bg-muted-dark"],
      ["bg-accent-soft", "dark:bg-accent-soft-dark"],
      ["text-accent-soft-fg", "dark:text-accent-soft-fg-dark"],
      ["text-text-on-muted", "dark:text-text-on-muted-dark"],
      ["bg-success-soft", "dark:bg-success-soft-dark"],
      ["bg-danger-soft", "dark:bg-danger-soft-dark"],
    ];
    const count = (source: string, className: string) =>
      source.match(new RegExp(`(^|[\\s"'\`])${className}(?=[\\s"'\`]|$)`, "g"))?.length ?? 0;
    const offenders = files.flatMap((file) => {
      const source = readFileSync(file, "utf8");
      return pairs
        .filter(([light, dark]) => count(source, light) !== count(source, dark))
        .map(([light]) => `${relative(ROOT, file)}: ${light}`);
    });
    expect(offenders).toEqual([]);
  });
});
