"""
Demonstration script showing live TF-IDF recommendations for different learner queries.
"""

import os
import sys
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app import app

client = app.test_client()

def test_query(title, payload):
    print("=" * 80)
    print(f"QUERY: {title}")
    print("PAYLOAD:")
    print(json.dumps(payload, indent=2))
    print("-" * 80)

    res = client.post("/recommend", data=json.dumps(payload), content_type="application/json")
    data = json.loads(res.data)

    print(f"STATUS CODE: {res.status_code}")
    print(f"COUNT RETURNED: {data.get('count')}")
    print("TOP RECOMMENDATIONS:")
    for i, rec in enumerate(data.get("recommendations", []), 1):
        print(f"  {i}. [{rec['similarity_score']:.4f}] {rec['name']} ({rec['job_title']} at {rec['company']})")
        print(f"     Domain: {rec['professional_domain']}")
        print(f"     Matching Skills: {rec['matching_skills']}")
        print(f"     Explanation: {rec['explanation']}\n")

if __name__ == "__main__":
    # Test Case 1: Machine Learning & NLP
    test_query(
        "Aspiring NLP / LLM Engineer",
        {
            "interests": "Natural Language Processing, Large Language Models, Generative AI",
            "technical_skills": "Python, PyTorch, HuggingFace, Transformers",
            "career_goals": "Transition from Data Analyst to NLP Research & Application Engineer",
            "preferred_domains": "Artificial Intelligence & ML",
            "top_n": 5
        }
    )

    # Test Case 2: Cloud & DevOps / SRE
    test_query(
        "Cloud Platform & SRE Aspirant",
        {
            "interests": "Kubernetes, Cloud Infrastructure, High Availability, Microservices",
            "technical_skills": "Terraform, Docker, AWS, Prometheus, Go",
            "career_goals": "Become a Staff Site Reliability Engineer",
            "preferred_domains": "Cloud Architecture & DevOps",
            "top_n": 5
        }
    )

    # Test Case 3: Cybersecurity
    test_query(
        "Application Security Specialist",
        {
            "interests": "Ethical Hacking, Penetration Testing, AppSec, OWASP",
            "technical_skills": "Burp Suite, Wireshark, Linux, Python",
            "career_goals": "Break into Cybersecurity defense and ethical hacking",
            "preferred_domains": "Cybersecurity & InfoSec",
            "top_n": 5
        }
    )
