
// 1. تهيئة الرقعة
const boardSettings = GrandMasterLensBoardSettings.load();
GrandMasterLensBoardSettings.applyAppearance(boardSettings);
var board = Chessboard('board', {
    draggable: true,
    position: 'start',
    pieceTheme: GrandMasterLensBoardSettings.pieceTheme(boardSettings),
    orientation: boardSettings.orientation === "top" ? "black" : "white",
    showNotation: true,
    appearSpeed: 200,
    moveSpeed: 200,
    snapbackSpeed: 60,
    snapSpeed: 30,
    sparePieces: false,
    showErrors: "console",

});
GrandMasterLensBoardSettings.applyAppearance(boardSettings);
window.boardMoveInput = GrandMasterLensBoardSettings.configureMoveInput(
    board,
    "board_wrapper",
    boardSettings.moveInput
);
GrandMasterLensBoardSettings.applyMoveSelectionAppearance(
    boardSettings,
    "board_wrapper"
);

function flipBord() {
    arrows.flip();
    lojec_moves.flip();

    const black_player = document.querySelector(".black-player");
    const white_player = document.querySelector(".white-player");
    const eval_value = document.querySelector(".bord .eval_value")
    const white_advantage = document.querySelector(".bord .white-advantage")
    if (window.getComputedStyle(black_player).order === "1") {
        black_player.style.order = "3";
        white_player.style.order = "1";
        white_advantage.classList.remove("white-dwon");
        eval_value.classList.remove("bottom");
        eval_value.classList.add("top");
    } else {
        black_player.style.order = "1";
        white_player.style.order = "3";
        white_advantage.classList.add("white-dwon");
        eval_value.classList.remove("top");
        eval_value.classList.add("bottom");
    }

}

const arrows = new BoardArrows("board_wrapper", "board", board, "annotation_canvas");
const lojec_moves = new LogicMoves("board_wrapper", "board", "logic-moves-canvas");
const move_classfication = new MoveClassfication("board" , 'static/static/move_classfication/{imageClassfiction}.svg')
window.boardArrows = arrows;
window.logicMoves = lojec_moves;
GrandMasterLensBoardSettings.applyArrows(arrows, "board_wrapper", boardSettings);

if (boardSettings.orientation === "top") {
    const blackPlayer = document.querySelector(".black-player");
    const whitePlayer = document.querySelector(".white-player");
    const evalValue = document.querySelector(".bord .eval_value");
    const whiteAdvantage = document.querySelector(".bord .white-advantage");
    if (blackPlayer) blackPlayer.style.order = "3";
    if (whitePlayer) whitePlayer.style.order = "1";
    whiteAdvantage?.classList.remove("white-dwon");
    evalValue?.classList.remove("bottom");
    evalValue?.classList.add("top");
}

const flipButton = document.getElementById("flip-board");
flipButton.addEventListener("click", flipBord);

document.addEventListener("keydown", (event) => {
    if (event.code === "KeyF") {
        flipBord();
    }
});

window.addEventListener("resize", () => {
    requestAnimationFrame(() => {
        arrows.resize();
        lojec_moves.resize();
        GrandMasterLensBoardSettings.applyArrows(arrows, "board_wrapper", boardSettings);
    });
});
// console.log(window.innerHeight);
