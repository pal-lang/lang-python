def register(email, password, plan):
    email = normalize(email)
    # pal-anchor: create_user
    user = sign_up({"email": email, "password": password}, plan=default)
    # pal-anchor: notify
    send(user.plan)
    return user
