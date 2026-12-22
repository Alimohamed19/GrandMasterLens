const sampleEvalFen =
    "2r2rk1/pp2qppp/5B2/3p4/4P3/2N5/PPP2PPP/3R1RK1 w - - 0 18";

function readSavedBoardSettings() {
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

const savedBoardSettings = readSavedBoardSettings();
const savedLightSquare =
    typeof savedBoardSettings.light === "string" &&
    /^#[0-9a-f]{6}$/i.test(savedBoardSettings.light)
        ? savedBoardSettings.light
        : "#fafafa";
const savedDarkSquare =
    typeof savedBoardSettings.dark === "string" &&
    /^#[0-9a-f]{6}$/i.test(savedBoardSettings.dark)
        ? savedBoardSettings.dark
        : "#5a5959";

document.documentElement.style.setProperty("--board-light", savedLightSquare);
document.documentElement.style.setProperty("--board-dark", savedDarkSquare);

const legacyPieceSets = {
    staunton: "3d_staunton",
    cyber: "3d_plastic",
    sharp: "chess_kaneo",
    spatial: "chess_1Kbyte_gambit",
    maestro: "chess_maestro_bw",
    kosal: "game_room",
    lelizia: "glass",
    fantasy: "chess_kaneo_midnight",
};
const specialPieceSets = new Set([
    "chess_1Kbyte_gambit",
    "chess_kaneo",
    "chess_kaneo_midnight",
    "chess_maestro_bw",
    "sittuyin_black_red",
    "sittuyin_green_red",
]);
const requestedPieceSet =
    typeof savedBoardSettings.pieces === "string" &&
    /^[a-z0-9_]+$/i.test(savedBoardSettings.pieces)
        ? savedBoardSettings.pieces
        : "modern";
const evalPieceSet = legacyPieceSets[requestedPieceSet] || requestedPieceSet;
const evalPieceTheme = (piece) => {
    const pieceName = specialPieceSets.has(evalPieceSet)
        ? `${piece[0]}${piece[1].toUpperCase()}.png`
        : `${piece.toLowerCase()}.png`;
    return `static/static/pieces/${evalPieceSet}/${pieceName}`;
};

// Each page owns a separate board instance and its annotation layers.
const evalBoard = Chessboard("eval-mini-board", {
    draggable: false,
    position: sampleEvalFen,
    pieceTheme: evalPieceTheme,
    orientation: "white",
    showNotation: false,
    appearSpeed: 200,
    moveSpeed: 200,
    snapbackSpeed: 60,
    snapSpeed: 30,
    showErrors: "console",
});
GrandMasterLensBoardSettings.applyAppearance(savedBoardSettings);

const evalBoardArrows = new BoardArrows(
    "eval-board-wrapper",
    "eval-mini-board",
    evalBoard,
    "eval-arrow-canvas"
);
GrandMasterLensBoardSettings.applyArrows(
    evalBoardArrows,
    "eval-board-wrapper",
    savedBoardSettings
);
evalBoardArrows.circleRadius = 12;
evalBoardArrows.circleLineWidth = 3;

const evalLogicMoves = new LogicMoves(
    "eval-board-wrapper",
    "eval-mini-board",
    "eval-logic-canvas"
);
evalLogicMoves.radius = 6;
evalLogicMoves.pieceRadius = 12;
evalLogicMoves.circleLineWidth = 3;

const pivotBadges = {
    14: "14. Nd5!! (+1.35)",
    18: "18. Bxf6! (+2.85)",
    24: "24... Qe7? (+4.10)",
    31: "31... Rxf3?? (+8.40)",
};

const moveClassificationColors = {
    brilliant: "--color-brilliant",
    great: "--color-great",
    best: "--color-best",
    excellent: "--color-excellent",
    good: "--color-good",
    inaccuracy: "--color-inaccuracy",
    mistake: "--color-mistake",
    blunder: "--color-blunder",
    miss: "--color-miss",
    book: "--color-book",
};
const rootStyles = getComputedStyle(document.documentElement);
const readCssColor = (name, fallback) =>
    rootStyles.getPropertyValue(name).trim() || fallback;
const chartClassificationColors = Object.fromEntries(
    Object.entries(moveClassificationColors).map(([classification, variable]) => [
        classification,
        readCssColor(variable, "#4edea3"),
    ])
);
const chartTextColor = readCssColor("--main-text-color", "#bbcabf");
const chartGridColor = "rgba(60, 74, 66, 0.45)";
let selectedPivot = 18;
let evalChart = null;

function selectPivot(move) {
    const selectedMove = Number(move);
    const badge = document.getElementById("board-move-badge");
    const text = pivotBadges[selectedMove];
    if (badge && text) {
        badge.textContent = text;
    }

    if (text) {
        selectedPivot = selectedMove;
        document.querySelectorAll("[data-pivot-move]").forEach((row) => {
            row.classList.toggle(
                "eval-active-row",
                Number(row.dataset.pivotMove) === selectedMove
            );
        });
        if (evalChart) {
            evalChart.update("none");
        }
    }
}

document.querySelectorAll("[data-select-pivot]").forEach((control) => {
    control.addEventListener("click", () => {
        selectPivot(control.dataset.selectPivot);
    });
});

const evaluationPoints = [
    { x: 1, y: 0.15 },
    { x: 3, y: 0.65 },
    { x: 6, y: 0.95 },
    { x: 9, y: 0.35 },
    { x: 12, y: 0.05 },
    { x: 13, y: -0.65 },
    {
        x: 14,
        y: 1.35,
        move: 14,
        title: "14. Nd5!!",
        classification: "brilliant",
    },
    { x: 16, y: 1.8 },
    {
        x: 18,
        y: 2.85,
        move: 18,
        title: "18. Bxf6!",
        classification: "great",
    },
    { x: 20, y: 2.3 },
    { x: 22, y: 3.1 },
    {
        x: 24,
        y: 4.1,
        move: 24,
        title: "24... Qe7?",
        classification: "mistake",
    },
    { x: 27, y: 5.2 },
    { x: 29, y: 5.8 },
    {
        x: 31,
        y: 8.4,
        move: 31,
        title: "31... Rxf3??",
        classification: "blunder",
    },
    { x: 34, y: 8.1 },
    { x: 38, y: 8.8 },
    { x: 42, y: 9.3 },
];

function createEvaluationFill({ chart }) {
    const { ctx, chartArea } = chart;
    if (!chartArea) {
        return readCssColor("--bg-good", "rgba(129, 182, 76, 0.35)");
    }

    const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    gradient.addColorStop(0, readCssColor("--bg-best", "rgba(158, 204, 73, 0.3)"));
    gradient.addColorStop(0.5, "rgba(15, 20, 28, 0.02)");
    gradient.addColorStop(1, readCssColor("--bg-blunder", "rgba(202, 52, 49, 0.3)"));
    return gradient;
}

evalChart = new Chart(document.getElementById("eval-chart-canvas"), {
    type: "line",
    data: {
        datasets: [
            {
                data: evaluationPoints,
                borderColor: readCssColor("--main-color", "#4edea3"),
                borderWidth: 2,
                backgroundColor: createEvaluationFill,
                fill: true,
                tension: 0.28,
                pointRadius: (context) =>
                    context.raw.classification
                        ? context.raw.move === selectedPivot
                            ? 6
                            : 5
                        : 0,
                pointHoverRadius: (context) =>
                    context.raw.classification ? 7 : 0,
                pointHitRadius: (context) =>
                    context.raw.classification ? 10 : 0,
                pointBackgroundColor: (context) =>
                    chartClassificationColors[context.raw.classification] ||
                    readCssColor("--main-color", "#4edea3"),
                pointBorderColor: "#0f141c",
                pointBorderWidth: (context) =>
                    context.raw.move === selectedPivot ? 2 : 1,
                segment: {
                    borderColor: (context) =>
                        context.p1.parsed.y < 0
                            ? chartClassificationColors.blunder
                            : readCssColor("--main-color", "#4edea3"),
                },
            },
        ],
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: {
            mode: "nearest",
            intersect: true,
        },
        layout: {
            padding: { top: 10, right: 12, bottom: 0, left: 8 },
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: "#252a33",
                borderColor: "#3c4a42",
                borderWidth: 1,
                titleColor: "#dee2ee",
                bodyColor: chartTextColor,
                displayColors: false,
                callbacks: {
                    title: (items) =>
                        items.length
                            ? items[0].raw.title || `Move ${items[0].raw.x}`
                            : "",
                    label: ({ parsed }) =>
                        `Eval: ${parsed.y >= 0 ? "+" : ""}${parsed.y.toFixed(2)}`,
                    afterLabel: ({ raw }) =>
                        raw.classification
                            ? `Classification: ${raw.classification}`
                            : "",
                },
            },
        },
        scales: {
            x: {
                type: "linear",
                min: 1,
                max: 42,
                grid: { display: false },
                border: { display: false },
                ticks: {
                    color: chartTextColor,
                    maxTicksLimit: 8,
                    font: { family: "JetBrains Mono", size: 9 },
                    callback: (value) => Math.round(value),
                },
            },
            y: {
                min: -10,
                max: 10,
                border: { display: false },
                grid: {
                    color: (context) =>
                        context.tick.value === 0
                            ? "rgba(134, 148, 138, 0.7)"
                            : chartGridColor,
                    borderDash: (context) =>
                        context.tick.value === 0 ? [] : [3, 3],
                },
                ticks: {
                    stepSize: 5,
                    color: chartTextColor,
                    font: { family: "JetBrains Mono", size: 9 },
                    callback: (value) =>
                        value > 0 ? `+${value}` : `${value}`,
                },
            },
        },
        onClick: (_event, elements, chart) => {
            if (!elements.length) {
                return;
            }
            const { datasetIndex, index } = elements[0];
            const point = chart.data.datasets[datasetIndex].data[index];
            if (point.move) {
                selectPivot(point.move);
            }
        },
    },
});

function resizeEvalBoard() {
    evalBoard.resize();
    evalBoardArrows.resize();
    evalLogicMoves.resize();
}

window.requestAnimationFrame(resizeEvalBoard);
window.addEventListener("resize", () => {
    window.requestAnimationFrame(() => {
        resizeEvalBoard();
        GrandMasterLensBoardSettings.applyArrows(
            evalBoardArrows,
            "eval-board-wrapper",
            savedBoardSettings
        );
    });
});
