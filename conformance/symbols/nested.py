def register(email):
    def validate(email):
        return "@" in email

    return validate(email)
