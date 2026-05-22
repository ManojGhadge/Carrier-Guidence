"""
Career routes — /api/career/*
Hybrid ML recommendation pipeline with content-based + collaborative filtering.
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..extensions import db
from ..models.user import User
from ..models.recommendation import CareerRecommendation
from ..models.career_rating import CareerRating
from ..services import ai_service
from ..services.ml_hybrid_service import hybrid_recommend, train_svd_model
from ..utils.auth import success, error
import random

career_bp = Blueprint("career", __name__)


@career_bp.post("/recommend")
@jwt_required()
def get_recommendation():
    """
    NEW: Hybrid ML recommendation endpoint.
    Body: { interests, skills, academicBackground } (optional for backward compatibility)
    
    Returns top 5 career recommendations using:
    - Content-based filtering (TF-IDF on skills vs requirements)
    - Collaborative filtering (SVD on user preferences)
    - Skill gap analysis with learning resources
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.is_deleted:
        return error("User not found", 404)

    # Parse optional input for backward compatibility
    data = request.get_json(silent=True) or {}
    interests = data.get("interests", "")
    skills_raw = data.get("skills", "")
    background = data.get("academicBackground", "")

    # Update user profile if provided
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

    # Get hybrid recommendations
    results = hybrid_recommend(user_id=user_id, top_n=5)

    if not results:
        return error("Could not generate recommendations. Please complete your profile first.", 400)

    # Save to career_recommendation table (replace existing records)
    CareerRecommendation.query.filter_by(
        user_id=user_id, is_deleted=False
    ).update({"is_deleted": True})
    db.session.flush()

    saved = []
    for r in results:
        rec = CareerRecommendation(
            user_id=user_id,
            career_title=r["job_title"],
            description=f"Match: {r['match_percentage']}% based on your skills and peer preferences.",
            match_percentage=r["match_percentage"],
            recommended_skills=r["missing_skills"],
            content_score=r["content_score"],
            cf_score=r["cf_score"],
            final_score=r["final_score"],
            career_role_id=r["career_slug"],
            ai_model_used="hybrid_tfidf_svd_groq",
            roadmap_steps=[],
            potential_colleges=[]
        )
        db.session.add(rec)
        saved.append(rec)

    db.session.commit()

    return jsonify({
        "success": True,
        "data": results,
        "message": "Recommendations generated using hybrid ML pipeline"
    }), 200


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


@career_bp.post("/feedback")
@jwt_required()
def submit_feedback():
    """
    User rates a career after seeing recommendations.
    Saves to career_ratings with source='feedback'.
    This improves SVD for future recommendations.
    
    Body: { career_slug, rating }
    rating: 1.0 to 5.0
    """
    user_id = get_jwt_identity()
    data = request.get_json(silent=True) or {}
    career_slug = data.get("career_slug", "").strip()
    rating = data.get("rating", 3.0)

    try:
        rating = float(rating)
    except (ValueError, TypeError):
        return error("Rating must be a number", 400)

    if not career_slug or not (1.0 <= rating <= 5.0):
        return error("career_slug and rating (1.0-5.0) required", 400)

    try:
        existing = CareerRating.query.filter_by(
            user_id=str(user_id), career_slug=career_slug
        ).first()

        if existing:
            existing.rating = rating
            existing.source = 'feedback'
        else:
            db.session.add(CareerRating(
                user_id=str(user_id),
                career_slug=career_slug,
                rating=rating,
                source='feedback'
            ))

        db.session.commit()

        # Retrain SVD with new data point (async would be better in production)
        try:
            train_svd_model()
        except Exception as e:
            print(f"[CAREER] SVD retraining skipped: {e}")

        return jsonify({
            "success": True,
            "message": "Feedback saved. Recommendations will improve over time.",
            "data": {
                "career_slug": career_slug,
                "rating": rating
            }
        }), 200

    except Exception as e:
        return error(f"Error saving feedback: {str(e)}", 500)
