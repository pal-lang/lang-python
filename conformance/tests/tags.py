# pal-proof: money/once a charge happens once;
#   never twice
def test_charges_once():
    assert charge(1) == 1


# pal-proof: money/refund, money/twice
def test_refunds_twice():
    assert refund(2) == 2


# pal-proof: money/plain
def test_plain():
    assert plain()
