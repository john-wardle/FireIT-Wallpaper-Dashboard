"use strict";

/*
    FireIT Project Command Center
    Project data only

    Update this file when the project phase, weekly priorities,
    implementation actions, or blockers change.
*/

window.dashboardData = {
    currentPhase: {
        number: 1,

        name:
            "Build the Wallpaper Dashboard Foundation",

        outcome:
            "Create a stable, readable, and interactive desktop dashboard that works correctly in both a normal browser and Wallpaper Engine."
    },

    weeklyObjective:
        "Complete and verify the first operational version of the FireIT Wallpaper Dashboard.",

    weeklyTasks: [
        "Finalize the dashboard panel layout and spacing.",

        "Verify task completion and current-task selection behavior.",

        "Load the dashboard into Wallpaper Engine and test desktop interaction."
    ],

    tasks: [
        {
            id:
                "verify-layout",

            title:
                "Verify the restored dashboard layout",

            instruction:
                "Refresh the dashboard in the browser and inspect every panel. Confirm that Current Phase and Current Time share the upper-left panel, This Week occupies the upper-right panel, Next Actions is the primary implementation panel, Current Task Details appears beside it, and Blockers remains a compact panel at the bottom.",

            purpose:
                "Confirm that the cleaned stylesheet and revised HTML structure are working together correctly before adding more functionality.",

            expectedResult:
                "All dashboard panels display in their intended positions without overlapping text, missing borders, excessive empty space, or horizontal scrolling.",

            verification: [
                "Current Phase and Current Time appear in the same upper-left panel.",

                "This Week appears in the upper-right panel.",

                "Next Actions is wider than Current Task Details.",

                "The Blockers panel appears below the implementation workspace.",

                "No content extends beyond the visible desktop width."
            ],

            files: [
                "index.html",
                "styles.css"
            ]
        },

        {
            id:
                "verify-browser-console",

            title:
                "Check the dashboard for JavaScript errors",

            instruction:
                "Open the browser developer tools by pressing F12. Select the Console tab, refresh the page, and review the console for red error messages. Ignore ordinary informational messages, but document and correct any missing-element, syntax, local-storage, or file-loading errors.",

            purpose:
                "Ensure the dashboard logic is operating cleanly before additional functionality is introduced.",

            expectedResult:
                "The browser console shows no red JavaScript errors after the dashboard is refreshed and used.",

            verification: [
                "The dashboard loads without a blank screen.",

                "The clock updates once per second.",

                "Task checkboxes respond when selected.",

                "No red errors appear in the browser console.",

                "Reloading the page does not create new errors."
            ],

            files: [
                "app.js",
                "dashboard-data.js",
                "index.html"
            ]
        },

        {
            id:
                "verify-task-persistence",

            title:
                "Verify that task completion is saved",

            instruction:
                "Select the checkbox beside this implementation action or another Next Actions item. Confirm that the selected item changes to its completed appearance. Refresh the browser and verify that the completed state remains selected. Then clear the checkbox and refresh again to verify that both changes are saved.",

            purpose:
                "Confirm that the prototype preserves task state between dashboard sessions using browser local storage.",

            expectedResult:
                "Checked and unchecked task states remain accurate after the browser page is refreshed or reopened.",

            verification: [
                "Selecting a checkbox marks the task complete.",

                "Completed task text uses the completed visual style.",

                "The task remains complete after a browser refresh.",

                "Clearing the checkbox is also saved.",

                "The next incomplete task becomes the Current Task."
            ],

            files: [
                "app.js"
            ]
        },

        {
            id:
                "load-wallpaper-engine",

            title:
                "Load the cleaned dashboard into Wallpaper Engine",

            instruction:
                "Copy the current dashboard files into the active Wallpaper Engine project folder. Reopen the web wallpaper project, apply it to the intended monitor, and confirm that Wallpaper Engine loads the current HTML, CSS, JavaScript, and dashboard-data files.",

            purpose:
                "Deploy the verified dashboard into its intended desktop operating environment.",

            expectedResult:
                "Wallpaper Engine displays the complete FireIT Project Command Center on the intended monitor.",

            verification: [
                "The dashboard appears in the Wallpaper Engine preview.",

                "The dashboard appears on the intended Windows desktop.",

                "The clock continues to update.",

                "No panels are cropped at the monitor edges.",

                "Text remains readable at the monitor's native resolution."
            ],

            files: [
                "index.html",
                "styles.css",
                "app.js",
                "dashboard-data.js"
            ]
        },

        {
            id:
                "test-wallpaper-interaction",

            title:
                "Test dashboard interaction inside Wallpaper Engine",

            instruction:
                "Return to the Windows desktop and interact with the Next Actions checkboxes. Confirm that Wallpaper Engine accepts mouse input and that selecting a checkbox updates both the completed appearance and the Current Task Details panel.",

            purpose:
                "Confirm that the dashboard functions as an interactive desktop project-management surface inside Wallpaper Engine.",

            expectedResult:
                "The Wallpaper Engine dashboard accepts task input, preserves completed states, and advances Current Task Details to the next unfinished action.",

            verification: [
                "The desktop dashboard remains visible and stable.",

                "Checkboxes accept mouse input.",

                "Completed tasks change appearance.",

                "Current Task Details advances correctly.",

                "Wallpaper Engine remains responsive after interaction."
            ],

            files: [
                "Wallpaper Engine settings",
                "app.js"
            ]
        },

        {
            id:
                "separate-project-data",

            title:
                "Separate project data from dashboard programming",

            instruction:
                "Move the project phase, weekly objective, weekly tasks, implementation actions, and blockers into dashboard-data.js. Update index.html to load dashboard-data.js before app.js. Remove the duplicate project-data object from app.js so app.js contains only rendering, storage, interaction, and clock logic.",

            purpose:
                "Make routine dashboard updates possible without editing the application logic.",

            expectedResult:
                "Project information is maintained in dashboard-data.js while app.js remains focused on dashboard behavior.",

            verification: [
                "dashboard-data.js contains the project information.",

                "index.html loads dashboard-data.js before app.js.",

                "app.js no longer contains a duplicate dashboardData object.",

                "The browser dashboard still loads normally.",

                "Wallpaper Engine still displays and updates the dashboard."
            ],

            files: [
                "dashboard-data.js",
                "index.html",
                "app.js"
            ]
        }
    ],

    blockers: []
};