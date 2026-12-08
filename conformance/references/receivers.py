from typing import Any, Optional, Union


class User:
    def get(self, key):
        return key


class Admin(User):
    pass


class Service:
    def __init__(self):
        self.client = User()

    def read(self, key):
        return self.client.get(key)


def plain(user: User):
    return user.get("id")


def optional(user: Optional[User]):
    return user.get("id")


def either(user: Union[User, Admin]):
    return user.get("id")


def anything(value: Any):
    return value.get("id")


def mapping(value: dict[str, int]):
    return value.get("id")


def build():
    cache = {}
    user = User()
    return cache.get(user)
