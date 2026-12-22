"""Shared test configuration.

Integration tests use an explicitly configured test database. Never point
TEST_MONGO_URL at a production database.
"""
import os

# Set environment before importing server.py in test modules.
os.environ.setdefault("MONGO_URL", os.getenv("TEST_MONGO_URL", "mongodb://127.0.0.1:27017"))
os.environ.setdefault("DB_NAME", os.getenv("TEST_DB_NAME", "tn_notice_watch_test"))
os.environ.setdefault("CORS_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173")
os.environ.setdefault("ALLOWED_DOMAINS", "tnpsc.gov.in,tnpscexams.in,annauniv.edu,aucoe.annauniv.edu,unom.ac.in,mkuniversity.ac.in")
os.environ.setdefault("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
os.environ.setdefault("OLLAMA_MODEL", "qwen3:4b")
