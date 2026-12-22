"""Optional live Ollama health/response test."""
import os
import sys
from pathlib import Path
import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
import server

pytestmark = pytest.mark.skipif(
    os.getenv("TEST_OLLAMA", "").lower() not in ("1", "true", "yes"),
    reason="Set TEST_OLLAMA=1 to call the configured live Ollama model.",
)


@pytest.mark.asyncio
async def test_configured_ollama_model_returns_nonempty_answer():
    answer = await server._call_llm(
        question="Reply with the words: Ollama test passed.",
        context="No notice evidence is provided.",
        history=[],
        session_id="automated-test",
    )
    assert answer.strip()
    assert "Cannot connect to Ollama" not in answer
    assert "couldn't generate a response" not in answer
