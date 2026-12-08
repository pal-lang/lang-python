# @pal-lang/lang-python

The [PAL](https://github.com/pal-lang) language adapter for Python, with pytest test units. It reports what a Python file has (symbols, imports, reference sites, markers, test units) so `pal-cli` can map PAL to it.

Published to npm as `@pal-lang/lang-python` and preinstalled with [`pal-cli`](https://github.com/pal-lang/cli/blob/main/README.md); a project never installs it itself. A project can pin another version with `pal-cli plugin add lang python@<version>`. Not released yet.

- It is written with the adapter kit exactly like a community adapter (the [lang plugin guide](https://github.com/pal-lang/sdk/blob/main/guides/lang.md)): its default export is an `AdapterSpec`, and `queries/pal.scm` says where each fact is in the grammar. It imports only types from `@pal-lang/sdk/lang`, and nothing at run time.
- `scripts/grammar.mjs` copies the prebuilt `.wasm` of the official `tree-sitter-python` package into `grammar/` at build time.
- Layout: `src/` holds the spec, its import rules, built-in names and topic; `queries/` the PAL queries; `test/` its own tests and the shared conformance suite; and `conformance/` one Python source per shared fixture, shipped as reference sources for adapter authors.
- To work on it: `npm install`, then `npm test`.
