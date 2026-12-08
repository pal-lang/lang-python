; Program mains for Python (lang contract, optional): the block run when the file is the program.
; @main is the block; @main.handler the function it calls, when it calls one.

; if __name__ == "__main__": main()   (a call anywhere in the block names a handler)
((if_statement
   condition: (comparison_operator
     (identifier) @_name
     (string (string_content) @_value))
   consequence: (block (expression_statement [
     (call function: [(identifier) (attribute)] @main.handler)
     (await (call function: [(identifier) (attribute)] @main.handler))
     (call function: (attribute object: (identifier) @_sys attribute: (identifier) @_exit) arguments: (argument_list . (call function: [(identifier) (attribute)] @main.handler)))
   ]))) @main
 (#eq? @_name "__name__")
 (#eq? @_value "__main__"))

; The block with no call to name: the file's top-level code is the entry.
((if_statement
   condition: (comparison_operator
     (identifier) @_name
     (string (string_content) @_value))) @main
 (#eq? @_name "__name__")
 (#eq? @_value "__main__"))
