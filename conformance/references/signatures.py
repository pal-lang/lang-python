def fallback():
    return 10


def run(limit):
    return limit


def handler(limit=fallback()):
    return run(limit)
