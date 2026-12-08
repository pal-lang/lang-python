/**
 * How Python writes a type, read for `typeNames`: the types a value annotated with it may hold. `Optional[X]`,
 * `X | None`, `Union[X, None]`, a quoted `"X"`, `Annotated[X, …]` and the wrappers that only qualify a field
 * (`ClassVar[X]`, `Final[X]`, `Required[X]`, `NotRequired[X]`, `ReadOnly[X]`) give `X`; a union gives each of its
 * types; a `typing` alias of the language's own type gives that type (`Dict[str, Any]` gives `dict`); any other type
 * gives its own name without its arguments (`dict[str, int]` gives `dict`). A type that may hold
 * anything (`Any`, `object`, a callable, a class itself as `type[X]`, an awaitable, a type variable's `Self`) or a
 * literal gives `null`, as does text it cannot read.
 */
const UNWRAP = new Set(["Optional", "Annotated", "ClassVar", "Final", "Required", "NotRequired", "ReadOnly", "InitVar"]);
const ANYTHING = new Set(["Any", "object", "Callable", "Type", "type", "Awaitable", "Coroutine", "Self", "Literal", "LiteralString", "TypeVar", "Never", "NoReturn"]);
const NONE = new Set(["None", "NoneType"]);
/** The `typing` aliases of the language's own types: a `Dict[str, int]` is a dict. */
const ALIASES: Readonly<Record<string, string>> = { Dict: "dict", List: "list", Set: "set", FrozenSet: "frozenset", Tuple: "tuple", Text: "str" };

export function typeNames(written: string): readonly string[] | null {
  const names = read(written.trim(), 0);
  return names === null || names.length === 0 ? null : [...new Set(names)];
}

function read(text: string, depth: number): string[] | null {
  if (depth > 8 || !text) return null;
  const quoted = /^(["'])(.*)\1$/s.exec(text);
  if (quoted) return read(quoted[2]!.trim(), depth + 1);
  const union = split(text, "|");
  if (union.length > 1) return each(union, depth);
  const match = /^([\p{L}_][\p{L}\p{N}_]*(?:\.[\p{L}_][\p{L}\p{N}_]*)*)\s*(?:\[(.*)\])?$/su.exec(text);
  if (!match) return null;
  const head = match[1]!;
  const last = head.slice(head.lastIndexOf(".") + 1);
  const args = match[2] === undefined ? [] : split(match[2], ",");
  if (NONE.has(head)) return [];
  if (ANYTHING.has(last)) return null;
  if (last === "Union") return each(args, depth);
  if (UNWRAP.has(last)) return args[0] === undefined ? null : read(args[0], depth + 1);
  if ((head === last || head === `typing.${last}`) && ALIASES[last]) return [ALIASES[last]!];
  return [head];
}

/** Each part of a union, the none dropped; `null` when one of them may hold anything. */
function each(parts: readonly string[], depth: number): string[] | null {
  const out: string[] = [];
  for (const part of parts) {
    const names = read(part, depth + 1);
    if (names === null) return null;
    out.push(...names);
  }
  return out;
}

/** `text` split on `separator` outside brackets and quotes, each part trimmed. */
function split(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let at = 0; at < text.length; at++) {
    const char = text[at]!;
    if (quote) { if (char === quote) quote = null; continue; }
    if (char === "'" || char === '"') quote = char;
    else if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === separator && depth === 0) { parts.push(text.slice(start, at).trim()); start = at + 1; }
  }
  parts.push(text.slice(start).trim());
  return parts;
}
