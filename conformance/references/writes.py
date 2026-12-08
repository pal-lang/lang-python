class State:
    pass


def mark(request, claims):
    request.state.user_role = bool(claims)
    request.state.user = claims
    request.state.count += 1
    name = "x"
    request.state.read_only
    request.state.update(name)
    return name


FLAGS = State()
FLAGS.debug = True
