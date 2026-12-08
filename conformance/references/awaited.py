class User:
    def get(self, key):
        return key


async def load() -> User:
    return User()


async def build():
    user = await load()
    return user.get("id")
