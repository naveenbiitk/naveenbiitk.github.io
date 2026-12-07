"""Copy published YouTube IDs into teaching/recordings.js.

Usage:
  python tools/sync_teaching_videos.py --published PATH/published.json [--recaps PATH/recaps.json]

published.json: {"<recording id>": {"youtubeId": "...", "privacyStatus": "public", ...}}
recaps.json (optional): {"<recording id>": "<youtube id>"} or the same shape as published.json.
Only public videos are linked. Running it again is safe; it never removes an existing ID.
"""
import argparse, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "teaching" / "recordings.js"
VALID = re.compile(r"^[A-Za-z0-9_-]{11}$")


def load_ids(path):
    raw = json.loads(Path(path).read_text(encoding="utf-8"))
    out = {}
    for key, value in raw.items():
        if isinstance(value, str):
            vid, public = value, True
        else:
            vid, public = value.get("youtubeId", ""), value.get("privacyStatus", "public") == "public"
        if public and VALID.match(vid or ""):
            out[str(key)] = vid
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--published")
    ap.add_argument("--recaps")
    args = ap.parse_args()
    text = DATA.read_text(encoding="utf-8")
    records = json.loads(text[text.index("["): text.rindex("]") + 1])
    changes = 0
    for field, path in (("youtubeId", args.published), ("recapId", args.recaps)):
        if not path:
            continue
        ids = load_ids(path)
        for r in records:
            vid = ids.get(r["id"])
            if vid and r.get(field) != vid:
                r[field] = vid
                changes += 1
    DATA.write_text("const recordings = " + json.dumps(records, ensure_ascii=False) + ";\n", encoding="utf-8")
    linked = sum(1 for r in records if r.get("youtubeId"))
    recaps = sum(1 for r in records if r.get("recapId"))
    print(f"{changes} links updated. {linked} of {len(records)} recordings have a full video, {recaps} have a recap.")


if __name__ == "__main__":
    main()
