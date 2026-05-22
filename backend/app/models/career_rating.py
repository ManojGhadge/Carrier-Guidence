"""
Career Rating Model — Training data for SVD collaborative filtering.
Stores user-career preference ratings for the ML pipeline.
"""
from datetime import datetime, timezone
from ..extensions import db


class CareerRating(db.Model):
    __tablename__ = 'career_ratings'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(255), nullable=True, index=True)
        # nullable for synthetic training data (e.g. "synth_1", "synth_2")
        # Real user IDs stored as string representation of UUID
    career_slug = db.Column(db.String(100), nullable=False, index=True)
        # References market_trend.slug (not a hard FK so synthetic data works)
    rating = db.Column(db.Float, nullable=False)
        # Rating scale: 1.0 to 5.0
        # 5 = strong interest, 1 = no interest
    source = db.Column(db.String(50), default='synthetic')
        # 'synthetic' | 'feedback' | 'implicit'
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.Index('ix_career_ratings_user_career', 'user_id', 'career_slug', unique=True),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "career_slug": self.career_slug,
            "rating": self.rating,
            "source": self.source,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }

    def __repr__(self):
        return f"<CareerRating user={self.user_id} career={self.career_slug} rating={self.rating}>"
