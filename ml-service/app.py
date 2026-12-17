"""
Flask REST API Microservice for ML Mentor Recommendations.
Supports dynamic approved mentors from MongoDB (via backend payload or live backend corpus)
with automatic cached TF-IDF vectorization and fallback to the 55 sample mentors.
"""

import os
import json
import hashlib
import datetime
import requests
from flask import Flask, request, jsonify
from recommender.mentor_recommender import MentorRecommender

app = Flask(__name__)

# Path to fallback sample mentor dataset
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "data", "mentors_sample.json")

# The backend owns the live mentor corpus. BACKEND_CORPUS_URL names that endpoint
# outright; BACKEND_URL is the shorter form a host can supply (the deployment
# passes the API service's own URL), and the path is appended here. A bare
# hostname is accepted too: https for a real host, http for localhost.
def _as_url(value: str) -> str:
    value = value.strip().rstrip("/")
    if value and not value.startswith(("http://", "https://")):
        scheme = "http://" if value.startswith(("localhost", "127.0.0.1")) else "https://"
        value = scheme + value
    return value


BACKEND_URL = _as_url(os.environ.get("BACKEND_URL", "http://localhost:5000"))
BACKEND_CORPUS_URL = os.environ.get(
    "BACKEND_CORPUS_URL",
    f"{BACKEND_URL}/api/mentors/ml-corpus"
)

# Initialize baseline recommender instance
recommender = None
try:
    recommender = MentorRecommender(DATA_PATH)
    print(f"ML Recommender initialized with {len(recommender.mentors_df)} sample mentors from {DATA_PATH}")
except Exception as e:
    print(f"Warning: Failed to initialize recommender at startup: {e}")

# Cache for dynamically fitted MentorRecommender keyed by mentor corpus hash
_dynamic_cache = {
    "fingerprint": None,
    "recommender": None,
}


def compute_corpus_fingerprint(mentors_list: list) -> str:
    """Computes a stable hash of mentor records so TF-IDF only refits when mentors change."""
    digest_payload = json.dumps(
        [
            (
                str(m.get("mentor_id") or m.get("_id") or ""),
                str(m.get("technical_skills", "")),
                str(m.get("areas_of_expertise", "")),
                str(m.get("professional_domain", "")),
                str(m.get("career_guidance", "")),
                str(m.get("preferred_mentoring_domains", "")),
                str(m.get("updated_at", "")),
            )
            for m in mentors_list
        ],
        sort_keys=True,
    )
    return hashlib.sha256(digest_payload.encode("utf-8")).hexdigest()


def get_dynamic_recommender(mentors_list: list) -> MentorRecommender:
    """Returns a cached or freshly fitted MentorRecommender for a dynamic mentor corpus."""
    fingerprint = compute_corpus_fingerprint(mentors_list)
    if _dynamic_cache["fingerprint"] == fingerprint and _dynamic_cache["recommender"] is not None:
        return _dynamic_cache["recommender"]

    dyn_recommender = MentorRecommender(mentors_list)
    _dynamic_cache["fingerprint"] = fingerprint
    _dynamic_cache["recommender"] = dyn_recommender
    return dyn_recommender


def fetch_live_mentors_from_backend() -> list | None:
    """Attempts to retrieve live approved mentors from the Node/MongoDB backend."""
    try:
        resp = requests.get(BACKEND_CORPUS_URL, timeout=1.5)
        if resp.status_code == 200:
            payload = resp.json()
            mentors = payload.get("data", {}).get("mentors")
            if isinstance(mentors, list) and len(mentors) > 0:
                return mentors
    except Exception:
        pass
    return None


@app.after_request
def add_cors_headers(response):
    """Enable Cross-Origin Resource Sharing (CORS)."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    return response


@app.route("/health", methods=["GET"])
def health():
    """Health check endpoint."""
    live_mentors = fetch_live_mentors_from_backend()
    if live_mentors is not None:
        total_mentors = len(live_mentors)
        corpus_source = "mongodb_live"
    else:
        total_mentors = len(recommender.mentors_df) if recommender and recommender.mentors_df is not None else 0
        corpus_source = "sample_dataset"

    return jsonify({
        "status": "healthy",
        "service": "EmpowerHer ML Recommender Service",
        "total_mentors_indexed": total_mentors,
        "corpus_source": corpus_source,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat()
    }), 200


@app.route("/recommend", methods=["POST"])
def get_recommendations():
    """
    Accepts learner profile details (and optional live `mentors` list from MongoDB)
    and returns ranked mentor recommendations.
    """
    if not request.is_json:
        return jsonify({
            "success": False,
            "error": "Invalid Content-Type. Request body must be JSON."
        }), 400

    data = request.get_json(silent=True)
    if data is None:
        return jsonify({
            "success": False,
            "error": "Malformed JSON payload."
        }), 400

    # Determine mentor corpus:
    # 1. Explicit `mentors` list sent from backend (live MongoDB approved mentors)
    # 2. Live fetch from backend/MongoDB corpus endpoint
    # 3. Fallback baseline sample recommender (used in standalone ML tests)
    active_recommender = recommender
    corpus_source = "sample_dataset"

    provided_mentors = data.get("mentors")
    if isinstance(provided_mentors, list):
        if len(provided_mentors) == 0:
            return jsonify({
                "success": True,
                "corpus_source": "mongodb_payload",
                "learner_query": {},
                "count": 0,
                "recommendations": []
            }), 200
        active_recommender = get_dynamic_recommender(provided_mentors)
        corpus_source = "mongodb_payload"
    else:
        live_mentors = fetch_live_mentors_from_backend()
        if live_mentors:
            active_recommender = get_dynamic_recommender(live_mentors)
            corpus_source = "mongodb_live"

    if not active_recommender or not active_recommender.is_fitted:
        return jsonify({
            "success": False,
            "error": "Recommendation model is not initialized or fitted."
        }), 503

    def normalize_field(val):
        if isinstance(val, list):
            return ", ".join(str(item) for item in val)
        return str(val) if val is not None else ""

    interests = normalize_field(data.get("interests", ""))
    skills = normalize_field(data.get("technical_skills") or data.get("skills", ""))
    career_goals = normalize_field(data.get("career_goals") or data.get("careerGoals", ""))
    preferred_domains = normalize_field(data.get("preferred_domains") or data.get("domains", ""))

    try:
        top_n = int(data.get("top_n", 5))
        if top_n <= 0:
            top_n = 5
        top_n = min(top_n, 20)
    except (ValueError, TypeError):
        top_n = 5

    learner_profile = {
        "interests": interests,
        "technical_skills": skills,
        "career_goals": career_goals,
        "preferred_domains": preferred_domains
    }

    try:
        recommendations = active_recommender.recommend(learner_profile, top_n=top_n)
        return jsonify({
            "success": True,
            "corpus_source": corpus_source,
            "total_mentors_indexed": len(active_recommender.mentors_df),
            "learner_query": learner_profile,
            "count": len(recommendations),
            "recommendations": recommendations
        }), 200
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Error generating recommendations: {str(e)}"
        }), 500


@app.errorhandler(404)
def not_found(_err):
    return jsonify({"success": False, "error": "Endpoint not found"}), 404


@app.errorhandler(405)
def method_not_allowed(_err):
    return jsonify({"success": False, "error": "Method not allowed"}), 405


@app.errorhandler(500)
def server_error(err):
    return jsonify({"success": False, "error": f"Internal server error: {str(err)}"}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    app.run(host="0.0.0.0", port=port, debug=False)
