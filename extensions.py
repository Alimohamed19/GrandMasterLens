from services.analysis_manager import AnalysisManager
from services.analysis_service import AnalysisService
from services.chess_service import ChessService
from sockets.analysis_socket import register_analysis_events

manager = AnalysisManager()
chess_service = ChessService()


def init_analysis(socketio):
    analysis_service = AnalysisService(manager, socketio)

    register_analysis_events(
        socketio,
        manager,
        analysis_service
    )