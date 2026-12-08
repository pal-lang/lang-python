def checkout(cart, amount):
    cart.total()
    charge(amount, cart)
    send(receipt(cart))
    return cart.owner


class Shop:
    def pay(self, amount):
        self.charge(amount)


setup()
