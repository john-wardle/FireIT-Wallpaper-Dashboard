"use strict";

/* =========================================================
   Dashboard data
   ========================================================= */

const storageKey =
    "fireit-dashboard-task-state";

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
    const savedState =
        getSavedTaskState();

    const currentTask =
        dashboardData.tasks.find(
            (task) =>
                savedState[task.id] !== true
        );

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
        currentTask.title;

    purposeElement.textContent =
        currentTask.purpose;

    resultElement.textContent =
        currentTask.expectedResult;

    currentTask.verification.forEach(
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

    currentTask.files.forEach((file) => {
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

    blockerListElement.replaceChildren();

    if (dashboardData.blockers.length === 0) {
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
        `${dashboardData.blockers.length} active blocker(s)`;

    blockerPanel.classList.add(
        "has-blockers"
    );

    dashboardData.blockers.forEach(
        (blocker) => {
            const blockerItem =
                document.createElement("div");

            blockerItem.className =
                "blocker-item";

            if (typeof blocker === "string") {
                blockerItem.textContent =
                    blocker;
            } else {
                blockerItem.textContent =
                    blocker.title ??
                    "Unnamed blocker";
            }

            blockerListElement.appendChild(
                blockerItem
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

/* =========================================================
   Wallpaper Engine panel scrolling
   ========================================================= */

function enablePanelScrolling() {
    const scrollablePanels =
        document.querySelectorAll(
            ".next-actions-card, .current-task-card"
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