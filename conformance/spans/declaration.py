class Cart:
    # pal-intent: money
    @cached
    def total(self, items):
        return charge(items)

    def reset(self):
        pass
