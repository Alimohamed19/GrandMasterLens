from flask import Blueprint, render_template


main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def board_game():
    return render_template("board_game.html" ,  page = 'board_game')

@main_bp.route("/settings")
def setting():
    return render_template("setting.html" , page = 'settings')


@main_bp.route("/cloud-engine")
def cloud_engine():
    return render_template("cloud-engine.html" , page = 'cloud_engine')


@main_bp.route("/eval-graph")
def eval_graph():
    return render_template("eval-graph.html",  page = 'eval_graph')



@main_bp.route("/game-accuracy")
def game_accuracy():
    return render_template("game-accuracy.html",  page = 'game_accuracy')


@main_bp.route("/opening-explorer")
def opening_explorer():
    return render_template("opening-explorer.html",  page = 'opening_explorer')