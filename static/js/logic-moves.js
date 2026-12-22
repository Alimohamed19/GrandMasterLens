class LogicMoves {
    #allMoves = [];

    constructor(boardWrapperId, boardContainerID, logicCanvasID = "logic-moves-canvas") {
        this.boardWrapper = document.getElementById(boardWrapperId);
        this.boardId = boardContainerID;
        
        // 1. التعريف الصحيح للـ canvas (البحث عنه في الـ wrapper أو الـ document)
        this.canvas = this.boardWrapper ? this.boardWrapper.querySelector("#" + logicCanvasID) : document.getElementById(logicCanvasID);
        
        // حماية لو الـ canvas مش موجود عشان ما يضربش خطأ فادح
        if (!this.canvas) {
            console.error(`Canvas with ID "${logicCanvasID}" not found!`);
            return;
        }

        // 2. دلوقتي تقدر تستخدم this.canvas بأمان
        this.ctx = this.canvas.getContext("2d");

        this.allowErrorsInConsole = true;

        this.color = "#0000006c";
        this.radius = 8;
        this.pieceRadius = 25;

        this.circleLineWidth = 5;
        this.#allMoves = [];
    }

    #printError(text) {
        if (this.allowErrorsInConsole) {
            console.error(text);
        }
    }

    #checkSquareName(name) {
        const letters = 'abcdefgh';
        const numbers = '12345678';

        if (typeof name !== 'string' || name.length !== 2) {
            this.#printError("Square name is invalid");
            return false;
        }

        if (!letters.includes(name[0].toLowerCase())) {
            this.#printError("Square name is invalid");
            return false;
        }

        if (!numbers.includes(name[1])) {
            this.#printError("Square name is invalid");
            return false;
        }

        return true;
    }

    #getSquareCenterbyName(name) {
        if (!this.#checkSquareName(name)) {
            return null;
        }

        // التأكد من وجود الـ board و الـ canvas قبل حساب الأبعاد
        const boardContainer = this.boardWrapper.querySelector("#" + this.boardId);
        if (!boardContainer || !this.canvas) {
            this.#printError("Board container or Canvas not found");
            return null;
        }

        const square = boardContainer.querySelector(`[data-square="${name}"]`);
        if (!square) {
            this.#printError(`Square ${name} not found`);
            return null;
        }

        const rect = square.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();

        return {
            x: rect.left + rect.width / 2 - canvasRect.left,
            y: rect.top + rect.height / 2 - canvasRect.top
        };
    }

    #drawLogicMove({ centerPoint, color = this.color, radius = this.radius, lineWidth = this.circleLineWidth, fill = true }) {
        this.ctx.beginPath();

        this.ctx.arc(
            centerPoint.x,
            centerPoint.y,
            radius,
            0,
            Math.PI * 2
        );

        if (fill) {
            // لو الـ fill بـ true، هيلون الدائرة من جوة
            this.ctx.fillStyle = color;
            this.ctx.fill();
        } else {
            // لو الـ fill بـ false، هيعمل إطار فقط (Stroke) زي الأول
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = lineWidth;
            this.ctx.stroke();
        }
    }


    #checkPieceinSquare(name) {

        const boardContainer = this.boardWrapper.querySelector("#" + this.boardId);

        if (!boardContainer || !this.canvas) {
            this.#printError("Board container or Canvas not found");
            return null;
        }

        const square = boardContainer.querySelector(
            `[data-square="${name}"]`
        );

        if (!square) {
            return null;
        }

        const piece = square.querySelector('img[class^="piece-"]');

        return piece !== null;
    }

    drawLogicMoves(squares = []) {
        this.#allMoves = Array.isArray(squares) ? [...squares] : [];
        this.clear_all_logic_move();
        squares.forEach(square => {

            const center = this.#getSquareCenterbyName(square);

            if (!center) {
                return;
            }

            if (this.#checkPieceinSquare(square)) {
                this.#drawLogicMove({
                    centerPoint: center,
                    radius: this.pieceRadius,
                    fill: false
                });
            } else {
                this.#drawLogicMove({
                    centerPoint: center
                });
            }
        });
    }

    clear_all_logic_move() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    syncCanvasSize() {
        if (!this.canvas || !this.boardWrapper) {
            return;
        }

        const board = this.boardWrapper.querySelector("#" + this.boardId);
        if (!board) {
            return;
        }

        const size = Math.round(board.getBoundingClientRect().width);
        if (size > 0) {
            this.canvas.width = size;
            this.canvas.height = size;
            this.canvas.style.width = `${size}px`;
            this.canvas.style.height = `${size}px`;
        }

        this.clear_all_logic_move();
        this.drawLogicMoves(this.#allMoves);
    }

    resize() {
        this.syncCanvasSize();
    }

    flip() {
        this.syncCanvasSize();
    }
}