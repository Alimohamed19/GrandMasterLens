from instance import app
from flask import render_template




@app.route("/cloud-engine")
def cloud_engine():
    return render_template("cloud-engine.html" , page = 'cloud_engine')
