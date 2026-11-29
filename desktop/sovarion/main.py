"""Desktop application entry point."""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

from sovarion.core.simulation import GameSession


def default_save_path() -> Path:
    if sys.platform == "win32":
        root = Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData" / "Local"))
    else:
        root = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share"))
    return root / "SOVARION" / "campaign.json"


def main() -> None:
    parser = argparse.ArgumentParser(description="SOVARION World Hegemony")
    parser.add_argument("--save", type=Path, default=default_save_path())
    parser.add_argument("--headless-days", type=int, default=0,
                        help="Advance a campaign without opening the 3D window (for smoke tests).")
    args = parser.parse_args()

    session = GameSession.new_campaign()
    if args.save.exists():
        try:
            session = GameSession.load(args.save)
        except (OSError, ValueError, KeyError) as exc:
            print(f"Save could not be loaded; starting a new campaign: {exc}")

    if args.headless_days:
        for _ in range(max(0, args.headless_days)):
            session.advance_day()
        session.save(args.save)
        print(f"Campaign advanced to day {session.day}; saved to {args.save}")
        return

    from sovarion.ui.desktop_app import SOVARIONApp
    SOVARIONApp(session, args.save).run()


if __name__ == "__main__":
    main()
