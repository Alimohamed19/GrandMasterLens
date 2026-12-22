const najdorfFen =
    "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6";

// Use the same saved board appearance and local piece packs as the analysis page.
function readOpeningSettings() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("grandmasterlens-settings") || "{}"
        );
        if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
            throw new Error("Saved board settings must be an object.");
        }
        return saved;
    } catch (error) {
        console.warn("Could not load saved board appearance.", error);
        return {};
    }
}

const savedBoardSettings = readOpeningSettings();
function readHexSetting(key, fallback) {
    const value = savedBoardSettings[key];
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
        ? value
        : fallback;
}

function readNumberSetting(key, minimum, maximum, fallback) {
    const value = Number(savedBoardSettings[key]);
    return Number.isFinite(value)
        ? Math.min(maximum, Math.max(minimum, value))
        : fallback;
}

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
const openingPieceSet =
    legacyPieceSets[requestedPieceSet] || requestedPieceSet;
const openingPieceTheme = (piece) => {
    const pieceName = specialPieceSets.has(openingPieceSet)
        ? `${piece[0]}${piece[1].toUpperCase()}.png`
        : `${piece.toLowerCase()}.png`;
    return `static/static/pieces/${openingPieceSet}/${pieceName}`;
};
const savedLightSquare = readHexSetting("light", "#fafafa");
const savedDarkSquare = readHexSetting("dark", "#5a5959");

document.documentElement.style.setProperty("--board-light", savedLightSquare);
document.documentElement.style.setProperty("--board-dark", savedDarkSquare);

// Chessboard.js owns the position; the project canvases add arrows and move highlights.
const openingBoard = Chessboard("opening-board", {
    draggable: false,
    position: najdorfFen,
    pieceTheme: openingPieceTheme,
    orientation: "white",
    showNotation: true,
    showErrors: "console",
});
GrandMasterLensBoardSettings.applyAppearance(savedBoardSettings);

// Each page creates its own board and annotation helpers for its own UI.
const boardArrows = new BoardArrows(
    "opening-board-wrapper",
    "opening-board",
    openingBoard,
    "opening-arrow-canvas"
);
boardArrows.circleRadius = 20;
boardArrows.circleLineWidth = 3;
const logicMoves = new LogicMoves(
    "opening-board-wrapper",
    "opening-board",
    "opening-logic-canvas"
);
logicMoves.radius = 6;
logicMoves.pieceRadius = 14;
logicMoves.circleLineWidth = 3;

// Candidate squares drive the displayed position and LogicMoves highlights.
const openingCandidates = [
    { id: "be3", move: "6. Be3", from: "c1", to: "e3" },
    { id: "bg5", move: "6. Bg5", from: "c1", to: "g5" },
    { id: "be2", move: "6. Be2", from: "f1", to: "e2" },
    { id: "bc4", move: "6. Bc4", from: "f1", to: "c4" },
    { id: "f3", move: "6. f3", from: "f2", to: "f3" },
    { id: "h3", move: "6. h3", from: "h2", to: "h3" },
];

const arrowCandidates = [
    {
        from: "c1",
        to: "e3",
        color: readHexSetting("primaryArrowColor", "#10B981"),
        role: "main",
    },
    {
        from: "c1",
        to: "g5",
        color: readHexSetting("secondaryArrowColor", "#0EA5E9"),
        role: "sacand",
    },
    {
        from: "f1",
        to: "e2",
        color: readHexSetting("customArrowColor", "#F59E0B"),
        role: "therd",
    },
];
const candidateRows = [...document.querySelectorAll(".oe-candidate-row")];
const toast = document.getElementById("opening-toast");
let activeCandidateIndex = 0;
let autoplayTimer = null;
let toastTimer = null;

boardArrows.applyTacticalSettings({
    style: ["solid", "outline", "glow"].includes(savedBoardSettings.arrowStyle)
        ? savedBoardSettings.arrowStyle
        : "solid",
    thickness: readNumberSetting("arrowThickness", 4, 28, 10),
    opacity: readNumberSetting("arrowOpacity", 0, 100, 85),
    mainArrow: arrowCandidates[0].color,
    secondaryArrow: arrowCandidates[1].color,
    customArrow: arrowCandidates[2].color,
    multiPv: savedBoardSettings.multiPv !== false,
});
GrandMasterLensBoardSettings.applyArrows(boardArrows, "opening-board-wrapper", savedBoardSettings);

// The explorer has its own annotation settings; its circles are smaller than the main board's.
function syncOpeningOverlays() {
    boardArrows.resize();
    logicMoves.resize();
}

logicMoves.color = `${arrowCandidates[0].color}66`;
syncOpeningOverlays();

function showOpeningToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
        toast.classList.remove("visible");
    }, 2400);
}

// Candidate selection is a visual preview; the backend will provide real positions later.
function updateCandidate(index) {
    activeCandidateIndex =
        (index + openingCandidates.length) % openingCandidates.length;
    const candidate = openingCandidates[activeCandidateIndex];

    candidateRows.forEach((row, rowIndex) => {
        const isActive = rowIndex === activeCandidateIndex;
        row.classList.toggle("active", isActive);
        row.setAttribute("aria-selected", String(isActive));
    });

    logicMoves.drawLogicMoves([candidate.from, candidate.to]);
    document.getElementById("opening-position-label").textContent =
        `Candidate preview · ${candidate.move}`;
    boardArrows.redraw();
}

function stopAutoplay() {
    if (autoplayTimer !== null) {
        window.clearInterval(autoplayTimer);
        autoplayTimer = null;
    }
    const playButton = document.getElementById("play-candidates-btn");
    playButton.setAttribute("aria-label", "Play candidate moves");
    playButton.title = "Play candidates";
    playButton.querySelector(".material-symbols-outlined").textContent =
        "play_arrow";
}

function startAutoplay() {
    const playButton = document.getElementById("play-candidates-btn");
    playButton.setAttribute("aria-label", "Pause candidate moves");
    playButton.title = "Pause candidates";
    playButton.querySelector(".material-symbols-outlined").textContent =
        "pause";
    autoplayTimer = window.setInterval(() => {
        updateCandidate(activeCandidateIndex + 1);
    }, 1400);
}

document.querySelectorAll(".oe-candidate-row").forEach((row, index) => {
    row.setAttribute("aria-selected", String(index === activeCandidateIndex));
    row.addEventListener("click", () => {
        stopAutoplay();
        updateCandidate(index);
    });
});

document.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("click", () => {
        stopAutoplay();
        const action = button.dataset.move;
        if (action === "first") {
            updateCandidate(0);
        } else if (action === "last") {
            updateCandidate(openingCandidates.length - 1);
        } else if (action === "previous") {
            updateCandidate(activeCandidateIndex - 1);
        } else {
            updateCandidate(activeCandidateIndex + 1);
        }
    });
});

document
    .getElementById("play-candidates-btn")
    .addEventListener("click", () => {
        if (autoplayTimer === null) {
            startAutoplay();
        } else {
            stopAutoplay();
        }
    });

document
    .getElementById("flip-opening-board")
    .addEventListener("click", () => {
        boardArrows.flip();
        logicMoves.flip();
    });

document
    .getElementById("toggle-opening-arrows")
    .addEventListener("click", (event) => {
        const button = event.currentTarget;
        const visible = button.getAttribute("aria-pressed") !== "true";
        button.setAttribute("aria-pressed", String(visible));
        button.classList.toggle("active", visible);
        boardArrows.setPreviewArrows(visible ? arrowCandidates : []);
    });

document
    .getElementById("reset-opening-board")
    .addEventListener("click", () => {
        stopAutoplay();
        openingBoard.orientation("white");
        openingBoard.position(najdorfFen, false);
        syncOpeningOverlays();
        updateCandidate(0);
    });

document.querySelectorAll(".oe-database-tab").forEach((tab) => {
    tab.setAttribute(
        "aria-selected",
        String(tab.classList.contains("active"))
    );
    tab.addEventListener("click", () => {
        document.querySelectorAll(".oe-database-tab").forEach((item) => {
            const isActive = item === tab;
            item.classList.toggle("active", isActive);
            item.setAttribute("aria-selected", String(isActive));
        });
        const gameCount = tab.dataset.games;
        const label =
            tab.textContent.trim().startsWith("My Repertoire")
                ? "Saved Positions"
                : "Total Games";
        document.getElementById("candidate-games-total").textContent =
            `${gameCount} ${label}`;
    });
});

document.querySelectorAll(".oe-filter-group").forEach((group) => {
    group.querySelectorAll(".oe-filter-pill").forEach((button) => {
        button.setAttribute(
            "aria-pressed",
            String(button.classList.contains("active"))
        );
        button.addEventListener("click", () => {
            group.querySelectorAll(".oe-filter-pill").forEach((pill) => {
                const isActive = pill === button;
                pill.classList.toggle("active", isActive);
                pill.setAttribute("aria-pressed", String(isActive));
            });
        });
    });
});

document
    .getElementById("copy-fen-btn")
    .addEventListener("click", async () => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(najdorfFen);
            } else {
                const temporaryInput = document.createElement("textarea");
                temporaryInput.value = najdorfFen;
                temporaryInput.setAttribute("readonly", "");
                temporaryInput.style.position = "fixed";
                temporaryInput.style.opacity = "0";
                document.body.appendChild(temporaryInput);
                temporaryInput.select();
                const copied = document.execCommand("copy");
                temporaryInput.remove();
                if (!copied) throw new Error("Copy command was rejected.");
            }
            showOpeningToast("FEN copied to clipboard.");
        } catch (error) {
            showOpeningToast(`Could not copy FEN: ${error.message}`);
        }
    });

window.addEventListener("resize", () => {
    openingBoard.resize();
    window.requestAnimationFrame(() => {
        syncOpeningOverlays();
        GrandMasterLensBoardSettings.applyArrows(
            boardArrows,
            "opening-board-wrapper",
            savedBoardSettings
        );
    });
});

// Keep candidate suggestions separate from the user's right-click annotations.
boardArrows.setPreviewArrows(arrowCandidates);
logicMoves.drawLogicMoves([]);
