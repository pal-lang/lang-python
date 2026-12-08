def checkout(cart, amount):
    audit(cart)
    # pal-intent: money

    # a plain comment
    charge(
        amount,
        cart,
    )
    refund(cart)
