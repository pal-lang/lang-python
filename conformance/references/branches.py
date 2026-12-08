class Manager:
    def redirect(self):
        return 1


def pick(result, now):
    manager = result.manager if result else Manager()
    fallback = result.manager or Manager()
    plain = result.manager
    return manager, fallback, plain, now
