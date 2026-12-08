"""Serve the same portable review index as the static demo."""
import json
from pathlib import Path

from fastapi import FastAPI, Query

app = FastAPI(title="Signal Atlas", version="1.0.0")
rows = json.loads((Path(__file__).resolve().parents[1] / "public/atlas.json").read_text())


@app.get("/api/reviews")
def reviews(month: str | None = Query(None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
            topic: str | None = None):
    return [row for row in rows if (not month or row["date"].startswith(month))
            and (not topic or row["topic"].casefold() == topic.casefold())]
