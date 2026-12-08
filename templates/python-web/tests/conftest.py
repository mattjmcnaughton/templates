"""Shared pytest fixtures and configuration."""

from collections.abc import Iterator
from datetime import UTC, datetime

import pytest
import time_machine

# A fixed instant for tests whose result depends on today's date. Tests that
# compute dates from the real clock pass or fail depending on the day they run.
FIXED_NOW = datetime(2030, 1, 15, 12, 0, tzinfo=UTC)


@pytest.fixture
def frozen_clock() -> Iterator[time_machine.Traveller]:
    """Pin ``datetime.now()``, ``date.today()`` and ``time.time()`` to FIXED_NOW.

    Move it with ``frozen_clock.move_to(...)`` or ``frozen_clock.shift(...)``.
    """
    with time_machine.travel(FIXED_NOW, tick=False) as traveller:
        yield traveller


def pytest_sessionfinish(session: pytest.Session, exitstatus: int) -> None:
    """Treat an empty suite as a pass rather than a failure.

    pytest exits with code 5 (NO_TESTS_COLLECTED) when a suite matches no
    tests. The integration, e2e and external suites legitimately start out
    empty, and a bare exit 5 turns a freshly scaffolded project's CI red on its
    first commit.
    """
    if exitstatus == pytest.ExitCode.NO_TESTS_COLLECTED:
        session.exitstatus = pytest.ExitCode.OK
