"use strict";

/* =========================================================
   Dashboard data
   ========================================================= */

const storageKey =
    "fireit-dashboard-task-state";

const blockerStorageKey =
    "fireit-dashboard-blocker-state";

const projectPlan =
    window.projectPlan;

if (!projectPlan) {
    throw new Error(
        "Project plan was not loaded. Confirm dashboard-data.js loads before app.js."
    );
}


function readPlanTaskState() {
    const savedState =
        localStorage.getItem(storageKey);

    if (!savedState) {
        return {};
    }

    try {
        const parsedState =
            JSON.parse(savedState);

        if (
            parsedState === null ||
            typeof parsedState !== "object" ||
            Array.isArray(parsedState)
        ) {
            return {};
        }

        return parsedState;
    } catch (error) {
        console.error(
            "Could not read project task state:",
            error
        );

        return {};
    }
}


function getPhaseTasks(phase) {
    if (!phase?.taskGroups) {
        return [];
    }

    return phase.taskGroups.flatMap(
        (taskGroup) =>
            Array.isArray(taskGroup.tasks)
                ? taskGroup.tasks
                : []
    );
}


function selectActivePhase(
    phases,
    savedState
) {
    const orderedPhases =
        [...phases].sort(
            (firstPhase, secondPhase) =>
                firstPhase.number -
                secondPhase.number
        );

    const incompletePhase =
        orderedPhases.find((phase) => {
            const phaseTasks =
                getPhaseTasks(phase);

            return phaseTasks.some(
                (task) =>
                    savedState[task.id] !== true
            );
        });

    return (
        incompletePhase ??
        orderedPhases.at(-1)
    );
}


function buildDashboardDataFromPlan(plan) {
    if (
        !Array.isArray(plan.phases) ||
        plan.phases.length === 0
    ) {
        throw new Error(
            "The project plan does not contain any phases."
        );
    }

    const savedState =
        readPlanTaskState();

    const activePhase =
        selectActivePhase(
            plan.phases,
            savedState
        );

    const phaseTasks =
        getPhaseTasks(activePhase);

    const incompleteTasks =
        phaseTasks.filter(
            (task) =>
                savedState[task.id] !== true
        );

    const weeklyTasks =
        incompleteTasks
            .slice(0, 3)
            .map((task) => task.title);

    if (weeklyTasks.length === 0) {
        weeklyTasks.push(
            "Review the completed phase and prepare to advance the project plan."
        );
    }

    return {
        currentPhase: {
            id:
                activePhase.id,

            number:
                activePhase.number,

            name:
                activePhase.name,

            outcome:
                activePhase.goal
        },

        weeklyObjective:
            incompleteTasks.length > 0
                ? `Advance Phase ${activePhase.number} by completing and verifying the next priority work items.`
                : `Verify that Phase ${activePhase.number} is complete and prepare the next project milestone.`,

        weeklyTasks,

        tasks:
            phaseTasks,

        blockers:
            Array.isArray(plan.blockers)
                ? plan.blockers
                : []
    };
}


const dashboardData =
    buildDashboardDataFromPlan(
        projectPlan
    );


/* =========================================================
   Local storage
   ========================================================= */




function getSavedTaskState() {
    const savedState =
        localStorage.getItem(storageKey);

    if (!savedState) {
        return {};
    }

    try {
        const parsedState =
            JSON.parse(savedState);

        if (
            parsedState === null ||
            typeof parsedState !== "object" ||
            Array.isArray(parsedState)
        ) {
            return {};
        }

        return parsedState;
    } catch (error) {
        console.error(
            "Could not read saved task state:",
            error
        );

        return {};
    }
}


function saveTaskState(taskState) {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(taskState)
        );
    } catch (error) {
        console.error(
            "Could not save task state:",
            error
        );
    }
}


function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}


function cleanText(value) {
    return typeof value === "string"
        ? value.trim()
        : "";
}


function createSlug(value) {
    const slug =
        cleanText(value)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 80);

    return slug || "item";
}


function createManualBlockerId() {
    return `manual-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
}


function normalizeManualBlockerState(blocker) {
    if (!isPlainObject(blocker)) {
        return null;
    }

    const title =
        cleanText(blocker.title);

    if (!title) {
        return null;
    }

    return {
        id:
            cleanText(blocker.id) ||
            createManualBlockerId(),

        source:
            "manual",

        title,

        detail:
            cleanText(blocker.detail),

        phaseId:
            cleanText(blocker.phaseId),

        phaseName:
            cleanText(blocker.phaseName),

        taskId:
            cleanText(blocker.taskId),

        taskTitle:
            cleanText(blocker.taskTitle),

        createdAt:
            cleanText(blocker.createdAt) ||
            new Date().toISOString(),

        clearedAt:
            cleanText(blocker.clearedAt) ||
            null
    };
}


function normalizeClearedBlockerIds(clearedBlockerIds) {
    if (!isPlainObject(clearedBlockerIds)) {
        return {};
    }

    return Object.entries(clearedBlockerIds)
        .reduce(
            (
                normalizedIds,
                [id, clearRecord]
            ) => {
                const normalizedId =
                    cleanText(id);

                if (!normalizedId) {
                    return normalizedIds;
                }

                if (isPlainObject(clearRecord)) {
                    normalizedIds[normalizedId] = {
                        clearedAt:
                            cleanText(clearRecord.clearedAt) ||
                            new Date().toISOString(),

                        signature:
                            cleanText(clearRecord.signature)
                    };

                    return normalizedIds;
                }

                normalizedIds[normalizedId] = {
                    clearedAt:
                        cleanText(clearRecord) ||
                        new Date().toISOString(),

                    signature:
                        ""
                };

                return normalizedIds;
            },
            {}
        );
}


function getSavedBlockerState() {
    const savedState =
        localStorage.getItem(blockerStorageKey);

    if (!savedState) {
        return {
            manualBlockers:
                [],

            clearedBlockerIds:
                {}
        };
    }

    try {
        const parsedState =
            JSON.parse(savedState);

        if (!isPlainObject(parsedState)) {
            return {
                manualBlockers:
                    [],

                clearedBlockerIds:
                    {}
            };
        }

        return {
            manualBlockers:
                Array.isArray(parsedState.manualBlockers)
                    ? parsedState.manualBlockers
                        .map(normalizeManualBlockerState)
                        .filter(Boolean)
                    : [],

            clearedBlockerIds:
                normalizeClearedBlockerIds(
                    parsedState.clearedBlockerIds
                )
        };
    } catch (error) {
        console.error(
            "Could not read saved blocker state:",
            error
        );

        return {
            manualBlockers:
                [],

            clearedBlockerIds:
                {}
        };
    }
}


function saveBlockerState(blockerState) {
    try {
        localStorage.setItem(
            blockerStorageKey,
            JSON.stringify(blockerState)
        );
    } catch (error) {
        console.error(
            "Could not save blocker state:",
            error
        );
    }
}


function getCurrentTask() {
    const savedState =
        getSavedTaskState();

    return (
        dashboardData.tasks.find(
            (task) =>
                savedState[task.id] !== true
        ) ??
        null
    );
}


/* =========================================================
   Current phase
   ========================================================= */

function renderPhase() {
    const phaseNumberElement =
        document.getElementById("current-phase");

    const phaseNameElement =
        document.getElementById("current-phase-name");

    const phaseOutcomeElement =
        document.getElementById("phase-outcome");

    phaseNumberElement.textContent =
        `Phase ${dashboardData.currentPhase.number}`;

    phaseNameElement.textContent =
        dashboardData.currentPhase.name;

    phaseOutcomeElement.textContent =
        dashboardData.currentPhase.outcome;
}


/* =========================================================
   This Week
   ========================================================= */

function renderWeeklyTasks() {
    const weeklyObjectiveElement =
        document.getElementById("weekly-objective");

    const weeklyTaskListElement =
        document.getElementById("weekly-task-list");

    weeklyObjectiveElement.textContent =
        dashboardData.weeklyObjective;

    weeklyTaskListElement.replaceChildren();

    dashboardData.weeklyTasks.forEach((task) => {
        const taskItem =
            document.createElement("div");

        const taskText =
            document.createElement("p");

        taskItem.className =
            "task-item";

        taskText.className =
            "task-text";

        taskText.textContent =
            task;

        taskItem.appendChild(taskText);
        weeklyTaskListElement.appendChild(taskItem);
    });
}


/* =========================================================
   Next Actions
   ========================================================= */

function renderNextActions() {
    const taskListElement =
        document.getElementById("task-list");

    const savedState =
        getSavedTaskState();

    taskListElement.replaceChildren();

    dashboardData.tasks.forEach((task) => {
        const taskItem =
            document.createElement("label");

        const checkbox =
            document.createElement("input");

        const taskContent =
            document.createElement("div");

        const taskTitle =
            document.createElement("p");

        const taskInstruction =
            document.createElement("p");

        const isCompleted =
            savedState[task.id] === true;

        taskItem.className =
            "task-item";

        taskItem.classList.toggle(
            "completed",
            isCompleted
        );

        checkbox.type =
            "checkbox";

        checkbox.checked =
            isCompleted;

        checkbox.setAttribute(
            "aria-label",
            `Mark ${task.title} complete`
        );

        taskContent.className =
            "task-content";

        taskTitle.className =
            "task-text task-title";

        taskTitle.textContent =
            task.title;

        taskInstruction.className =
            "task-instruction";

        taskInstruction.textContent =
            task.instruction;

        checkbox.addEventListener(
            "change",
            () => {
                savedState[task.id] =
                    checkbox.checked;

                saveTaskState(savedState);

                taskItem.classList.toggle(
                    "completed",
                    checkbox.checked
                );

                updateCurrentTask();
                renderBlockers();
                updateLastUpdated();
            }
        );

        taskContent.append(
            taskTitle,
            taskInstruction
        );

        taskItem.append(
            checkbox,
            taskContent
        );

        taskListElement.appendChild(taskItem);
    });
}


/* =========================================================
   Current Task Details
   ========================================================= */

function updateCurrentTask() {
    const currentTask =
        getCurrentTask();

    const statusElement =
        document.querySelector(".task-status");

    const titleElement =
        document.getElementById(
            "current-task-title"
        );

    const purposeElement =
        document.getElementById(
            "current-task-purpose"
        );

    const resultElement =
        document.getElementById(
            "current-task-result"
        );

    const verificationElement =
        document.getElementById(
            "current-task-verification"
        );

    const fileTagContainer =
        document.querySelector(".file-tags");

    verificationElement.replaceChildren();
    fileTagContainer.replaceChildren();

    if (!currentTask) {
        statusElement.textContent =
            "Complete";

        titleElement.textContent =
            "All current implementation actions are complete";

        purposeElement.textContent =
            "The current dashboard milestone has been completed.";

        resultElement.textContent =
            "Review the completed work and define the next project phase.";

        const completeItem =
            document.createElement("li");

        completeItem.textContent =
            "All listed actions have been completed.";

        verificationElement.appendChild(
            completeItem
        );

        const completedTag =
            document.createElement("span");

        completedTag.textContent =
            "Milestone complete";

        fileTagContainer.appendChild(
            completedTag
        );

        return;
    }

    statusElement.textContent =
        "In Progress";

    titleElement.textContent =
        cleanText(currentTask.title) ||
        "Untitled task";

    purposeElement.textContent =
        cleanText(currentTask.purpose) ||
        "No task purpose has been recorded.";

    resultElement.textContent =
        cleanText(currentTask.expectedResult) ||
        "No expected result has been recorded.";

    const verificationItems =
        Array.isArray(currentTask.verification)
            ? currentTask.verification
            : [];

    if (verificationItems.length === 0) {
        const listItem =
            document.createElement("li");

        listItem.textContent =
            "No verification steps have been recorded.";

        verificationElement.appendChild(
            listItem
        );
    }

    verificationItems.forEach(
        (verificationItem) => {
            const listItem =
                document.createElement("li");

            listItem.textContent =
                verificationItem;

            verificationElement.appendChild(
                listItem
            );
        }
    );

    const relatedFiles =
        Array.isArray(currentTask.files)
            ? currentTask.files
            : [];

    relatedFiles.forEach((file) => {
        const fileTag =
            document.createElement("span");

        fileTag.textContent =
            file;

        fileTagContainer.appendChild(
            fileTag
        );
    });
}


/* =========================================================
   Blockers
   ========================================================= */

function createBlocker(blocker) {
    const title =
        cleanText(blocker.title) ||
        "Unnamed blocker";

    const normalizedBlocker = {
        id:
            cleanText(blocker.id) ||
            `${cleanText(blocker.source) || "blocker"}-${createSlug(title)}`,

        source:
            cleanText(blocker.source) ||
            "manual",

        title,

        detail:
            cleanText(blocker.detail),

        phaseId:
            cleanText(blocker.phaseId),

        phaseName:
            cleanText(blocker.phaseName),

        taskId:
            cleanText(blocker.taskId),

        taskTitle:
            cleanText(blocker.taskTitle),

        createdAt:
            cleanText(blocker.createdAt) ||
            new Date().toISOString(),

        clearedAt:
            cleanText(blocker.clearedAt) ||
            null
    };

    normalizedBlocker.signature =
        [
            normalizedBlocker.source,
            normalizedBlocker.title,
            normalizedBlocker.detail,
            normalizedBlocker.phaseId,
            normalizedBlocker.taskId
        ].join("|");

    return normalizedBlocker;
}


function normalizePlanBlocker(
    blocker,
    index
) {
    if (typeof blocker === "string") {
        return createBlocker({
            id:
                `plan-${createSlug(blocker)}`,

            source:
                "plan",

            title:
                blocker
        });
    }

    if (!isPlainObject(blocker)) {
        return null;
    }

    const title =
        cleanText(blocker.title) ||
        cleanText(blocker.name) ||
        "Unnamed blocker";

    return createBlocker({
        id:
            `plan-${cleanText(blocker.id) || createSlug(`${title}-${index}`)}`,

        source:
            "plan",

        title,

        detail:
            cleanText(blocker.detail) ||
            cleanText(blocker.description) ||
            cleanText(blocker.reason),

        phaseId:
            cleanText(blocker.phaseId),

        phaseName:
            cleanText(blocker.phaseName),

        taskId:
            cleanText(blocker.taskId),

        taskTitle:
            cleanText(blocker.taskTitle)
    });
}


function getActivePhase() {
    return (
        projectPlan.phases.find(
            (phase) =>
                phase.id === dashboardData.currentPhase.id
        ) ??
        null
    );
}


function getAllPlanTasks(plan) {
    if (!Array.isArray(plan.phases)) {
        return [];
    }

    return plan.phases.flatMap(
        (phase) =>
            getPhaseTasks(phase)
    );
}


function getSystemBlockers() {
    const systemBlockers =
        [];

    const activePhase =
        getActivePhase();

    const activePhaseTasks =
        activePhase
            ? getPhaseTasks(activePhase)
            : [];

    const allPlanTasks =
        getAllPlanTasks(projectPlan);

    const expectedTaskCount =
        Number(
            projectPlan.planStatistics?.phaseTaskCount
        );

    if (
        Number.isFinite(expectedTaskCount) &&
        expectedTaskCount !== allPlanTasks.length
    ) {
        systemBlockers.push(
            createBlocker({
                id:
                    "system-plan-statistics-out-of-sync",

                source:
                    "system",

                title:
                    "Project plan statistics are out of sync.",

                detail:
                    `Expected ${expectedTaskCount} phase tasks but found ${allPlanTasks.length}. Run build-dashboard-data.ps1 after updating PROJECT_DASHBOARD.json.`
            })
        );
    }

    if (
        activePhase &&
        activePhaseTasks.length === 0
    ) {
        systemBlockers.push(
            createBlocker({
                id:
                    `system-${activePhase.id}-has-no-tasks`,

                source:
                    "system",

                title:
                    "The active phase has no tasks.",

                detail:
                    "Add at least one task to the active phase before using task completion flow.",

                phaseId:
                    activePhase.id,

                phaseName:
                    activePhase.name
            })
        );
    }

    const currentTask =
        getCurrentTask();

    if (currentTask) {
        const missingFields =
            [];

        if (!cleanText(currentTask.instruction)) {
            missingFields.push(
                "instruction"
            );
        }

        if (!cleanText(currentTask.purpose)) {
            missingFields.push(
                "purpose"
            );
        }

        if (!cleanText(currentTask.expectedResult)) {
            missingFields.push(
                "expected result"
            );
        }

        if (
            !Array.isArray(currentTask.verification) ||
            currentTask.verification.length === 0
        ) {
            missingFields.push(
                "verification"
            );
        }

        if (missingFields.length > 0) {
            systemBlockers.push(
                createBlocker({
                    id:
                        `system-${currentTask.id}-missing-task-metadata`,

                    source:
                        "system",

                    title:
                        "Current task metadata is incomplete.",

                    detail:
                        `Missing: ${missingFields.join(", ")}.`,

                    phaseId:
                        dashboardData.currentPhase.id,

                    phaseName:
                        dashboardData.currentPhase.name,

                    taskId:
                        currentTask.id,

                    taskTitle:
                        currentTask.title
                })
            );
        }
    }

    return systemBlockers;
}


function getPlanBlockers() {
    return dashboardData.blockers
        .map(normalizePlanBlocker)
        .filter(Boolean);
}


function isProvisionedBlockerCleared(
    blocker,
    blockerState
) {
    const clearRecord =
        blockerState.clearedBlockerIds[
            blocker.id
        ];

    return (
        isPlainObject(clearRecord) &&
        clearRecord.signature === blocker.signature
    );
}


function getActiveBlockers() {
    const blockerState =
        getSavedBlockerState();

    const provisionedBlockers =
        [
            ...getPlanBlockers(),
            ...getSystemBlockers()
        ].filter(
            (blocker) =>
                !isProvisionedBlockerCleared(
                    blocker,
                    blockerState
                )
        );

    const manualBlockers =
        blockerState.manualBlockers
            .filter(
                (blocker) =>
                    !blocker.clearedAt
            )
            .map(createBlocker);

    return [
        ...provisionedBlockers,
        ...manualBlockers
    ];
}


function getBlockerSourceLabel(source) {
    const labels = {
        manual:
            "Manual",

        plan:
            "Plan",

        system:
            "System"
    };

    return labels[source] ?? "Blocker";
}


function getBlockerMeta(blocker) {
    const metaParts =
        [
            getBlockerSourceLabel(blocker.source)
        ];

    if (blocker.taskTitle) {
        metaParts.push(
            blocker.taskTitle
        );
    } else if (blocker.phaseName) {
        metaParts.push(
            blocker.phaseName
        );
    }

    return metaParts.join(" - ");
}


function clearBlocker(blocker) {
    const blockerState =
        getSavedBlockerState();

    const clearedAt =
        new Date().toISOString();

    if (blocker.source === "manual") {
        blockerState.manualBlockers =
            blockerState.manualBlockers.map(
                (manualBlocker) =>
                    manualBlocker.id === blocker.id
                        ? {
                            ...manualBlocker,
                            clearedAt
                        }
                        : manualBlocker
            );
    } else {
        blockerState.clearedBlockerIds[
            blocker.id
        ] = {
            clearedAt,
            signature:
                blocker.signature
        };
    }

    saveBlockerState(
        blockerState
    );
}


function addManualBlocker(
    title,
    detail,
    linkedTask
) {
    const blockerTitle =
        cleanText(title);

    if (!blockerTitle) {
        return false;
    }

    const blockerState =
        getSavedBlockerState();

    const manualBlocker =
        normalizeManualBlockerState({
            id:
                createManualBlockerId(),

            title:
                blockerTitle,

            detail:
                cleanText(detail),

            phaseId:
                dashboardData.currentPhase.id,

            phaseName:
                dashboardData.currentPhase.name,

            taskId:
                linkedTask?.id,

            taskTitle:
                linkedTask?.title,

            createdAt:
                new Date().toISOString(),

            clearedAt:
                null
        });

    if (!manualBlocker) {
        return false;
    }

    blockerState.manualBlockers = [
        manualBlocker,
        ...blockerState.manualBlockers
    ];

    saveBlockerState(
        blockerState
    );

    return true;
}


function updateBlockerControls() {
    const blockCurrentTaskButton =
        document.getElementById(
            "block-current-task-button"
        );

    if (!blockCurrentTaskButton) {
        return;
    }

    const currentTask =
        getCurrentTask();

    blockCurrentTaskButton.disabled =
        !currentTask;

    blockCurrentTaskButton.title =
        currentTask
            ? `Block current task: ${cleanText(currentTask.title) || "Untitled task"}`
            : "No current task to block";
}


function renderBlockers() {
    const blockerPanel =
        document.getElementById(
            "blocker-panel"
        );

    const blockerListElement =
        document.getElementById(
            "blocker-list"
        );

    const blockerCountElement =
        document.getElementById(
            "blocker-count"
        );

    const activeBlockers =
        getActiveBlockers();

    blockerListElement.replaceChildren();

    updateBlockerControls();

    if (activeBlockers.length === 0) {
        blockerCountElement.textContent =
            "No active blockers";

        blockerPanel.classList.remove(
            "has-blockers"
        );

        const emptyMessage =
            document.createElement("p");

        emptyMessage.className =
            "empty-message";

        emptyMessage.textContent =
            "No active blockers. Work may proceed.";

        blockerListElement.appendChild(
            emptyMessage
        );

        return;
    }

    blockerCountElement.textContent =
        activeBlockers.length === 1
            ? "1 active blocker"
            : `${activeBlockers.length} active blockers`;

    blockerPanel.classList.add(
        "has-blockers"
    );

    activeBlockers.forEach(
        (blocker) => {
            const blockerItem =
                document.createElement("div");

            const blockerContent =
                document.createElement("div");

            const sourceBadge =
                document.createElement("span");

            const blockerTitle =
                document.createElement("p");

            const blockerMeta =
                document.createElement("p");

            const clearButton =
                document.createElement("button");

            blockerItem.className =
                `blocker-item blocker-source-${blocker.source}`;

            blockerContent.className =
                "blocker-content";

            sourceBadge.className =
                "blocker-source";

            sourceBadge.textContent =
                getBlockerSourceLabel(
                    blocker.source
                );

            blockerTitle.className =
                "blocker-title";

            blockerTitle.textContent =
                blocker.title;

            blockerMeta.className =
                "blocker-meta";

            blockerMeta.textContent =
                getBlockerMeta(blocker);

            clearButton.type =
                "button";

            clearButton.className =
                "blocker-clear-button";

            clearButton.textContent =
                "Clear";

            clearButton.setAttribute(
                "aria-label",
                `Clear blocker: ${blocker.title}`
            );

            clearButton.addEventListener(
                "click",
                () => {
                    clearBlocker(blocker);
                    renderBlockers();
                    updateLastUpdated();
                }
            );

            blockerContent.append(
                sourceBadge,
                blockerTitle,
                blockerMeta
            );

            if (blocker.detail) {
                const blockerDetail =
                    document.createElement("p");

                blockerDetail.className =
                    "blocker-detail";

                blockerDetail.textContent =
                    blocker.detail;

                blockerContent.appendChild(
                    blockerDetail
                );
            }

            blockerItem.append(
                blockerContent,
                clearButton
            );

            blockerListElement.appendChild(
                blockerItem
            );
        }
    );
}


function initializeBlockerInput() {
    const blockerForm =
        document.getElementById(
            "blocker-form"
        );

    const blockerTitleInput =
        document.getElementById(
            "blocker-title-input"
        );

    const blockerDetailInput =
        document.getElementById(
            "blocker-detail-input"
        );

    const blockCurrentTaskButton =
        document.getElementById(
            "block-current-task-button"
        );

    if (
        !blockerForm ||
        !blockerTitleInput ||
        !blockerDetailInput ||
        !blockCurrentTaskButton
    ) {
        return;
    }

    blockerForm.addEventListener(
        "submit",
        (event) => {
            event.preventDefault();

            const addedBlocker =
                addManualBlocker(
                    blockerTitleInput.value,
                    blockerDetailInput.value,
                    null
                );

            if (!addedBlocker) {
                blockerTitleInput.focus();
                return;
            }

            blockerForm.reset();
            renderBlockers();
            updateLastUpdated();
        }
    );

    blockCurrentTaskButton.addEventListener(
        "click",
        () => {
            const currentTask =
                getCurrentTask();

            if (!currentTask) {
                return;
            }

            const fallbackTitle =
                `Blocked: ${cleanText(currentTask.title) || "Current task"}`;

            const addedBlocker =
                addManualBlocker(
                    cleanText(blockerTitleInput.value) || fallbackTitle,
                    blockerDetailInput.value,
                    currentTask
                );

            if (!addedBlocker) {
                return;
            }

            blockerForm.reset();
            renderBlockers();
            updateLastUpdated();
        }
    );
}


/* =========================================================
   Clock and activity time
   ========================================================= */

function updateClock() {
    const now =
        new Date();

    const currentTimeElement =
        document.getElementById(
            "current-time"
        );

    const currentDateElement =
        document.getElementById(
            "current-date"
        );

    currentTimeElement.textContent =
        now.toLocaleTimeString(
            [],
            {
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit"
            }
        );

    currentDateElement.textContent =
        now.toLocaleDateString(
            [],
            {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            }
        );
}


function updateLastUpdated() {
    const lastUpdatedElement =
        document.getElementById(
            "last-updated"
        );

    lastUpdatedElement.textContent =
        `Last updated: ${new Date().toLocaleTimeString()}`;
}

/* =========================================================
   Wallpaper Engine panel scrolling
   ========================================================= */

function enablePanelScrolling() {
    const scrollablePanels =
        document.querySelectorAll(
            ".next-actions-card, .current-task-card, .blocker-panel"
        );

    scrollablePanels.forEach((panel) => {
        panel.addEventListener(
            "wheel",
            (event) => {
                const canScroll =
                    panel.scrollHeight >
                    panel.clientHeight;

                if (!canScroll) {
                    return;
                }

                event.preventDefault();
                event.stopPropagation();

                panel.scrollTop +=
                    event.deltaY;
            },
            {
                passive: false
            }
        );
    });
}

/* =========================================================
   Initialization
   ========================================================= */

function initializeDashboard() {
    renderPhase();
    renderWeeklyTasks();
    renderNextActions();
    updateCurrentTask();
    initializeBlockerInput();
    renderBlockers();
    updateClock();
    updateLastUpdated();

    window.setInterval(
        updateClock,
        1000
    );
}


initializeDashboard();
enablePanelScrolling();
