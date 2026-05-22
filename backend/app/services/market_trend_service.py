"""
Market Trend Service — queries market_trends table.
Data is seeded via seed_ml_data.py (run once before starting the app).
"""
from collections import Counter
from ..models.market_trend import MarketTrend
from ..extensions import db


def get_all_trends() -> list[dict]:
    trends = MarketTrend.query.order_by(MarketTrend.demand_score.desc()).all()
    return [t.to_dict() for t in trends]


def get_top_skills(limit: int = 12) -> list[str]:
    trends = MarketTrend.query.all()
    all_skills = [skill for t in trends for skill in (t.top_skills_required or [])]
    counter = Counter(all_skills)
    return [skill for skill, _ in counter.most_common(limit)]


def get_trends_by_industry(industry: str) -> list[dict]:
    trends = MarketTrend.query.filter(
        db.func.lower(MarketTrend.industry) == industry.lower()
    ).all()
    return [t.to_dict() for t in trends]
