class BoardArrows {
    #allArrowsAndSercles = []
    #previewArrows = []

    constructor(boardWrapperId, BoardContinterID, chessboard, canvasId = "arrows_canvas") {

        this.boardWrapper = document.getElementById(boardWrapperId);
        this.chessboard = chessboard;
        this.boardId = BoardContinterID;


        this.mainArrowColor = "#0000ff73";
        this.firestArrowColor = "#ff000073";
        this.sacandArrowColor = "#00ff0073";
        this.therdArrowColor = "#ffff0073";
        this.arrowOutlineWidth = 2; // سمك الإطار الخارجي للسهم بالكامل
        this.arrowWidth = 10;
        this.arrowHeadLength = 25;
        this.arrowIsOutline = false;
        this.arrowStyle = "solid";
        this.arrowOpacity = 0.9;
        this.engineArrowColor = "#3B82F6";
        this.multiPvEnabled = true;
        this.blunderPulseEnabled = false;


        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext("2d");
        this.mainCircleColor = "blue";
        this.firestCircleColor = "red";
        this.sacandCircleColor = "green";
        this.therdCircleColor = "yellow";
        this.circleRadius = 27;
        this.circleLineWidth = 3;

        this.allowErrorsInConsole = true;



        this.startPoint = null;
        this.#allArrowsAndSercles = [];
        this.startSquare = null;


        // Disable browser context menu.
        this.boardWrapper.addEventListener("contextmenu",
            (event) => {
                event.preventDefault();
            }
        );


        // Capture right-click before Chessboard.js sees it.
        this.boardWrapper.addEventListener("mousedown",
            (event) => {

                // Ignore left click.
                if (event.button !== 2) {
                    return;
                }

                // Stop Chessboard.js from starting piece drag.
                event.preventDefault();
                event.stopPropagation();

                this.startPoint = this.#getSquareCenter(event);
                this.startSquare = this.#getSquareName(event);


            },
            true
        );


        this.boardWrapper.addEventListener("mouseup",
            (event) => {

                if (event.button !== 2) {
                    return;
                }

                event.preventDefault();
                event.stopPropagation();

                const endPoint = this.#getSquareCenter(event);
                const endSquare = this.#getSquareName(event);



                if (!this.startPoint || !endPoint) {
                    this.startPoint = null;
                    return;
                }



                let sereclColor = this.mainCircleColor;
                let arrowColor = this.mainArrowColor;
                let arrowRole = "main";
                let circleRole = "main";
                if (event.altKey && event.shiftKey && event.ctrlKey) {
                    sereclColor = this.therdCircleColor;
                    arrowColor = this.therdArrowColor;
                    arrowRole = "therd";
                    circleRole = "therd";
                } else if (event.altKey && event.shiftKey) {
                    sereclColor = this.sacandCircleColor;
                    arrowColor = this.sacandArrowColor;
                    arrowRole = "sacand";
                    circleRole = "sacand";
                }
                else if (event.altKey) {
                    sereclColor = this.firestCircleColor;
                    arrowColor = this.firestArrowColor;
                    arrowRole = "firest";
                    circleRole = "firest";
                } else {
                    arrowRole = "main";
                    circleRole = "main";
                }


                // ===================

                const index = this.#allArrowsAndSercles.findIndex(
                    serec =>
                        !serec.protected &&
                        serec.start.x === this.startPoint.x &&
                        serec.start.y === this.startPoint.y &&
                        serec.end.x === endPoint.x &&
                        serec.end.y === endPoint.y
                );

                if (index !== -1) {

                    // حذف العنصر المطابق
                    this.#allArrowsAndSercles.splice(index, 1);
                    this.redraw();

                    this.startPoint = null;

                    return;
                }

                // ===================



                if (this.startPoint.x === endPoint.x && this.startPoint.y === endPoint.y) {
                    this.#drawCircle(endPoint, this.#withOpacity(sereclColor))

                    this.#allArrowsAndSercles.push({
                        start: this.startPoint,
                        end: endPoint,
                        color: sereclColor,
                        from: this.startSquare,
                        to: endSquare,
                        role: circleRole,
                        kind: "circle"
                    });
                    this.startPoint = null;
                    return;
                }

                this.#drawArrow(
                    this.startPoint,
                    endPoint,
                    this.#withOpacity(arrowColor)
                );


                this.#allArrowsAndSercles.push({
                    start: this.startPoint,
                    end: endPoint,
                    color: arrowColor,
                    from: this.startSquare,
                    to: endSquare,
                    role: arrowRole,
                    kind: "arrow"
                });

                this.startPoint = null;
                this.startSquare = null;
            },
            true
        );


        this.boardWrapper.addEventListener("click", (event) => {
            if (event.button !== 0) {
                return;
            }
            this.clearCanvas(true);
            this.redraw();
        });
    }


    #getSquareFromMouse(event) {

        const board = this.boardWrapper.querySelector("#" + this.boardId);

        if (!board) {
            return null;
        }

        const rect = board.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        if (
            x < 0 ||
            y < 0 ||
            x >= rect.width ||
            y >= rect.height
        ) {
            return null;
        }

        const squareWidth = rect.width / 8;
        const squareHeight = rect.height / 8;

        let column = Math.floor(x / squareWidth);
        let row = Math.floor(y / squareHeight);

        if (this.chessboard.orientation() === "black") {
            column = 7 - column;
            row = 7 - row;
        }

        const file = String.fromCharCode(97 + column);
        const rank = 8 - row;

        const squareName = `${file}${rank}`;

        return this.boardWrapper.querySelector(
            `[data-square="${squareName}"]`
        );
    }

    #getSquareName(event) {
        const square = this.#getSquareFromMouse(event);
        return square ? square.dataset.square : null;
    }


    #getSquareCenter(event) {

        const square = this.#getSquareFromMouse(event);

        if (!square) {
            return null;
        }

        const rect = square.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();

        return {
            x: rect.left + rect.width / 2 - canvasRect.left,
            y: rect.top + rect.height / 2 - canvasRect.top
        };
    }


    #drawArrow(startPoint, endPoint, color = this.mainArrowColor, isOutline = this.arrowIsOutline, outlinewidth = this.arrowOutlineWidth) {
        const ctx = this.ctx;
        ctx.save();
        if (this.arrowStyle === "glow") {
            ctx.shadowColor = color;
            ctx.shadowBlur = Math.max(10, this.arrowWidth * 1.5);
        }

        const angle = Math.atan2(
            endPoint.y - startPoint.y,
            endPoint.x - startPoint.x
        );
        const headLength = Math.max(12, this.arrowHeadLength * (this.arrowWidth / 16));

        // إذا كان المطلوب سهم مفرغ (إطار خارجي فقط)
        if (isOutline) {
            // حساب زاوية الخط العمودي لسمك جسم السهم
            const perpAngle = angle + Math.PI / 2;
            const halfWidth = this.arrowWidth / 2;

            // نقطتي البداية (يميناً ويساراً حسب السمك)
            const p1 = {
                x: startPoint.x + halfWidth * Math.cos(perpAngle),
                y: startPoint.y + halfWidth * Math.sin(perpAngle)
            };
            const p2 = {
                x: startPoint.x - halfWidth * Math.cos(perpAngle),
                y: startPoint.y - halfWidth * Math.sin(perpAngle)
            };

            // نقطة التقاء جسم السهم برأس السهم
            const arrowBaseX = endPoint.x - headLength * Math.cos(angle);
            const arrowBaseY = endPoint.y - headLength * Math.sin(angle);

            // زوايا أطراف رأس السهم
            const headLeft = {
                x: endPoint.x - headLength * Math.cos(angle - Math.PI / 6),
                y: endPoint.y - headLength * Math.sin(angle - Math.PI / 6)
            };
            const headRight = {
                x: endPoint.x - headLength * Math.cos(angle + Math.PI / 6),
                y: endPoint.y - headLength * Math.sin(angle + Math.PI / 6)
            };

            ctx.beginPath();

            // بداية من القاع الأيسر لجسم السهم
            ctx.moveTo(p1.x, p1.y);

            // امتداد لليسار حتى قاعدة رأس السهم
            ctx.lineTo(
                arrowBaseX + halfWidth * Math.cos(perpAngle),
                arrowBaseY + halfWidth * Math.sin(perpAngle)
            );

            // إلى الطرف الأيسر لرأس السهم
            ctx.lineTo(headLeft.x, headLeft.y);

            // إلى قمة رأس السهم
            ctx.lineTo(endPoint.x, endPoint.y);

            // إلى الطرف الأيمن لرأس السهم
            ctx.lineTo(headRight.x, headRight.y);

            // إلى قاعدة رأس السهم من اليمين
            ctx.lineTo(
                arrowBaseX - halfWidth * Math.cos(perpAngle),
                arrowBaseY - halfWidth * Math.sin(perpAngle)
            );

            // إلى القاع الأيمن لجسم السهم
            ctx.lineTo(p2.x, p2.y);

            // إغلاق المسار كـ Outline كامل
            ctx.closePath();

            ctx.strokeStyle = color;
            ctx.lineWidth = outlinewidth; // سمك الإطار الخارجي للسهم بالكامل
            ctx.lineJoin = "round";
            ctx.stroke();

            ctx.restore();
            return;
        }

        // --- اللوجيك العادي (السهم المعبأ Solid) ---
        ctx.beginPath();
        ctx.moveTo(startPoint.x, startPoint.y);
        ctx.lineTo(
            endPoint.x - headLength * Math.cos(angle),
            endPoint.y - headLength * Math.sin(angle)
        );

        ctx.strokeStyle = color;
        ctx.lineWidth = this.arrowWidth;
        ctx.lineCap = "round";
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(endPoint.x, endPoint.y);
        ctx.lineTo(
            endPoint.x - headLength * Math.cos(angle - Math.PI / 6),
            endPoint.y - headLength * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
            endPoint.x - headLength * Math.cos(angle + Math.PI / 6),
            endPoint.y - headLength * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();

        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    #drawCircle(centerPoint, color = this.mainCircleColor, radius = this.circleRadius, lineWidth = this.circleLineWidth) {

        this.ctx.beginPath();
        if (this.highlightStyle === "radial" || this.arrowStyle === "glow") {
            this.ctx.save();
            this.ctx.shadowColor = color;
            this.ctx.shadowBlur = 16;
        }

        this.ctx.arc(
            centerPoint.x,
            centerPoint.y,
            radius,
            0,
            Math.PI * 2
        );

        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;

        this.ctx.stroke();
        if (this.highlightStyle === "radial" || this.arrowStyle === "glow") {
            this.ctx.restore();
        }
    }


    #RedrawingCanvas() {
        this.#allArrowsAndSercles.forEach(item => {
            if (item.kind === "arrow" && item.role === "sacand" && !this.multiPvEnabled) {
                return;
            }
            const isCircle = item.start.x === item.end.x && item.start.y === item.end.y;

            if (isCircle) {
                const circleStart = item.from ? this.#getSquareCenterbyName(item.from) : item.start;
                const color = this.#getItemColor(item);
                // استخراج قيم الدائرة مع الـ Fallback لخصائص الكلاس
                const radius = item.radius ?? this.circleRadius;
                const lineWidth = item.lineWidth ?? this.circleLineWidth;

                this.#drawCircle(circleStart, color, radius, lineWidth);
            } else {
                const arrowStart = item.from ? this.#getSquareCenterbyName(item.from) : item.start;
                const arrowEnd = item.to ? this.#getSquareCenterbyName(item.to) : item.end;
                const color = this.#getItemColor(item);
                // استخراج قيم السهم مع الـ Fallback لخصائص الكلاس
                const isOutline = item.isOutline ?? (this.arrowStyle === "outline");
                const outlineWidth = item.outlineWidth ?? item.outlinewidth ?? this.arrowOutlineWidth;

                this.#drawArrow(
                    arrowStart,
                    arrowEnd,
                    color,
                    isOutline,
                    outlineWidth
                );
            }
        });

        this.#previewArrows.forEach((item) => {
            if (item.role !== "main" && !this.multiPvEnabled) {
                return;
            }

            const start = this.#getSquareCenterbyName(item.from);
            const end = this.#getSquareCenterbyName(item.to);
            if (!start || !end) {
                return;
            }

            this.#drawArrow(
                start,
                end,
                this.#withOpacity(item.color),
                item.isOutline ?? (this.arrowStyle === "outline"),
                item.outlineWidth ?? this.arrowOutlineWidth
            );
        });
    }

    #withOpacity(color) {
        if (typeof color !== "string") return color;
        const hex = color.trim();
        if (/^#[0-9a-f]{6}$/i.test(hex)) {
            const alpha = Math.round(this.arrowOpacity * 255).toString(16).padStart(2, "0");
            return `${hex}${alpha}`;
        }
        return hex;
    }

    #getItemColor(item) {
        if (item.kind === "circle") {
            const role = item.role || "main";
            const color = {
                main: this.mainCircleColor,
                target: this.mainCircleColor,
                firest: this.firestCircleColor,
                threat: this.firestCircleColor,
                sacand: this.sacandCircleColor,
                outpost: this.sacandCircleColor,
                therd: this.therdCircleColor,
                custom: this.therdCircleColor,
                engine: this.engineArrowColor
            }[role] || item.color;
            return this.#withOpacity(color);
        }

        const role = item.role || "main";
        const color = {
            main: this.mainArrowColor,
            firest: this.firestArrowColor,
            sacand: this.sacandArrowColor,
            therd: this.therdArrowColor,
            engine: this.engineArrowColor
        }[role] || item.color;
        return this.#withOpacity(color);
    }

    applyTacticalSettings({
        style = this.arrowStyle,
        thickness = this.arrowWidth,
        opacity = this.arrowOpacity,
        mainArrow = null,
        secondaryArrow = null,
        threatArrow = null,
        customArrow = null,
        engineArrow = null,
        mainCircle = null,
        threatCircle = null,
        outpostCircle = null,
        customCircle = null,
        multiPv = null,
        blunderPulse = null
    } = {}) {
        this.arrowStyle = style;
        this.arrowIsOutline = style === "outline";
        this.arrowWidth = Number(thickness);
        this.arrowOpacity = opacity > 1 ? Number(opacity) / 100 : Number(opacity);

        if (mainArrow) this.mainArrowColor = mainArrow;
        if (secondaryArrow) this.sacandArrowColor = secondaryArrow;
        if (threatArrow) this.firestArrowColor = threatArrow;
        if (customArrow) this.therdArrowColor = customArrow;
        if (engineArrow) this.engineArrowColor = engineArrow;

        if (mainCircle) this.mainCircleColor = mainCircle;
        if (threatCircle) this.firestCircleColor = threatCircle;
        if (outpostCircle) this.sacandCircleColor = outpostCircle;
        if (customCircle) this.therdCircleColor = customCircle;
        if (multiPv !== null) this.multiPvEnabled = Boolean(multiPv);
        if (blunderPulse !== null) this.blunderPulseEnabled = Boolean(blunderPulse);

        this.#allArrowsAndSercles.forEach((item) => {
            if (item.protected && item.kind === "circle" && item.role === "engine") {
                item.radius = this.circleRadius;
                item.lineWidth = this.circleLineWidth;
            }
        });

        this.redraw();
    }

    setHighlightStyle(style) {
        this.highlightStyle = style;
        this.redraw();
    }

    /**
     * Replace reusable preview arrows without changing user-drawn annotations.
     * @param {{from: string, to: string, color?: string, role?: string}[]} arrows
     */
    setPreviewArrows(arrows = []) {
        if (!Array.isArray(arrows)) {
            this.#printError("Preview arrows must be provided as an array");
            return false;
        }

        const previewArrows = [];
        for (const arrow of arrows) {
            if (!arrow || typeof arrow.from !== "string" || typeof arrow.to !== "string") {
                this.#printError("Each preview arrow must include valid from and to squares");
                return false;
            }

            const from = arrow.from.toLowerCase();
            const to = arrow.to.toLowerCase();
            if (!this.#checkSqureName(from) || !this.#checkSqureName(to)) {
                return false;
            }
            if (arrow.color !== undefined && typeof arrow.color !== "string") {
                this.#printError("Preview arrow color must be a string");
                return false;
            }

            previewArrows.push({
                from,
                to,
                color: arrow.color || this.mainArrowColor,
                role: arrow.role || "main",
                isOutline: typeof arrow.isOutline === "boolean" ? arrow.isOutline : null,
                outlineWidth: Number.isFinite(arrow.outlineWidth)
                    ? arrow.outlineWidth
                    : this.arrowOutlineWidth
            });
        }

        this.#previewArrows = previewArrows;
        this.redraw();
        return true;
    }

    seedTacticalPreview() {
        if (!this.canvas) return;
        if (!this.#allArrowsAndSercles.some(
            (item) => item.protected && item.kind === "arrow" && item.role === "engine"
        )) {
            this.drawEngineArrow("e2", "e4");
        }

        const engineCircles = this.#allArrowsAndSercles.filter(
            (item) => item.protected && item.kind === "circle" && item.role === "engine"
        );
        if (engineCircles.length === 0) {
            this.drawEngineCircle("e4", this.engineArrowColor);
        } else {
            engineCircles.slice(1).forEach((item) => {
                this.#allArrowsAndSercles.splice(
                    this.#allArrowsAndSercles.indexOf(item),
                    1
                );
            });
            engineCircles[0].radius = this.circleRadius;
            engineCircles[0].lineWidth = this.circleLineWidth;
        }

        this.redraw();
    }

    redraw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.#RedrawingCanvas();
    }


    clearCanvas(clearData = false, clearDraws = true) {
        if (clearDraws) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
        if (clearData) {
            this.#allArrowsAndSercles = this.#allArrowsAndSercles.filter(
                (item) => item.protected
            );
        }
        if (clearDraws) {
            this.#allArrowsAndSercles
                .filter((item) => item.protected)
                .forEach((item) => {
                    const start = item.from ? this.#getSquareCenterbyName(item.from) : item.start;
                    const color = this.#getItemColor(item);
                    if (item.kind === "circle") {
                        this.#drawCircle(
                            start,
                            color,
                            item.radius ?? this.circleRadius,
                            item.lineWidth ?? this.circleLineWidth
                        );
                        return;
                    }

                    const end = item.to ? this.#getSquareCenterbyName(item.to) : item.end;
                    const isOutline = item.isOutline ?? (this.arrowStyle === "outline");
                    this.#drawArrow(
                        start,
                        end,
                        color,
                        isOutline,
                        item.outlineWidth ?? this.arrowOutlineWidth
                    );
                });
        }
    }

    #printError(text) {
        if (this.allowErrorsInConsole) { console.error(text); }
    }

    #checkSqureName(name) {
        const letters = 'abcdefgh';
        const numbers = '12345678';

        // التأكد من أن مدخل name عبارة عن string وليس null أو غير ذلك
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
        if (!this.#checkSqureName(name)) {
            return;
        }
        let boarrdContainter = this.boardWrapper.querySelector("#" + this.boardId)

        let square = this.boardWrapper.querySelector(`[data-square="${name}"]`)
        if (!square) {
            return null;
        }

        const rect = square.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();

        return {
            x: rect.left + rect.width / 2 - canvasRect.left,
            y: rect.top + rect.height / 2 - canvasRect.top
        };
    }

    #addBoardCircle(squareName, color, radius, lineWidth, role, isProtected) {
        let points = this.#getSquareCenterbyName(squareName);

        if (!points) {
            return;
        }

        this.#drawCircle(points, color, radius, lineWidth)

        this.#allArrowsAndSercles.push({
            start: points,
            end: points,
            color: color,
            radius: radius,
            lineWidth: lineWidth,
            from: squareName,
            to: squareName,
            role,
            kind: "circle",
            protected: isProtected
        })
    }

    drawCircle(
        squareName,
        color = this.mainCircleColor,
        radius = this.circleRadius,
        lineWidth = this.circleLineWidth,
        role = "main"
    ) {
        this.#addBoardCircle(squareName, color, radius, lineWidth, role, false);
    }

    drawEngineCircle(
        squareName,
        color = this.engineArrowColor,
        radius = this.circleRadius,
        lineWidth = this.circleLineWidth
    ) {
        this.#addBoardCircle(squareName, color, radius, lineWidth, "engine", true);
    }

    #addBoardArrow(from, to, color, isOutline, outlinewidth, role, isProtected) {
        let point1 = this.#getSquareCenterbyName(from);
        let point2 = this.#getSquareCenterbyName(to);
        if (!point1 || !point2) {
            return;
        }
        const roleColor = {
            main: this.mainArrowColor,
            firest: this.firestArrowColor,
            sacand: this.sacandArrowColor,
            therd: this.therdArrowColor,
            engine: this.engineArrowColor
        }[role];
        const arrowColor = color || roleColor;
        const outline = isOutline === null ? this.arrowStyle === "outline" : isOutline;
        this.#drawArrow(point1, point2, arrowColor, outline, outlinewidth || this.arrowOutlineWidth);

        this.#allArrowsAndSercles.push({
            start: point1,
            end: point2,
            color: arrowColor,
            isOutline,
            outlineWidth: outlinewidth || this.arrowOutlineWidth,
            from,
            to,
            role,
            kind: "arrow",
            protected: isProtected
        })
    }

    drawArrow(
        from,
        to,
        color = this.mainArrowColor,
        isOutline = null,
        outlinewidth = this.arrowOutlineWidth,
        role = "main"
    ) {
        this.#addBoardArrow(from, to, color, isOutline, outlinewidth, role, false);
    }

    drawEngineArrow(
        from,
        to,
        color = this.engineArrowColor,
        isOutline = null,
        outlinewidth = this.arrowOutlineWidth
    ) {
        this.#addBoardArrow(from, to, color, isOutline, outlinewidth, "engine", true);
    }

    #removeArrowOrCircle(start, end) {
        // الاحتفاظ بطول المصفوفة قبل الحذف للتحقق
        const initialLength = this.#allArrowsAndSercles.length;

        this.#allArrowsAndSercles = this.#allArrowsAndSercles.filter(item => {
            // فحص هل العنصر الحالي يطابق نقطتي البداية والنهاية
            const isMatch =
                !item.protected &&
                item.start.x === start.x &&
                item.start.y === start.y &&
                item.end.x === end.x &&
                item.end.y === end.y;

            // الاحتفاظ فقط بالعناصر التي لا تطابق (أي حذف المطابق)
            return !isMatch;
        });

        // إعادة رسم الـ Canvas بعد الحذف إذا تم حذف عنصر بالفعل
        if (this.#allArrowsAndSercles.length < initialLength) {
            return true; // تم الحذف بنجاح
        }

        return false; // لم يتم العثور على العنصر
    }

    clearCiercal(squareName) {
        let points = this.#getSquareCenterbyName(squareName)

        if (!points) {
            return;
        }
        if (this.#removeArrowOrCircle(points, points)) {
            this.redraw();
        }
    }

    clearArrow(from , to){
        let point1 = this.#getSquareCenterbyName(from)
        let point2 = this.#getSquareCenterbyName(to)

        if (!point1 || !point2) {
            return;
        }
        if (this.#removeArrowOrCircle(point1, point2)) {
            this.redraw();
        }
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

        this.redraw();
    }

    resize() {
        this.syncCanvasSize();
    }

    flip() {
        if (this.chessboard && typeof this.chessboard.flip === "function") {
            this.chessboard.flip();
        }
        requestAnimationFrame(() => this.syncCanvasSize());
    }

}