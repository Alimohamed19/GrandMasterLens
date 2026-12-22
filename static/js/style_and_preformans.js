const previewSettings = GrandMasterLensBoardSettings.load();
GrandMasterLensBoardSettings.applyAppearance(previewSettings);
var board = Chessboard('board', {
    draggable: true,
    position: 'start',
    pieceTheme: GrandMasterLensBoardSettings.pieceTheme(previewSettings),
    orientation: previewSettings.orientation === "top" ? "black" : "white",
    showNotation: true,
    appearSpeed: 200,
    moveSpeed: 200,
    snapbackSpeed: 60,
    snapSpeed: 30,
    sparePieces: false,
    showErrors: "console",

});
GrandMasterLensBoardSettings.applyAppearance(previewSettings);
window.boardMoveInput = GrandMasterLensBoardSettings.configureMoveInput(
    board,
    "board_wrapper",
    previewSettings.moveInput
);
GrandMasterLensBoardSettings.applyMoveSelectionAppearance(
    previewSettings,
    "board_wrapper"
);

const arrows = new BoardArrows("board_wrapper", "board", board, "annotation_canvas");
window.boardArrows = arrows;
GrandMasterLensBoardSettings.applyArrows(arrows, "board_wrapper", previewSettings);
const lojec_moves = new LogicMoves("board_wrapper", "board", "logic-moves-canvas");
window.logicMoves = lojec_moves;

const btn_flip = document.getElementById("btn-flip");

btn_flip.addEventListener("click", () => {
    arrows.flip();
    lojec_moves.flip();
});
document.addEventListener("keydown", (event) => {
    if (event.code === "KeyF") {
        arrows.flip();
        lojec_moves.flip();
    }
});


const btn_clear_layers = document.getElementById("btn-clear-layers");
if (btn_clear_layers) {
    btn_clear_layers.addEventListener("click", () => {
        arrows.clearCanvas(true, true);
        arrows.redraw();
        lojec_moves.clear_all_logic_move();
    });
}

window.addEventListener("resize", () => {
    requestAnimationFrame(() => {
        board.resize();
        arrows.resize();
        lojec_moves.resize();
        GrandMasterLensBoardSettings.applyArrows(arrows, "board_wrapper", previewSettings);
    });
});