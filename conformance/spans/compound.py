def checkout(cart, amount):
    # pal-intent: money
    if amount > 0:
        charge(amount)
    else:
        refund(cart)
    audit(cart)
