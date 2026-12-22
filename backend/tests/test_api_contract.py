"""Fast API schema/route contract tests that do not require MongoDB at runtime."""
import sys
from pathlib import Path
BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

from pydantic import ValidationError
import pytest
from server import ChatIn, SourceIn, SourceUpdate, StateUpdate


def test_valid_source_model():
    source = SourceIn(name="Anna University", url="https://annauniv.edu/notices", active=False)
    assert source.scrape_mode == "auto"
    assert source.active is False


@pytest.mark.parametrize("url", [
    "ftp://annauniv.edu/notices",
    "https://example.com/notices",
    "javascript:alert(1)",
    "https://annauniv.edu.attacker.example/",
])
def test_untrusted_source_model_rejected(url):
    with pytest.raises(ValidationError):
        SourceIn(name="Untrusted source", url=url)


@pytest.mark.parametrize("state", ["unread", "read", "saved", "archived"])
def test_valid_notice_states(state):
    assert StateUpdate(state=state).state == state


def test_invalid_notice_state_rejected():
    with pytest.raises(ValidationError):
        StateUpdate(state="deleted")


def test_empty_chat_question_rejected():
    with pytest.raises(ValidationError):
        ChatIn(question="")


def test_chat_question_too_long_rejected():
    with pytest.raises(ValidationError):
        ChatIn(question="x" * 2001)


def test_supported_source_update():
    body = SourceUpdate(active=True, scrape_mode="html", list_selector=".notices")
    assert body.active is True
    assert body.scrape_mode == "html"
