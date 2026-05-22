"""
Resume routes — /api/resume/*
Hybrid resume parsing: pdfplumber + spaCy + Groq LLM.
Handles PDF upload, text extraction, skill normalization, and user profile update.
"""
import os
import uuid
from flask import Blueprint, request, send_file, current_app, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..extensions import db
from ..models.user import User
from ..services import ai_service, nlp_service
from ..services.ml_hybrid_service import parse_resume_with_hybrid
from ..utils.auth import success, error

resume_bp = Blueprint("resume", __name__)

ALLOWED_EXTENSIONS = {"pdf"}


def _allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@resume_bp.post("/analyze")
@jwt_required()
def analyze_resume():
    """
    Multipart upload: field name = 'resume' (PDF).
    NEW: Uses hybrid parser (pdfplumber + spaCy + Groq LLM).
    
    Returns: {
        parsed_data: {skills, experience_years, education, goals, inferred_interests},
        updated_profile: {skills, experience_years, goals},
        message: "Resume parsed successfully"
    }
    """
    if "resume" not in request.files:
        return error("No resume file provided", 400)

    file = request.files["resume"]
    if not file or not file.filename:
        return error("Empty file", 400)
    if not _allowed_file(file.filename):
        return error("Only PDF files are accepted", 400)

    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.is_deleted:
        return error("User not found", 404)

    # Read PDF bytes
    pdf_bytes = file.read()
    if not pdf_bytes:
        return error("Empty file", 400)

    # Parse with hybrid parser (pdfplumber + spaCy + Groq)
    try:
        parsed = parse_resume_with_hybrid(pdf_bytes=pdf_bytes, user_id=user_id)
    except Exception as e:
        return error(f"Resume parsing failed: {str(e)}", 422)

    # Update user profile with parsed data
    if parsed.get("skills"):
        existing = set(s.lower() for s in (user.skills or []))
        new_skills = set(parsed["skills"])
        merged_skills = list(user.skills or []) + [s for s in new_skills if s.lower() not in existing]
        user.skills = merged_skills
    
    if parsed.get("experience_years"):
        user.experience_years = parsed["experience_years"]
    
    if parsed.get("goals"):
        user.goals = parsed["goals"]
    
    if parsed.get("education") and not user.education:
        user.education = parsed["education"]
    
    if parsed.get("inferred_interests"):
        existing_interests = set(s.lower() for s in (user.interests or []))
        new_interests = set(parsed["inferred_interests"])
        merged_interests = list(user.interests or []) + [s for s in new_interests if s.lower() not in existing_interests]
        user.interests = merged_interests

    user.parsed_resume_json = parsed
    db.session.commit()

    return jsonify({
        "success": True,
        "data": {
            "parsed_data": parsed,
            "updated_profile": {
                "skills": user.skills,
                "experience_years": user.experience_years,
                "goals": user.goals,
                "education": user.education,
                "interests": user.interests
            }
        },
        "message": "Resume parsed successfully with hybrid ML pipeline"
    }), 200


@resume_bp.get("/preview/<filename>")
@jwt_required()
def preview_resume(filename: str):
    """Serve an uploaded PDF for inline browser preview."""
    # Sanitise — only allow the file name, no path traversal
    safe_name = os.path.basename(filename)
    file_path = os.path.join(current_app.config["UPLOAD_FOLDER"], "resumes", safe_name)

    if not os.path.exists(file_path):
        return error("File not found", 404)

    return send_file(file_path, mimetype="application/pdf")
