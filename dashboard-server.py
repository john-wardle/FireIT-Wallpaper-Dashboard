from __future__ import annotations

import argparse
import functools
import http.server
import os
import sys
from datetime import datetime, timezone


class DashboardServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True


class NoCacheRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Serve the FireIT dashboard.")
    parser.add_argument("--root", required=True)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", default=8080, type=int)
    parser.add_argument("--log", required=True)
    return parser.parse_args()


def write_log(message: str) -> None:
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] {message}", flush=True)


def main() -> int:
    args = parse_args()
    root = os.path.abspath(args.root)

    if not os.path.isfile(os.path.join(root, "index.html")):
        raise FileNotFoundError(f"index.html was not found in {root}")

    os.makedirs(os.path.dirname(os.path.abspath(args.log)), exist_ok=True)
    log_file = open(args.log, "a", encoding="utf-8", buffering=1)
    sys.stdout = log_file
    sys.stderr = log_file

    handler = functools.partial(NoCacheRequestHandler, directory=root)
    server = DashboardServer((args.host, args.port), handler)

    write_log(f"Serving {root} at http://{args.host}:{args.port}.")
    server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
