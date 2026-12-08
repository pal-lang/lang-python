import { posix } from "node:path";
import type { SourceSetup, SourceSetupFiles } from "@pal-lang/sdk/lang";

const NON_SOURCE_DIRS = new Set(["tests", "test", "docs", "scripts", "migrations", "examples"]);
const ENTRY_FILES = ["main.py", "app.py", "__main__.py"];
/** pytest's configuration files, in the order pytest picks one, with the INI section that holds its options. */
const PYTEST_CONFIGS: [file: string, section: string | null][] = [["pytest.ini", "pytest"], ["pyproject.toml", null], ["tox.ini", "pytest"], ["setup.cfg", "tool:pytest"]];

export const sourceSetup: SourceSetup = {
  projectFiles: ["pyproject.toml", "setup.py", "setup.cfg", "requirements.txt"],
  detect(files, project) {
    for (const name of ["src", "app"]) {
      const path = posix.join(project, name);
      if (files.kind(path) === "dir") return path;
    }
    const packages = packagesOf(files, project);
    return packages.length === 1 ? posix.join(project, packages[0]!) : project;
  },
  defaults(files, source, project) {
    const root = project ?? (["src", "app", "lib"].includes(posix.basename(source)) ? posix.dirname(source) : source);
    const bootstrap = scriptModule(files, root, source) ?? entryFile(files, source);
    const configured = pytestPaths(files, root);
    const testsDir = ["tests", "test"].map((name) => posix.join(root, name)).find((path) => files.kind(path) === "dir");
    const tests = configured.length ? configured : [testsDir ? posix.join(testsDir, "**/*.py") : posix.join(source, "**/test_*.py")];
    return { ...(bootstrap ? { bootstrap } : {}), tests };
  },
};

function packagesOf(files: SourceSetupFiles, dir: string): string[] {
  return files.directories(dir).filter((name) => !NON_SOURCE_DIRS.has(name) && files.kind(posix.join(dir, name, "__init__.py")) === "file");
}

function inside(source: string, file: string): boolean {
  return source === "." || file.startsWith(`${source}/`);
}

/** The module of the first `[project.scripts]`, `[project.gui-scripts]` or Poetry script entry, when its file is in the source. */
function scriptModule(files: SourceSetupFiles, root: string, source: string): string | undefined {
  const config = files.toml(posix.join(root, "pyproject.toml")) as { project?: Record<string, unknown>; tool?: { poetry?: { scripts?: unknown } } } | null;
  const tables = [config?.project?.["scripts"], config?.project?.["gui-scripts"], config?.tool?.poetry?.scripts];
  const scripts = tables.flatMap((table): unknown[] => (table && typeof table === "object" ? Object.values(table) : []))
    .map((value) => (typeof value === "string" ? value : (value as { callable?: unknown } | null)?.callable))
    .filter((value): value is string => typeof value === "string");
  const bases = [...new Set([source, posix.dirname(source), root, posix.join(root, "src")])];
  for (const script of scripts) {
    const module = /^\s*([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*(?::|$)/.exec(script)?.[1];
    if (module === undefined) continue;
    const file = module.replaceAll(".", "/");
    const found = bases.flatMap((base) => [posix.join(base, `${file}.py`), posix.join(base, file, "__init__.py")])
      .find((path) => inside(source, path) && files.kind(path) === "file");
    if (found) return found;
  }
  return undefined;
}

/** `main.py`, `app.py` or `__main__.py` in the source, else in its only package that has one. */
function entryFile(files: SourceSetupFiles, source: string): string | undefined {
  const first = (dir: string) => ENTRY_FILES.map((name) => posix.join(dir, name)).find((path) => files.kind(path) === "file");
  const direct = first(source);
  if (direct) return direct;
  const nested = packagesOf(files, source).flatMap((name) => first(posix.join(source, name)) ?? []);
  return nested.length === 1 ? nested[0] : undefined;
}

/** pytest's `testpaths`, from the configuration file pytest would use in `root`, as test globs for what exists. */
function pytestPaths(files: SourceSetupFiles, root: string): string[] {
  for (const [name, section] of PYTEST_CONFIGS) {
    const file = posix.join(root, name);
    if (files.kind(file) !== "file") continue;
    let paths: string[];
    if (section === null) {
      const tool = (files.toml(file) as { tool?: { pytest?: Record<string, unknown> & { ini_options?: Record<string, unknown> } } } | null)?.tool?.pytest;
      if (tool === undefined) continue;
      const value = tool.ini_options?.["testpaths"] ?? tool["testpaths"];
      paths = typeof value === "string" ? value.split(/\s+/) : Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    } else {
      // pytest uses pytest.ini even without a [pytest] section; tox.ini and setup.cfg only with theirs.
      const value = iniValue(files.read(file) ?? "", section, "testpaths");
      if (value === null && name !== "pytest.ini") continue;
      paths = value ? value.split(/\s+/) : [];
    }
    return paths.flatMap((raw) => {
      if (!raw || raw.startsWith("/")) return [];
      const path = posix.normalize(posix.join(root, raw)).replace(/\/+$/, "");
      if (path === ".." || path.startsWith("../")) return [];
      if (files.kind(path) === "file") return [path];
      return files.kind(path) === "dir" || /[*?[]/.test(raw) ? [posix.join(path, "**/*.py")] : [];
    });
  }
  return [];
}

/** A key of an INI section, with its indented continuation lines; `null` when the section is absent, `undefined` when the key is. */
function iniValue(text: string, section: string, key: string): string | null | undefined {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `[${section}]`);
  if (start < 0) return null;
  for (let index = start + 1; index < lines.length && !/^\s*\[/.test(lines[index]!); index++) {
    const match = new RegExp(`^${key}\\s*[=:](.*)$`).exec(lines[index]!);
    if (!match) continue;
    const value = [match[1]!];
    while (index + 1 < lines.length && /^\s+\S/.test(lines[index + 1]!) && !/^\s*[#;]/.test(lines[index + 1]!)) value.push(lines[++index]!);
    return value.join(" ").trim();
  }
  return undefined;
}
