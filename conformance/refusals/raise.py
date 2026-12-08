def withdraw(account, amount):
    if amount > account.balance:
        raise ValueError("insufficient funds")
    return account.balance - amount


def balance(account):
    return account.balance
