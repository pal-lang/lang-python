def run(amount):
    # pal-intent: one_slot {categories: tax} a rule in one category,
    #   continued below
    first(amount)
    # pal-intent: both_slots:prove @module {categories: tax, accounting} {entities: Invoice} a rule with both slots
    second(amount)
    # pal-intent: other_order -> amount {entities: Invoice, TaxRate} {categories: tax} entities written first
    third(amount)
    # pal-intent: no_slot { not a slot
    fourth(amount)
    # pal-intent: bad_slot {categories: } a malformed slot
    fifth(amount)
    # pal-note: [rounding] {categories: tax} {entities: Invoice} Rounding is per line,
    #   continued below.
    # pal-note: [doubt] {category:security} The older form.
    # pal-note: [doubt] {categories: Tax} A slot with a bad name.
    sixth(amount)
