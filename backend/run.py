from app import create_app
from app.extensions import db
from app.services.market_trend_service import seed_market_trends

app = create_app()

with app.app_context():
    db.create_all()
    seed_market_trends()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
