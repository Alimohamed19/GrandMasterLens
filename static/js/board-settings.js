const GrandMasterLensBoardSettings = {
    storageKey: "grandmasterlens-settings",
    referenceBoardSize: 390,

    defaults: {
        theme: "emerald",
        light: "#fafafa",
        dark: "#5a5959",
        pieces: "modern",
        coordinates: true,
        coordinatePlacement: "inside",
        moveInput: "both",
        moveSelectionColor: "#ffff00",
        moveSelectionOpacity: 100,
        moveSelectionStyle: "outline",
        orientation: "bottom",
        arrowStyle: "solid",
        arrowThickness: 16,
        arrowOpacity: 90,
        circleRadius: 12,
        multiPv: true,
        blunderPulse: false,
        highlightStyle: "rings",
        targetCircleColor: "#10B981",
        threatCircleColor: "#EF4444",
        outpostCircleColor: "#0EA5E9",
        customCircleColor: "#F59E0B",
        primaryArrowColor: "#10B981",
        secondaryArrowColor: "#0EA5E9",
        threatArrowColor: "#EF4444",
        customArrowColor: "#F59E0B",
        engineArrowColor: "#3B82F6"
    },

    legacyPieceSets: {
        staunton: "3d_staunton",
        cyber: "3d_plastic",
        alpha: "alpha",
        tournament: "tournament",
        classic: "classic",
        sharp: "chess_kaneo",
        spatial: "chess_1Kbyte_gambit",
        maestro: "chess_maestro_bw",
        kosal: "game_room",
        lelizia: "glass",
        fantasy: "chess_kaneo_midnight"
    },

    specialPieceSets: new Set([
        "chess_1Kbyte_gambit",
        "chess_kaneo",
        "chess_kaneo_midnight",
        "chess_maestro_bw",
        "sittuyin_black_red",
        "sittuyin_green_red"
    ]),

    load() {
        let saved = {};
        try {
            const parsed = JSON.parse(localStorage.getItem(this.storageKey) || "{}");
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                saved = parsed;
            }
        } catch (error) {
            console.warn("Could not load saved board settings.", error);
        }

        if (saved.pieces && this.legacyPieceSets[saved.pieces]) {
            saved.pieces = this.legacyPieceSets[saved.pieces];
        }

        return { ...this.defaults, ...saved };
    },

    getPieceSet(settings) {
        const requested = typeof settings.pieces === "string"
            ? settings.pieces
            : this.defaults.pieces;
        return this.legacyPieceSets[requested] || requested;
    },

    pieceTheme(settings) {
        const pieceSet = this.getPieceSet(settings);
        return (piece) => {
            const pieceName = this.specialPieceSets.has(pieceSet)
                ? `${piece[0]}${piece[1].toUpperCase()}.png`
                : `${piece.toLowerCase()}.png`;
            return `static/static/pieces/${pieceSet}/${pieceName}`;
        };
    },

    applyAppearance(settings = this.load()) {
        const validHex = (value, fallback) =>
            typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
                ? value
                : fallback;
        const light = validHex(settings.light, this.defaults.light);
        const dark = validHex(settings.dark, this.defaults.dark);

        document.documentElement.style.setProperty("--board-light", light);
        document.documentElement.style.setProperty("--board-dark", dark);

        let style = document.getElementById("grandmasterlens-board-theme");
        if (!style) {
            style = document.createElement("style");
            style.id = "grandmasterlens-board-theme";
            document.head.appendChild(style);
        }
        style.textContent = `
.white-1e1d7,
.white-1e1d7.square-55d63 {
    background-color: ${light} !important;
}
.black-3c85d,
.black-3c85d.square-55d63 {
    background-color: ${dark} !important;
}
.coordinates-outside [class*="notation"].alpha-d2270 {
    right: -10px !important;
    bottom: -7px !important;
}
.coordinates-outside [class*="notation"].numeric-fc462 {
    left: -10px !important;
    top: -7px !important;
}
`;

        const coordinatePlacement =
            settings.coordinatePlacement === "outside" ? "outside" : "inside";
        document.querySelectorAll(
            "#board_wrapper, [id$=\"-board-wrapper\"]"
        ).forEach((wrapper) => {
            wrapper.classList.toggle(
                "coordinates-outside",
                coordinatePlacement === "outside"
            );
        });

        if (settings.coordinates === false) {
            document.querySelectorAll('[class*="notation"]').forEach((notation) => {
                notation.style.setProperty("display", "none", "important");
            });
        } else {
            document.querySelectorAll('[class*="notation"]').forEach((notation) => {
                notation.style.removeProperty("display");
            });
        }

        if (settings.coordinates === false) {
            document.querySelectorAll('[class*="notation"]').forEach((notation) => {
                notation.style.display = "none";
            });
        } else {
            document.querySelectorAll('[class*="notation"]').forEach((notation) => {
                notation.style.removeProperty("display");
            });
        }
    },

    getBoardWidth(wrapperId) {
        const wrapper = document.getElementById(wrapperId);
        const board = wrapper?.querySelector("[id]");
        const measured = wrapper?.getBoundingClientRect().width
            || board?.getBoundingClientRect().width
            || this.referenceBoardSize;
        return Math.max(1, measured);
    },

    applyMoveSelectionAppearance(settings, wrapperId) {
        const wrapper = document.getElementById(wrapperId);
        if (!wrapper) {
            throw new Error(`Cannot style board selection for wrapper "${wrapperId}".`);
        }

        const color = typeof settings.moveSelectionColor === "string" &&
            /^#[0-9a-f]{6}$/i.test(settings.moveSelectionColor)
            ? settings.moveSelectionColor
            : this.defaults.moveSelectionColor;
        const opacity = typeof settings.moveSelectionOpacity === "number" &&
            Number.isFinite(settings.moveSelectionOpacity)
            ? Math.min(100, Math.max(0, settings.moveSelectionOpacity))
            : this.defaults.moveSelectionOpacity;
        const red = parseInt(color.slice(1, 3), 16);
        const green = parseInt(color.slice(3, 5), 16);
        const blue = parseInt(color.slice(5, 7), 16);
        const validStyles = new Set(["outline", "glow", "fill"]);
        const style = validStyles.has(settings.moveSelectionStyle)
            ? settings.moveSelectionStyle
            : this.defaults.moveSelectionStyle;

        wrapper.style.setProperty(
            "--move-selection-color",
            `rgba(${red}, ${green}, ${blue}, ${opacity / 100})`
        );
        wrapper.dataset.moveSelectionStyle = style;
    },

    configureMoveInput(board, wrapperId, initialMode, onMove, onSelect, onClear) {
        const wrapper = document.getElementById(wrapperId);
        if (!wrapper || !board) {
            throw new Error(`Cannot configure move input for board wrapper "${wrapperId}".`);
        }

        const validModes = new Set(["drag", "click", "both"]);
        let mode = validModes.has(initialMode) ? initialMode : this.defaults.moveInput;
        let selectedSquare = null;
        let pointerStart = null;

        const clearSelection = () => {
            if (selectedSquare) {
                wrapper
                    .querySelector(`[data-square="${selectedSquare}"]`)
                    ?.classList.remove("move-control-selected");
            }
            selectedSquare = null;
            if (onClear) onClear();
        };

        const readSquare = (target) => {
            const square = target instanceof Element
                ? target.closest("[data-square]")
                : null;
            return square && wrapper.contains(square) ? square : null;
        };

        const handlePress = (event) => {
            if (mode === "drag" || (event.type === "mousedown" && event.button !== 0)) {
                return;
            }

            const square = readSquare(event.target);
            if (!square) return;
            const targetSquare = square.dataset.square;

            if (selectedSquare) {
                event.stopPropagation();
                event.preventDefault();
                if (selectedSquare === targetSquare) {
                    clearSelection();
                    return;
                }

                const position = board.position();
                const selectedPiece = position[selectedSquare];
                if (!selectedPiece) {
                    clearSelection();
                    return;
                }

                const targetPiece = position[targetSquare];
                if (targetPiece && targetPiece[0] === selectedPiece[0]) {
                    clearSelection();
                    selectedSquare = targetSquare;
                    square.classList.add("move-control-selected");
                    if (onSelect) onSelect(targetSquare);
                    return;
                }

                const fromSquare = selectedSquare;
                clearSelection();
                if (onMove) {
                    onMove(fromSquare, targetSquare);
                } else {
                    delete position[fromSquare];
                    position[targetSquare] = selectedPiece;
                    board.position(position);
                }
                return;
            }

            const position = board.position();
            if (!position[targetSquare]) return;
            selectedSquare = targetSquare;
            square.classList.add("move-control-selected");
            if (onSelect) onSelect(targetSquare);
            if (mode === "click") event.stopPropagation();
        };

        wrapper.addEventListener("mousedown", handlePress, true);
        wrapper.addEventListener("touchstart", handlePress, true);
        wrapper.addEventListener(
            "pointerdown",
            (event) => {
                const square = readSquare(event.target);
                pointerStart = square
                    ? { square: square.dataset.square, x: event.clientX, y: event.clientY }
                    : null;
            },
            true
        );
        document.addEventListener(
            "pointermove",
            (event) => {
                if (
                    mode === "both" &&
                    selectedSquare &&
                    pointerStart &&
                    Math.hypot(
                        event.clientX - pointerStart.x,
                        event.clientY - pointerStart.y
                    ) > 6
                ) {
                    clearSelection();
                }
            },
            true
        );
        document.addEventListener(
            "pointerup",
            () => {
                pointerStart = null;
            },
            true
        );

        return {
            setMode(nextMode) {
                if (!validModes.has(nextMode)) {
                    throw new Error(`Unsupported board move input mode: "${nextMode}".`);
                }
                mode = nextMode;
                pointerStart = null;
                clearSelection();
            }
        };
    },

    applyArrows(arrows, wrapperId, settings = this.load()) {
        if (!arrows || !arrows.applyTacticalSettings) return;

        const scale = this.getBoardWidth(wrapperId) / this.referenceBoardSize;
        const scaledThickness = Math.round(
            Math.min(28, Math.max(4, Number(settings.arrowThickness) * scale))
        );
        const scaledCircleRadius = Math.round(
            Math.min(
                32,
                Math.max(
                    6,
                    Number(settings.circleRadius ?? this.defaults.circleRadius) * scale
                )
            )
        );

        arrows.arrowWidth = scaledThickness;
        arrows.circleRadius = scaledCircleRadius;
        arrows.applyTacticalSettings({
            style: ["solid", "outline", "glow"].includes(settings.arrowStyle)
                ? settings.arrowStyle
                : "solid",
            thickness: scaledThickness,
            opacity: settings.arrowOpacity,
            mainArrow: settings.primaryArrowColor,
            secondaryArrow: settings.secondaryArrowColor,
            threatArrow: settings.threatArrowColor,
            customArrow: settings.customArrowColor,
            engineArrow: settings.engineArrowColor,
            mainCircle: settings.targetCircleColor,
            threatCircle: settings.threatCircleColor,
            outpostCircle: settings.outpostCircleColor,
            customCircle: settings.customCircleColor,
            multiPv: settings.multiPv,
            blunderPulse: settings.blunderPulse
        });
    }
};

window.GrandMasterLensBoardSettings = GrandMasterLensBoardSettings;
