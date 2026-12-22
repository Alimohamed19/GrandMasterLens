from instance import app
from flask import render_template


@app.route("/settings")
def setting():
    return render_template("setting.html" , page = 'settings')