import { posix } from "node:path";

/**
 * `app.users.emails` → `app/users/emails`, and `users/emails` when the source's
 * own directory is the `app` package; `.emails` and `..core` → relative to the
 * importing package.
 */
export function importCandidates(module: string, importer: string, sourcePath: string): string[] {
  const dots = /^\.*/.exec(module)![0].length;
  const rest = module.slice(dots).split(".").filter(Boolean);
  if (dots > 0) {
    const dir = posix.dirname(importer).split("/").filter((segment) => segment !== ".");
    if (dots - 1 > dir.length) return [];
    const path = [...dir.slice(0, dir.length - (dots - 1)), ...rest].join("/");
    return [path === "" ? "." : path];
  }
  if (rest.length === 0) return [];
  const candidates = [rest.join("/")];
  if (rest[0] === posix.basename(sourcePath)) candidates.push(rest.slice(1).join("/") || ".");
  return candidates;
}

/**
 * `from app.users import emails` may bind the module `app/users/emails` (a file of the package), whether or not the
 * package has a file of its own: a name imported from a package is a definition of its `__init__.py` or a module of it.
 */
export function importedModule(path: string, name: string): string | null {
  return path === "." ? name : `${path}/${name}`;
}

/** The names of Python's `builtins` module, without the underscored ones. */
export const BUILTINS: readonly string[] = [
  "ArithmeticError", "AssertionError", "AttributeError", "BaseException", "BaseExceptionGroup", "BlockingIOError", "BrokenPipeError",
  "BufferError", "BytesWarning", "ChildProcessError", "ConnectionAbortedError", "ConnectionError", "ConnectionRefusedError",
  "ConnectionResetError", "DeprecationWarning", "EOFError", "Ellipsis", "EncodingWarning", "EnvironmentError", "Exception",
  "ExceptionGroup", "False", "FileExistsError", "FileNotFoundError", "FloatingPointError", "FutureWarning", "GeneratorExit", "IOError",
  "ImportError", "ImportWarning", "IndentationError", "IndexError", "InterruptedError", "IsADirectoryError", "KeyError",
  "KeyboardInterrupt", "LookupError", "MemoryError", "ModuleNotFoundError", "NameError", "None", "NotADirectoryError", "NotImplemented",
  "NotImplementedError", "OSError", "OverflowError", "PendingDeprecationWarning", "PermissionError", "ProcessLookupError",
  "PythonFinalizationError", "RecursionError", "ReferenceError", "ResourceWarning", "RuntimeError", "RuntimeWarning",
  "StopAsyncIteration", "StopIteration", "SyntaxError", "SyntaxWarning", "SystemError", "SystemExit", "TabError", "TimeoutError", "True",
  "TypeError", "UnboundLocalError", "UnicodeDecodeError", "UnicodeEncodeError", "UnicodeError", "UnicodeTranslateError",
  "UnicodeWarning", "UserWarning", "ValueError", "Warning", "ZeroDivisionError", "abs", "aiter", "all", "anext", "any", "ascii", "bin",
  "bool", "breakpoint", "bytearray", "bytes", "callable", "chr", "classmethod", "compile", "complex", "copyright", "credits", "delattr",
  "dict", "dir", "divmod", "enumerate", "eval", "exec", "exit", "filter", "float", "format", "frozenset", "getattr", "globals", "hasattr",
  "hash", "help", "hex", "id", "input", "int", "isinstance", "issubclass", "iter", "len", "license", "list", "locals", "map", "max",
  "memoryview", "min", "next", "object", "oct", "open", "ord", "pow", "print", "property", "quit", "range", "repr", "reversed", "round",
  "set", "setattr", "slice", "sorted", "staticmethod", "str", "sum", "super", "tuple", "type", "vars", "zip",
];
