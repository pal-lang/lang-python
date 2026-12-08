; Survey's dynamicAccess queries for Python (lang contract 2, optional): sites that reach a name no reference follows.
; @dynamic is the site, @dynamic.name a name it may reach, @dynamic.target the name of the definition it reaches.

; getattr(obj, "name"), setattr, hasattr, delattr: the string names what is reached.
((call function: (identifier) @_f arguments: (argument_list . (_) . (string (string_content) @dynamic.name))) @dynamic
 (#any-of? @_f "getattr" "setattr" "hasattr" "delattr"))

; A decorator other than Python's own may register what it decorates (@registry.register, @validator("x")).
((decorated_definition
   (decorator . [(identifier) (attribute) (call)] @_decorator) @dynamic
   definition: [(function_definition name: (identifier) @dynamic.target) (class_definition name: (identifier) @dynamic.target)])
 (#not-match? @_decorator "^(staticmethod|classmethod|property|abstractmethod|abc\\.abstractmethod|wraps|functools\\.wraps|lru_cache|functools\\.lru_cache|cache|functools\\.cache|cached_property|functools\\.cached_property|override|typing\\.override|overload|typing\\.overload|final|typing\\.final|dataclass|dataclasses\\.dataclass|[A-Za-z_][A-Za-z0-9_]*\\.(setter|getter|deleter))(\\(|$)"))

; Python calls the double-underscore methods by itself: __init__, __str__, __eq__.
((function_definition name: (identifier) @dynamic.target) @dynamic
 (#match? @dynamic.target "^__[a-z0-9_]+__$"))
