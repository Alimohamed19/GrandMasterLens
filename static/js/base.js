const importGamebBtn = document.getElementById("import-game-btn");
const importGame = document.getElementById("import-game");
if (importGamebBtn){
importGamebBtn.addEventListener("click" , (e)=>{
    if (importGame) {
        importGame.hidden = false;
    }
});}

document.getElementById("Import-game-board").addEventListener("click",(e)=>{
    importGamebBtn.click();
});

const close_import_game_btns = document.querySelectorAll(".close-import-game");

close_import_game_btns.forEach(element =>{
    element.addEventListener("click" , (e)=>{
        importGame.hidden = true;
        if (element.dataset.cansel === "cansel") {
            document.getElementById("Game-pgn").value = "";
        }
    });
});

/**
 * ChessAPI: كلطلبات الفرونت إند تروح للباك إند فقط.
 * الفرونت ما عندهش حالة محلية للشطرنج — الباك إند هو مصدر الحقيقة.
 */
const ChessAPI = {
    base: "/api/chess",

    async request(path, opts = {}) {
        const res = await fetch(`${this.base}${path}`, {
            headers: { "Content-Type": "application/json", ...opts.headers },
            ...opts,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Request failed");
        return data;
    },

    async newGame(gameId, fen) {
        return this.request("/new-game", {
            method: "POST",
            body: JSON.stringify({ game_id: gameId, fen }),
        });
    },

    async getState(gameId) {
        return this.request(`/state/${encodeURIComponent(gameId)}`);
    },

    async getLegalMoves(gameId, square) {
        const qs = square ? `?square=${encodeURIComponent(square)}` : "";
        return this.request(`/legal-moves/${encodeURIComponent(gameId)}${qs}`);
    },

    async makeMove(gameId, uci) {
        return this.request("/move", {
            method: "POST",
            body: JSON.stringify({ game_id: gameId, uci }),
        });
    },

    async undoMove(gameId) {
        return this.request("/undo", {
            method: "POST",
            body: JSON.stringify({ game_id: gameId }),
        });
    },

    async analyzePosition(gameId) {
        return this.request(`/analyze-position/${encodeURIComponent(gameId)}`);
    },

    async analyzePGN(pgn) {
        return this.request("/analyze-pgn", {
            method: "POST",
            body: JSON.stringify({ pgn }),
        });
    },

    async listGames() {
        return this.request("/games");
    },
};