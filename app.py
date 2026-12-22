from instance import app
from instance import socketio
import socket as py_socket
from routes.Board_Arrow_Settings  import  setting
from routes.Board_engin import  board_game
from routes.Cloud_Engine_Power  import cloud_engine
from routes.Eval_Graph import eval_graph
from routes.Game_Accuracy_Errors import game_accuracy
from routes.Opening_Explorer import opening_explorer
def find_available_port(start=49173, end=49273):
    for port in range(start, end + 1):
        with py_socket.socket() as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue

    raise RuntimeError("No available port found")


if __name__ == "__main__":
    port = find_available_port()

    print(f"GrandMasterLens is running on:")
    print(f"http://127.0.0.1:{port}")

    socketio.run(
        app,
        host="127.0.0.1",
        port=port,
        debug=True
    )
    socketio.run(app=app , port=find_available_port())