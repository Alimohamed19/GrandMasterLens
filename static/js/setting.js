const DEFAULT_SETTINGS = {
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
    engineArrowColor: "#3B82F6",
    depth: 32,
    threads: 8,
    hashMemory: "4096 MB (4 GB)",
    multipv: 3
};

const themes = {
    emerald: ["#fafafa", "#5a5959"],
    slate: ["#334155", "#1e293b"],
    walnut: ["#d2b48c", "#8b5a2b"],
    cyber: ["#1e3a2f", "#0b1712"],
    blue: ["#dee3e6", "#4b7399"],
    oled: ["#262626", "#0a0a0a"]
};

const PIECE_SETS = [
    "3d_chesskid", "3d_plastic", "3d_staunton", "3d_wood",
    "8_bit", "8qetl", "alpha", "bases", "book", "bubblegum",
    "ca09k", "cases", "chess_1Kbyte_gambit", "chess_kaneo",
    "chess_kaneo_midnight", "chess_maestro_bw", "classic", "club",
    "condal", "dash", "ejgfv", "game_room", "glass", "gothic",
    "graffiti", "icy_sea", "light", "lolz", "luca", "marble",
    "maya", "metal", "modern", "nature", "neo_wood", "neon",
    "newspaper", "ocean", "sky", "space", "tigers", "tournament",
    "vintage", "wood", "sittuyin_black_red", "sittuyin_green_red"
];

const SPECIAL_PIECE_NAMES = new Set([
    "chess_1Kbyte_gambit",
    "chess_kaneo",
    "chess_kaneo_midnight",
    "chess_maestro_bw",
    "sittuyin_black_red",
    "sittuyin_green_red"
]);

function formatPieceSetName(folder) {
    const names = {
        "3d_chesskid": "Chess Kid",
        "3d_plastic": "Plastic 3D",
        "3d_staunton": "Staunton Pro",
        "3d_wood": "Wood 3D",
        "8_bit": "8-Bit",
        "8qetl": "8QETL",
        alpha: "Alpha Minimal",
        chess_maestro_bw: "Chess Maestro",
        chess_1Kbyte_gambit: "1Kbyte Gambit",
        chess_kaneo: "Kaneo",
        chess_kaneo_midnight: "Kaneo Midnight",
        game_room: "Game Room",
        modern: "Grandmaster Neo",
        tournament: "Merida",
        sittuyin_black_red: "Sittuyin Black/Red",
        sittuyin_green_red: "Sittuyin Green/Red"
    };
    return names[folder] || folder
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function renderPieceSets() {
    const grid = document.getElementById("piece-grid");
    const count = document.querySelector(".piece-count");
    if (!grid) return;

    grid.innerHTML = PIECE_SETS.map((folder) => {
        const previewPiece = SPECIAL_PIECE_NAMES.has(folder) ? "wN.png" : "wn.png";
        return `
            <button type="button" class="piece-option" data-pieces="${folder}">
                <img src="static/static/pieces/${folder}/${previewPiece}" alt="" loading="lazy" />
                <span>${formatPieceSetName(folder)}</span>
                <small>${SPECIAL_PIECE_NAMES.has(folder) ? "Vector" : "PNG"}</small>
            </button>
        `;
    }).join("");

    if (count) count.textContent = `${PIECE_SETS.length}+ Piece Sets Available`;

    grid.querySelectorAll(".piece-option").forEach((element) => {
        element.addEventListener("click", () => {
            settings.pieces = element.dataset.pieces;
            setActive(".piece-option", element);
            applyPieceSet(settings.pieces);
        });
    });
}

let settings = { ...DEFAULT_SETTINGS };

function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem("grandmasterlens-settings"));
        if (saved) {
            const legacyPieces = {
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
            };
            if (legacyPieces[saved.pieces]) saved.pieces = legacyPieces[saved.pieces];
            settings = { ...DEFAULT_SETTINGS, ...saved };
        }
    } catch (error) {
        console.warn("Could not load saved GrandMasterLens settings.", error);
    }
}

function applyTheme(light, dark) {
    GrandMasterLensBoardSettings.applyAppearance({
        ...settings,
        light,
        dark
    });
}

function applyPieceSet(pieceSet) {
    const folder = PIECE_SETS.includes(pieceSet) ? pieceSet : "modern";
    const specialNames = SPECIAL_PIECE_NAMES.has(folder);

    document.querySelectorAll("#board img[src*=\"/pieces/\"]").forEach((image) => {
        const currentName = image.getAttribute("src").split("/").pop() || "";
        const pieceMatch = currentName.toLowerCase().match(/[wb](p|n|b|r|q|k)\./);
        const pieceCode = pieceMatch ? pieceMatch[0].slice(0, 2) : null;
        if (!pieceCode) return;

        const fileName = specialNames
            ? `${pieceCode[0]}${pieceCode[1].toUpperCase()}.png`
            : `${pieceCode}.png`;
        image.src = `static/static/pieces/${folder}/${fileName}`;
    });
}

function applyCoordinates(enabled, placement) {
    const wrapper = document.getElementById("board_wrapper");
    wrapper?.classList.toggle("coordinates-outside", placement === "outside");

    document.querySelectorAll("#board [class*=\"notation\"]").forEach((notation) => {
        notation.style.setProperty(
            "display",
            enabled ? "block" : "none",
            enabled ? "" : "important"
        );
    });
}

function applyOrientation(orientation) {
    if (!board || typeof board.orientation !== "function") return;
    const target = orientation === "top" ? "black" : "white";
    if (board.orientation() !== target) {
        board.flip();
        requestAnimationFrame(() => {
            window.boardArrows?.resize();
            window.logicMoves?.resize();
        });
    }
}

function setActive(containerSelector, activeElement) {
    document.querySelectorAll(containerSelector).forEach((element) => element.classList.remove("active"));
    activeElement?.classList.add("active");
}

function syncControls() {
    document.querySelectorAll(".templet").forEach((element) => {
        const active = element.dataset.theme === settings.theme;
        element.classList.toggle("active", active);
    });

    document.querySelectorAll(".piece-option").forEach((element) => {
        element.classList.toggle("active", element.dataset.pieces === settings.pieces);
    });

    document.querySelectorAll(".segmented [data-placement], .orientation-options [data-orientation]")
        .forEach((element) => element.classList.remove("active"));
    document.querySelectorAll("[data-move-input]").forEach((element) => {
        element.classList.toggle("active", element.dataset.moveInput === settings.moveInput);
    });
    document.querySelectorAll("[data-move-selection-style]").forEach((element) => {
        element.classList.toggle(
            "active",
            element.dataset.moveSelectionStyle === settings.moveSelectionStyle
        );
    });

    document.querySelector(`[data-placement="${settings.coordinatePlacement}"]`)?.classList.add("active");
    document.querySelector(`[data-orientation="${settings.orientation}"]`)?.classList.add("active");
    document.querySelector(`[data-arrow-style="${settings.arrowStyle}"]`)?.classList.add("active");

    document.getElementById("light-color").value = settings.light;
    document.querySelector('.custom-color .light .color-input').value = settings.light;
    document.querySelectorAll('input[name="dark-color"], #dark-color').forEach((input) => input.value = settings.dark);
    const darkPicker = document.querySelector('.custom-color .dark input[type="color"]');
    if (darkPicker) darkPicker.value = settings.dark;
    document.querySelector('.custom-color .dark .color-input').value = settings.dark;

    const moveSelectionColor = document.getElementById("move-selection-color");
    if (moveSelectionColor) {
        moveSelectionColor.value = settings.moveSelectionColor;
        document.getElementById("move-selection-color-value").textContent =
            settings.moveSelectionColor.toUpperCase();
    }
    const moveSelectionOpacity = document.getElementById("move-selection-opacity");
    if (moveSelectionOpacity) {
        moveSelectionOpacity.value = settings.moveSelectionOpacity;
        document.getElementById("move-selection-opacity-value").textContent =
            `${settings.moveSelectionOpacity}%`;
    }

    document.getElementById("toggle-coordinates")?.classList.toggle("active", settings.coordinates);
    document.getElementById("toggle-multi-pv")?.classList.toggle("active", settings.multiPv);
    document.getElementById("toggle-blunder-pulse")?.classList.toggle("active", settings.blunderPulse);

    const thickness = document.getElementById("arrow-thickness");
    const opacity = document.getElementById("arrow-opacity");
    if (thickness) {
        thickness.value = settings.arrowThickness;
        document.getElementById("arrow-thickness-value").textContent = `${settings.arrowThickness} px`;
    }
    if (opacity) {
        opacity.value = settings.arrowOpacity;
        document.getElementById("arrow-opacity-value").textContent = `${settings.arrowOpacity}%`;
    }
    const circleRadius = document.getElementById("circle-radius");
    if (circleRadius) {
        circleRadius.value = settings.circleRadius;
        document.getElementById("circle-radius-value").textContent = `${settings.circleRadius} px`;
    }

    if (document.getElementById("slider-depth")) {
        document.getElementById("slider-depth").value = settings.depth;
        document.getElementById("depth-pill").textContent = `${settings.depth} Depth`;
    }
    if (document.getElementById("cpu-thread-value")) {
        document.getElementById("cpu-thread-value").textContent = `${settings.threads} Cores`;
    }
    if (document.getElementById("hash-memory")) {
        document.getElementById("hash-memory").value = settings.hashMemory;
    }
    document.querySelectorAll("#engine-lines [data-lines]").forEach((button) => {
        button.classList.toggle("active", Number(button.dataset.lines) === settings.multipv);
    });

    document.querySelectorAll("#highlight-style-options [data-highlight-style]").forEach((element) => {
        element.classList.toggle("active", element.dataset.highlightStyle === settings.highlightStyle);
    });

    const arrowPaletteValues = [
        settings.primaryArrowColor,
        settings.secondaryArrowColor,
        settings.threatArrowColor,
        settings.customArrowColor,
        settings.engineArrowColor
    ];
    document.querySelectorAll(".palette-grid input[type=\"color\"]").forEach((picker, index) => {
        picker.value = arrowPaletteValues[index];
        const output = picker.closest("label")?.querySelector("output");
        if (output) output.textContent = arrowPaletteValues[index].toUpperCase();
    });

    document.querySelectorAll(".highlight-palette-grid [data-circle-key]").forEach((picker) => {
        const key = picker.dataset.circleKey;
        const settingKey = {
            target: "targetCircleColor",
            threat: "threatCircleColor",
            outpost: "outpostCircleColor",
            custom: "customCircleColor"
        }[key];
        if (settingKey) {
            picker.value = settings[settingKey];
            picker.closest("label").querySelector("output").textContent = settings[settingKey].toUpperCase();
        }
    });
}

function applySettings() {
    applyTheme(settings.light, settings.dark);
    applyPieceSet(settings.pieces);
    applyCoordinates(settings.coordinates, settings.coordinatePlacement);
    applyOrientation(settings.orientation);
    window.boardMoveInput?.setMode(settings.moveInput);
    GrandMasterLensBoardSettings.applyMoveSelectionAppearance(
        settings,
        "board_wrapper"
    );

    if (window.boardArrows) {
        GrandMasterLensBoardSettings.applyArrows(
            window.boardArrows,
            "board_wrapper",
            settings
        );
        window.boardArrows.setHighlightStyle(settings.highlightStyle);
        window.boardArrows.seedTacticalPreview();
    }
}

renderPieceSets();
loadSettings();
applySettings();
syncControls();

document.querySelectorAll(".templet").forEach((element) => {
    element.addEventListener("click", () => {
        settings.theme = element.dataset.theme;
        [settings.light, settings.dark] = themes[settings.theme];
        setActive(".templet", element);
        syncControls();
        applyTheme(settings.light, settings.dark);
    });
});

const lightPicker = document.querySelector('.custom-color .light input[type="color"]');
const darkPicker = document.querySelector('.custom-color .dark input[type="color"]');
const lightText = document.querySelector(".custom-color .light .color-input");
const darkText = document.querySelector(".custom-color .dark .color-input");

function bindColorPair(picker, textInput, type) {
    if (!picker || !textInput) return;
    picker.addEventListener("input", () => {
        textInput.value = picker.value;
        settings[type] = picker.value;
        applyTheme(settings.light, settings.dark);
    });
    textInput.addEventListener("input", () => {
        if (!/^#[0-9a-f]{6}$/i.test(textInput.value)) return;
        picker.value = textInput.value;
        settings[type] = textInput.value;
        applyTheme(settings.light, settings.dark);
    });
}

bindColorPair(lightPicker, lightText, "light");
bindColorPair(darkPicker, darkText, "dark");

document.querySelectorAll(".piece-option").forEach((element) => {
    element.addEventListener("click", () => {
        settings.pieces = element.dataset.pieces;
        setActive(".piece-option", element);
        applyPieceSet(settings.pieces);
    });
});

// بيتعمل مرة واحدة بعد تعريف PIECE_SETS
const pieceSearch = new SmartSearch(
    PIECE_SETS,
    (folder) => `${folder.replace(/_/g, " ")} ${formatPieceSetName(folder)}`
);


document.getElementById("piece-search")?.addEventListener("input", (event) => {
    const found = new Set(pieceSearch.search(event.target.value)); // من غير limit

    document.querySelectorAll(".piece-option").forEach((element) => {
        element.hidden = !found.has(element.dataset.pieces);
    });

    const count = document.querySelector(".piece-count");
    if (count) count.textContent = `${found.size}+ Piece Sets Available`;
});

document.getElementById("toggle-coordinates")?.addEventListener("click", (event) => {
    event.currentTarget.classList.toggle("active");
    settings.coordinates = event.currentTarget.classList.contains("active");
    applyCoordinates(settings.coordinates, settings.coordinatePlacement);
});

document.querySelectorAll("[data-placement]").forEach((element) => {
    element.addEventListener("click", () => {
        settings.coordinatePlacement = element.dataset.placement;
        setActive(".notation-settings [data-placement]", element);
        applyCoordinates(settings.coordinates, settings.coordinatePlacement);
    });
});

document.querySelectorAll("[data-move-input]").forEach((element) => {
    element.addEventListener("click", () => {
        settings.moveInput = element.dataset.moveInput;
        setActive("[data-move-input]", element);
        window.boardMoveInput?.setMode(settings.moveInput);
    });
});

document.getElementById("move-selection-color")?.addEventListener("input", (event) => {
    settings.moveSelectionColor = event.target.value;
    document.getElementById("move-selection-color-value").textContent =
        settings.moveSelectionColor.toUpperCase();
    GrandMasterLensBoardSettings.applyMoveSelectionAppearance(
        settings,
        "board_wrapper"
    );
});

document.getElementById("move-selection-opacity")?.addEventListener("input", (event) => {
    settings.moveSelectionOpacity = Number(event.target.value);
    document.getElementById("move-selection-opacity-value").textContent =
        `${settings.moveSelectionOpacity}%`;
    GrandMasterLensBoardSettings.applyMoveSelectionAppearance(
        settings,
        "board_wrapper"
    );
});

document.querySelectorAll("[data-move-selection-style]").forEach((element) => {
    element.addEventListener("click", () => {
        settings.moveSelectionStyle = element.dataset.moveSelectionStyle;
        setActive("[data-move-selection-style]", element);
        GrandMasterLensBoardSettings.applyMoveSelectionAppearance(
            settings,
            "board_wrapper"
        );
    });
});

document.querySelectorAll("[data-orientation]").forEach((element) => {
    element.addEventListener("click", () => {
        settings.orientation = element.dataset.orientation;
        setActive(".orientation-options [data-orientation]", element);
        applyOrientation(settings.orientation);
    });
});

document.querySelectorAll("[data-arrow-style]").forEach((element) => {
    element.addEventListener("click", () => {
        settings.arrowStyle = element.dataset.arrowStyle;
        setActive("#arrow-style [data-arrow-style]", element);
        applySettings();
    });
});

function bindToggle(id, key) {
    document.getElementById(id)?.addEventListener("click", (event) => {
        event.currentTarget.classList.toggle("active");
        settings[key] = event.currentTarget.classList.contains("active");
        applySettings();
    });
}

bindToggle("toggle-multi-pv", "multiPv");
bindToggle("toggle-blunder-pulse", "blunderPulse");

document.getElementById("arrow-thickness")?.addEventListener("input", (event) => {
    settings.arrowThickness = Number(event.target.value);
    document.getElementById("arrow-thickness-value").textContent = `${settings.arrowThickness} px`;
    applySettings();
});

document.getElementById("arrow-opacity")?.addEventListener("input", (event) => {
    settings.arrowOpacity = Number(event.target.value);
    document.getElementById("arrow-opacity-value").textContent = `${settings.arrowOpacity}%`;
    applySettings();
});

document.getElementById("circle-radius")?.addEventListener("input", (event) => {
    settings.circleRadius = Number(event.target.value);
    document.getElementById("circle-radius-value").textContent = `${settings.circleRadius} px`;
    applySettings();
});

document.querySelectorAll(".palette-grid label").forEach((label) => {
    const picker = label.querySelector('input[type="color"]');
    const output = label.querySelector("output");
    picker?.addEventListener("input", () => {
        if (output) output.textContent = picker.value.toUpperCase();
        const index = Array.from(document.querySelectorAll(".palette-grid input")).indexOf(picker);
        if (index === 0) settings.primaryArrowColor = picker.value;
        if (index === 1) settings.secondaryArrowColor = picker.value;
        if (index === 2) settings.threatArrowColor = picker.value;
        if (index === 3) settings.customArrowColor = picker.value;
        if (index === 4) settings.engineArrowColor = picker.value;
        applySettings();
    });
});

document.querySelectorAll("#highlight-style-options [data-highlight-style]").forEach((element) => {
    element.addEventListener("click", () => {
        settings.highlightStyle = element.dataset.highlightStyle;
        setActive("#highlight-style-options [data-highlight-style]", element);
        applySettings();
    });
});

document.querySelectorAll(".highlight-palette-grid [data-circle-key]").forEach((picker) => {
    picker.addEventListener("input", () => {
        const key = picker.dataset.circleKey;
        const settingKey = {
            target: "targetCircleColor",
            threat: "threatCircleColor",
            outpost: "outpostCircleColor",
            custom: "customCircleColor"
        }[key];
        if (!settingKey) return;

        settings[settingKey] = picker.value;
        picker.closest("label").querySelector("output").textContent = picker.value.toUpperCase();
        applySettings();
    });
});

document.getElementById("add-alias")?.addEventListener("click", () => {
    const grid = document.querySelector(".alias-grid");
    if (!grid) return;
    const label = document.createElement("label");
    label.innerHTML = "<span>Additional Alias</span><input type=\"text\" value=\"\" placeholder=\"Username\" />";
    grid.appendChild(label);
});

document.querySelectorAll(".settings-section-card .toggle").forEach((toggle) => {
    toggle.addEventListener("click", () => toggle.classList.toggle("active"));
});

document.querySelectorAll("#engine-lines [data-lines]").forEach((button) => {
    button.addEventListener("click", () => {
        setActive("#engine-lines [data-lines]", button);
        settings.multipv = Number(button.dataset.lines);
    });
});

const sliderDepth = document.getElementById("slider-depth");
sliderDepth?.addEventListener("input", (event) => {
    settings.depth = Number(event.target.value);
    document.getElementById("depth-pill").textContent = `${settings.depth} Depth`;
});

function adjustCpuThreads(delta) {
    const value = document.getElementById("cpu-thread-value");
    if (!value) return;
    settings.threads = Math.min(16, Math.max(1, settings.threads + delta));
    value.textContent = `${settings.threads} Cores`;
}

document.getElementById("cpu-thread-plus")?.addEventListener("click", () => adjustCpuThreads(1));
document.getElementById("cpu-thread-minus")?.addEventListener("click", () => adjustCpuThreads(-1));

document.getElementById("hash-memory")?.addEventListener("change", (event) => {
    settings.hashMemory = event.target.value;
});

document.querySelectorAll('input[name="notation-format"], input[name="evaluation-format"]').forEach((input) => {
    input.addEventListener("change", () => {
        document.querySelectorAll(".notation-option").forEach((option) => {
            option.classList.toggle("active", Boolean(option.querySelector("input")?.checked));
        });
    });
});

document.getElementById("export-pgn")?.addEventListener("click", () => {
    const blob = new Blob(["[Event \"GrandMasterLens Export\"]\n"], { type: "application/x-chess-pgn" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "grandmasterlens-export.pgn";
    link.click();
    URL.revokeObjectURL(url);
});

document.getElementById("clear-cache")?.addEventListener("click", (event) => {
    event.currentTarget.lastChild.textContent = " Cache Cleared";
    setTimeout(() => {
        event.currentTarget.lastChild.textContent = "Clear Cache";
    }, 1500);
});

document.getElementById("connect-lichess")?.addEventListener("click", (event) => {
    event.currentTarget.classList.toggle("linked");
    event.currentTarget.textContent =
        event.currentTarget.classList.contains("linked") ? "Token Verified" : "Verify Token";
});

document.getElementById("toggle-token-vis")?.addEventListener("click", () => {
    const input = document.getElementById("lichess-token");
    const icon = document.getElementById("token-vis-icon");
    if (!input || !icon) return;
    const visible = input.type === "text";
    input.type = visible ? "password" : "text";
    icon.textContent = visible ? "visibility" : "visibility_off";
});

document.getElementById("btn-save")?.addEventListener("click", () => {
    applySettings();
    localStorage.setItem("grandmasterlens-settings", JSON.stringify(settings));
    document.getElementById("btn-save")?.classList.add("saved");
    const toast = document.getElementById("settings-toast");
    toast?.classList.add("visible");
    setTimeout(() => toast?.classList.remove("visible"), 3000);
});

document.getElementById("btn-reset")?.addEventListener("click", () => {
    settings = { ...DEFAULT_SETTINGS };
    localStorage.removeItem("grandmasterlens-settings");
    applySettings();
    syncControls();
});