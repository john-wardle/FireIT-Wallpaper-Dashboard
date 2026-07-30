# FireIT Wallpaper Dashboard

Local browser dashboard for tracking the FireIT Manager project state.

## Open The Dashboard

The dashboard is served locally at:

```text
http://localhost:8080
```

Bookmark that URL after the local server is running.

## Start Manually

From this project directory:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start-dashboard-server.ps1
```

## Start Automatically At Login

Install the Windows Scheduled Task:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install-dashboard-startup-task.ps1 -StartNow
```

The task is named:

```text
FireIT Wallpaper Dashboard Server
```

Remove it with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\remove-dashboard-startup-task.ps1
```

## Update Project State

The browser data is generated from:

```text
C:\Users\Johnw\Projects\FireITManager\PROJECT_DASHBOARD.json
```

After that file changes, rebuild the served dashboard data:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build-dashboard-data.ps1
```

Refresh the browser tab after rebuilding. Use `Ctrl+F5` if cached data still appears.

## Documentation

Startup setup, logs, and troubleshooting are documented in:

```text
docs\WINDOWS_STARTUP.md
```
