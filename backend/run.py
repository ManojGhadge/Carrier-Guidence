from app import create_app
from app.extensions import db

app = create_app()

with app.app_context():
    db.create_all()

    # Check if ML seed data exists
    from app.models.market_trend import MarketTrend
    if MarketTrend.query.count() < 10:
        print("[INIT] Market trends not seeded. Run: python seed_ml_data.py")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
