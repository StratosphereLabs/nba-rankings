"""Fill missing Saturdays in the bundled current season from cumulative NBA stats."""
import argparse
from datetime import date, timedelta
import json

from scripts.refresh import DATA, build, eastern_day, ranked_pairs


def weekly_rankings(tables, year, day):
    if day == date(2026, 10, 24):
        # Boston's player totals match the full team totals in games 0022600001
        # and 0022600008. The hustle feed omitted González with zero in both.
        tables["hustle"].setdefault(1642864, {"CONTESTED_SHOTS": 0, "DEFLECTIONS": 0})
    return ranked_pairs(build(tables, year))


def fill(snapshot, opening, fetch):
    year = snapshot["year"]
    if opening.year != year - 1:
        raise ValueError("Opening date must match the bundled season")
    history = snapshot.setdefault("history", {})
    day = opening + timedelta(days=(5 - opening.weekday()) % 7)
    while day < eastern_day(snapshot):
        if day.isoformat() not in history:
            rows = weekly_rankings(fetch(year, through=day), year, day)
            history[day.isoformat()] = rows
            print(day, len(rows), "ranked", flush=True)
        day += timedelta(days=7)
    snapshot["history"] = dict(sorted(history.items()))


if __name__ == "__main__":
    from scripts.feeds import fetch

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("opening", type=date.fromisoformat, help="First game date (YYYY-MM-DD)")
    path = DATA / "current.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    fill(data, parser.parse_args().opening, fetch)
    path.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n",
                    encoding="utf-8")
