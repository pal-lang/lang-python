def handle_refund(order):
    return order


def dispatch(handlers, order):
    return getattr(handlers, "handle_refund")(order)


@events.on("refund")
def on_refund(order):
    return order
