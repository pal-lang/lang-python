"""Checkout."""
# pal-intent: money
import payments


def checkout(amount):
    payments.charge(amount)
