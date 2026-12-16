"""
Comprehensive Unit & Integration Test Suite for ML Mentor Recommender & Flask Service.
"""

import os
import sys
import unittest
import json

# Add ml-service root to Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from recommender.mentor_recommender import MentorRecommender
from app import app

class TestMentorRecommender(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
        data_path = os.path.join(base_dir, "data", "mentors_sample.json")
        cls.recommender = MentorRecommender(data_path)
        cls.client = app.test_client()

    def test_recommender_initialization(self):
        self.assertTrue(self.recommender.is_fitted)
        self.assertGreaterEqual(len(self.recommender.mentors_df), 50)

    def test_nlp_learner_recommendations(self):
        learner = {
            "interests": "Natural Language Processing, Large Language Models, Sentiment Analysis",
            "technical_skills": "Python, PyTorch, Transformers, HuggingFace",
            "career_goals": "Transition into Machine Learning Engineer specializing in NLP",
            "preferred_domains": "Artificial Intelligence & ML"
        }
        recs = self.recommender.recommend(learner, top_n=5)
        self.assertEqual(len(recs), 5)
        self.assertGreater(recs[0]["similarity_score"], 0.2)

        # Check top recommendation is an NLP/AI specialist
        top_rec = recs[0]
        nlp_keywords = ["nlp", "language", "ai", "intelligence", "transformers"]
        combined_text = (top_rec["technical_skills"] + " " + top_rec["areas_of_expertise"]).lower()
        self.assertTrue(any(kw in combined_text for kw in nlp_keywords))

    def test_computer_vision_learner_recommendations(self):
        learner = {
            "interests": "Computer Vision, Object Detection, YOLO, Image Processing",
            "technical_skills": "Python, OpenCV, PyTorch, CUDA",
            "career_goals": "Perception engineer at an autonomous vehicle or robotics firm",
            "preferred_domains": "Artificial Intelligence & ML"
        }
        recs = self.recommender.recommend(learner, top_n=5)
        self.assertEqual(len(recs), 5)

        top_rec = recs[0]
        cv_keywords = ["vision", "opencv", "yolo", "detection", "imaging"]
        combined_text = (top_rec["technical_skills"] + " " + top_rec["areas_of_expertise"]).lower()
        self.assertTrue(any(kw in combined_text for kw in cv_keywords))

    def test_devops_sre_learner_recommendations(self):
        learner = {
            "interests": "Kubernetes, Infrastructure as Code, CI/CD, Observability",
            "technical_skills": "Terraform, Docker, AWS, Prometheus, Linux",
            "career_goals": "Transition to Site Reliability Engineer or Cloud Platform Architect",
            "preferred_domains": "Cloud Architecture & DevOps"
        }
        recs = self.recommender.recommend(learner, top_n=5)
        self.assertEqual(len(recs), 5)

        top_rec = recs[0]
        self.assertEqual(top_rec["professional_domain"], "Cloud Architecture & DevOps")

    def test_frontend_learner_recommendations(self):
        learner = {
            "interests": "Frontend Architecture, React, TypeScript, Design Systems",
            "technical_skills": "JavaScript, Next.js, CSS, HTML5",
            "career_goals": "Senior Frontend Engineer and Web Architect",
            "preferred_domains": "Software Engineering"
        }
        recs = self.recommender.recommend(learner, top_n=5)
        self.assertEqual(len(recs), 5)

        top_rec = recs[0]
        fe_keywords = ["frontend", "react", "web", "typescript", "ui"]
        combined_text = (top_rec["technical_skills"] + " " + top_rec["areas_of_expertise"]).lower()
        self.assertTrue(any(kw in combined_text for kw in fe_keywords))

    def test_cybersecurity_learner_recommendations(self):
        learner = {
            "interests": "Ethical Hacking, Penetration Testing, AppSec, OWASP",
            "technical_skills": "Burp Suite, Wireshark, Linux, Python",
            "career_goals": "Application Security Specialist or Threat Analyst",
            "preferred_domains": "Cybersecurity & InfoSec"
        }
        recs = self.recommender.recommend(learner, top_n=5)
        self.assertEqual(len(recs), 5)

        top_rec = recs[0]
        self.assertEqual(top_rec["professional_domain"], "Cybersecurity & InfoSec")

    def test_no_duplicate_recommendations(self):
        learner = {
            "interests": "Full Stack Web Development, Python, React",
            "technical_skills": "Python, JavaScript, Django",
            "career_goals": "Full Stack Engineer"
        }
        recs = self.recommender.recommend(learner, top_n=5)
        ids = [r["mentor_id"] for r in recs]
        self.assertEqual(len(ids), len(set(ids)), "Found duplicate mentor IDs in recommendations!")

    def test_empty_learner_input(self):
        recs = self.recommender.recommend({}, top_n=5)
        self.assertEqual(len(recs), 5)
        # Should not crash and return 5 baseline recommendations

    def test_flask_health_endpoint(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(data["status"], "healthy")
        self.assertGreaterEqual(data["total_mentors_indexed"], 50)

    def test_flask_recommend_endpoint_success(self):
        payload = {
            "interests": ["Machine Learning", "NLP"],
            "technical_skills": ["Python", "PyTorch"],
            "career_goals": "NLP Research Scientist",
            "preferred_domains": "Artificial Intelligence & ML",
            "top_n": 5
        }
        response = self.client.post(
            "/recommend",
            data=json.dumps(payload),
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["success"])
        self.assertEqual(data["count"], 5)
        self.assertEqual(len(data["recommendations"]), 5)

        # Check fields in recommendation items
        first = data["recommendations"][0]
        self.assertIn("mentor_id", first)
        self.assertIn("similarity_score", first)
        self.assertIn("matching_skills", first)
        self.assertIn("explanation", first)

    def test_flask_recommend_endpoint_invalid_content_type(self):
        response = self.client.post("/recommend", data="not json")
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertFalse(data["success"])

    def test_dynamic_mentors_payload_recommendation(self):
        dynamic_mentors = [
            {
                "mentor_id": "65f000000000000000000001",
                "_id": "65f000000000000000000001",
                "name": "Dr. Maya Quantum",
                "technical_skills": "Qiskit, Quantum Computing, Python, Linear Algebra",
                "areas_of_expertise": "Quantum Algorithms, Quantum Error Correction",
                "professional_domain": "Quantum Computing",
                "career_guidance": "Entering quantum computing research and engineering",
                "preferred_mentoring_domains": "Quantum Software",
                "years_of_experience": 9,
                "hourly_rate": 0,
                "company": "QuantumLabs",
                "job_title": "Principal Quantum Scientist",
                "source": "external"
            },
            {
                "mentor_id": "65f000000000000000000002",
                "_id": "65f000000000000000000002",
                "name": "Jane Frontend",
                "technical_skills": "React, CSS, HTML",
                "areas_of_expertise": "Frontend Architecture",
                "professional_domain": "Web Development",
                "career_guidance": "UI engineering",
                "preferred_mentoring_domains": "Frontend",
                "years_of_experience": 6,
                "hourly_rate": 0,
                "company": "WebCorp",
                "job_title": "Staff Frontend Engineer",
                "source": "sample"
            }
        ]
        payload = {
            "interests": ["Quantum Algorithms", "Quantum Error Correction"],
            "technical_skills": ["Qiskit", "Python"],
            "career_goals": "Quantum Computing Scientist",
            "preferred_domains": ["Quantum Computing"],
            "top_n": 2,
            "mentors": dynamic_mentors
        }
        response = self.client.post(
            "/recommend",
            data=json.dumps(payload),
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["success"])
        self.assertEqual(data["corpus_source"], "mongodb_payload")
        self.assertEqual(data["recommendations"][0]["mentor_id"], "65f000000000000000000001")
        self.assertEqual(data["recommendations"][0]["name"], "Dr. Maya Quantum")

if __name__ == "__main__":
    unittest.main()
