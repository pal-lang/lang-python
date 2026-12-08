class Admin:
    def get(self, key):
        return key


def make_admin():
    return Admin()


def build():
    admin: Admin = make_admin()
    return admin.get("id")
