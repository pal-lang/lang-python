; PAL queries for Python: where each fact is in the tree-sitter-python syntax tree.

; Symbols. A decorated definition's range includes its decorators.
(function_definition name: (identifier) @name) @definition.function
(decorated_definition definition: (function_definition name: (identifier) @name)) @definition.function
(class_definition name: (identifier) @name) @definition.class
(decorated_definition definition: (class_definition name: (identifier) @name)) @definition.class
(expression_statement (assignment left: (identifier) @name right: (_)? @value)) @definition.variable
; A field's written type (`visibility: Optional[VisibilityRule] = None` in a class body): `self.visibility.m()` reaches it.
(expression_statement (assignment left: (identifier) @name type: (type) @return.type))

(class_definition name: (identifier) @name superclasses: (argument_list [(expression) (list_splat) (dictionary_splat)] @base))
(function_definition "async" @async name: (identifier) @name)

; A name is public unless it starts with `_`; dunder names are public.
([(function_definition name: (identifier) @name @public)
  (class_definition name: (identifier) @name @public)
  (assignment left: (identifier) @name @public)]
 (#not-match? @name "^_"))
([(function_definition name: (identifier) @name @public)
  (class_definition name: (identifier) @name @public)
  (assignment left: (identifier) @name @public)]
 (#match? @name "^__.*__$"))

; Parameters, one per match; the method receiver is dropped by `refine`.
(function_definition name: (identifier) @name parameters: (parameters [
  (identifier) @param.name
  (typed_parameter (identifier) @param.name type: (_) @param.type)
  (typed_parameter (list_splat_pattern (identifier) @param.name) @param.rest type: (_) @param.type)
  (typed_parameter (dictionary_splat_pattern (identifier) @param.name) @param.keywords type: (_) @param.type)
  (default_parameter name: (identifier) @param.name value: (_) @param.default)
  (typed_default_parameter name: (identifier) @param.name type: (_) @param.type value: (_) @param.default)
  (list_splat_pattern (identifier) @param.name) @param.rest
  (dictionary_splat_pattern (identifier) @param.name) @param.keywords
]))

; Return types, and returned values: a value belongs to the innermost function around it (the layout's `functions`).
(function_definition name: (identifier) @name return_type: (_) @return.type)
(return_statement [(expression) (expression_list)]) @return.value
; A routine returned by its name (`return check`): core keeps it when a routine of that name is defined directly inside.
(return_statement (identifier) @return.routine)

; Names where code reads them: not an attribute (`user.email`) or a keyword (`f(email=…)`).
(primary_expression/identifier) @reference.name

; Imports: `import a.b` binds `a`.
(import_statement name: (dotted_name . (identifier) @import.local) @import.module) @import
(import_statement name: (aliased_import name: (dotted_name) @import.module alias: (identifier) @import.local)) @import
(import_from_statement module_name: (_) @import.module name: (dotted_name) @import.name) @import
(import_from_statement module_name: (_) @import.module name: (aliased_import name: (dotted_name) @import.name alias: (identifier) @import.local)) @import
(import_from_statement module_name: (_) @import.module (wildcard_import) @import.wildcard) @import

; Reference sites: dotted names rooted at an identifier, not at `None` or a literal.
(call function: [(identifier) (attribute object: [(identifier) (attribute)])] @reference.call arguments: (argument_list))
(call function: [(identifier) (attribute object: [(identifier) (attribute)])] @reference.call arguments: (argument_list (_) @reference.argument))
(call function: [(identifier) (attribute object: [(identifier) (attribute)])] @reference.call arguments: (generator_expression) @reference.argument)
(attribute object: [(identifier) (attribute)]) @reference.access
; A method called on an object built in place: `Runtime(config).run()` calls `Runtime.run`, and `make(config).run()`
; calls `run` on what `make` returns. The inner call (`@reference.result`) is a site of its own.
(call function: (attribute object: (call function: (identifier) @reference.receiver) @reference.result attribute: (identifier) @reference.call) arguments: (argument_list))
(call function: (attribute object: (call function: (identifier) @reference.receiver) @reference.result attribute: (identifier) @reference.call) arguments: (argument_list (_) @reference.argument))
; The same on what a method or a module's function returns: `self.build_client().post("/x")` calls `post` on what
; `self.build_client` returns.
(call function: (attribute object: (call function: (attribute object: [(identifier) (attribute)]) @reference.receiver) @reference.result attribute: (identifier) @reference.call) arguments: (argument_list))
(call function: (attribute object: (call function: (attribute object: [(identifier) (attribute)]) @reference.receiver) @reference.result attribute: (identifier) @reference.call) arguments: (argument_list (_) @reference.argument))
; A function passed by name (`Depends(require_csrf)`, `map(normalize, xs)`, `key=sort_key`): a use of it.
(argument_list (identifier) @reference.access)
(argument_list (keyword_argument value: (identifier) @reference.access))
; Names in type annotations (`event: Optional[OutboundEventType]`): a use of the class, kept apart from reference sites.
(type [(identifier) (attribute)] @reference.type)
(generic_type (identifier) @reference.type)
(type (binary_operator left: [(identifier) (attribute)] @reference.type))
(type (binary_operator right: [(identifier) (attribute)] @reference.type))
; An exception type caught by name (`except TokenError:`) is a use of it too.
(except_clause value: [(identifier) (attribute)] @reference.type)
(except_clause value: (tuple [(identifier) (attribute)] @reference.type))
(except_clause value: (as_pattern . [(identifier) (attribute)] @reference.type))
(except_clause value: (as_pattern . (tuple [(identifier) (attribute)] @reference.type)))

; pytest: `test*` functions and `Test*` classes; `testNesting: "groups"` keeps those outside other symbols or inside `Test*` classes.
(function_definition name: (identifier) @test.title (#match? @test.title "^test")) @test.unit
(decorated_definition definition: (function_definition name: (identifier) @test.title (#match? @test.title "^test"))) @test.unit
(class_definition name: (identifier) @test.title (#match? @test.title "(^Test|Tests?$)")) @test.group
(decorated_definition definition: (class_definition name: (identifier) @test.title (#match? @test.title "(^Test|Tests?$)"))) @test.group
; A name bound to a constructor call (`auth = AuthStore(path)`): a call through it is that class's method.
(assignment left: (identifier) @local.name right: (call function: [(identifier) (attribute)] @local.type))
; A name bound to an awaited call (`event = await get_event(id)`): what the callee's written return type gives.
(assignment left: (identifier) @local.name right: (await (call function: [(identifier) (attribute)] @local.awaited)))
((assignment left: (attribute object: (identifier) @_receiver attribute: (identifier)) @local.name right: (await (call function: [(identifier) (attribute)] @local.awaited)))
 (#eq? @_receiver "self"))
; A name bound to a literal (`cache = {}`): the language's own type, by the plugin's `literalTypes`.
(assignment left: (identifier) @local.name right: (_) @local.literal)
; Any other binding (`manager = result.manager`): bound there, to a value PAL may not type.
(assignment left: (identifier) @local.name right: (_) @local.value)
; Either-or values (`a if c else Manager()`, `a or Manager()`): each branch is one value the name may hold.
(assignment left: (identifier) @local.name right: (conditional_expression . (_) @local.branch))
(assignment left: (identifier) @local.name right: (conditional_expression (_) @local.branch .))
(assignment left: (identifier) @local.name right: (conditional_expression . (call function: [(identifier) (attribute)] @local.type) @local.branch))
(assignment left: (identifier) @local.name right: (conditional_expression (call function: [(identifier) (attribute)] @local.type) @local.branch .))
(assignment left: (identifier) @local.name right: (boolean_operator left: (_) @local.branch operator: "or"))
(assignment left: (identifier) @local.name right: (boolean_operator operator: "or" right: (_) @local.branch))
(assignment left: (identifier) @local.name right: (boolean_operator left: (call function: [(identifier) (attribute)] @local.type) @local.branch operator: "or"))
(assignment left: (identifier) @local.name right: (boolean_operator operator: "or" right: (call function: [(identifier) (attribute)] @local.type) @local.branch))
; A name written with a type (`user: Optional[User] = None`): the type as written, for `typeNames`.
(assignment left: (identifier) @local.name type: (type) @local.annotation)
; An attribute of the receiver bound in a method (`self.client = Client()`, `self.cache = {}`, `self.user: User = …`).
((assignment left: (attribute object: (identifier) @_receiver attribute: (identifier)) @local.name right: (call function: [(identifier) (attribute)] @local.type))
 (#eq? @_receiver "self"))
((assignment left: (attribute object: (identifier) @_receiver attribute: (identifier)) @local.name right: (_) @local.literal)
 (#eq? @_receiver "self"))
((assignment left: (attribute object: (identifier) @_receiver attribute: (identifier)) @local.name type: (type) @local.annotation)
 (#eq? @_receiver "self"))
; A name bound to a literal (`target = f"/login?{query}"`, `ADMIN = "admin"`, `LIMIT = 10`): core keeps it
; when it is the name's one binding in its function, or at module level.
(assignment left: (identifier) @local.name right: [(string) (concatenated_string) (integer) (float) (true) (false)] @local.text)
; Every other way Python binds a name, so a name bound twice holds no single literal.
(augmented_assignment left: (identifier) @local.bound)
(assignment left: (pattern_list (identifier) @local.bound))
(assignment left: (tuple_pattern (identifier) @local.bound))
(assignment left: (list_pattern (identifier) @local.bound))
(for_statement left: (identifier) @local.bound)
(for_statement left: (pattern_list (identifier) @local.bound))
(for_statement left: (tuple_pattern (identifier) @local.bound))
(named_expression name: (identifier) @local.bound)
(with_item value: (as_pattern alias: (as_pattern_target (identifier) @local.bound)))
(except_clause (as_pattern alias: (as_pattern_target (identifier) @local.bound)))
(global_statement (identifier) @local.bound)
(nonlocal_statement (identifier) @local.bound)
(delete_statement (identifier) @local.bound)
; A condition and the block it encloses (`if`, `elif`, `while`), and the else branch of an `if` as the code that runs
; when the condition does not hold. Core prints them as written around a site; it never evaluates them.
(if_statement consequence: (block) @condition.body) @condition
(if_statement consequence: (block) @condition.body alternative: (else_clause body: (block) @condition.else)) @condition
(elif_clause consequence: (block) @condition.body) @condition
(if_statement alternative: (elif_clause consequence: (block) @condition.body) @condition alternative: (else_clause body: (block) @condition.else))
(while_statement body: (block) @condition.body) @condition
; A value a routine returns (`return user.admin or is_dev(user)`): a condition when its operators give it a shape.
(return_statement (_) @condition.return)
; A write to an attribute path (`request.state.user_role = "editor"`, `count.total += 1`): core matches a use of the same
; dotted name elsewhere (a template's condition) to it by name, never as certain.
(assignment left: (attribute) @write)
(augmented_assignment left: (attribute) @write)
; Where the code raises: the lines a rule is often carried on (`raise HTTPException(409, ...)`).
(raise_statement) @raise
