ADMIN = "admin"
LIMIT = 10
TWICE = "a"
TWICE = "b"


def build(query):
    target = f"/login?{query}"
    plain = "/home"
    again = "/a"
    again = "/b"
    grown = "/x"
    grown += "/y"
    query = "/q"
    return target, plain, again, grown, query
