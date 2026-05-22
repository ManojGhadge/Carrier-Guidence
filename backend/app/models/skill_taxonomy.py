"""
Skill Taxonomy Model — Canonical skill list for fuzzy matching
during resume parse and for skill gap analysis.
"""
from sqlalchemy.dialects.postgresql import ARRAY, TEXT
from ..extensions import db


class SkillTaxonomy(db.Model):
    __tablename__ = 'skill_taxonomy'

    id = db.Column(db.Integer, primary_key=True)
    skill_name = db.Column(db.String(100), unique=True, nullable=False, index=True)
    aliases = db.Column(ARRAY(TEXT), default=list, server_default="{}")
        # e.g. ["JS", "JavaScript", "ES6", "ECMAScript"]
    category = db.Column(db.String(50), index=True)
        # 'programming' | 'data' | 'cloud' | 'soft_skill' | 'domain'
    learning_url = db.Column(db.Text, nullable=True)
        # Direct link to free course: Coursera, YouTube, freeCodeCamp, etc.

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "skillName": self.skill_name,
            "aliases": self.aliases or [],
            "category": self.category,
            "learningUrl": self.learning_url,
        }

    def __repr__(self):
        return f"<SkillTaxonomy {self.skill_name} [{self.category}]>"
