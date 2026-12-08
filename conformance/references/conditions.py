def route(state, waiting):
    if state.grant == "token":
        issue(state)
    else:
        succeed(state)
    while waiting:
        poll(waiting)
    finish(state)


def issue(state):
    return state


def succeed(state):
    return state


def poll(waiting):
    return waiting


def finish(state):
    return state


def gate(state):
    if not state.ready and state.count >= 3 or state.name != "x":
        allow(state)
    return state.count < 10 and state.ready


def allow(state):
    return state
