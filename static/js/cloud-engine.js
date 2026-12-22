// Keep page content and preview defaults in one object for simple data handoff.
const cloudEngineData = {
    cluster: {
        status: "Cluster Online · 64-Core Cloud Node",
        description:
            "Distributed Stockfish 16.1 NNUE Cluster · Static sample values · UI preview only",
        engineName: "Stockfish 16.1 NNUE",
    },
    engine: {
        network: "nn-b1a57ed54577.nnue",
        depth: 45,
        minDepth: 30,
        maxDepth: 60,
        speed: "48.2 MN/s",
        hardware: "64 vCPUs / 128 GB Hash",
        threads: "8 Cores / 4GB",
    },
    quota: {
        used: 142,
        limit: 500,
        unit: "Deep Scans",
        averageScanTime: "3.8s per game",
    },
    storage: {
        total: "188.2 MB",
        local: "4.2 MB",
        cloud: "184 MB",
        totalCachedGames: 14,
        cachedPositions: "1,240",
    },
    controls: {
        multiPvOptions: [1, 3, 5],
        multiPv: 3,
        syzygy: {
            enabled: true,
            enabledDescription: "7-Man Syzygy Cloud Tablebases Enabled",
            disabledDescription: "7-Man Syzygy Cloud Tablebases Disabled",
        },
        autoOffload: {
            enabled: true,
            enabledDescription:
                "Automatically switch to Cloud Node when <= 7 pieces remain",
            disabledDescription: "Automatic cloud offload is disabled",
        },
    },
    cache: {
        syncStatus: "IndexedDB & Cloud Archive synchronized",
        games: [
            {
                id: "carlsen-nakamura",
                players: "Carlsen vs Nakamura",
                result: "1–0 · Classical",
                openingCode: "B90",
                openingName: "Sicilian Najdorf",
                depth: 45,
                storageLabel: "Cloud + Local",
                size: "420 KB",
                location: "cloud-local",
                lastAnalyzed: "18 mins ago",
            },
            {
                id: "nepomniachtchi-ding",
                players: "Nepomniachtchi vs Ding Liren",
                result: "½–½ · World Championship",
                openingCode: "C88",
                openingName: "Ruy Lopez",
                depth: 38,
                depthTone: "secondary",
                storageLabel: "Cloud + Local",
                size: "510 KB",
                location: "cloud-local",
                lastAnalyzed: "2 hours ago",
            },
            {
                id: "firouzja-caruana",
                players: "Firouzja vs Caruana",
                result: "1–0 · Rapid",
                openingCode: "D37",
                openingName: "Queen's Gambit",
                depth: 42,
                storageLabel: "Local Cache",
                size: "380 KB",
                location: "local",
                lastAnalyzed: "Yesterday",
            },
        ],
    },
};

const cloudControlState = {
    targetDepth: cloudEngineData.engine.depth,
    multiPv: cloudEngineData.controls.multiPv,
    syzygyEnabled: cloudEngineData.controls.syzygy.enabled,
    autoOffloadEnabled: cloudEngineData.controls.autoOffload.enabled,
};

function getCloudElement(id) {
    const element = document.getElementById(id);
    if (!element) {
        throw new Error(`Missing cloud engine page element: #${id}`);
    }
    return element;
}

function setCloudText(id, value) {
    getCloudElement(id).textContent = String(value);
}

function getDepthLabel(depth) {
    return `Depth ${depth}`;
}

function updateDepthDisplay() {
    setCloudText("depth-value", getDepthLabel(cloudControlState.targetDepth));
    setCloudText(
        "engine-target-depth",
        `${cloudControlState.targetDepth} / ${cloudEngineData.engine.maxDepth}`,
    );
    setCloudText(
        "header-engine-depth",
        `(${getDepthLabel(cloudControlState.targetDepth)} / ${cloudEngineData.engine.maxDepth})`,
    );
}

function updateMultiPvDisplay() {
    const value = `${cloudControlState.multiPv} ${
        cloudControlState.multiPv === 1 ? "Line" : "Lines"
    }`;
    setCloudText("sidebar-multipv-value", value);

    getCloudElement("multipv-group")
        .querySelectorAll(".cloud-pv-button")
        .forEach((button) => {
            const isSelected =
                Number(button.dataset.pv) === cloudControlState.multiPv;
            button.classList.toggle("is-active", isSelected);
            button.setAttribute("aria-pressed", String(isSelected));
        });
}

function updateToggle(toggleId, descriptionId, enabled, descriptions) {
    const toggle = getCloudElement(toggleId);
    toggle.setAttribute("aria-checked", String(enabled));
    setCloudText(
        descriptionId,
        enabled ? descriptions.enabledDescription : descriptions.disabledDescription,
    );
}

function createTableCell(className, text) {
    const cell = document.createElement("td");
    if (className) {
        cell.className = className;
    }
    if (text !== undefined) {
        cell.textContent = text;
    }
    return cell;
}

function createGameAction(label, action, gameId, className) {
    const button = document.createElement("button");
    button.className = `cloud-game-action ${className}`;
    button.type = "button";
    button.dataset.gameAction = action;
    button.dataset.gameId = gameId;
    button.textContent = label;
    return button;
}

function renderCachedGames() {
    const tableBody = getCloudElement("cached-games-body");
    const fragment = document.createDocumentFragment();

    cloudEngineData.cache.games.forEach((game) => {
        const row = document.createElement("tr");

        const gameCell = createTableCell();
        const gameName = document.createElement("span");
        gameName.className = "cloud-game-name";
        gameName.textContent = game.players;
        const result = document.createElement("span");
        result.className = "cloud-game-result";
        result.textContent = game.result;
        gameCell.append(gameName, result);
        row.append(gameCell);

        const openingCell = createTableCell();
        const openingCode = document.createElement("span");
        openingCode.className = "cloud-opening-code";
        openingCode.textContent = game.openingCode;
        const openingName = document.createElement("span");
        openingName.className = "cloud-opening-name";
        openingName.textContent = game.openingName;
        openingCell.append(openingCode, openingName);
        row.append(openingCell);

        const depth = createTableCell(
            `cloud-game-depth${game.depthTone === "secondary" ? " is-secondary" : ""}`,
            getDepthLabel(game.depth),
        );
        row.append(depth);

        const storageCell = createTableCell();
        const storageLocation = document.createElement("span");
        storageLocation.className = `cloud-storage-location${
            game.location === "local" ? " is-local" : ""
        }`;
        const storageDot = document.createElement("span");
        storageDot.className = "cloud-storage-dot";
        storageLocation.append(
            storageDot,
            document.createTextNode(`${game.storageLabel} (${game.size})`),
        );
        storageCell.append(storageLocation);
        row.append(storageCell);

        row.append(createTableCell("cloud-game-time", game.lastAnalyzed));

        const actionsCell = createTableCell();
        actionsCell.className = "cloud-actions-heading";
        const actions = document.createElement("div");
        actions.className = "cloud-game-actions";
        actions.append(
            createGameAction("Open", "open", game.id, "cloud-game-action-open"),
            createGameAction("Re-Analyze", "reanalyze", game.id, ""),
            createGameAction(
                "Delete",
                "delete",
                game.id,
                "cloud-game-action-delete",
            ),
        );
        actionsCell.append(actions);
        row.append(actionsCell);

        fragment.append(row);
    });

    tableBody.replaceChildren(fragment);
    setCloudText(
        "cached-games-count",
        `Showing ${cloudEngineData.cache.games.length} of ${cloudEngineData.storage.totalCachedGames} Cached Games`,
    );
}

function showCloudFeedback(message) {
    setCloudText("cloud-feedback", message);
}

function initializeCloudEnginePage() {
    const engine = cloudEngineData.engine;
    const quota = cloudEngineData.quota;
    const storage = cloudEngineData.storage;
    const depthSlider = getCloudElement("depth-slider");

    if (
        engine.maxDepth <= engine.minDepth ||
        engine.depth < engine.minDepth ||
        engine.depth > engine.maxDepth
    ) {
        throw new Error(
            "Cloud engine depths must fit within the configured depth range.",
        );
    }
    if (quota.limit <= 0) {
        throw new Error("Cloud analysis quota limit must be greater than zero.");
    }
    if (
        cloudEngineData.controls.multiPvOptions.length === 0 ||
        !cloudEngineData.controls.multiPvOptions.includes(
            cloudEngineData.controls.multiPv,
        )
    ) {
        throw new Error("Default Multi-PV value must be one of its options.");
    }

    setCloudText("header-engine-name", cloudEngineData.cluster.engineName);
    setCloudText("cluster-status", cloudEngineData.cluster.status);
    setCloudText("cluster-description", cloudEngineData.cluster.description);
    setCloudText("engine-name", cloudEngineData.cluster.engineName);
    setCloudText("engine-network", engine.network);
    setCloudText("engine-speed", engine.speed);
    setCloudText("engine-hardware", engine.hardware);
    setCloudText("sidebar-engine-resources", engine.threads);
    setCloudText("quota-used", quota.used);
    setCloudText("quota-limit", quota.limit);
    setCloudText("quota-unit", quota.unit);
    setCloudText("quota-scan-time", quota.averageScanTime);
    setCloudText("storage-total", storage.total);
    setCloudText("storage-local", storage.local);
    setCloudText("storage-cloud", storage.cloud);
    setCloudText(
        "storage-assets",
        `${storage.totalCachedGames} Saved Games · ${storage.cachedPositions} Positions`,
    );
    setCloudText("cache-sync-status", cloudEngineData.cache.syncStatus);

    const quotaPercent = (quota.used / quota.limit) * 100;
    setCloudText("quota-percent", `${quotaPercent.toFixed(1)}%`);
    const progressBar = getCloudElement("quota-progress");
    const progressFill = progressBar.querySelector("span");
    if (!progressFill) {
        throw new Error("Cloud quota progress bar is missing its fill element.");
    }
    const progressWidth = Math.min(Math.max(quotaPercent, 0), 100);
    progressBar.setAttribute("aria-valuenow", progressWidth.toFixed(1));
    progressFill.style.width = `${progressWidth}%`;

    depthSlider.min = String(engine.minDepth);
    depthSlider.max = String(engine.maxDepth);
    depthSlider.value = String(cloudControlState.targetDepth);

    const depthLabels = getCloudElement("depth-labels");
    [
        `${engine.minDepth} (Fast)`,
        `${Math.round((engine.minDepth + engine.maxDepth) / 2)} (Grandmaster)`,
        `${engine.maxDepth} (Deep)`,
    ].forEach((label) => {
        const item = document.createElement("span");
        item.textContent = label;
        depthLabels.append(item);
    });

    const multiPvGroup = getCloudElement("multipv-group");
    multiPvGroup.style.gridTemplateColumns =
        `repeat(${cloudEngineData.controls.multiPvOptions.length}, minmax(0, 1fr))`;
    cloudEngineData.controls.multiPvOptions.forEach((lines) => {
        const button = document.createElement("button");
        button.className = "cloud-pv-button";
        button.type = "button";
        button.dataset.pv = String(lines);
        button.textContent = `${lines} ${lines === 1 ? "Line" : "Lines"}`;
        multiPvGroup.append(button);
    });

    updateDepthDisplay();
    updateMultiPvDisplay();
    updateToggle(
        "syzygy-toggle",
        "syzygy-description",
        cloudControlState.syzygyEnabled,
        cloudEngineData.controls.syzygy,
    );
    updateToggle(
        "offload-toggle",
        "offload-description",
        cloudControlState.autoOffloadEnabled,
        cloudEngineData.controls.autoOffload,
    );
    renderCachedGames();

    depthSlider.addEventListener("input", () => {
        cloudControlState.targetDepth = Number(depthSlider.value);
        updateDepthDisplay();
    });

    multiPvGroup.addEventListener("click", (event) => {
        const button = event.target.closest(".cloud-pv-button");
        if (!button) {
            return;
        }
        cloudControlState.multiPv = Number(button.dataset.pv);
        updateMultiPvDisplay();
    });

    getCloudElement("syzygy-toggle").addEventListener("click", () => {
        cloudControlState.syzygyEnabled = !cloudControlState.syzygyEnabled;
        updateToggle(
            "syzygy-toggle",
            "syzygy-description",
            cloudControlState.syzygyEnabled,
            cloudEngineData.controls.syzygy,
        );
    });

    getCloudElement("offload-toggle").addEventListener("click", () => {
        cloudControlState.autoOffloadEnabled =
            !cloudControlState.autoOffloadEnabled;
        updateToggle(
            "offload-toggle",
            "offload-description",
            cloudControlState.autoOffloadEnabled,
            cloudEngineData.controls.autoOffload,
        );
    });

    getCloudElement("reset-cloud-controls").addEventListener("click", () => {
        cloudControlState.targetDepth = engine.depth;
        cloudControlState.multiPv = cloudEngineData.controls.multiPv;
        cloudControlState.syzygyEnabled = cloudEngineData.controls.syzygy.enabled;
        cloudControlState.autoOffloadEnabled =
            cloudEngineData.controls.autoOffload.enabled;
        depthSlider.value = String(cloudControlState.targetDepth);
        updateDepthDisplay();
        updateMultiPvDisplay();
        updateToggle(
            "syzygy-toggle",
            "syzygy-description",
            cloudControlState.syzygyEnabled,
            cloudEngineData.controls.syzygy,
        );
        updateToggle(
            "offload-toggle",
            "offload-description",
            cloudControlState.autoOffloadEnabled,
            cloudEngineData.controls.autoOffload,
        );
        showCloudFeedback("Cloud controls restored to their sample defaults.");
    });

    getCloudElement("cached-games-body").addEventListener("click", (event) => {
        const button = event.target.closest("[data-game-action]");
        if (!button) {
            return;
        }
        const game = cloudEngineData.cache.games.find(
            (item) => item.id === button.dataset.gameId,
        );
        if (!game) {
            throw new Error(`Unknown cached game: ${button.dataset.gameId}`);
        }
        showCloudFeedback(
            `${button.textContent} · ${game.players} — UI preview only; backend behavior is not connected.`,
        );
    });

    document.querySelectorAll("[data-cloud-action]").forEach((button) => {
        button.addEventListener("click", () => {
            showCloudFeedback(
                `${button.textContent.trim()} — UI preview only; backend behavior is not connected.`,
            );
        });
    });

    getCloudElement("open-board-settings").addEventListener("click", () => {
        window.location.href = "setting.html";
    });
}

initializeCloudEnginePage();
