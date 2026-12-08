class Cart(Base):
    count = 0

    def total(self, items):
        return len(items)

    def _reset(self):
        self.count = 0
