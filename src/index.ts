import { sourceSetup } from "./setup.js";
import type { AdapterSpec, CodeSymbol, Node } from "@pal-lang/sdk/lang";
import { BUILTINS, importCandidates, importedModule } from "./modules.js";
import { TOPIC } from "./topic.js";
import { typeNames } from "./types.js";

/** A method's first parameter is its receiver (`self`, `cls`), except in a static method. */
function dropReceiver(symbol: CodeSymbol, node: Node): CodeSymbol {
  if (symbol.kind !== "method") return symbol;
  const decorators = node.type === "decorated_definition" ? node.namedChildren.filter((child) => child?.type === "decorator") : [];
  if (decorators.some((decorator) => /^@staticmethod\b/.test(decorator!.text))) return symbol;
  return { ...symbol, params: symbol.params.slice(1) };
}

const python: AdapterSpec = {
  languageId: "python",
  sourceSetup,
  fileExtensions: [".py"],
  lineComment: "#",
  grammar: new URL("../../grammar/python.wasm", import.meta.url),
  queries: new URL("../../queries/pal.scm", import.meta.url),
  dynamicAccess: new URL("../../queries/dynamic.scm", import.meta.url),
  mains: new URL("../../queries/mains.scm", import.meta.url),
  environmentReads: new URL("../../queries/environment.scm", import.meta.url),
  // pytest.raises(ValueError), self.assertRaises(errors.Limited), assertRaisesRegex(...).
  raisesAssertion: String.raw`(?:pytest\.raises|assertRaises(?:Regex)?)\(\s*(?:[\w.]+\.)?{class}\b`,
  // pyproject.toml declares the package: its name, programs, plugin entry points and requirements.
  manifests: [{
    file: "pyproject.toml", format: "toml", name: "project.name",
    entries: [
      { kind: "command", path: "project.scripts", value: "module:function" },
      { kind: "command", path: "project.gui-scripts", value: "module:function" },
      { kind: "export", path: "project.entry-points", value: "module:function" },
    ],
    dependencies: ["project.dependencies"],
    // A PEP 508 requirement starts with the distribution's name: `requests>=2.31`, `uvicorn[standard]`, `pkg @ url`.
    requirementName: String.raw`^\s*([A-Za-z0-9][A-Za-z0-9._-]*)`,
  }],
  // Libraries whose calls leave the process, by category: survey counts the sites that call through them.
  effects: {
    http: ["httpx", "requests", "aiohttp", "urllib.request", "urllib3", "http.client"],
    process: ["subprocess"],
    ssh: ["asyncssh", "paramiko", "fabric"],
    database: ["pymongo", "motor", "beanie", "sqlalchemy", "psycopg", "psycopg2", "asyncpg", "pymysql", "aiomysql", "mysql.connector", "sqlite3", "redis"],
    messaging: ["aio_pika", "pika", "kafka", "aiokafka", "celery", "nats"],
    email: ["smtplib", "aiosmtplib", "sendgrid"],
    cloud: ["boto3", "aiobotocore", "google.cloud", "azure"],
    crypto: ["hashlib", "hmac", "secrets", "argon2", "bcrypt", "passlib", "cryptography", "nacl", "jwt", "jose"],
    // Files, permissions and the environment: `os.open`, `os.chmod`, `os.environ` (os.path counts too: it is listed by library).
    system: ["os", "shutil", "tempfile"],
  },
  layout: {
    // The grammar's comment node.
    comments: ["comment"],
    blocks: ["module", "block"],
    clauses: ["elif_clause", "else_clause", "except_clause", "except_group_clause", "finally_clause", "case_clause"],
    functions: ["function_definition", "lambda"],
    isPreamble: (node) => node.type === "expression_statement" && node.namedChildCount === 1 && node.namedChild(0)?.type === "string",
  },
  moduleFiles: ["{path}.py", "{path}/__init__.py"],
  importCandidates,
  // Who owns what and where a name is seen: a module is its file (a package's `__init__.py` its folder's own file); a
  // name from a package may be a module of it; `import app.users` binds `app`, and `app.users.find()` reaches the module
  // by its written path; every import names what it binds; a class owns members (the only kind of type the queries give).
  moduleScope: "file",
  importedModule,
  modulesByPath: true,
  importLocal: (module) => module,
  memberKinds: ["class"],
  builtins: BUILTINS,
  // A string, with an optional prefix (`f"…"`, `b'…'`); a value inside an f-string is `{…}`. Only an f-string (`f"…"`,
  // `rf"…"`) puts values inside it: another literal holds braces as text (a route's `/items/{item_id}`).
  stringLiteral: { pattern: String.raw`^[rRbBuUfF]{0,2}(?<q>"""|'''|["'])(?<text>.*)\k<q>$`, interpolation: String.raw`\{[^}]*\}`, interpolated: String.raw`^(?:[rR]?[fF]|[fF][rR])`,
    // Each literal on a line: a prefix only where no name runs into it, a long form before a short one.
    inline: String.raw`(?:(?<![\p{L}\p{N}_])[rRbBuUfF]{1,2})?(?<q>"""|'''|["'])(?<text>(?:\\.|(?!\k<q>).)*)\k<q>` },
  // How a condition's logic is written: the grammar's operator tokens (`not in` and `is not` are two each).
  operators: { and: "and", or: "or", not: "not", in: "in", is: "is", "<": "lt", "<=": "le", ">": "gt", ">=": "ge", "==": "eq", "!=": "ne" },
  // A number as review reads it beside an intent's words: a plain decimal (`200`, `1.5`), its value read without `_`;
  // a status in a constant's name (`status.HTTP_401_UNAUTHORIZED` states 401).
  numberLiteral: {
    pattern: String.raw`(?<![\w.])\d+(?:\.\d+)?(?![\w.])`,
    value: (text) => Number(text.replaceAll("_", "")),
    named: String.raw`\b[A-Z][A-Z0-9]*_(\d{2,})(?:_[A-Z0-9]+)*\b`,
  },
  // A keyword argument's name (`key=value`) and an unpacking (`*items`, `**options`).
  argumentPrefix: String.raw`^(?:[\p{L}_][\p{L}\p{N}_]*\s*=(?!=)\s*|\*{1,2})`,
  // pytest names each parameter's case `test_total[0-1]`.
  parameterizedCase: String.raw`^\[.*\]$`,
  receivers: ["self", "cls"],
  // A receiver word written as a return type names the method's own class, as `receivers` reads it.
  selfTypes: ["self", "cls"],
  // A call of a class runs its constructor: `__init__`.
  constructors: ["__init__"],
  // The types Python writes, read for what a value may hold: `Optional[User]`, `User | None` and `"User"` hold a User.
  typeNames,
  // Python's own types: a value written as one, a literal of one or a call of one is never the project's object.
  builtinTypes: ["dict", "list", "set", "frozenset", "tuple", "str", "bytes", "bytearray", "int", "float", "complex", "bool", "range", "memoryview"],
  // The literals that build them (`cache = {}`).
  literalTypes: {
    dictionary: "dict", dictionary_comprehension: "dict", list: "list", list_comprehension: "list", set: "set", set_comprehension: "set",
    tuple: "tuple", string: "str", concatenated_string: "str", integer: "int", float: "float", true: "bool", false: "bool",
  },
  // A routine's signature: its parameters and their defaults (`limit=Query(10)` runs where the function is defined).
  signatures: ["parameters", "lambda_parameters"],
  // dict, list, set, str and file methods: a `.get` through an object of no written type may be a dict's, so such a
  // match is counted apart and shown on request, never dropped (a class of the project may have a `get` too).
  builtinMembers: ["get", "items", "keys", "values", "update", "pop", "popitem", "setdefault", "copy", "clear", "append", "extend", "insert", "remove", "index", "count", "sort", "reverse", "add", "discard", "union", "intersection", "difference", "split", "rsplit", "strip", "lstrip", "rstrip", "join", "format", "replace", "startswith", "endswith", "lower", "upper", "encode", "decode", "read", "write", "close", "readline", "readlines"],
  // Nodes of this grammar whose body runs on some paths only: a stage there is drafted as `...`.
  branches: { someNodes: ["else_clause", "elif_clause", "except_clause", "except_group_clause", "case_clause", "match_statement", "for_statement", "while_statement", "conditional_expression"], guardedNodes: ["if_statement"], conditionField: "condition" },
  // How Python is written: a name (no `$`), no other spelling of member access, `*args` and `**kwargs`, `f(x)`, type
  // arguments in `[…]` (a base written as a call, `namedtuple(…)`, is cut at `(`), `:` before a block, dotted modules.
  identifier: String.raw`[\p{L}_][\p{L}\p{N}_]*`,
  memberAccess: [],
  parameterMarks: String.raw`^\*{1,2}`,
  call: { open: "(", close: ")" },
  typeArguments: ["[", "("],
  blockOpeners: [":"],
  moduleSeparators: ["."],
  // A module's distribution is its top package: `httpx` for `httpx._client`.
  packageOf: (module) => module.split(".")[0]!,
  testSeparator: "::",
  // pytest's node id: `tests/test_cart.py::TestCart::test_total`.
  // pytest names a test by its function, as written: no rewrite of the title in the id.
  testId: { separator: "::", rewrite: [] },
  // How pytest's `-k` and a JUnit report name a grouped test.
  runnerName: [" ", " > "],
  // Python has every form the conformance kit asks for; its ecosystem has no format of its own that holds no code
  // beyond those no language owns (pyproject.toml is TOML, requirements.txt is text).
  lacks: [],
  nonCodeExtensions: [],
  testNesting: "groups",
  // pytest support beside the tests: fixtures and helpers, not product code.
  testSupport: ["**/conftest.py", "**/tests/**", "**/test/**"],
  // An HTTP status in a test (`status_code == 200`) is not a rule's number.
  // A line that asserts in this language's tests: a tagged test that loses them all is named in review.
  assertions: "\\bassert\\b|pytest\\.raises|self\\.assert[A-Z]",
  incidentalNumbers: ["status_code\\s*(?:==|!=|in)", "\\bHTTPStatus\\.", "\\bstatus\\s*=\\s*\\d"],
  topic: TOPIC,
  refine: { symbol: dropReceiver },
};

export default python;
