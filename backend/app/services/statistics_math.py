"""Pure UTC calendar streak calculation."""

from datetime import date, timedelta


def streaks(days: set[date], today: date) -> tuple[int, int]:
    days = {day for day in days if day <= today}
    best = run = 0
    previous = None
    for day in sorted(days):
        run = (
            run + 1
            if previous is not None and day == previous + timedelta(days=1)
            else 1
        )
        best = max(best, run)
        previous = day
    cursor = today if today in days else today - timedelta(days=1)
    current = 0
    while cursor in days:
        current += 1
        cursor -= timedelta(days=1)
    return current, best
