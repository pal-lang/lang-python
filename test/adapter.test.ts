import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { leftToDefault } from "@pal-lang/sdk/lang";
import { adapterFromSpec, conformance, host } from "@pal-lang/sdk/testing";
import python from "../src/index.js";

const adapter = await adapterFromSpec(python, host);
const scan = (text: string, isTest = false) => adapter.scan("x.py", new TextEncoder().encode(text), isTest);

conformance(adapter, { sources: new URL("../../conformance/", import.meta.url), extension: ".py" });

test("python has async, visibility, type annotation sites and written local types, and self and cls as receivers", () => {
  assert.deepEqual(adapter.features, ["async", "visibility", "types", "annotations", "awaited", "routines", "branches", "texts", "conditions", "writes"]);
  assert.deepEqual(adapter.receivers, ["self", "cls"]);
});

test("module candidates: the module file, then the package's __init__.py", () => {
  assert.deepEqual(adapter.moduleCandidates("auth/register"), ["auth/register.py", "auth/register/__init__.py"]);
});

test("import candidates: dotted paths from the source root or the package above it, and relative imports", () => {
  assert.deepEqual(adapter.importCandidates("app.users.emails", "auth/register.py", "backend/app"), ["app/users/emails", "users/emails"]);
  assert.deepEqual(adapter.importCandidates("users.emails", "auth/register.py", "backend/app"), ["users/emails"]);
  assert.deepEqual(adapter.importCandidates("app", "jobs.py", "backend/app"), ["app", "."], "`from app import pricing`, where `app` is the source root");
  assert.deepEqual(adapter.importCandidates(".emails", "users/service.py", "backend/app"), ["users/emails"]);
  assert.deepEqual(adapter.importCandidates("..core.errors", "users/service.py", "backend/app"), ["core/errors"]);
  assert.deepEqual(adapter.importCandidates(".", "users/service.py", "backend/app"), ["users"]);
  assert.deepEqual(adapter.importCandidates("...far", "users/service.py", "backend/app"), []);
});

test("built-ins are the names of the builtins module", () => {
  for (const name of ["str", "int", "len", "ValueError", "None"]) assert.ok(adapter.builtins.includes(name), name);
  assert.ok(!adapter.builtins.includes("_"));
});

test("a static method keeps its first parameter; a class method drops cls", () => {
  const { symbols } = scan("class A:\n    @staticmethod\n    def make(x, y): ...\n    @classmethod\n    def build(cls, z): ...\n");
  assert.deepEqual(symbols.find((item) => item.id === "A.make")?.params.map((param) => param.name), ["x", "y"]);
  assert.deepEqual(symbols.find((item) => item.id === "A.build")?.params.map((param) => param.name), ["z"]);
});

test("keyword-only and typed variadic parameters", () => {
  const [fn] = scan("def f(a, *, b: int = 2, **opts: str): ...\n").symbols;
  assert.deepEqual(fn?.params, [
    { name: "a", type: null, default: null, variadic: null },
    { name: "b", type: "int", default: "2", variadic: null },
    { name: "opts", type: "str", default: null, variadic: "keywords" },
  ]);
});

test("a marker above except governs that clause; one at the body's end has nothing after it", () => {
  const { markers, problems } = scan("try:\n    go()\n# pal-intent: safe\nexcept E:\n    stop()\n    # pal-intent: late\nelse:\n    done()\n");
  assert.deepEqual(markers.find((item) => item.name === "safe")?.span, { start: { line: 4, col: 1 }, end: { line: 5, col: 11 } });
  assert.equal(problems.find((item) => item.line === 6)?.code, "E604");
});

test("a marker inside a call's arguments sits inside an expression", () => {
  const { problems } = scan("charge(\n    # pal-intent: money\n    amount,\n)\n");
  assert.deepEqual(problems.map((item) => [item.code, item.line]), [["E604", 2]]);
});

test("tests: only test_ functions and test_ methods of Test classes are units", () => {
  const { testUnits, testGroups } = scan("def helper(): ...\ndef test_a(): ...\nclass Helper:\n    def test_no(self): ...\nclass TestB:\n    def test_c(self): ...\n    class TestD:\n        def test_e(self): ...\n", true);
  assert.deepEqual(testUnits.map((unit) => unit.id), ["test_a", "TestB::test_c", "TestB::TestD::test_e"]);
  assert.deepEqual(testGroups.map((group) => group.id), ["TestB", "TestB::TestD"]);
  assert.deepEqual(scan("def test_a(): ...\n").testUnits, []);
});

test("the language topic follows the topic standard: under 63 lines", () => {
  assert.ok(adapter.languageTopic().trimEnd().split("\n").length < 63);
  assert.match(adapter.languageTopic(), /^# lang\/python: /);
});

test("the adapter imports nothing from pal-cli at run time", () => {
  const dir = new URL("../src/", import.meta.url);
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".js"))) {
    assert.doesNotMatch(readFileSync(join(dir.pathname, file), "utf8"), /from ["']pal-cli/, file);
  }
});

test("environmentReads: the names an environment read uses, by a literal", () => {
  const grammar = adapter.grammarFor!("x.py")!;
  const tree = grammar.parse("import os\nfrom os import environ, getenv\n\nA = os.getenv(\"A_ONE\")\nB = os.environ.get(\"B_TWO\", \"x\")\nC = os.environ[\"C_THREE\"]\nD = environ.get(\"D_FOUR\")\nE = getenv(\"E_FIVE\")\n");
  const names = grammar.query(adapter.environmentReads!).matches(tree.rootNode).flatMap((match) => match.captures.filter((capture) => capture.name === "env.name").map((capture) => capture.node.text));
  assert.deepEqual([...new Set(names)].sort(), ["A_ONE", "B_TWO", "C_THREE", "D_FOUR", "E_FIVE"]);
});

test("typeNames reads a written type the way Python writes it", () => {
  const read = (written: string) => adapter.typeNames!(written);
  assert.deepEqual(read("Optional[SSORequestManager]"), ["SSORequestManager"]);
  assert.deepEqual(read("typing.Optional[app.models.User]"), ["app.models.User"]);
  assert.deepEqual(read("User | None"), ["User"]);
  assert.deepEqual(read("None | User"), ["User"]);
  assert.deepEqual(read('"PaymentGatewayClient"'), ["PaymentGatewayClient"]);
  assert.deepEqual(read("Optional['User']"), ["User"]);
  assert.deepEqual(read("Annotated[User, Depends(get_user)]"), ["User"]);
  assert.deepEqual(read("Union[User, Admin, None]"), ["User", "Admin"]);
  assert.deepEqual(read("ClassVar[Dict[str, int]]"), ["dict"]);
  assert.deepEqual(read("Dict[str, Any]"), ["dict"], "a container is itself, whatever it holds; typing's alias is the language's own type");
  assert.deepEqual(read("typing.List[User]"), ["list"]);
  assert.deepEqual(read("Mapping[str, Any]"), ["Mapping"]);
  assert.deepEqual(read("dict[str, list[int]]"), ["dict"]);
  for (const anything of ["Any", "Optional[Any]", "object", "Callable[[int], str]", "type[User]", "Type[User]", "Awaitable[User]", "Literal['a']", "User | Any", "", "1 + 2"]) {
    assert.equal(read(anything), null, anything);
  }
});

test("a local's literal, written type and the receiver's attributes are reported with what they hold; a default is in the signature", () => {
  const facts = scan([
    "from typing import Optional",
    "client = make()",
    "class Box:",
    "    owner: Optional[User] = None",
    "    def __init__(self, user: User):",
    "        self.user = User()",
    "        self.cache = {}",
    "        self.size: int = 0",
    "def go(limit=Query(10), *, flag: bool = False):",
    "    names = ['a']",
    "    text = f'{limit}'",
    "    found: Optional[User] = None",
    "    other = items",
    "    return run(limit)",
  ].join("\n"));
  const locals = (facts.localTypes ?? []).map(({ in: within, name, type, kind }) => `${within}:${name}=${kind ?? "call"} ${type}`);
  assert.deepEqual(locals, ["null:client=call make", "Box.__init__:self.user=call User", "Box.__init__:self.cache=literal dict", "Box.__init__:self.size=annotation int", "Box.__init__:self.size=literal int",
    "go:names=literal list", "go:text=literal str", "go:found=annotation Optional[User]", "go:other=value items"], "a name bound to a value PAL cannot type is reported as bound (value)");
  assert.equal(facts.symbols.find((symbol) => symbol.id === "Box.owner")?.returnType, "Optional[User]", "a field's written type");
  const calls = facts.referenceSites.filter((site) => site.call).map((site) => `${site.text}${site.signature ? " (signature)" : ""}`);
  assert.deepEqual(calls, ["make", "User", "Query (signature)", "run"]);
});

test("a method called on what a method or a module's function returns is a site on that call's result (self.client().post)", () => {
  const { referenceSites } = scan("class T:\n    def make(self):\n        return 1\n\n    def go(self):\n        self.make().post('/x', json={})\n        api.client().get('/y')\n");
  const post = referenceSites.find((site) => site.text === "self.make.post");
  assert.ok(post?.result && post.call, "self.make().post is the site self.make.post, on a call's result");
  assert.deepEqual(post.args, ["'/x'", "json={}"]);
  assert.ok(referenceSites.some((site) => site.text === "self.make" && site.call && !site.result), "the inner call is a site of its own");
  assert.ok(referenceSites.find((site) => site.text === "api.client.get")?.result);
});

test("states every optional fact of the lang contract itself: none is left to the contract's defaults", () => {
  for (const spec of [python]) assert.deepEqual(leftToDefault(spec), [], spec.languageId);
});
