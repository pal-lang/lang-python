# pal-proof: money/grouped
class TestCheckout:
    def test_charges_once(self):
        assert charge(1) == 1


# pal-proof: money/refund, money/twice
@pytest.mark.parametrize("amount", [1, 2])
def test_refunds_twice(amount):
    assert refund(amount) == 2
