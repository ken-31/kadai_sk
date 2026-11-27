"""API and static-file server for 放課後ノート.

Local development uses SQLite. Set AZURE_STORAGE_CONNECTION_STRING on App Service
to use Azure Table Storage so posts survive redeployments and instance restarts.
"""

import os
import re
import sqlite3
import threading
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory


ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
DB = ROOT / "board.db"
CATEGORIES = {"勉強", "進路", "部活", "学校生活", "ちょっと相談"}
LIMITS = {"name": 16, "title": 60, "body": 500}
PRIVATE_INFO = re.compile(r"(?:\b\d{2,4}-\d{2,4}-\d{3,4}\b|@[A-Za-z0-9_.-]+\.[A-Za-z]{2,})")
lock = threading.Lock()
recent_posts = {}
app = Flask(__name__, static_folder=None)


def table_client():
    connection = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
    if not connection:
        return None
    from azure.data.tables import TableServiceClient

    service = TableServiceClient.from_connection_string(connection)
    return service.create_table_if_not_exists(os.getenv("AZURE_TABLE_NAME", "BoardPosts"))


def local_db():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    db.execute(
        """CREATE TABLE IF NOT EXISTS posts (
            id TEXT PRIMARY KEY, category TEXT NOT NULL, name TEXT NOT NULL,
            title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL,
            hearts INTEGER NOT NULL DEFAULT 0
        )"""
    )
    return db


def public_post(row):
    return {key: row[key] for key in ("id", "category", "name", "title", "body", "created_at", "hearts")}


@app.get("/api/health")
def health():
    try:
        table = table_client()
        if table:
            next(iter(table.list_entities(results_per_page=1)), None)
            backend = "azure-table"
        else:
            with local_db() as db:
                db.execute("SELECT 1")
            backend = "sqlite"
        return jsonify({"ok": True, "backend": backend})
    except Exception:
        app.logger.exception("Storage health check failed")
        return jsonify({"ok": False}), 503


@app.get("/api/posts")
def get_posts():
    try:
        table = table_client()
        if table:
            rows = [public_post(row) for row in table.query_entities("PartitionKey eq 'post'")]
        else:
            with local_db() as db:
                rows = [dict(row) for row in db.execute("SELECT * FROM posts ORDER BY created_at DESC LIMIT 200")]
        rows.sort(key=lambda post: post["created_at"], reverse=True)
        return jsonify({"posts": rows[:200]})
    except Exception:
        app.logger.exception("Could not load posts")
        return jsonify({"error": "投稿を読み込めませんでした。少し待ってから再度お試しください。"}), 503


@app.post("/api/posts")
def create_post():
    data = request.get_json(silent=True) or {}
    category = str(data.get("category", "")).strip()
    name = str(data.get("name", "")).strip() or "匿名の高校生"
    title = str(data.get("title", "")).strip()
    body = str(data.get("body", "")).strip()
    if category not in CATEGORIES:
        return jsonify({"error": "カテゴリを選んでください。"}), 400
    if not title or not body:
        return jsonify({"error": "タイトルと本文を入力してください。"}), 400
    if any(len(value) > LIMITS[key] for key, value in (("name", name), ("title", title), ("body", body))):
        return jsonify({"error": "入力できる文字数を超えています。"}), 400
    if PRIVATE_INFO.search(" ".join((name, title, body))):
        return jsonify({"error": "電話番号やメールアドレスは書かないでください。"}), 400

    address = request.remote_addr or "unknown"
    now = time.monotonic()
    with lock:
        if now - recent_posts.get(address, 0) < 10:
            return jsonify({"error": "連続投稿は10秒あけてください。"}), 429
        recent_posts[address] = now

    post = {
        "id": uuid.uuid4().hex,
        "category": category,
        "name": name,
        "title": title,
        "body": body,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "hearts": 0,
    }
    try:
        table = table_client()
        if table:
            table.create_entity({"PartitionKey": "post", "RowKey": post["id"], **post})
        else:
            with local_db() as db:
                db.execute(
                    "INSERT INTO posts VALUES (:id, :category, :name, :title, :body, :created_at, :hearts)",
                    post,
                )
        return jsonify({"post": post}), 201
    except Exception:
        app.logger.exception("Could not save post")
        return jsonify({"error": "保存に失敗しました。少し待ってから再度お試しください。"}), 503


@app.get("/")
def index():
    if not (DIST / "index.html").exists():
        return "React build not found. Run npm install && npm run build.", 503
    return send_from_directory(DIST, "index.html")


@app.get("/<path:path>")
def static_files(path):
    if path.startswith("api/"):
        return jsonify({"error": "Not found"}), 404
    if (DIST / path).is_file():
        return send_from_directory(DIST, path)
    return send_from_directory(DIST, "index.html")


if __name__ == "__main__":
    app.run(port=8000, debug=True)
