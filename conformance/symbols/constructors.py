class Account:
    def __init__(self, owner):
        self.owner = owner


class Plain:
    def name(self):
        return "plain"


def open_account(owner):
    return Account(owner)
