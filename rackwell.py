"""One command to run Rackwell from the source. uv installs the right Node.js version by itself.

    uv run rackwell.py          the demo, with invented data
    uv run rackwell.py start    the real program, with the data in data/rackwell.db
    uv run rackwell.py test     every check: code, rules, build
"""
import hashlib
import os
import sys
from pathlib import Path

from nodejs_wheel import node, npm

ROOT = Path(__file__).resolve().parent


def run(tool, *args):
    code = tool(list(args))
    if code:
        sys.exit(code)


def install():
    """Installs the libraries, only when the list of versions changed since the last time."""
    wanted = hashlib.sha256((ROOT / "package-lock.json").read_bytes()).hexdigest()
    stamp = ROOT / "node_modules" / ".rackwell"
    if not stamp.exists() or stamp.read_text() != wanted:
        print("Installation des bibliothèques...", flush=True)
        run(npm, "ci", "--no-audit", "--no-fund")
        stamp.write_text(wanted)


def main():
    command = sys.argv[1] if len(sys.argv) == 2 else "demo" if len(sys.argv) == 1 else ""
    if command not in ("demo", "start", "test"):
        sys.exit(__doc__)
    os.chdir(ROOT)
    install()
    if command == "test":
        for script in ("lint", "typecheck", "test"):
            run(npm, "run", script)
    run(node, "node_modules/vite/bin/vite.js", "build", "web", "--logLevel", "warn")
    if command != "test":
        run(node, f"server/{'demo' if command == 'demo' else 'index'}.ts")


if __name__ == "__main__":
    # Windows consoles do not always accept accents.
    sys.stdout.reconfigure(errors="replace")
    try:
        main()
    except KeyboardInterrupt:
        pass
