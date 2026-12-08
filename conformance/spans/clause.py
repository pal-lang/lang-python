def checkout(cart, amount):
    if amount > 0:
        charge(amount)
    # pal-intent: money
    else:
        refund(cart)
    audit(cart)
