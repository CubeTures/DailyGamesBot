"""The generated pages' scripts, run in Node without a browser."""

import re
import shutil
import subprocess
from pathlib import Path

import pytest

from src.launcher import build
from src.settings import REPO_ROOT

STATS_JS = REPO_ROOT / "src/launcher/templates/stats"

pytestmark = pytest.mark.skipif(not shutil.which("node"), reason="needs Node")


def _node(*args: str, script: str) -> str:
    done = subprocess.run(
        ["node", *args, "-"], input=script, capture_output=True, text=True, timeout=30
    )
    assert done.returncode == 0, done.stderr
    return done.stdout


def _run(files: list[str], body: str) -> str:
    """What `body` prints, run after some of the stats page's files."""
    return _node(script="\n".join([*(_read(f) for f in files), body])).strip()


def _read(name: str) -> str:
    return (STATS_JS / f"{name}.js").read_text()


def test_the_pages_scripts_parse(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(build, "LAUNCHER_DIR", tmp_path)
    build.write_pages()
    pages = sorted(tmp_path.glob("*.html"))
    assert [page.name for page in pages] == ["index.html", "stats.html"]
    for page in pages:
        scripts = re.findall(r"<script>(.*?)</script>", page.read_text(), re.S)
        assert scripts
        for script in scripts:
            _node("--check", script=script)


def test_whatever_goes_into_markup_is_escaped() -> None:
    body = """
      const name = `<img src=x onerror="alert('1')">&`;
      console.log(String(html`<b title="${name}">${[name, html`<i>${1}</i>`]}${null}${false}</b>`));
    """
    escaped = "&#60;img src=x onerror=&#34;alert(&#39;1&#39;)&#34;&#62;&#38;"
    assert _run(["html"], body) == f'<b title="{escaped}">{escaped}<i>1</i></b>'


def test_places_are_worded_past_ten() -> None:
    body = (
        "console.log([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111].map(ordinal).join(' '))"
    )
    expected = "1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 103rd 111th"
    assert _run(["text"], body) == expected
