"""Tests for keeping model reasoning out of user-visible chat answers."""
import json
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

import server


def test_final_answer_removes_qwen_thinking_block():
    content = "<think>private reasoning</think>\nThe answer is 42."
    assert server._final_answer(content) == "The answer is 42."


def test_final_answer_removes_reasoning_before_orphaned_closing_tag():
    content = "private reasoning</think>\nThe answer is 42."
    assert server._final_answer(content) == "The answer is 42."


def test_final_answer_keeps_plain_responses():
    assert server._final_answer("  Hello there.  ") == "Hello there."


def test_final_answer_does_not_expose_unclosed_thinking_block():
    assert server._final_answer("<think>private reasoning") == ""


def test_final_answer_rejects_internal_reasoning_without_think_tags():
    content = "The user is asking for a notice summary. Let me analyze the retrieved documents."
    assert server._final_answer(content) == ""


def test_parse_llm_answer_extracts_structured_answer():
    response = json.dumps({"answer": "The notice closes on 30 June."})
    assert server._parse_llm_answer(response) == "The notice closes on 30 June."


def test_parse_llm_answer_accepts_plain_text_answer():
    response = "The notice closes on 30 June."
    assert server._parse_llm_answer(response) == "The notice closes on 30 June."


def test_parse_llm_answer_extracts_answer_from_truncated_json():
    response = '{"answer":"The notice closes on 30 June 2026.'
    assert server._parse_llm_answer(response) == "The notice closes on 30 June 2026."


def test_parse_llm_answer_drops_incomplete_trailing_sentence():
    response = '{"answer":"The deadline is 30 June. Details about the notice are truncated'
    assert server._parse_llm_answer(response) == "The deadline is 30 June."


def test_parse_llm_answer_rejects_invalid_payload():
    assert server._parse_llm_answer("not a JSON answer") == "not a JSON answer"


def test_notice_embedding_text_uses_title_and_content():
    notice = {"title": "Recruitment 2026", "content": "Apply before 30 June", "category": "recruitment"}
    assert "Recruitment 2026" in server._notice_embedding_text(notice)
    assert "Apply before 30 June" in server._notice_embedding_text(notice)


def test_cosine_similarity_detects_matching_vectors():
    assert round(server._cosine_similarity([1.0, 0.0], [1.0, 0.0]), 3) == 1.0
    assert round(server._cosine_similarity([1.0, 0.0], [0.0, 1.0]), 3) == 0.0


def test_keyword_retrieval_prefers_relevant_notice():
    notices = [
        {"id": "irrelevant", "title": "Hostel admission", "category": "study", "content": "room allocation details"},
        {"id": "relevant", "title": "TNPSC Group 4 recruitment 2026", "category": "recruitment", "content": "Apply before 30 June."},
    ]
    ranked = server._retrieve("TNPSC recruitment 2026 application", notices, top_k=2)
    assert ranked[0][0]["id"] == "relevant"
