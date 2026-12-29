from threading import Lock

class AnalysisService:

    def __init__(self, manager, socketio):
        self.manager = manager
        self.socketio = socketio
        self.tasks = {}
        self.lock = Lock()

    def start_analysis(self, game_id):

        with self.lock:
            if game_id in self.tasks:
                return False

            analyzer = self.manager.get_game(game_id)

            def progress(done, total):
                self.socketio.emit(
                    "analysis_progress",
                    {
                        "game_id": game_id,
                        "done": done,
                        "total": total
                    },
                    to=game_id
                )

            def run():
                try:
                    result = analyzer.analyze(
                        progress=progress,
                        should_stop=lambda: self.manager.should_stop(game_id)
                    )

                    event = (
                        "analysis_cancelled"
                        if result is None
                        else "analysis_completed"
                    )

                    self.socketio.emit(
                        event,
                        {"game_id": game_id},
                        to=game_id
                    )

                except Exception as error:
                    self.socketio.emit(
                        "analysis_error",
                        {
                            "game_id": game_id,
                            "error": str(error)
                        },
                        to=game_id
                    )

                finally:
                    with self.lock:
                        self.tasks.pop(game_id, None)

            self.tasks[game_id] = self.socketio.start_background_task(run)

        return True