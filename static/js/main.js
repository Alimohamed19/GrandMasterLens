
// ============================================================
// GrandMasterLens — main.js (مُتحكم بالكامل من الباك إند)
// الباك إند هو مصدر الحقيقة: حالة اللوحة، النقلات القانونية، التقييم.
// الفرونت إند يرسل طلبات ويُظهر ما يرد من الباك إند فقط.
// ============================================================

let currentGameId = null;
let board = null;
let boardSettings = null;
let selectedSquare = null;
let currentTurn = null;
let gameIsOver = false;
let moveInProgress = false;
let reviewingHistory = false;
let latestGameState = null;
let importedReports = null;
let historyEntries = [];
let selectedHistoryPly = 0;
let moveClassification = null;
let analysisErrorMessage = null;

// ------------------- 1. تهيئة الإعدادات -------------------
async function init() {
    boardSettings = GrandMasterLensBoardSettings.load();
    GrandMasterLensBoardSettings.applyAppearance(boardSettings);

    const state = await ChessAPI.newGame();
    currentGameId = state.game_id;
    console.log("New game created:", currentGameId);

    board = Chessboard('board', {
        draggable: true,
        position: state.fen,
        pieceTheme: GrandMasterLensBoardSettings.pieceTheme(boardSettings),
        orientation: boardSettings.orientation === "top" ? "black" : "white",
        showNotation: true,
        appearSpeed: 200,
        moveSpeed: 200,
        snapbackSpeed: 200,
        snapSpeed: 30,
        sparePieces: false,
        showErrors: "console",
        onDragStart: onDragStart,
        onDrop: onDrop,
    });

    GrandMasterLensBoardSettings.applyAppearance(boardSettings);

    window.boardMoveInput = GrandMasterLensBoardSettings.configureMoveInput(
        board,
        "board_wrapper",
        boardSettings.moveInput,
        submitMove,
        selectSquare,
        clearMoveSelection
    );
    GrandMasterLensBoardSettings.applyMoveSelectionAppearance(boardSettings, "board_wrapper");

    const arrows = new BoardArrows("board_wrapper", "board", board, "annotation_canvas");
    const lojec_moves = new LogicMoves("board_wrapper", "board", "logic-moves-canvas");
    moveClassification = new MoveClassfication(
        "board",
        'static/static/move_classfication/{imageClassfiction}.svg'
    );
    window.boardArrows = arrows;
    window.logicMoves = lojec_moves;
    GrandMasterLensBoardSettings.applyArrows(arrows, "board_wrapper", boardSettings);

    if (boardSettings.orientation === "top") {
        flipBoardUI();
    }

    updateUI(state);
    document.getElementById("flip-board").addEventListener("click", flipBoardUI);

    document.getElementById("load-analyze-pgn")?.addEventListener("click", loadAndAnalyzePGN);

    document.getElementById("undo-btn")?.addEventListener("click", async () => {
        try {
            const result = await ChessAPI.undoMove(currentGameId);
            if (result.ok) {
                board.position(result.fen);
                clearMoveSelection();
                reviewingHistory = false;
                updateUI(result);
            } else {
                alert(result.error || "لا يمكن التراجع");
            }
        } catch (err) {
            alert("خطأ: " + err.message);
        }
    });

    const startNewGame = async () => {
        try {
            const state = await ChessAPI.newGame();
            currentGameId = state.game_id;
            importedReports = null;
            analysisErrorMessage = null;
            reviewingHistory = false;
            board.position(state.fen);
            clearMoveSelection();
            moveClassification.removeAllcalfication();
            updateUI(state);
        } catch (err) {
            alert("خطأ في إنشاء لعبة جديدة: " + err.message);
        }
    };
    document.getElementById("new-game-btn")?.addEventListener("click", startNewGame);
    document.querySelector(".rest")?.addEventListener("click", startNewGame);

    document.getElementById("analyze-btn")?.addEventListener("click", analyzeCurrentPosition);

    window.addEventListener("resize", () => {
        requestAnimationFrame(() => {
            arrows.resize();
            lojec_moves.resize();
            GrandMasterLensBoardSettings.applyArrows(arrows, "board_wrapper", boardSettings);
        });
    });
}

// ------------------- 2. دوال اللوحة -------------------
function onDragStart(source, piece, position, orientation) {
    if (
        currentGameId === null ||
        gameIsOver ||
        reviewingHistory ||
        moveInProgress ||
        !piece ||
        (piece[0] === "w" ? "white" : "black") !== currentTurn
    ) {
        return false;
    }

    selectedSquare = source;
    selectSquare(source);
    return true;
}

function onDrop(source, target) {
    if (source !== target) {
        submitMove(source, target);
    }
    return "snapback";
}

async function selectSquare(square) {
    if (reviewingHistory) return;
    selectedSquare = square;
    try {
        const response = await ChessAPI.getLegalMoves(currentGameId, square);
        if (selectedSquare !== square) return;
        highlightLegalMoves(response.moves);
    } catch (err) {
        console.error("تعذر جلب النقلات القانونية:", err);
    }
}

function clearMoveSelection() {
    selectedSquare = null;
    document.querySelectorAll("#board .square-legal, #board .square-legal-capture, #board .move-control-selected").forEach(el => {
        el.classList.remove("square-legal", "square-legal-capture", "move-control-selected");
    });
}

async function submitMove(source, target) {
    if (!currentGameId || gameIsOver || reviewingHistory || moveInProgress) return;
    const gameId = currentGameId;
    moveInProgress = true;

    try {
        const response = await ChessAPI.getLegalMoves(gameId, source);
        if (currentGameId !== gameId) return;
        const candidates = response.moves.filter(move => move.to === target);
        if (!candidates.length) {
            clearMoveSelection();
            return;
        }

        let promotion = "";
        if (candidates.some(move => move.promotion !== null)) {
            const choice = window.prompt(
                "ترقية البيدق إلى (q) وزير، (r) قلعة، (b) فيل، أو (n) حصان:",
                "q"
            );
            if (choice === null) {
                clearMoveSelection();
                return;
            }
            promotion = choice.trim().toLowerCase();
            if (!["q", "r", "b", "n"].includes(promotion)) {
                alert("اختيار الترقية غير صحيح. استخدم q أو r أو b أو n.");
                clearMoveSelection();
                return;
            }
        }

        const move = candidates.find(candidate =>
            promotion ? candidate.uci.endsWith(promotion) : candidate.promotion === null
        );
        if (!move) {
            clearMoveSelection();
            return;
        }

        const result = await ChessAPI.makeMove(gameId, move.uci);
        if (currentGameId !== gameId) return;
        if (!result.ok) {
            throw new Error(result.error || "الباك إند رفض النقلة");
        }

        board.position(result.fen);
        clearMoveSelection();
        updateUI(result);
    } catch (err) {
        try {
            if (currentGameId === gameId) {
                const state = await ChessAPI.getState(gameId);
                board.position(state.fen);
            }
        } catch (stateError) {
            console.error("تعذر استعادة وضع الرقعة:", stateError);
        }
        if (currentGameId === gameId) {
            clearMoveSelection();
            alert("خطأ في تنفيذ النقلة: " + err.message);
        }
    } finally {
        moveInProgress = false;
    }
}

// ------------------- 3. تحديث واجهة المستخدم -------------------
function updateUI(state) {
    const turnEl = document.getElementById("turn-display");
    const moveNumEl = document.getElementById("move-number-display");
    const fenEl = document.getElementById("fen-display");
    const statusEl = document.getElementById("game-status");

    latestGameState = state;
    currentTurn = state.turn;
    gameIsOver = Boolean(state.is_game_over);
    if (turnEl) turnEl.textContent = state.turn === "white" ? "أبيض يلعب" : "أسود يلعب";
    if (moveNumEl) moveNumEl.textContent = `النقلة: ${state.move_number}`;
    if (fenEl) fenEl.textContent = state.fen;
    if (statusEl) {
        if (state.is_checkmate) statusEl.textContent = "كش مات!";
        else if (state.is_stalemate) statusEl.textContent = "تعادل (ركود)";
        else if (state.is_game_over) statusEl.textContent = "انتهت اللعبة";
        else if (state.is_check) statusEl.textContent = "كش!";
        else statusEl.textContent = "اللعب جاري";
    }

    const lastEvaluation = state.last_eval;
    const lastError =
        state.analysis_error ||
        lastEvaluation?.after?.error ||
        lastEvaluation?.before?.error;
    if (lastError) analysisErrorMessage = lastError;

    const liveMoves = state.move_history || [];
    historyEntries = importedReports
        ? [...importedReports, ...liveMoves]
        : liveMoves;
    const latestMove = historyEntries[historyEntries.length - 1] || null;
    selectedHistoryPly = latestMove ? latestMove.ply : 0;
    reviewingHistory = false;
    renderMoveHistory(historyEntries);

    if (latestMove) {
        renderMoveAnalysis(latestMove);
        showMoveClassification(latestMove);
    } else if (state.last_eval) {
        renderMoveAnalysis({
            eval_before: state.last_eval.before,
            eval_after: state.last_eval.after,
            classification: state.last_eval.classification,
            cp_loss: state.last_eval.cp_loss,
        });
    } else {
        document.getElementById("engine-eval").textContent = "—";
        renderSuggestedMove(null);
        showMoveClassification(null);
        setAnalysisMessage("جارٍ تحليل الوضعية الحالية...");
        void analyzeCurrentPosition();
    }
}

const classificationLabels = {
    brilliant: "عبقرية",
    great: "رائعة",
    best: "الأفضل",
    excellent: "ممتازة",
    good: "جيدة",
    inaccuracy: "عدم دقة",
    mistake: "خطأ",
    blunder: "غلطة فادحة",
    miss: "تفويت فرصة",
    book: "نظرية",
};

function formatEvaluation(evaluation) {
    if (!evaluation || !Number.isFinite(evaluation.cp)) return "—";
    if (evaluation.mate !== null && evaluation.mate !== undefined) {
        return evaluation.mate === 0
            ? "مات"
            : `مات في ${evaluation.mate > 0 ? "+" : ""}${evaluation.mate}`;
    }
    const pawns = evaluation.cp / 100;
    return `${pawns >= 0 ? "+" : ""}${pawns.toFixed(2)}`;
}

function setAnalysisMessage(message, detail = "") {
    const status = document.getElementById("analysis-status");
    const detailEl = document.getElementById("analysis-detail");
    if (status) status.textContent = message;
    if (detailEl) {
        detailEl.textContent = detail;
        detailEl.title = detail;
    }
}

function setEngineAvailability(available) {
    const engineName = document.getElementById("engine-status");
    if (engineName) {
        engineName.textContent = available
            ? "Stockfish جاهز"
            : "Stockfish غير متاح";
    }
}

function renderSuggestedMove(bestMove, evaluation) {
    const container = document.getElementById("suggested-moves");
    if (!container) return;
    container.replaceChildren();

    if (!bestMove) {
        const empty = document.createElement("div");
        empty.className = "analysis-empty";
        empty.textContent = "لا توجد نقلة مقترحة لهذه الوضعية.";
        container.appendChild(empty);
        return;
    }

    const row = document.createElement("div");
    row.className = "move active";
    const details = document.createElement("div");
    details.className = "move-detailse";
    const point = document.createElement("span");
    point.className = "point green";
    const title = document.createElement("span");
    title.className = "number-move";
    title.textContent = "أفضل نقلة";
    const move = document.createElement("span");
    move.className = "moves-name";
    move.textContent = bestMove;
    const score = document.createElement("span");
    score.className = "evalue-add green";
    score.textContent = formatEvaluation(evaluation);
    details.append(point, title, move);
    row.append(details, score);
    container.appendChild(row);
}

function renderMoveAnalysis(entry) {
    const evaluation = entry?.eval_after;
    const evaluationBefore = entry?.eval_before;
    if (evaluation?.error || evaluationBefore?.error) {
        const error = evaluation?.error || evaluationBefore.error;
        document.getElementById("engine-eval").textContent = "غير متاح";
        renderSuggestedMove(null);
        analysisErrorMessage = error;
        setEngineAvailability(false);
        setAnalysisMessage(
            "تعذر تشغيل Stockfish؛ اضبط مسار المحرك في STOCKFISH_PATH.",
            error
        );
        return;
    }

    if (!evaluation) {
        document.getElementById("engine-eval").textContent = "—";
        renderSuggestedMove(null);
        setAnalysisMessage(
            importedReports && analysisErrorMessage
                ? "تم تحميل النقلات، لكن تقييم المحرك غير متاح."
                : "جارٍ تحليل الوضعية الحالية...",
            analysisErrorMessage || ""
        );
        return;
    }

    analysisErrorMessage = null;
    setEngineAvailability(true);
    document.getElementById("engine-eval").textContent = formatEvaluation(evaluation);
    const classification = classificationLabels[entry.classification];
    const bestMove = evaluationBefore?.best_move;
    renderSuggestedMove(bestMove, evaluationBefore);

    const parts = [];
    if (classification) parts.push(`تصنيف النقلة: ${classification}`);
    if (Number.isFinite(entry.cp_loss)) {
        parts.push(`خسارة التقييم: ${(entry.cp_loss / 100).toFixed(2)}`);
    }
    if (bestMove) parts.push(`أفضل نقلة قبل اللعب: ${bestMove}`);
    setAnalysisMessage(
        parts.length ? parts.join(" · ") : "اكتمل تحليل النقلة.",
        evaluation.depth ? `عمق التحليل: ${evaluation.depth}` : ""
    );
}

async function analyzeCurrentPosition() {
    if (!currentGameId || !latestGameState) return;
    const gameId = currentGameId;
    const fen = latestGameState.fen;
    setAnalysisMessage("جارٍ تحليل الوضعية الحالية...");
    try {
        const result = await ChessAPI.analyzePosition(gameId);
        if (gameId !== currentGameId || result.fen !== latestGameState?.fen) return;
        if (!result.analysis_available || result.evaluation?.error) {
            analysisErrorMessage = result.analysis_error || result.evaluation?.error;
            renderMoveAnalysis({ eval_after: result.evaluation });
            return;
        }
        analysisErrorMessage = null;
        setEngineAvailability(true);
        document.getElementById("engine-eval").textContent =
            formatEvaluation(result.evaluation);
        renderSuggestedMove(
            result.evaluation.best_move,
            result.evaluation
        );
        setAnalysisMessage(
            result.evaluation.best_move
                ? `أفضل نقلة في الوضعية: ${result.evaluation.best_move}`
                : "تم تحليل الوضعية الحالية.",
            result.evaluation.depth
                ? `عمق التحليل: ${result.evaluation.depth}`
                : ""
        );
    } catch (err) {
        if (gameId === currentGameId && fen === latestGameState?.fen) {
            setEngineAvailability(false);
            setAnalysisMessage("تعذر تحليل الوضعية.", err.message);
        }
    }
}

function createMoveCell(entry, colorClass) {
    const cell = document.createElement("div");
    cell.className = `${colorClass}${entry ? " move-entry" : " move-entry-empty"}`;

    if (!entry) return cell;

    cell.tabIndex = 0;
    cell.setAttribute("role", "button");
    cell.title = entry.classification
        ? `${classificationLabels[entry.classification] || entry.classification}`
        : "عرض الوضعية بعد هذه النقلة";
    if (entry.ply === selectedHistoryPly) cell.classList.add("active");

    const code = document.createElement("span");
    code.className = "move-code";
    code.textContent = entry.san;
    cell.appendChild(code);

    const classification = entry.classification;
    if (classificationLabels[classification]) {
        const icon = document.createElement("img");
        icon.className = "move-classification-icon";
        icon.src = `/static/static/move_classfication/${classification}.svg`;
        icon.alt = classificationLabels[classification];
        icon.title = classificationLabels[classification];
        cell.appendChild(icon);
    } else {
        const pending = document.createElement("span");
        pending.className = "move-classification-pending";
        pending.textContent = "—";
        pending.title = "تصنيف المحرك غير متاح";
        cell.appendChild(pending);
    }

    if (Number.isFinite(entry.cp_loss)) {
        const loss = document.createElement("span");
        loss.className = "accurcy-move";
        loss.textContent = `${(entry.cp_loss / 100).toFixed(2)}`;
        loss.title = "خسارة التقييم بالبيدق";
        cell.appendChild(loss);
    }

    const select = () => showMoveOnBoard(entry);
    cell.addEventListener("click", select);
    cell.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
        }
    });
    return cell;
}

function renderMoveHistory(entries) {
    const list = document.getElementById("list-moves");
    const count = document.getElementById("count-move");
    if (!list || !count) return;

    list.replaceChildren();
    count.textContent = `${entries.length} نقلة`;
    if (!entries.length) {
        const empty = document.createElement("div");
        empty.className = "analysis-empty";
        empty.textContent = "ابدأ اللعب أو استورد PGN لعرض تسلسل النقلات.";
        list.appendChild(empty);
        return;
    }

    const turns = new Map();
    entries.forEach(entry => {
        if (!turns.has(entry.move_number)) {
            turns.set(entry.move_number, { white: null, black: null });
        }
        turns.get(entry.move_number)[entry.color] = entry;
    });

    turns.forEach((turn, moveNumber) => {
        const row = document.createElement("div");
        row.className = "move";
        const number = document.createElement("span");
        number.className = "move-number";
        number.textContent = `${moveNumber}.`;
        const moves = document.createElement("div");
        moves.className = "moves";
        moves.append(
            createMoveCell(turn.white, "white-move"),
            createMoveCell(turn.black, "balck-move")
        );
        row.append(number, moves);
        list.appendChild(row);
    });
}

function showMoveClassification(entry) {
    moveClassification?.removeAllcalfication();
    if (entry && classificationLabels[entry.classification]) {
        moveClassification?.addMoveClassfication(entry.to, entry.classification);
    }
}

function showMoveOnBoard(entry) {
    if (!latestGameState || !entry.fen) return;
    clearMoveSelection();
    selectedHistoryPly = entry.ply;
    reviewingHistory = entry.ply !== latestGameState.ply;
    board.position(reviewingHistory ? entry.fen : latestGameState.fen);
    if (reviewingHistory) {
        currentTurn = entry.turn_after ||
            (entry.color === "white" ? "black" : "white");
        gameIsOver = Boolean(entry.is_game_over);
        renderMoveAnalysis(entry);
        setAnalysisMessage(
            "استعراض سجل النقلات؛ اضغط على آخر نقلة للعودة للوضع الحالي.",
            classificationLabels[entry.classification] || ""
        );
    } else {
        currentTurn = latestGameState.turn;
        gameIsOver = Boolean(latestGameState.is_game_over);
        renderMoveAnalysis(entry);
    }
    renderMoveHistory(historyEntries);
    showMoveClassification(entry);
}

async function loadAndAnalyzePGN(event) {
    const button = event.currentTarget;
    const status = document.getElementById("import-analysis-status");
    const pgnInput = document.getElementById("Game-pgn");
    const pgn = pgnInput.value.trim();
    if (!pgn) {
        status.textContent = "أدخل ملف PGN أولًا.";
        return;
    }

    button.disabled = true;
    status.textContent = "جارٍ تحليل كل النقلات...";
    try {
        const result = await ChessAPI.analyzePGN(pgn);
        const state = await ChessAPI.newGame(undefined, result.final_fen);
        currentGameId = state.game_id;
        importedReports = result.reports;
        analysisErrorMessage = result.analysis_error;
        reviewingHistory = false;
        clearMoveSelection();
        board.position(state.fen);
        document.querySelector(".open-name").textContent =
            result.opening || "Opening not identified";
        document.querySelector(".ECO").textContent = result.eco || "—";
        updateUI(state);

        const summary = `${result.white} - ${result.black} · ${result.result} · ${result.total_moves} نقلة`;
        if (result.analysis_available) {
            status.textContent = `اكتمل تحليل المباراة. ${summary}`;
            setEngineAvailability(true);
            setAnalysisMessage(`تحليل المباراة مكتمل. ${summary}`);
        } else {
            status.textContent =
                `تم تحميل النقلات، لكن Stockfish غير متاح. ${summary}`;
            setEngineAvailability(false);
            setAnalysisMessage(
                `تم تحميل النقلات، لكن Stockfish غير متاح. ${summary}`,
                result.analysis_error || ""
            );
        }
        document.getElementById("import-game").hidden = true;
        pgnInput.value = "";
    } catch (err) {
        status.textContent = `تعذر تحميل المباراة: ${err.message}`;
    } finally {
        button.disabled = false;
    }
}

function highlightLegalMoves(moves) {
    document.querySelectorAll(".square-legal, .square-legal-capture").forEach(el => {
        el.classList.remove("square-legal", "square-legal-capture");
    });
    moves.forEach(m => {
        const squareEl = document.querySelector(`#board [data-square="${m.to}"]`);
        if (squareEl) {
            squareEl.classList.add("square-legal");
            if (squareEl.querySelector('img[class^="piece-"]')) {
                squareEl.classList.add("square-legal-capture");
            }
        }
    });
}

// ------------------- 4. قلب اللوحة -------------------
function flipBoardUI() {
    if (!board) return;
    board.flip();
    const black_player = document.querySelector(".black-player");
    const white_player = document.querySelector(".white-player");
    const eval_value = document.querySelector(".bord .eval_value");
    const white_advantage = document.querySelector(".bord .white-advantage");

    if (window.getComputedStyle(black_player).order === "1") {
        black_player.style.order = "3";
        white_player.style.order = "1";
        white_advantage?.classList.remove("white-dwon");
        eval_value?.classList.remove("bottom");
        eval_value?.classList.add("top");
    } else {
        black_player.style.order = "1";
        white_player.style.order = "3";
        white_advantage?.classList.add("white-dwon");
        eval_value?.classList.remove("top");
        eval_value?.classList.add("bottom");
    }
}

// ------------------- 5. بدء التشغيل -------------------
document.addEventListener("DOMContentLoaded", init);
