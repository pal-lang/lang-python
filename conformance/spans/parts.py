def checkout(cart):
    # pal-anchor: persist
    # pal-intent: money
    save(cart)
    notify(cart)
    # pal-anchor: persist
    audit(cart)
