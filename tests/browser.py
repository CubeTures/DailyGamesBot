"""Chrome for the tests that need one, and whether a test failed, for keeping
what its browser saw."""

from collections.abc import Generator
from contextlib import contextmanager

import pytest
from playwright.sync_api import Browser, sync_playwright

FAILED = pytest.StashKey[bool]()


@contextmanager
def chrome(*args: str, headed: bool) -> Generator[Browser]:
    """The system Chrome. While it's open Playwright keeps an asyncio loop
    running in this thread, which breaks any test that calls asyncio.run(), so
    fixtures should close it when their package's tests are done."""
    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome",
            headless=not headed,
            # Docker's /dev/shm is too small for Chrome.
            args=["--disable-dev-shm-usage", *args],
        )
        try:
            yield browser
        finally:
            browser.close()
