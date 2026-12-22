from instance import app
from flask import render_template

@app.route("/eval-graph")
def eval_graph():
    return render_template("eval-graph.html",  page = 'eval_graph')
