def checkout(cart):
    # pal-anchor: prepare
    load(cart)
    check(cart)
    # /pal-anchor: prepare
    charge(cart)
