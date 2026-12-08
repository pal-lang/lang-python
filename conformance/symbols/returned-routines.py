def require_role(role):
    async def check(request):
        return role

    return check


def make_value():
    def helper():
        return 1

    return helper()


def plain():
    return None
