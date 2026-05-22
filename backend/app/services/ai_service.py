"""
AI Service — calls Groq REST API directly via httpx (no SDK dependency).
This avoids the 'proxies' keyword argument conflict between groq SDK and httpx >= 0.28.
"""
import os
import re
import json
import logging
import httpx

logger = logging.getLogger(__name__)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL   = "llama-3.1-8b-instant"

# Career → required skills corpus (same as C# TF-IDF corpus)
CAREER_CORPUS: dict[str, list[str]] = {
    "Data Scientist": ["python", "machine learning", "sql", "statistics", "tensorflow",
                       "pandas", "numpy", "data visualization", "deep learning", "scikit-learn",
                       "r", "jupyter", "matplotlib", "seaborn", "feature engineering"],
    "ML Engineer": ["python", "tensorflow", "pytorch", "docker", "kubernetes", "mlops",
                    "rest api", "git", "linux", "cloud", "model deployment", "ci/cd",
                    "fastapi", "airflow", "spark"],
    "Full Stack Developer": ["javascript", "react", "node.js", "html", "css", "sql",
                             "rest api", "git", "docker", "typescript", "mongodb",
                             "express", "next.js", "graphql", "testing"],
    "Cloud Engineer": ["aws", "azure", "gcp", "docker", "kubernetes", "terraform",
                       "linux", "networking", "ci/cd", "python", "iam", "s3",
                       "ec2", "lambda", "cloudformation"],
    "DevOps Engineer": ["docker", "kubernetes", "ci/cd", "jenkins", "git", "linux",
                        "aws", "terraform", "ansible", "python", "monitoring",
                        "prometheus", "grafana", "helm", "bash"],
    "Cybersecurity Analyst": ["networking", "linux", "python", "ethical hacking", "siem",
                               "firewalls", "cryptography", "incident response", "compliance",
                               "risk assessment", "penetration testing", "wireshark",
                               "nmap", "splunk", "iso 27001"],
    "Backend Developer": ["python", "flask", "sql", "rest api", "docker", "git",
                          "postgresql", "redis", "microservices", "aws",
                          "sqlalchemy", "rabbitmq", "grpc", "swagger", "unit testing"],
    "Frontend Developer": ["javascript", "react", "html", "css", "typescript", "figma",
                           "bootstrap", "tailwind", "git", "accessibility",
                           "webpack", "jest", "storybook", "responsive design", "ux"],
    "Data Analyst": ["sql", "excel", "python", "tableau", "power bi", "statistics",
                     "data cleaning", "pandas", "communication", "storytelling",
                     "looker", "google analytics", "a/b testing", "pivot tables", "vlookup"],
    "AI Engineer": ["python", "deep learning", "llms", "tensorflow", "pytorch", "mlops",
                    "rest api", "docker", "cloud", "prompt engineering", "langchain",
                    "openai", "huggingface", "rag", "vector databases"],
}

_TOTAL_DOCS = len(CAREER_CORPUS)


def _call_groq(
    prompt: str,
    max_tokens: int = 2048,
    temperature: float = 0.7,
    messages: list[dict] | None = None,
) -> str:
    """
    Direct httpx call to Groq REST API — no SDK, no proxies conflict.
    Pass `messages` to override the default single-user-message format
    (used by chat_with_mentor which needs a system prompt + history).
    """
    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        logger.error("GROQ_API_KEY is not set")
        return "AI configuration error: GROQ_API_KEY is missing."

    payload = {
        "model": GROQ_MODEL,
        "messages": messages if messages else [{"role": "user", "content": prompt}],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }

    try:
        with httpx.Client(timeout=60.0) as client:
            response = client.post(
                GROQ_API_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"] or ""
    except httpx.HTTPStatusError as exc:
        logger.error("Groq API HTTP error %s: %s", exc.response.status_code, exc.response.text)
        return f"AI service error ({exc.response.status_code}). Check your API key and quota."
    except Exception as exc:
        logger.error("Groq API error: %s", exc)
        return f"AI service error: {exc}"


# ── Public API ────────────────────────────────────────────────────────────────

def get_career_recommendation(user_input: str) -> str:
    prompt = (
        f"You are a Senior Career Counselor. Based on: {user_input}, provide a career "
        "analysis with sections: CAREER_TITLE, WHY_THIS_PATH, MARKET_REALITY, "
        "SKILL_GAP, 6_MONTH_ROADMAP, and TOP_RESOURCES."
    )
    return _call_groq(prompt)


def analyze_resume(resume_text: str) -> str:
    prompt = (
        f"Analyze this resume and provide improvements, skill-gap analysis, "
        f"and keyword suggestions:\n\n{resume_text[:3000]}"
    )
    return _call_groq(prompt)


def chat_with_mentor(message: str, history: list[dict]) -> str:
    """
    history: list of {"role": "user"|"assistant", "content": "..."}
    """
    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert career mentor helping students and professionals "
                "navigate their career paths. Be encouraging, specific, and practical."
            ),
        }
    ]
    # Keep last 20 messages (10 exchanges) to stay within token limits
    messages.extend(history[-20:])
    messages.append({"role": "user", "content": message})

    return _call_groq("", max_tokens=1024, temperature=0.7, messages=messages)


def parse_resume_structured(resume_text: str) -> dict:
    """
    Returns a dict matching ParsedResumeDto:
    { skills, certifications, projects, experience, education, summary, rawText }
    """
    prompt = f"""You are an expert resume parser. Extract structured information from this resume text and respond ONLY with valid JSON in this exact format:
{{
  "skills": ["skill1", "skill2"],
  "certifications": ["cert1", "cert2"],
  "projects": ["project1", "project2"],
  "experience": [{{"company": "", "role": "", "duration": "", "description": ""}}],
  "education": [{{"institution": "", "degree": "", "year": "", "score": ""}}],
  "summary": "brief professional summary"
}}

Resume text:
{resume_text[:3000]}"""

    raw = _call_groq(prompt, max_tokens=2048, temperature=0.3)

    try:
        match = re.search(r"\{[\s\S]*\}", raw)
        json_str = match.group(0) if match else raw
        parsed = json.loads(json_str)
        return {
            "skills": parsed.get("skills", []),
            "certifications": parsed.get("certifications", []),
            "projects": parsed.get("projects", []),
            "experience": parsed.get("experience", []),
            "education": parsed.get("education", []),
            "summary": parsed.get("summary", ""),
            "rawText": resume_text,
        }
    except Exception as exc:
        logger.error("Failed to parse structured resume JSON: %s", exc)
        return {
            "skills": [], "certifications": [], "projects": [],
            "experience": [], "education": [],
            "summary": raw, "rawText": resume_text,
        }


def get_content_based_recommendation(career_title: str, user_skills: list[str]) -> str:
    """TF-IDF content-based recommendation — no API call."""
    user_set = {s.strip().lower() for s in user_skills}
    scores = []

    for career, required_skills in CAREER_CORPUS.items():
        matched = [s for s in required_skills if s in user_set]
        missing = [s for s in required_skills if s not in user_set]
        score = _compute_tfidf_score(user_skills, required_skills)
        scores.append((career, score, matched, missing))

    ranked = sorted(scores, key=lambda x: x[1], reverse=True)[:5]

    lines = ["## Content-Based Career Recommendations (TF-IDF)\n"]
    for career, score, matched, missing in ranked:
        pct = int(score * 100)
        lines.append(f"### {career} — {pct}% Match")
        lines.append(f"**Matched Skills:** {', '.join(matched[:5]) or 'None yet'}")
        lines.append(f"**Skills to Learn:** {', '.join(missing[:5]) or 'You have them all'}")
        lines.append("")

    return "\n".join(lines)


def get_hybrid_recommendation(user_input: str, collaborative_careers: list[str]) -> str:
    collab_ctx = (
        f"Peers with similar skills chose: {', '.join(collaborative_careers)}."
        if collaborative_careers else ""
    )
    prompt = f"""You are a hybrid career recommendation engine combining content-based and collaborative filtering.
{collab_ctx}
User profile: {user_input}

Provide a HYBRID RECOMMENDATION that weighs both the user's skills (content-based) and peer choices (collaborative).
Format: CAREER_TITLE, HYBRID_SCORE (0-100), REASONING (2 sentences), KEY_SKILLS_NEEDED.
Give top 3 careers."""
    return _call_groq(prompt)


def get_recommended_certifications(career_title: str) -> str:
    prompt = f"""List the top 5 most valuable certifications for a {career_title} in 2026.
For each certification provide:
- CERT_NAME
- PROVIDER (AWS/Google/Microsoft/Coursera etc.)
- DIFFICULTY (Beginner/Intermediate/Advanced)
- ESTIMATED_COST
- WHY_VALUABLE (1 sentence)
Format as a structured list."""
    return _call_groq(prompt)


def get_learning_path(career_title: str, current_skills: list[str]) -> str:
    skills_str = ", ".join(current_skills) if current_skills else "no specific skills yet"
    prompt = f"""Create a detailed 6-month learning path for someone who wants to become a {career_title}.
Current skills: {skills_str}

Structure the path as:
MONTH_1: [topics + resources]
MONTH_2: [topics + resources]
MONTH_3: [topics + resources]
MONTH_4: [topics + resources]
MONTH_5: [topics + resources]
MONTH_6: [topics + resources + project ideas]

Include free and paid resources. Be specific with course names and platforms."""
    return _call_groq(prompt, max_tokens=3000)


# ── TF-IDF helper ─────────────────────────────────────────────────────────────

def _compute_tfidf_score(user_skills: list[str], career_skills: list[str]) -> float:
    import math
    user_set = {s.strip().lower() for s in user_skills}
    score = 0.0

    for skill in career_skills:
        skill_lower = skill.lower()
        if skill_lower not in user_set:
            continue
        tf = 1.0 / len(career_skills)
        docs_with_skill = sum(
            1 for skills in CAREER_CORPUS.values()
            if any(s.lower() == skill_lower for s in skills)
        )
        idf = math.log(_TOTAL_DOCS / (1 + docs_with_skill))
        score += tf * idf

    return min(1.0, max(0.0, score + 0.3))
