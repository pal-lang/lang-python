def total(items) -> Money:
    return sum(items)


def log(message):
    print(message)


async def fetch(url) -> Page:
    return await get(url)


def stop(flag):
    if flag:
        return
    run()


def each(items):
    def rank(item):
        return item.rank

    items.sort(key=rank)


def double(n):
    return n * 2


class Cart:
    def total(self) -> Money:
        return self.sum
