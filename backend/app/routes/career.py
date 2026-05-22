"""
Career routes — /api/career/*
Mirrors C# CareerController.
"""
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..extensions import db
from ..models.user import User
from ..models.recommendation import CareerRecommendation
from ..services import ai_service
from ..utils.auth import success, error
import random

career_bp = Blueprint("career", __name__)


@career_bp.post("/recommend")
@jwt_required()
def get_recommendation():
    """
    Body: { interests, skills, academicBackground }
    Calls Groq, saves recommendation, returns it.
    """
    data = request.get_json(silent=True) or {}
    interests = data.get("interests", "")
    skills_raw = data.get("skills", "")
    background = data.get("academicBackground", "")

    if not interests and not skills_raw:
        return error("Please provide at least interests or skills", 400)

    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.is_deleted:
        return error("User not found", 404)

    # Update user profile
    if skills_raw:
        new_skills = [s.strip() for s in skills_raw.split(",") if s.strip()]
        existing = set(s.lower() for s in (user.skills or []))
        merged = list(user.skills or []) + [s for s in new_skills if s.lower() not in existing]
        user.skills = merged
    if interests:
        user.interests = [i.strip() for i in interests.split(",") if i.strip()]
    if background:
        user.education = background
    db.session.flush()

    user_input = f"Interests: {interests}, Skills: {skills_raw}, Background: {background}"
    ai_response = ai_service.get_career_recommendation(user_input)

    # Extract career title from response
    title = "Custom Career Path"
    for line in ai_response.split("\n"):
        if "CAREER_TITLE:" in line:
            title = line.replace("CAREER_TITLE:", "").replace("1.", "").strip()
            break

    rec = CareerRecommendation(
        user_id=user.id,
        career_title=title,
        description=ai_response,
        match_percentage=random.uniform(85, 98),
        recommended_skills=[s.strip() for s in skills_raw.split(",") if s.strip()],
        roadmap_steps=[
            "Review 6-Month AI Roadmap",
            "Identify target certifications",
            f"Update LinkedIn for {title}",
        ],
        ai_model_used="Groq llama-3.1-8b-instant",
    )
    db.session.add(rec)
    db.session.commit()

    return success(rec.to_dict(), "Career recommendation generated", 201)


@career_bp.get("/recommendations")
@jwt_required()
def list_recommendations():
    """Return all recommendations for the current user."""
    user_id = get_jwt_identity()
    recs = CareerRecommendation.query.filter_by(
        user_id=user_id, is_deleted=False
    ).order_by(CareerRecommendation.created_at.desc()).all()
    return success([r.to_dict() for r in recs])


@career_bp.delete("/recommendations/<rec_id>")
@jwt_required()
def delete_recommendation(rec_id):
    user_id = get_jwt_identity()
    rec = CareerRecommendation.query.filter_by(
        id=rec_id, user_id=user_id, is_deleted=False
    ).first()
    if not rec:
        return error("Recommendation not found", 404)
    rec.is_deleted = True
    db.session.commit()
    return success(message="Recommendation deleted")
