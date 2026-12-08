class Runner:
    def run(self):
        return 1


def make(config) -> Runner:
    return Runner()


def stamp():
    return None


def prepare(config):
    make(config).run()
    wrap(stamp().iso())
