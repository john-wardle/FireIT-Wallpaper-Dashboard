# Windows Startup

The dashboard is a static browser app served by a small local Python server.
The default address is:

```text
http://localhost:8080
```

## Files

- `dashboard-server.py` serves the dashboard files over HTTP.
- `start-dashboard-server.ps1` starts the server if it is not already running.
- `install-dashboard-startup-task.ps1` registers the Windows Scheduled Task.
- `remove-dashboard-startup-task.ps1` removes the Windows Scheduled Task.
- `build-dashboard-data.ps1` regenerates `dashboard-data.js` from the FireITManager project plan.

## Start Manually

From the dashboard project directory:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start-dashboard-server.ps1
```

Then open:

```text
http://localhost:8080
```

## Install Startup Task

Run this once from the dashboard project directory:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install-dashboard-startup-task.ps1 -StartNow
```

This creates a Scheduled Task named:

```text
FireIT Wallpaper Dashboard Server
```

The task starts the dashboard server at Windows logon. After that, the browser bookmark works after each login as long as the task starts successfully.

## Remove Startup Task

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\remove-dashboard-startup-task.ps1
```

## Update Dashboard Data

When `C:\Users\Johnw\Projects\FireITManager\PROJECT_DASHBOARD.json` changes, regenerate the browser data:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build-dashboard-data.ps1
```

Refresh the browser tab after regenerating. Use `Ctrl+F5` if the old state is still cached.

## Logs

The server writes logs here:

```text
%LOCALAPPDATA%\FireIT-Wallpaper-Dashboard\server.log
```

## Troubleshooting

Check whether the dashboard is responding:

```powershell
Invoke-WebRequest -Uri http://127.0.0.1:8080/ -UseBasicParsing
```

Check what owns port `8080`:

```powershell
Get-NetTCPConnection -LocalPort 8080 | Select-Object LocalAddress, LocalPort, State, OwningProcess
```

If Python is moved or replaced, update `$PythonExe` in `start-dashboard-server.ps1`.
