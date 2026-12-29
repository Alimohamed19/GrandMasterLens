from flask_socketio import join_room, emit

def register_analysis_events(socketio, manager, analysis_service):

    @socketio.on("start_analysis")
    def start_analysis(data):

        game_id = data.get("game_id")

        try:
            manager.get_game(game_id)
            join_room(game_id)

            started = analysis_service.start_analysis(game_id)

            if not started:
                emit("analysis_error", {
                    "error": "Analysis already running"
                })

        except KeyError:
            emit("analysis_error", {
                "error": "Game not found"
            })