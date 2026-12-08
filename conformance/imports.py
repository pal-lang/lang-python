import json
from app.emails import verify as check


def send(address):
    return check(json.dumps(address))
