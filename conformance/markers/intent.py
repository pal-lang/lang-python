# pal-intent: module_rule:prove{2,4} @module a rule for the whole file,
#   continued on a second line
import json


def checkout(cart, amount):
    # pal-intent: money:prove @Cart.total -> charge a charge happens once;
    #   never twice
    #   for one cart
    charge(amount)
    # pal-intent: plain
    refund(amount)
    # pal-intent: stacked the first text
    # pal-anchor: audit
    #   not a continuation: the anchor above carries no text
    audit(cart)
    # pal-intent: spanned the region's text
    #   continued
    load(cart)
    check(cart)
    # /pal-intent: spanned
    done(cart)
