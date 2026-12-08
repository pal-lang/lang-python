#!/usr/bin/env node
// The adapter ships its grammar as one .wasm file, so it has no runtime
// dependency. The file comes prebuilt from the official grammar package.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const pkg = resolve(import.meta.dirname, "..");
const grammar = dirname(createRequire(join(pkg, "package.json")).resolve("tree-sitter-python/package.json"));
mkdirSync(join(pkg, "grammar"), { recursive: true });
copyFileSync(join(grammar, "tree-sitter-python.wasm"), join(pkg, "grammar", "python.wasm"));
