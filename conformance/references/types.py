from .events import Channel, Event, Receipt, Status


def publish(event: Event, channels: list[Channel]) -> Receipt:
    return send(event, channels)


class Outbox:
    status: Status = None
