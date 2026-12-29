from flask import Blueprint, request, jsonify
from extensions import chess_service
import uuid

chess_bp = Blueprint("chess", __name__, url_prefix="/api/chess")


def _get_game_id() -> str:
    data = request.get_json(silent=True) or {}
    return data.get("game_id") or str(uuid.uuid4())


@chess_bp.route("/new-game", methods=["POST"])
def new_game():
    data = request.get_json(silent=True) or {}
    game_id = data.get("game_id") or str(uuid.uuid4())
    fen = data.get("fen")
    try:
        state = chess_service.create_game(game_id, fen)
        return jsonify({"ok": True, **state}), 201
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@chess_bp.route("/state/<game_id>", methods=["GET"])
def get_state(game_id):
    try:
        return jsonify({"ok": True, **chess_service.get_state(game_id)})
    except KeyError as e:
        return jsonify({"ok": False, "error": str(e)}), 404


@chess_bp.route("/legal-moves/<game_id>", methods=["GET"])
def legal_moves(game_id):
    square = request.args.get("square")
    try:
        return jsonify({"ok": True, **chess_service.get_legal_moves(game_id, square)})
    except KeyError as e:
        return jsonify({"ok": False, "error": str(e)}), 404


@chess_bp.route("/move", methods=["POST"])
def make_move():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"ok": False, "error": "Invalid JSON"}), 400
    game_id = data.get("game_id")
    uci = data.get("uci")
    if not game_id or not uci:
        return jsonify({"ok": False, "error": "game_id and uci required"}), 400
    result = chess_service.make_move(game_id, uci)
    if not result.get("ok"):
        return jsonify(result), 400
    return jsonify(result), 200


@chess_bp.route("/undo", methods=["POST"])
def undo_move():
    data = request.get_json(silent=True) or {}
    game_id = data.get("game_id")
    if not game_id:
        return jsonify({"ok": False, "error": "game_id required"}), 400
    try:
        return jsonify({"ok": True, **chess_service.undo_move(game_id)})
    except KeyError as e:
        return jsonify({"ok": False, "error": str(e)}), 404


@chess_bp.route("/analyze-position/<game_id>", methods=["GET"])
def analyze_position(game_id):
    try:
        return jsonify({"ok": True, **chess_service.analyze_position(game_id)})
    except KeyError as e:
        return jsonify({"ok": False, "error": str(e)}), 404


@chess_bp.route("/analyze-pgn", methods=["POST"])
def analyze_pgn():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"ok": False, "error": "Invalid JSON"}), 400
    pgn = data.get("pgn")
    if not pgn:
        return jsonify({"ok": False, "error": "PGN required"}), 400
    try:
        result = chess_service.analyze_pgn(pgn)
        return jsonify({"ok": True, **result})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400


@chess_bp.route("/games", methods=["GET"])
def list_games():
    return jsonify({"ok": True, "games": chess_service.list_games()})