# pal-intent: first
charge(amount)
# /pal-intent: first
# pal-intent: second
charge(amount)   

# only a comment
# /pal-intent: second
# pal-intent: third
charge(total)
# /pal-intent: third
# pal-intent: marked
# pal-anchor: inner
charge(amount)
# /pal-intent: marked
