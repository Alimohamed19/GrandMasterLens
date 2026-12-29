from flask import Blueprint, render_template ,  request , session
from extensions import manager
from services.game_finger_print import generate_game_id


analysis_bp = Blueprint("analysis", __name__)

@analysis_bp.route("/analyze", methods=["POST"])
def analyze():

    data = request.get_json(silent=True)

    if not data:
        return {"error": "Invalid JSON"}, 400

    pgn = data.get("pgn")

    if not pgn:
        return {"error": "Invalid PGN"}, 400

    game_id = generate_game_id(pgn)

    try:
        manager.add_game(game_id, pgn)
    except ValueError:
        pass

    return {
        "game_id": game_id,
        "status": "created"
    }, 201