const accuracyPositionFen =
    "6k1/pp3p1p/2q3p1/3P4/4N3/1P3r2/P2Q1PPP/4R1K1 w - - 0 32";

function readAccuracySettings() {
    try {
        const settings = JSON.parse(
            localStorage.getItem("grandmasterlens-settings") || "{}"
        );
        if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
            throw new Error("Saved board settings must be an object.");
        }
        return settings;
    } catch (error) {
        console.warn("Could not load saved board appearance.", error);
        return {};
    }
}

const savedAccuracySettings = readAccuracySettings();

function readAccuracyHexSetting(key, fallback) {
    const value = savedAccuracySettings[key];
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
        ? value
        : fallback;
}

document.documentElement.style.setProperty(
    "--board-light",
    readAccuracyHexSetting("light", "#fafafa")
);
document.documentElement.style.setProperty(
    "--board-dark",
    readAccuracyHexSetting("dark", "#5a5959")
);

const legacyAccuracyPieceSets = {
    staunton: "3d_staunton",
    cyber: "3d_plastic",
    sharp: "chess_kaneo",
    spatial: "chess_1Kbyte_gambit",
    maestro: "chess_maestro_bw",
    kosal: "game_room",
    lelizia: "glass",
    fantasy: "chess_kaneo_midnight",
};
const specialAccuracyPieceSets = new Set([
    "chess_1Kbyte_gambit",
    "chess_kaneo",
    "chess_kaneo_midnight",
    "chess_maestro_bw",
    "sittuyin_black_red",
    "sittuyin_green_red",
]);
const requestedAccuracyPieceSet =
    typeof savedAccuracySettings.pieces === "string" &&
    /^[a-z0-9_]+$/i.test(savedAccuracySettings.pieces)
        ? savedAccuracySettings.pieces
        : "modern";
const accuracyPieceSet =
    legacyAccuracyPieceSets[requestedAccuracyPieceSet] ||
    requestedAccuracyPieceSet;
const accuracyPieceTheme = (piece) => {
    const pieceName = specialAccuracyPieceSets.has(accuracyPieceSet)
        ? `${piece[0]}${piece[1].toUpperCase()}.png`
        : `${piece.toLowerCase()}.png`;
    return `static/static/pieces/${accuracyPieceSet}/${pieceName}`;
};

const accuracyBoard = Chessboard("accuracy-board", {
    draggable: false,
    position: accuracyPositionFen,
    pieceTheme: accuracyPieceTheme,
    orientation: "white",
    showNotation: true,
    appearSpeed: 200,
    moveSpeed: 200,
    snapbackSpeed: 60,
    snapSpeed: 30,
    showErrors: "console",
});
GrandMasterLensBoardSettings.applyAppearance(savedAccuracySettings);

const accuracyArrows = new BoardArrows(
    "accuracy-board-wrapper",
    "accuracy-board",
    accuracyBoard,
    "accuracy-arrow-canvas"
);
GrandMasterLensBoardSettings.applyArrows(
    accuracyArrows,
    "accuracy-board-wrapper",
    savedAccuracySettings
);
accuracyArrows.circleRadius = 12;
accuracyArrows.circleLineWidth = 3;

const accuracyLogicMoves = new LogicMoves(
    "accuracy-board-wrapper",
    "accuracy-board",
    "accuracy-logic-canvas"
);
accuracyLogicMoves.radius = 6;
accuracyLogicMoves.pieceRadius = 12;
accuracyLogicMoves.circleLineWidth = 3;

function renderAccuracyRings() {
    document.querySelectorAll(".accuracy-ring[data-accuracy]").forEach((ring) => {
        const accuracy = Number(ring.dataset.accuracy);
        if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
            console.error(
                "Accuracy ring value must be a number between 0 and 100.",
                ring
            );
            return;
        }

        ring.style.setProperty("--accuracy-value", `${accuracy}%`);
        const valueLabel = ring.querySelector(".accuracy-ring-value");
        if (!valueLabel) {
            console.error("Accuracy ring is missing its value label.", ring);
            return;
        }
        valueLabel.textContent = `${accuracy.toFixed(1)}%`;
        ring.setAttribute(
            "aria-label",
            `${ring.classList.contains("accuracy-ring-black") ? "Black" : "White"} accuracy ${accuracy.toFixed(1)} percent`
        );
    });
}

renderAccuracyRings();

const accuracyErrorRows = [
    ...document.querySelectorAll(".accuracy-error-row"),
];

function selectAccuracyError(row) {
    accuracyErrorRows.forEach((errorRow) => {
        const isSelected = errorRow === row;
        errorRow.classList.toggle("active", isSelected);
        if (isSelected) {
            errorRow.setAttribute("aria-current", "true");
        } else {
            errorRow.removeAttribute("aria-current");
        }
    });

    document.getElementById("preview-title").textContent =
        `Position: ${row.dataset.move}`;
    document.getElementById("preview-best").textContent =
        `Missed Best: ${row.dataset.best} (${row.dataset.loss.replace("-", "−")})`;
    document.getElementById("preview-note").textContent = row.dataset.note;
    document.getElementById("preview-eval").textContent =
        `Eval: ${row.dataset.positionEval}`;
}

accuracyErrorRows.forEach((row) => {
    row.addEventListener("click", () => selectAccuracyError(row));
    row.addEventListener("keydown", (event) => {
        if (
            event.target === row &&
            (event.key === "Enter" || event.key === " ")
        ) {
            event.preventDefault();
            selectAccuracyError(row);
        }
    });
});

document.getElementById("review-errors").addEventListener("click", () => {
    const firstError = accuracyErrorRows[0];
    if (firstError) {
        selectAccuracyError(firstError);
        firstError.focus({ preventScroll: true });
    }
});

const bestMoveArrowColor = readAccuracyHexSetting(
    "engineArrowColor",
    "#4edea3"
);

function resizeAccuracyBoard() {
    accuracyBoard.resize();
    accuracyArrows.resize();
    accuracyLogicMoves.resize();
}

window.requestAnimationFrame(() => {
    resizeAccuracyBoard();
    accuracyArrows.drawEngineArrow("g8", "g7", bestMoveArrowColor);
});

window.addEventListener("resize", () => {
    window.requestAnimationFrame(() => {
        resizeAccuracyBoard();
        GrandMasterLensBoardSettings.applyArrows(
            accuracyArrows,
            "accuracy-board-wrapper",
            savedAccuracySettings
        );
    });
});
