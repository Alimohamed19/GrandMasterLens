from instance import app
from flask import render_template

@app.route("/")
def board_game():
    return render_template("board_game.html" ,  page = 'board_game')