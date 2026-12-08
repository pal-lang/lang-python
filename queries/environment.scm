; Survey's environmentReads queries for Python (optional): reads of an environment variable by a literal name.
; @env is the site, @env.name the variable's name.

; os.getenv("NAME"), getenv("NAME")
((call function: (attribute object: (identifier) @_os attribute: (identifier) @_f) arguments: (argument_list . (string (string_content) @env.name))) @env
 (#eq? @_os "os") (#eq? @_f "getenv"))
((call function: (identifier) @_f arguments: (argument_list . (string (string_content) @env.name))) @env
 (#eq? @_f "getenv"))

; os.environ.get("NAME"), environ.get("NAME"), .pop and .setdefault
((call function: (attribute object: (attribute object: (identifier) @_os attribute: (identifier) @_e) attribute: (identifier) @_f) arguments: (argument_list . (string (string_content) @env.name))) @env
 (#eq? @_os "os") (#eq? @_e "environ") (#any-of? @_f "get" "pop" "setdefault"))
((call function: (attribute object: (identifier) @_e attribute: (identifier) @_f) arguments: (argument_list . (string (string_content) @env.name))) @env
 (#eq? @_e "environ") (#any-of? @_f "get" "pop" "setdefault"))

; os.environ["NAME"], environ["NAME"]
((subscript value: (attribute object: (identifier) @_os attribute: (identifier) @_e) subscript: (string (string_content) @env.name)) @env
 (#eq? @_os "os") (#eq? @_e "environ"))
((subscript value: (identifier) @_e subscript: (string (string_content) @env.name)) @env
 (#eq? @_e "environ"))
