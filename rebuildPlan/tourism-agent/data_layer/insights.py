"""Shared statistics for the regional dashboard and the online assistant."""
import csv
import re
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
REGIONS = "昆明 曲靖 玉溪 保山 昭通 丽江 普洱 临沧 楚雄 红河 文山 西双版纳 大理 德宏 怒江 迪庆".split()


def records(name):
    with (DATA / name).open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def redact(text):
    text = re.sub(r'https?://\S+|[\w.+-]+@[\w.-]+|@[\w.-]+|(?:\d[ -]?){6,}\w*', '〔已隐藏〕', text)
    return re.sub(r'[\x00-\x1f]+', ' ', text).strip()


@lru_cache(maxsize=1)
def notes():
    unique = {}
    for r in records("xhs_notes.csv"):
        if r["region"] in REGIONS and r["note_id"]:
            unique[r["note_id"]] = dict(id=r["note_id"], city=r["region"],
                name=r["object_name"], date=r["published_at"][:10],
                neg=int(r["negative_flag"]), text=redact(r["text"])[:130])
    return list(unique.values())


def regional(city="全省", month="", topic=""):
    rows = [r for r in notes() if (city == "全省" or r["city"] == city)
            and r["date"].startswith(month) and (not topic or r["name"] == topic)]
    return {"region": city, "month": month, "object": topic, "total": len(rows),
            "flagged": sum(r["neg"] for r in rows),
            "by_object": dict(Counter(r["name"] for r in rows).most_common()),
            "by_city": dict(Counter(r["city"] for r in rows).most_common()),
            "rating": "样本不足，暂不评级" if rows else "暂无数据",
            "samples": [r for r in rows if r["name"] in r["text"]][:5]}


def window(points):
    """Compare the last calendar month with three pooled prior months."""
    if len(points) != 4 or min(p["n"] for p in points) < 30:
        return None
    last = points[-1]
    n = sum(p["n"] for p in points[:-1])
    k = sum(p["k"] for p in points[:-1])
    delta = 100 * (last["k"] / last["n"] - k / n)
    if last["k"] < 5 or delta < 5 - 1e-9:
        return None
    return dict(base_n=n, base_k=k, base=round(k*100/n, 1), delta=round(delta, 1),
                severity=2 if delta >= 10 - 1e-9 else 1)


@lru_cache(maxsize=1)
def replay():
    buckets = defaultdict(lambda: defaultdict(dict))
    aspects = defaultdict(set)
    for a in records("aspects_baseline.csv"):
        if a["polarity"] == "负面":
            aspects[a["comment_id"]].add(a["aspect"])
    for r in records("kunming_reviews.csv"):
        if r["is_synthetic_meta"] != "1":
            continue
        year, month = map(int, r["comment_date"][:7].split("-"))
        buckets[r["object_name"]][year*12+month-1][r["comment_id"]] = r
    events = []
    for name, periods in buckets.items():
        prev = None
        for t in sorted(periods):
            points = []
            for i in range(t-3, t+1):
                rows = periods.get(i, {})
                n = len(rows)
                k = sum(r["overall_polarity"] == "负面" for r in rows.values())
                points.append(dict(date=f"{i//12}-{i%12+1:02}", n=n, k=k,
                                   rate=round(100*k/n, 1) if n else None))
            signal = window(points)
            if not signal:
                continue
            negative = [dict(id=cid, text=redact(r["text"])[:110], aspects=sorted(aspects[cid]))
                        for cid,r in periods[t].items() if r["overall_polarity"] == "负面"]
            counts = Counter(a for row in negative for a in row["aspects"])
            if signal["severity"] == 2:
                if prev == t-1:
                    signal["severity"] = 3
                prev = t
            date = points[-1]["date"]
            events.append(dict(id=name+"@"+date, name=name, date=date, points=points,
                issues=counts.most_common(), evidence=negative, **signal))
    return sorted(events, key=lambda e: (e["severity"], e["delta"], e["points"][-1]["k"]), reverse=True)


def event_context(key):
    event = next(e for e in replay() if e["id"] == key)
    return {**event, "evidence":event["evidence"][:6], "simulation":True,
            "level": ["","关注","预警","优先核查"][event["severity"]],
            "rule":"涨幅达到5个百分点为关注、10个百分点为预警、连续两次预警为优先核查",
            "scope":"昆明酒店演示，日期和对象为模拟映射，不能推断真实地域事件"}

