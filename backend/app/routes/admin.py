"""
Admin routes — /api/admin/*
Mirrors C# AdminController. All routes require admin role.
"""
from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from ..extensions import db
from ..models.user import User
from ..models.recommendation import CareerRecommendation
from ..utils.auth import admin_required, success, error

admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/dashboard")
@admin_required
def dashboard():
    """Stats: total users, verified users, total recs, avg match, top 5 careers."""
    total_users = User.query.filter_by(is_deleted=False).count()
    verified_users = User.query.filter_by(is_deleted=False, is_email_verified=True).count()

    recs = CareerRecommendation.query.filter_by(is_deleted=False).all()
    total_recs = len(recs)
    avg_match = round(sum(r.match_percentage for r in recs) / total_recs, 1) if recs else 0

    from collections import Counter
    career_counter = Counter(r.career_title for r in recs)
    top_careers = [
        {"career": career, "count": count}
        for career, count in career_counter.most_common(5)
    ]

    return success({
        "totalUsers": total_users,
        "verifiedUsers": verified_users,
        "totalRecommendations": total_recs,
        "avgMatchScore": avg_match,
        "topCareers": top_careers,
    })


@admin_bp.get("/users")
@admin_required
def list_users():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("perPage", 20, type=int)
    search = request.args.get("search", "").strip()

    query = User.query.filter_by(is_deleted=False)
    if search:
        query = query.filter(
            db.or_(
                User.full_name.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%"),
            )
        )

    paginated = query.order_by(User.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return success({
        "users": [u.to_dict() for u in paginated.items],
        "total": paginated.total,
        "page": page,
        "pages": paginated.pages,
    })


@admin_bp.get("/recommendations")
@admin_required
def list_recommendations():
    recs = CareerRecommendation.query.filter_by(is_deleted=False)\
        .order_by(CareerRecommendation.created_at.desc()).limit(100).all()
    return success({"recommendations": [r.to_dict() for r in recs]})


@admin_bp.delete("/users/<user_id>")
@admin_required
def delete_user(user_id: str):
    user = User.query.filter_by(id=user_id, is_deleted=False).first()
    if not user:
        return error("User not found", 404)
    user.is_deleted = True
    db.session.commit()
    return success(message=f"User {user.full_name} deleted")


@admin_bp.patch("/users/<user_id>/promote")
@admin_required
def promote_to_admin(user_id: str):
    user = User.query.filter_by(id=user_id, is_deleted=False).first()
    if not user:
        return error("User not found", 404)
    user.role = "admin"
    db.session.commit()
    return success({"user": user.to_dict()}, f"{user.full_name} promoted to admin")


@admin_bp.patch("/users/<user_id>/demote")
@admin_required
def demote_from_admin(user_id: str):
    user = User.query.filter_by(id=user_id, is_deleted=False).first()
    if not user:
        return error("User not found", 404)
    user.role = "user"
    db.session.commit()
    return success({"user": user.to_dict()}, f"{user.full_name} demoted to user")
