"""Krillion: answers are free text, scored by the server, and there's no
answer list to learn. A nonsense answer is just rejected ("no echo"); a round
is only missed when its 25s clock runs out. So each round tries answers from
a small bank, picked by keywords in the prompt, until one is accepted, and a
round where none is just times out. As it does, the game submits what's left
in the box, or the correction it offered for that, which may be accepted after
all. Which ones land varies by day (most days some do and some don't), so the
expected fields come from the server's own /api/submit responses.
"""

import re
import time
from typing import Any

from playwright.sync_api import Response

from tests.e2e.expect import where
from tests.e2e.harness import Driver, Expected, Player, Solution

ROUNDS = 7
# How long into a round's 25s to keep trying answers.
ANSWER_SECS = 17

# Candidate answers by prompt keyword (a regex searched in the prompt).
BANK: dict[str, list[str]] = {
    r"\bcar|vehicle|automo": [
        "Ferrari",
        "Porsche",
        "Toyota",
        "Ford",
        "BMW",
        "Honda",
        "Lamborghini",
    ],
    r"countr|nation": [
        "Canada",
        "Japan",
        "Chad",
        "France",
        "Brazil",
        "Panama",
        "Peru",
        "Egypt",
    ],
    r"\bcit(y|ies)|capital": ["Paris", "London", "Tokyo", "Chicago", "Rome", "Berlin"],
    r"animal|pet|mammal|bird|fish|insect": [
        "dog",
        "cat",
        "lion",
        "eagle",
        "shark",
        "horse",
        "bee",
    ],
    r"colou?r": ["red", "blue", "green", "purple", "orange", "black"],
    r"fruit|vegetable|food|eat|snack|dish|ingredient": [
        "apple",
        "banana",
        "pizza",
        "carrot",
        "bread",
        "cheese",
        "rice",
    ],
    r"drink|beverage": ["coffee", "tea", "water", "beer", "wine", "milk"],
    r"sport|game|grass|ball": [
        "soccer",
        "football",
        "golf",
        "tennis",
        "cricket",
        "rugby",
        "baseball",
    ],
    r"shirt|cloth|wear|garment|outfit": [
        "collar",
        "sleeve",
        "button",
        "pocket",
        "cuff",
        "hat",
        "shoes",
    ],
    r"symptom|sick|ill|cold|flu|disease": [
        "cough",
        "fever",
        "sneeze",
        "headache",
        "runny nose",
        "chills",
    ],
    r"body|organ|bone": ["heart", "arm", "leg", "brain", "liver", "knee"],
    r"ceremon|celebrat|holiday|party|stage of life": [
        "wedding",
        "graduation",
        "birthday",
        "funeral",
        "baptism",
        "bar mitzvah",
    ],
    r"filter": ["coffee maker", "air purifier", "water", "pool", "vacuum", "furnace"],
    r"instrument|music": ["guitar", "piano", "drums", "violin", "flute"],
    r"job|profession|occupation|career": [
        "doctor",
        "teacher",
        "nurse",
        "chef",
        "lawyer",
    ],
    r"kitchen|tool|utensil": ["knife", "spoon", "fork", "hammer", "pan"],
    r"weather": ["rain", "snow", "wind", "fog", "hail"],
    r"movie|film": ["Titanic", "Jaws", "Star Wars", "Frozen"],
}
GENERIC = [
    "water",
    "dog",
    "red",
    "apple",
    "paper",
    "phone",
    "tree",
    "car",
    "book",
    "coffee",
]


def _candidates(prompt: str) -> list[str]:
    picked: list[str] = []
    for pattern, answers in BANK.items():
        if re.search(pattern, prompt, re.IGNORECASE):
            picked += answers
    return [*dict.fromkeys(picked + GENERIC)]


def _today(player: Player) -> dict[str, Any]:
    res = player.fetch("/api/today")
    assert res.ok, f"Krillion /api/today: {res.status}"
    return res.json()


def _try_answers(player: Player, prompt: str) -> None:
    """Try candidates until one is accepted or the clock runs out."""
    page = player.page
    box = page.get_by_role("textbox", name="Your answer")
    # Stop well before the 25s clock: an answer the server accepts just as
    # it runs out still counts as a miss in the game.
    deadline = time.monotonic() + ANSWER_SECS
    for candidate in _candidates(prompt):
        if time.monotonic() > deadline or not box.is_visible():
            return
        try:
            with page.expect_response(_is_submit, timeout=8000) as info:
                box.fill(candidate)
                page.keyboard.press("Enter")
            if info.value.json().get("accepted"):
                return
        except Exception:
            return  # the round ended mid-answer


def _accepted(submits: list[Response]) -> dict[str, Any] | None:
    """The accepted one of a round's /api/submit responses, if any."""
    bodies: list[dict[str, Any]] = [response.json() for response in submits]
    return next((body for body in bodies if body.get("accepted")), None)


def _is_submit(response: Response) -> bool:
    return response.url.endswith("/api/submit") and response.request.method == "POST"


def _dive(player: Player, answer_rounds: set[int]) -> list[dict[str, Any] | None]:
    """Play every round, answering those in `answer_rounds` and letting the
    others time out; each round's accepted submit response (None for a miss)."""
    page = player.page
    submits: list[Response] = []
    page.on("response", lambda r: submits.append(r) if _is_submit(r) else None)
    prompts = [p["text"] for p in _today(player)["prompts"]]
    page.get_by_role("button", name="▼ BEGIN DESCENT ▼").click(
        force=True
    )  # bobs forever
    box = page.get_by_role("textbox", name="Your answer")
    accepted: list[dict[str, Any] | None] = []
    for n, prompt in enumerate(prompts):
        box.wait_for(timeout=20000)
        submits.clear()
        if n in answer_rounds:
            _try_answers(player, prompt)
        # Once one is accepted, or the clock has run out.
        box.wait_for(state="hidden", timeout=40000)
        # The last round's button surfaces to the results, which is when the
        # day is recorded.
        last = n == len(prompts) - 1
        onward = page.get_by_role("button", name="SURFACE ▲" if last else "DESCEND ▼")
        onward.wait_for(timeout=20000)
        accepted.append(_accepted(submits))
        onward.click(force=True)
    return accepted


def _expected(player: Player, accepted: list[dict[str, Any] | None]) -> Expected:
    today = _today(player)
    tiers = [r["tier"] if r else "miss" for r in accepted]
    score = sum(r["score"] for r in accepted if r)
    answers = [r["answer"] if r else None for r in accepted]
    return {
        "puzzle_id": today["date"],
        "puzzle_number": today["dayNumber"],
        "score": score,
        "max_score": 700,
        "depth_m": score * 10,
        "tiers": tiers,
        "round_scores": [r["score"] if r else 0 for r in accepted],
        "misses": tiers.count("miss"),
        "answers": where(
            f"each round's answer as accepted: {answers}",
            lambda got: (
                len(got) == ROUNDS
                and all(
                    (g["answer"] or None) == a
                    for g, a in zip(got, answers, strict=True)
                )
            ),
        ),
        "share_text": where(
            f"starts 'Krillion #{today['dayNumber']}'",
            lambda t: t.startswith(f"Krillion #{today['dayNumber']} "),
        ),
    }


def play(player: Player, _solution: Solution) -> Expected:
    return _expected(player, _dive(player, set(range(ROUNDS))))


DRIVER = Driver(name="krillion", play=play)
