"""Tests that name a calendar date must pin the clock.

A test that hard-codes a date while the code under test reads today's date
passes on the day it was written and fails later (or earlier). Pin the clock
with the ``frozen_clock`` fixture in any test file that names a date, or mark a
line that is genuinely date-independent with ``# fixed-date: ok``.
"""

import re
from pathlib import Path

TESTS = Path(__file__).resolve().parents[1]
# 2030-01-15, "2030/01/15", date(2030, 1, 15), datetime(2030, 1, 15, ...)
DATE = re.compile(
    r"\b(19|20)\d\d[-/](0[1-9]|1[0-2])[-/](0[1-9]|[12]\d|3[01])\b"
    r"|\bdate(time)?\(\s*(19|20)\d\d\s*,"
)
PINNED = ("frozen_clock", "time_machine")


def test_files_that_name_a_date_pin_the_clock() -> None:
    offenders = []
    for path in sorted(TESTS.rglob("*.py")):
        if path.name == "conftest.py" and path.parent == TESTS:
            continue  # defines FIXED_NOW
        text = path.read_text()
        if any(name in text for name in PINNED):
            continue
        for number, line in enumerate(text.splitlines(), 1):
            if DATE.search(line) and "fixed-date: ok" not in line:
                offenders.append(f"{path.relative_to(TESTS)}:{number}: {line.strip()}")
    assert not offenders, (
        "These tests name a date without pinning the clock (use the frozen_clock "
        "fixture, or mark a date-independent line `# fixed-date: ok`):\n"
        + "\n".join(offenders)
    )
