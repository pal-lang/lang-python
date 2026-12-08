export const TOPIC = `# lang/python: PAL in Python

What each PAL declaration and stage kind is in Python. Markers use \`#\`.

| PAL | In Python |
| --- | --- |
| \`routine\` | a \`def\`: a module-level function, a method, or a nested function |
| \`async routine\` | an \`async def\` |
| \`class\` | a \`class\` |
| \`data\` | a dataclass, a \`NamedTuple\`, a \`TypedDict\`, or a pydantic model |
| \`enum\` | a subclass of \`Enum\` |
| \`protocol\` | a subclass of \`Protocol\` or \`ABC\` |
| constant | a module-level name: \`LIMIT = 10\` |

| Stage kind | Resolves to |
| --- | --- |
| \`&name\` | the region of \`# pal-anchor: name\` markers in the mapped function |
| \`name\` | a function or name of the covered module; in a class, a sibling method or field |
| \`::name\` | a name the module imports, or a symbol of another module of the source |
| \`scope::name\` | routine scope: a nested \`def\`; class scope: a method or static method; module scope: a module-level function |
| \`value.member\` | an attribute of a parameter, an assigned name, or a field: \`self.repo.save\` |

Test units: pytest \`test_*\` functions, and \`test_*\` methods of \`Test*\`, \`*Test\` and \`*Tests\` classes
(a group).

Optional callers from Pyright: analyzers = ["pyright"] in the source table (pal-cli docs
analyzer/pyright).
The optional provider is advisory. Inspect dynamic callers in source when needed.

RIGHT
\`\`\`python
def register(email, password):
    try:
        account = supabase.auth.sign_up(email, password)
    # pal-intent: same_error An existing email gets the same error
    #   as an invalid email.
    except AuthApiError:
        raise RegistrationError("registration failed")
\`\`\`

WRONG
\`\`\`python
def register(email, password):
    try:
        account = supabase.auth.sign_up(email, password)
    except AuthApiError:  # pal-intent: same_error An existing email …   <- a trailing comment is no marker
        raise RegistrationError("registration failed")
\`\`\`
`;
