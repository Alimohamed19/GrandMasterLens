
from threading import Event
from services.game_analysis import analyses


class AnalysisManager:

    def __init__(self):
        self.games = {}
        self.stop_events = {}

    def add_game(self, game_id, pgn):
        if game_id in self.games:
            raise ValueError("Game already exists")

        analyzer = analyses(pgn)

        self.games[game_id] = analyzer
        self.stop_events[game_id] = Event()

        return analyzer

    def get_game(self, game_id):
        if game_id not in self.games:
            raise KeyError("Game not found")

        return self.games[game_id]

    def should_stop(self, game_id):
        event = self.stop_events.get(game_id)

        if event is None:
            raise KeyError("Game not found")

        return event.is_set()

    def stop_game(self, game_id):
        event = self.stop_events.get(game_id)

        if event is None:
            raise KeyError("Game not found")

        event.set()
        return True

    def remove_game(self, game_id):
        analyzer = self.games.pop(game_id, None)
        event = self.stop_events.pop(game_id, None)

        if event:
            event.set()

        if analyzer:
            analyzer.close()

    def close_all(self):
        for event in self.stop_events.values():
            event.set()

        for analyzer in self.games.values():
            analyzer.close()

        self.games.clear()
        self.stop_events.clear()
