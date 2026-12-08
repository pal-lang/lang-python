def first(cart):
    # pal-anchor: shared
    save(cart)
    # /pal-intent: orphan
    charge(cart)  # pal-intent: trailing


def second(cart):
    # pal-anchor: shared
    save(cart)
    # pal-intent: Not A Slug
    audit(cart)
    # pal-intent: dangling
