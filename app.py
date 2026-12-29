from flask import Flask
from flask_socketio import SocketIO
import socket as py_socket

from routes.main  import main_bp
from routes.analysis  import analysis_bp
from routes.chess import chess_bp
from extensions import init_analysis





app = Flask(__name__)
socketio =  SocketIO(app, cors_allowed_origins="*")



#blubrint Routs 
app.register_blueprint(main_bp)
app.register_blueprint(analysis_bp)
app.register_blueprint(chess_bp)

init_analysis(socketio)


def find_available_port(start=49173, end=49273):
    for port in range(start, end + 1):
        with py_socket.socket() as sock:
            try:
                sock.bind(("0.0.0.0", port))
                return port
            except OSError:
                continue

    raise RuntimeError("No available port found")


def get_local_ip():
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


if __name__ == "__main__":
    port = find_available_port()
    ip = get_local_ip()

    print(f"GrandMasterLens is running on:")
    print(f"  Local:   http://127.0.0.1:{port}")
    print(f"  Network: http://{ip}:{port}   <-- افتح هذا من الموبايل على نفس الواي فاي")

    socketio.run(
        app,
        host="0.0.0.0",
        port=port,
        debug=True
    )