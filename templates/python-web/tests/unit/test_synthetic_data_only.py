"""Only synthetic data and no credentials may be committed.

The repository may be public. Everything tracked (source, tests, fixtures,
docs, screenshots, commit messages) must be invented for the purpose: never
real people's data, exports or database dumps, and never credentials. This test
catches the common slips; it cannot tell a real name or amount from an invented
one, so the rule in CLAUDE.md still applies. CI also runs gitleaks over history.
"""

import re
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]

# Exports, dumps, databases and recordings carry real data, whatever their names.
FORBIDDEN_SUFFIXES = {
    ".csv",
    ".dump",
    ".har",
    ".ofx",
    ".qfx",
    ".sql",
    ".sqlite",
    ".sqlite3",
    ".db",
    ".mp4",
    ".mov",
    ".webm",
    ".pem",
    ".p12",
    ".key",
}
# Files that legitimately name the author.
AUTHOR_FILES = {"pyproject.toml", "package.json", "LICENSE", ".copier-answers.yml"}
EXAMPLE_DOMAINS = ("example.com", "example.org", "example.net", "example.test")
EMAIL = re.compile(r"\b[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}\b")
CREDENTIALS = re.compile(
    "|".join(
        [
            "-----BEGIN [A-Z ]*PRIVATE " + "KEY-----",
            r"\bAKIA[0-9A-Z]{16}\b",
            r"\bgh[pousr]_[A-Za-z0-9]{36,}\b",
            r"\bsk-[A-Za-z0-9_-]{32,}\b",
            r"\bxox[abprs]-[A-Za-z0-9-]{10,}\b",
        ]
    )
)


def tracked_files() -> list[Path]:
    try:
        out = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        pytest.skip("not a git checkout")
    return [ROOT / line for line in out.splitlines() if (ROOT / line).is_file()]


def test_no_exports_dumps_or_recordings_are_committed() -> None:
    found = [
        str(p.relative_to(ROOT))
        for p in tracked_files()
        if p.suffix.lower() in FORBIDDEN_SUFFIXES
    ]
    assert not found, f"Remove real-data or key files from Git: {found}"


def test_no_credentials_or_real_emails_are_committed() -> None:
    this = Path(__file__).resolve()
    found = []
    for path in tracked_files():
        if path.resolve() == this:
            continue
        try:
            text = path.read_text()
        except (UnicodeDecodeError, OSError):
            continue
        rel = str(path.relative_to(ROOT))
        for number, line in enumerate(text.splitlines(), 1):
            if CREDENTIALS.search(line):
                found.append(f"{rel}:{number}: credential")
            if path.name in AUTHOR_FILES:
                continue
            for match in EMAIL.finditer(line):
                if not match.group(0).lower().endswith(EXAMPLE_DOMAINS):
                    found.append(f"{rel}:{number}: {match.group(0)}")
    assert not found, (
        "Use invented example.test data and keep credentials out of Git:\n"
        + "\n".join(found)
    )
