"""
Content-Based Mentor Recommendation Engine using TF-IDF and Cosine Similarity.
"""

import os
import json
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .preprocess import (
    build_mentor_feature_text,
    build_learner_feature_text,
    find_matching_skills,
    clean_text
)

class MentorRecommender:
    """
    Modular Content-Based Recommender using TF-IDF Vectorization & Cosine Similarity.
    Can ingest initial CSV/JSON sample data or live approved profiles from MongoDB.
    """

    def __init__(self, data_source=None):
        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1,
            max_df=0.95
        )
        self.mentors_df = None
        self.mentor_tfidf_matrix = None
        self.is_fitted = False

        if data_source is not None:
            self.load_mentors(data_source)

    def load_mentors(self, data_source):
        """Loads mentor profiles from CSV file path, JSON file path, list of dictionaries, or DataFrame."""
        if isinstance(data_source, str):
            if not os.path.exists(data_source):
                raise FileNotFoundError(f"Mentor data source file not found: {data_source}")

            if data_source.endswith(".csv"):
                self.mentors_df = pd.read_csv(data_source)
            elif data_source.endswith(".json"):
                with open(data_source, "r", encoding="utf-8") as f:
                    data = json.load(f)
                self.mentors_df = pd.DataFrame(data)
            else:
                raise ValueError("Unsupported file format. Must be .csv or .json")
        elif isinstance(data_source, list):
            self.mentors_df = pd.DataFrame(data_source)
        elif isinstance(data_source, pd.DataFrame):
            self.mentors_df = data_source.copy()
        else:
            raise TypeError("data_source must be a file path (str), list of dicts, or pandas DataFrame")

        if self.mentors_df is None or len(self.mentors_df) == 0:
            self.mentors_df = pd.DataFrame()
            self.mentor_tfidf_matrix = None
            self.is_fitted = False
            return

        # Fill potential NaNs
        self.mentors_df = self.mentors_df.fillna("")
        self._fit()

    def _fit(self):
        """Builds composite feature text for all mentors and fits TF-IDF matrix."""
        if self.mentors_df is None or len(self.mentors_df) == 0:
            raise ValueError("No mentor records found to fit recommender.")

        # Build feature text per mentor
        feature_texts = [
            build_mentor_feature_text(row)
            for _, row in self.mentors_df.iterrows()
        ]

        # Handle edge case where all texts become empty after preprocessing
        if all(not txt.strip() for txt in feature_texts):
            feature_texts = ["mentor technology engineering"] * len(feature_texts)

        self.mentor_tfidf_matrix = self.vectorizer.fit_transform(feature_texts)
        self.is_fitted = True

    def recommend(self, learner_profile: dict, top_n: int = 5) -> list:
        """
        Calculates cosine similarity between learner profile and mentor profiles,
        returning top_n ranked mentor recommendations.
        """
        if not self.is_fitted:
            if self.mentors_df is not None and len(self.mentors_df) == 0:
                return []
            raise RuntimeError("Recommender is not fitted. Please load mentors first.")

        if not learner_profile or not isinstance(learner_profile, dict):
            learner_profile = {}

        learner_text = build_learner_feature_text(learner_profile)

        if not learner_text.strip():
            top_indices = range(min(top_n, len(self.mentors_df)))
            return self._format_results(top_indices, [0.0] * len(top_indices), learner_profile)

        learner_vec = self.vectorizer.transform([learner_text])
        similarity_scores = cosine_similarity(learner_vec, self.mentor_tfidf_matrix).flatten()
        sorted_indices = np.argsort(similarity_scores)[::-1]

        selected_indices = sorted_indices[:top_n]
        selected_scores = similarity_scores[selected_indices]

        return self._format_results(selected_indices, selected_scores, learner_profile)

    @staticmethod
    def _safe_int(val, default=0):
        try:
            if val == "" or val is None:
                return default
            return int(float(val))
        except (ValueError, TypeError):
            return default

    @staticmethod
    def _safe_float(val, default=0.0):
        try:
            if val == "" or val is None:
                return default
            return float(val)
        except (ValueError, TypeError):
            return default

    def _format_results(self, indices, scores, learner_profile: dict) -> list:
        """Formats recommendation output payload with profile, scores, and explanations."""
        recommendations = []
        learner_skills = str(learner_profile.get("technical_skills", ""))
        learner_interests = str(learner_profile.get("interests", ""))

        for idx, score in zip(indices, scores):
            mentor_row = self.mentors_df.iloc[idx].to_dict()
            mentor_id = mentor_row.get("mentor_id") or mentor_row.get("_id") or f"MEN-{idx+1:03d}"

            mentor_skills = str(mentor_row.get("technical_skills", ""))
            matching_skills = find_matching_skills(
                f"{learner_skills} {learner_interests}",
                mentor_skills
            )

            explanation = self._generate_explanation(mentor_row, learner_profile, float(score), matching_skills)

            item = {
                "mentor_id": str(mentor_id),
                "name": mentor_row.get("name"),
                "job_title": mentor_row.get("job_title"),
                "company": mentor_row.get("company"),
                "professional_domain": mentor_row.get("professional_domain"),
                "areas_of_expertise": mentor_row.get("areas_of_expertise"),
                "technical_skills": mentor_skills,
                "years_of_experience": self._safe_int(mentor_row.get("years_of_experience"), 0),
                "similarity_score": round(float(score), 4),
                "matching_skills": matching_skills,
                "preferred_mentoring_domains": mentor_row.get("preferred_mentoring_domains"),
                "mentoring_mode": mentor_row.get("mentoring_mode"),
                "languages": mentor_row.get("languages"),
                "hourly_rate": self._safe_float(mentor_row.get("hourly_rate"), 0.0),
                "explanation": explanation
            }

            if mentor_row.get("_id"):
                item["_id"] = str(mentor_row.get("_id"))
            if mentor_row.get("user_id"):
                item["user_id"] = str(mentor_row.get("user_id"))
            if mentor_row.get("avatar"):
                item["avatar"] = mentor_row.get("avatar")
            if mentor_row.get("linkedIn"):
                item["linkedIn"] = mentor_row.get("linkedIn")
            if mentor_row.get("source"):
                item["source"] = mentor_row.get("source")

            recommendations.append(item)

        return recommendations

    def _generate_explanation(self, mentor: dict, learner: dict, score: float, matching_skills: list) -> str:
        """Generates dynamic, human-interpretable rationale for why this mentor was recommended."""
        mentor_name = str(mentor.get("name", "Mentor")).split("(")[0].strip()
        domain = mentor.get("professional_domain", "Technology") or "Technology"
        expertise = str(mentor.get("areas_of_expertise", ""))
        experience = self._safe_int(mentor.get("years_of_experience", 0), 0)

        skills_str = ", ".join(matching_skills[:4]) if matching_skills else "shared domain focus"

        if score >= 0.4:
            strength = "Strong match"
        elif score >= 0.2:
            strength = "Great alignment"
        else:
            strength = "Complementary background"

        first_expertise = expertise.split(",")[0].strip() if expertise else "engineering"
        explanation = (
            f"{strength} in {domain}. {mentor_name} brings {experience} years of experience specializing in "
            f"{first_expertise}. Matches your interests with key skills: {skills_str}."
        )
        return explanation
