from instance import app
from flask import render_template



@app.route("/game-accuracy")
def game_accuracy():
    return render_template("game-accuracy.html",  page = 'game_accuracy')
