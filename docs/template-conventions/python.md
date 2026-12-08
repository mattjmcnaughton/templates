# Python Conventions

Applies to all `python-*` templates. See ADR 004 for rationale.

## Toolchain

- **Package manager:** uv
- **Build backend:** hatchling
- **Config:** pyproject.toml only
- **Formatter:** ruff format
- **Linter:** ruff
- **Type checker:** ty
- **Test framework:** pytest
- **Python version:** `requires-python = ">=3.12"`

## Project Structure

```
src/
  <package_name>/
    __init__.py
    ...
tests/
  unit/
  integration/
  e2e/
pyproject.toml
justfile
```

## Test Organization

- Directory-based: `tests/unit/`, `tests/integration/`, `tests/e2e/`
- Marker-based: `@pytest.mark.external` for tests hitting external services
- No `tests/external/` directory; external tests live in the appropriate directory and are selected by marker
- Pinned clock: `tests/conftest.py` provides a `frozen_clock` fixture (time-machine), and `tests/unit/test_dates_are_pinned.py` fails any test file that names a calendar date without pinning the clock
- Database projects with an HTTP app ship `tests/integration/conftest.py` with a `database` fixture that migrates a real database; Postgres projects take `TEST_DATABASE_URL`, which CI points at a Postgres service. CI runs one database per project, not a SQLite/Postgres matrix
