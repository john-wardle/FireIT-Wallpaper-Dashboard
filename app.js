"use strict";

/* =========================================================
   Dashboard data
   ========================================================= */

const storageKey =
    "fireit-dashboard-task-state";

const blockerStorageKey =
    "fireit-dashboard-blocker-state";

const dataRefreshIntervalMs =
    60 * 1000;

const fullReloadFallbackIntervalMs =
    5 * 60 * 1000;

let projectPlan =
    window.projectPlan;

let selectedPhaseId =
    "";

let dashboardDataSignature =
    "";

let hasSuccessfulDataRefresh =
    false;

let dataRefreshFailureCount =
    0;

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


function getOrderedPhases(phases) {
    return [...phases].sort(
        (firstPhase, secondPhase) =>
            firstPhase.number -
            secondPhase.number
    );
}


function selectActivePhase(
    phases,
    savedState
) {
    const orderedPhases =
        getOrderedPhases(phases);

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


function getPhaseProgress(
    orderedPhases,
    savedState
) {
    return orderedPhases.map((phase) => {
        const phaseTasks =
            getPhaseTasks(phase);

        const completedCount =
            phaseTasks.filter(
                (task) =>
                    savedState[task.id] === true
            ).length;

        return {
            id:
                phase.id,

            number:
                phase.number,

            name:
                phase.name,

            taskCount:
                phaseTasks.length,

            completedCount,

            isComplete:
                phaseTasks.length > 0 &&
                completedCount === phaseTasks.length
        };
    });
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

    const orderedPhases =
        getOrderedPhases(
            plan.phases
        );

    const activePhase =
        selectActivePhase(
            orderedPhases,
            savedState
        );

    const selectedPhase =
        orderedPhases.find(
            (phase) =>
                phase.id === selectedPhaseId
        );

    if (
        selectedPhaseId &&
        !selectedPhase
    ) {
        selectedPhaseId =
            "";
    }

    const displayedPhase =
        selectedPhase ??
        activePhase;

    const phaseTasks =
        getPhaseTasks(displayedPhase);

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
        activePhase: {
            id:
                activePhase.id,

            number:
                activePhase.number,

            name:
                activePhase.name,

            outcome:
                activePhase.goal
        },

        currentPhase: {
            id:
                displayedPhase.id,

            number:
                displayedPhase.number,

            name:
                displayedPhase.name,

            outcome:
                displayedPhase.goal
        },

        phaseProgress:
            getPhaseProgress(
                orderedPhases,
                savedState
            ),

        weeklyObjective:
            incompleteTasks.length > 0
                ? `Advance Phase ${displayedPhase.number} by completing and verifying the next priority work items.`
                : `Verify that Phase ${displayedPhase.number} is complete and prepare the next project milestone.`,

        weeklyTasks,

        tasks:
            phaseTasks,

        blockers:
            Array.isArray(plan.blockers)
                ? plan.blockers
                : []
    };
}


let dashboardData =
    buildDashboardDataFromPlan(
        projectPlan
    );

dashboardDataSignature =
    createPlanSignature(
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


function createPlanSignature(plan) {
    try {
        return JSON.stringify(plan);
    } catch (error) {
        console.error(
            "Could not create project plan signature:",
            error
        );

        return "";
    }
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

function selectDisplayedPhase(phaseId) {
    selectedPhaseId =
        cleanText(phaseId);

    refreshDashboardData();
    renderDashboardContent();
    updateLastUpdated();
}


function renderPhaseTabs(phaseTabsElement) {
    if (
        !phaseTabsElement ||
        !Array.isArray(dashboardData.phaseProgress)
    ) {
        return;
    }

    phaseTabsElement.replaceChildren();

    dashboardData.phaseProgress.forEach((phase) => {
        const phaseButton =
            document.createElement("button");

        const isSelected =
            phase.id === dashboardData.currentPhase.id;

        const isActivePhase =
            phase.id === dashboardData.activePhase.id;

        phaseButton.type =
            "button";

        phaseButton.className =
            "phase-tab";

        phaseButton.classList.toggle(
            "selected",
            isSelected
        );

        phaseButton.classList.toggle(
            "active-phase",
            isActivePhase
        );

        phaseButton.classList.toggle(
            "complete",
            phase.isComplete
        );

        phaseButton.textContent =
            phase.number;

        phaseButton.title =
            `Phase ${phase.number}: ${phase.name} (${phase.completedCount}/${phase.taskCount} complete)`;

        phaseButton.setAttribute(
            "role",
            "tab"
        );

        phaseButton.setAttribute(
            "aria-selected",
            isSelected ? "true" : "false"
        );

        phaseButton.setAttribute(
            "aria-label",
            `View Phase ${phase.number}: ${phase.name}. ${phase.completedCount} of ${phase.taskCount} tasks complete.`
        );

        if (isSelected) {
            phaseButton.setAttribute(
                "aria-current",
                "step"
            );
        }

        phaseButton.addEventListener(
            "click",
            () => {
                selectDisplayedPhase(
                    phase.id
                );
            }
        );

        phaseTabsElement.appendChild(
            phaseButton
        );
    });
}


function renderPhase() {
    const phaseNumberElement =
        document.getElementById("current-phase");

    const phaseNameElement =
        document.getElementById("current-phase-name");

    const phaseOutcomeElement =
        document.getElementById("phase-outcome");

    const phaseTabsElement =
        document.getElementById("phase-tabs");

    phaseNumberElement.textContent =
        `Phase ${dashboardData.currentPhase.number}`;

    phaseNameElement.textContent =
        dashboardData.currentPhase.name;

    phaseOutcomeElement.textContent =
        dashboardData.currentPhase.outcome;

    renderPhaseTabs(
        phaseTabsElement
    );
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

                refreshDashboardData();
                renderDashboardContent({
                    preserveNextActionsScroll:
                        true
                });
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


function isBlockerResolvedByCompletedTask(
    blocker,
    savedTaskState
) {
    return (
        cleanText(blocker.taskId) &&
        savedTaskState[blocker.taskId] === true
    );
}


function syncCompletedTaskBlockers() {
    const savedTaskState =
        getSavedTaskState();

    const blockerState =
        getSavedBlockerState();

    let updatedBlockers =
        false;

    const clearedAt =
        new Date().toISOString();

    blockerState.manualBlockers =
        blockerState.manualBlockers.map(
            (manualBlocker) => {
                if (
                    manualBlocker.clearedAt ||
                    !isBlockerResolvedByCompletedTask(
                        manualBlocker,
                        savedTaskState
                    )
                ) {
                    return manualBlocker;
                }

                updatedBlockers =
                    true;

                return {
                    ...manualBlocker,
                    clearedAt
                };
            }
        );

    if (updatedBlockers) {
        saveBlockerState(
            blockerState
        );
    }

    return {
        blockerState,
        savedTaskState
    };
}


function getActiveBlockers() {
    const {
        blockerState,
        savedTaskState
    } =
        syncCompletedTaskBlockers();

    const provisionedBlockers =
        [
            ...getPlanBlockers(),
            ...getSystemBlockers()
        ].filter(
            (blocker) =>
                !isBlockerResolvedByCompletedTask(
                    blocker,
                    savedTaskState
                ) &&
                !isProvisionedBlockerCleared(
                    blocker,
                    blockerState
                )
        );

    const manualBlockers =
        blockerState.manualBlockers
            .filter(
                (blocker) =>
                    !blocker.clearedAt &&
                    !isBlockerResolvedByCompletedTask(
                        blocker,
                        savedTaskState
                    )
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


let activeBlockerInput =
    null;


function setActiveBlockerInput(inputElement) {
    activeBlockerInput =
        inputElement;
}


function getActiveBlockerInput(
    blockerTitleInput,
    blockerDetailInput
) {
    if (
        activeBlockerInput === blockerTitleInput ||
        activeBlockerInput === blockerDetailInput
    ) {
        return activeBlockerInput;
    }

    return blockerTitleInput;
}


function insertTextIntoInput(
    inputElement,
    text
) {
    const currentValue =
        inputElement.value;

    const selectionStart =
        typeof inputElement.selectionStart === "number"
            ? inputElement.selectionStart
            : currentValue.length;

    const selectionEnd =
        typeof inputElement.selectionEnd === "number"
            ? inputElement.selectionEnd
            : selectionStart;

    const nextValue =
        `${currentValue.slice(0, selectionStart)}${text}${currentValue.slice(selectionEnd)}`;

    inputElement.value =
        nextValue.slice(
            0,
            inputElement.maxLength > 0
                ? inputElement.maxLength
                : nextValue.length
        );

    const nextCaretPosition =
        Math.min(
            selectionStart + text.length,
            inputElement.value.length
        );

    inputElement.focus();
    inputElement.setSelectionRange(
        nextCaretPosition,
        nextCaretPosition
    );
}


function backspaceInput(inputElement) {
    const currentValue =
        inputElement.value;

    const selectionStart =
        typeof inputElement.selectionStart === "number"
            ? inputElement.selectionStart
            : currentValue.length;

    const selectionEnd =
        typeof inputElement.selectionEnd === "number"
            ? inputElement.selectionEnd
            : selectionStart;

    if (
        selectionStart === 0 &&
        selectionEnd === 0
    ) {
        inputElement.focus();
        return;
    }

    const deleteStart =
        selectionStart === selectionEnd
            ? Math.max(0, selectionStart - 1)
            : selectionStart;

    inputElement.value =
        `${currentValue.slice(0, deleteStart)}${currentValue.slice(selectionEnd)}`;

    inputElement.focus();
    inputElement.setSelectionRange(
        deleteStart,
        deleteStart
    );
}


function createKeyboardButton(
    label,
    value,
    className = ""
) {
    const keyButton =
        document.createElement("button");

    keyButton.type =
        "button";

    keyButton.className =
        `blocker-key ${className}`.trim();

    keyButton.textContent =
        label;

    keyButton.dataset.value =
        value;

    return keyButton;
}


function initializeBlockerKeyboard(
    blockerTitleInput,
    blockerDetailInput
) {
    const keyboardToggle =
        document.getElementById(
            "blocker-keyboard-toggle"
        );

    const keyboardElement =
        document.getElementById(
            "blocker-keyboard"
        );

    if (
        !keyboardToggle ||
        !keyboardElement
    ) {
        return;
    }

    const keyboardKeys =
        [
            ..."ABCDEFGHIJ",
            ..."KLMNOPQRST",
            ..."UVWXYZ",
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8",
            "9",
            "0",
            "-",
            "/",
            ".",
            ":",
            "Space",
            "Back",
            "Clear"
        ];

    keyboardElement.replaceChildren();

    keyboardKeys.forEach((key) => {
        const isSpace =
            key === "Space";

        const isBack =
            key === "Back";

        const isClear =
            key === "Clear";

        const keyButton =
            createKeyboardButton(
                key,
                isSpace
                    ? " "
                    : key.toLowerCase(),
                isSpace || isClear
                    ? "blocker-key-extra-wide"
                    : isBack
                        ? "blocker-key-wide"
                        : ""
            );

        keyButton.addEventListener(
            "click",
            () => {
                const inputElement =
                    getActiveBlockerInput(
                        blockerTitleInput,
                        blockerDetailInput
                    );

                if (isBack) {
                    backspaceInput(
                        inputElement
                    );

                    return;
                }

                if (isClear) {
                    inputElement.value =
                        "";

                    inputElement.focus();
                    return;
                }

                insertTextIntoInput(
                    inputElement,
                    keyButton.dataset.value
                );
            }
        );

        keyboardElement.appendChild(
            keyButton
        );
    });

    keyboardToggle.addEventListener(
        "click",
        () => {
            const isExpanded =
                keyboardToggle.getAttribute(
                    "aria-expanded"
                ) === "true";

            keyboardToggle.setAttribute(
                "aria-expanded",
                isExpanded ? "false" : "true"
            );

            keyboardElement.hidden =
                isExpanded;

            getActiveBlockerInput(
                blockerTitleInput,
                blockerDetailInput
            ).focus();
        }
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
                "Complete";

            clearButton.setAttribute(
                "aria-label",
                `Complete blocker: ${blocker.title}`
            );

            const completeBlocker =
                () => {
                    clearBlocker(blocker);
                    renderBlockers();
                    updateLastUpdated();
                };

            blockerItem.tabIndex =
                0;

            blockerItem.setAttribute(
                "role",
                "button"
            );

            blockerItem.setAttribute(
                "aria-label",
                `Complete blocker: ${blocker.title}`
            );

            blockerItem.addEventListener(
                "click",
                completeBlocker
            );

            blockerItem.addEventListener(
                "keydown",
                (event) => {
                    if (
                        event.key !== "Enter" &&
                        event.key !== " "
                    ) {
                        return;
                    }

                    event.preventDefault();
                    completeBlocker();
                }
            );

            clearButton.addEventListener(
                "click",
                (event) => {
                    event.stopPropagation();
                    completeBlocker();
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
    const blockerDialog =
        document.getElementById(
            "blocker-dialog"
        );

    const blockerDialogTitle =
        document.getElementById(
            "blocker-dialog-title"
        );

    const blockerForm =
        document.getElementById(
            "blocker-form"
        );

    const openBlockerDialogButton =
        document.getElementById(
            "open-blocker-dialog-button"
        );

    const closeBlockerDialogButton =
        document.getElementById(
            "close-blocker-dialog-button"
        );

    const cancelBlockerDialogButton =
        document.getElementById(
            "cancel-blocker-dialog-button"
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
        !blockerDialog ||
        !blockerForm ||
        !openBlockerDialogButton ||
        !closeBlockerDialogButton ||
        !cancelBlockerDialogButton ||
        !blockerTitleInput ||
        !blockerDetailInput ||
        !blockCurrentTaskButton
    ) {
        return;
    }

    let linkedBlockerTask =
        null;

    const resetBlockerDialog =
        () => {
            const keyboardToggle =
                document.getElementById(
                    "blocker-keyboard-toggle"
                );

            const keyboardElement =
                document.getElementById(
                    "blocker-keyboard"
                );

            linkedBlockerTask =
                null;

            blockerForm.reset();

            if (
                keyboardToggle &&
                keyboardElement
            ) {
                keyboardToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

                keyboardElement.hidden =
                    true;
            }
        };

    const closeBlockerDialog =
        () => {
            if (
                typeof blockerDialog.close === "function" &&
                blockerDialog.open
            ) {
                blockerDialog.close();
                return;
            }

            blockerDialog.removeAttribute(
                "open"
            );

            blockerDialog.hidden =
                true;

            resetBlockerDialog();
        };

    const openBlockerDialog =
        (linkedTask = null) => {
            const fallbackTitle =
                linkedTask
                    ? `Blocked: ${cleanText(linkedTask.title) || "Current task"}`
                    : "";

            resetBlockerDialog();

            linkedBlockerTask =
                linkedTask;

            blockerTitleInput.value =
                fallbackTitle;

            if (blockerDialogTitle) {
                blockerDialogTitle.textContent =
                    linkedTask
                        ? "Block current task"
                        : "Add blocker";
            }

            if (typeof blockerDialog.showModal === "function") {
                if (!blockerDialog.open) {
                    blockerDialog.showModal();
                }
            } else {
                blockerDialog.hidden =
                    false;

                blockerDialog.setAttribute(
                    "open",
                    ""
                );
            }

            window.requestAnimationFrame(
                () => {
                    setActiveBlockerInput(
                        blockerTitleInput
                    );

                    blockerTitleInput.focus();

                    if (fallbackTitle) {
                        blockerTitleInput.select();
                    }
                }
            );
        };

    [
        blockerTitleInput,
        blockerDetailInput
    ].forEach((inputElement) => {
        inputElement.addEventListener(
            "focus",
            () => {
                setActiveBlockerInput(
                    inputElement
                );
            }
        );

        inputElement.addEventListener(
            "pointerdown",
            () => {
                setActiveBlockerInput(
                    inputElement
                );
            }
        );
    });

    setActiveBlockerInput(
        blockerTitleInput
    );

    initializeBlockerKeyboard(
        blockerTitleInput,
        blockerDetailInput
    );

    openBlockerDialogButton.addEventListener(
        "click",
        () => {
            openBlockerDialog();
        }
    );

    closeBlockerDialogButton.addEventListener(
        "click",
        closeBlockerDialog
    );

    cancelBlockerDialogButton.addEventListener(
        "click",
        closeBlockerDialog
    );

    blockerDialog.addEventListener(
        "click",
        (event) => {
            if (event.target === blockerDialog) {
                closeBlockerDialog();
            }
        }
    );

    blockerDialog.addEventListener(
        "close",
        resetBlockerDialog
    );

    blockerForm.addEventListener(
        "submit",
        (event) => {
            event.preventDefault();

            const fallbackTitle =
                linkedBlockerTask
                    ? `Blocked: ${cleanText(linkedBlockerTask.title) || "Current task"}`
                    : "";

            const addedBlocker =
                addManualBlocker(
                    cleanText(blockerTitleInput.value) ||
                    fallbackTitle,
                    blockerDetailInput.value,
                    linkedBlockerTask
                );

            if (!addedBlocker) {
                blockerTitleInput.focus();
                return;
            }

            closeBlockerDialog();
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

            openBlockerDialog(
                currentTask
            );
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


function refreshDashboardData() {
    dashboardData =
        buildDashboardDataFromPlan(
            projectPlan
        );

    dashboardDataSignature =
        createPlanSignature(
            projectPlan
        );
}


function renderDashboardContent(options = {}) {
    const nextActionsCard =
        document.querySelector(
            ".next-actions-card"
        );

    const nextActionsScrollTop =
        options.preserveNextActionsScroll &&
        nextActionsCard
            ? nextActionsCard.scrollTop
            : 0;

    renderPhase();
    renderWeeklyTasks();
    renderNextActions();
    updateCurrentTask();
    renderBlockers();

    if (
        options.preserveNextActionsScroll &&
        nextActionsCard
    ) {
        nextActionsCard.scrollTop =
            nextActionsScrollTop;
    }
}


function parseProjectPlanScript(scriptText) {
    const assignmentText =
        "window.projectPlan =";

    const assignmentIndex =
        scriptText.indexOf(
            assignmentText
        );

    if (assignmentIndex < 0) {
        throw new Error(
            "dashboard-data.js does not assign window.projectPlan."
        );
    }

    const planJsonText =
        scriptText
            .slice(
                assignmentIndex +
                assignmentText.length
            )
            .trim()
            .replace(/;\s*$/, "");

    const parsedPlan =
        JSON.parse(
            planJsonText
        );

    if (
        !isPlainObject(parsedPlan) ||
        !Array.isArray(parsedPlan.phases)
    ) {
        throw new Error(
            "dashboard-data.js did not contain a valid project plan."
        );
    }

    return parsedPlan;
}


async function refreshProjectPlanFromDisk() {
    if (!window.fetch) {
        dataRefreshFailureCount +=
            1;

        return;
    }

    try {
        const response =
            await fetch(
                `dashboard-data.js?refresh=${Date.now()}`,
                {
                    cache:
                        "no-store"
                }
            );

        if (!response.ok) {
            throw new Error(
                `Could not refresh dashboard data: ${response.status}`
            );
        }

        const refreshedPlan =
            parseProjectPlanScript(
                await response.text()
            );

        const refreshedSignature =
            createPlanSignature(
                refreshedPlan
            );

        hasSuccessfulDataRefresh =
            true;

        dataRefreshFailureCount =
            0;

        if (
            refreshedSignature ===
            dashboardDataSignature
        ) {
            return;
        }

        projectPlan =
            refreshedPlan;

        window.projectPlan =
            refreshedPlan;

        refreshDashboardData();
        renderDashboardContent({
            preserveNextActionsScroll:
                true
        });
        updateLastUpdated();
    } catch (error) {
        dataRefreshFailureCount +=
            1;

        console.warn(
            "Soft dashboard data refresh failed:",
            error
        );
    }
}


function startDashboardSelfUpdate() {
    window.setInterval(
        refreshProjectPlanFromDisk,
        dataRefreshIntervalMs
    );

    window.setInterval(
        () => {
            if (
                hasSuccessfulDataRefresh ||
                dataRefreshFailureCount === 0
            ) {
                return;
            }

            window.location.reload();
        },
        fullReloadFallbackIntervalMs
    );
}

/* =========================================================
   Wallpaper Engine panel scrolling
   ========================================================= */

function enablePanelScrolling() {
    const scrollablePanelSelector =
        ".next-actions-card, .current-task-card, .blocker-panel, .summary-grid-two-column, .implementation-grid";

    document.addEventListener(
        "wheel",
        (event) => {
            if (!(event.target instanceof Element)) {
                return;
            }

            const panel =
                event.target.closest(
                    scrollablePanelSelector
                );

            if (!panel) {
                return;
            }

            const canScroll =
                panel.scrollHeight >
                panel.clientHeight;

            if (!canScroll) {
                return;
            }

            const previousScrollTop =
                panel.scrollTop;

            panel.scrollTop +=
                event.deltaY;

            if (
                panel.scrollTop ===
                previousScrollTop
            ) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
        },
        {
            passive:
                false,

            capture:
                true
        }
    );

    document.querySelectorAll(
        scrollablePanelSelector
    ).forEach((panel) => {
        panel.addEventListener(
            "wheel",
            (event) => {
                event.stopPropagation();
            },
            {
                passive:
                    true
            }
        );
    });
}

/* =========================================================
   Initialization
   ========================================================= */

function initializeDashboard() {
    renderDashboardContent();
    initializeBlockerInput();
    updateClock();
    updateLastUpdated();
    startDashboardSelfUpdate();

    window.setInterval(
        updateClock,
        1000
    );
}


initializeDashboard();
enablePanelScrolling();
