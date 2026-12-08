def first(amount):
    # pal-intent: outer_first
    if amount:
        # pal-intent: inner the first wording
        charge(amount)
        log(amount)


def second(amount):
    # pal-intent: outer_second
    if amount:
        # pal-intent: inner:prove{2} @second -> charge a second,
        #   longer wording
        charge(amount)
        log(amount)


def renamed(amount):
    # pal-intent: outer_renamed
    if amount:
        # pal-intent: other the first wording
        charge(amount)
        log(amount)


def moved(amount):
    # pal-intent: outer_moved
    if amount:
        charge(amount)
        # pal-intent: inner the first wording
        log(amount)


def removed(amount):
    # pal-intent: outer_removed
    if amount:
        charge(amount)
        log(amount)
