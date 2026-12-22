from instance import app
from flask import render_template


@app.route("/opening-explorer")
def opening_explorer():
    return render_template("opening-explorer.html",  page = 'opening_explorer')