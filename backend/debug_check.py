from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.recommendation import CareerRecommendation
from app.models.market_trend import MarketTrend

app = create_app()
with app.app_context():
    u = User.query.filter_by(email='manojghadge2005@gmail.com').first()
    print("=== USER ===")
    print("ID:", u.id)
    print("Skills:", u.skills)
    print("Experience:", u.experience_years)

    recs = CareerRecommendation.query.filter_by(user_id=u.id, is_deleted=False).all()
    print("\n=== SAVED RECS:", len(recs), "===")
    for r in recs:
        print(f"  {r.career_title}: {r.match_percentage}% | content={r.content_score} cf={r.cf_score}")

    print("\n=== MARKET TRENDS WITH SLUG ===")
    mt_count = MarketTrend.query.filter(MarketTrend.slug.isnot(None)).count()
    print("Careers with slug:", mt_count)

    print("\n=== HYBRID RECOMMEND ===")
    from app.services.ml_hybrid_service import hybrid_recommend
    results = hybrid_recommend(u.id, top_n=5)
    print("Results count:", len(results))
    for r in results:
        print(f"  {r['job_title']}: {r['match_percentage']}%")

    print("\n=== RESUME ROUTE TEST ===")
    # Check what resume route returns
    from app.routes.resume import resume_bp
    print("Resume blueprint registered:", resume_bp.name)
