"""
Text preprocessing and feature extraction module for mentor recommendation.
"""

import re
import string

# Standard technical stop words to omit from generic prose while preserving tech terms
COMMON_STOP_WORDS = {
    "a", "an", "the", "and", "or", "in", "on", "at", "to", "for", "with", "by", "of",
    "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "do",
    "does", "did", "from", "as", "about", "into", "through", "during", "before", "after",
    "above", "below", "up", "down", "in", "out", "off", "over", "under", "again", "further",
    "then", "once", "here", "there", "when", "where", "why", "how", "all", "any", "both",
    "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", "only",
    "own", "same", "so", "than", "too", "very", "can", "will", "just", "should", "now"
}

def clean_text(text: str) -> str:
    """Cleans, normalizes, and tokenizes input text while preserving technical tokens like C++, .NET, CI/CD."""
    if not text or not isinstance(text, str):
        return ""

    # Replace forward slashes, dashes, commas with space for general splitting
    cleaned = re.sub(r'[/,_&|]', ' ', text)
    # Convert to lowercase
    cleaned = cleaned.lower()
    # Normalize extra whitespaces
    tokens = [t.strip(string.punctuation) for t in cleaned.split() if t.strip(string.punctuation)]
    # Filter out stop words
    filtered_tokens = [t for t in tokens if t not in COMMON_STOP_WORDS and len(t) > 1]
    return " ".join(filtered_tokens)

def build_mentor_feature_text(mentor: dict) -> str:
    """
    Constructs a rich weighted textual representation for a mentor profile.
    Gives higher weight to technical skills, areas of expertise, and preferred domains.
    """
    skills = str(mentor.get("technical_skills", ""))
    expertise = str(mentor.get("areas_of_expertise", ""))
    domain = str(mentor.get("professional_domain", ""))
    preferred_domains = str(mentor.get("preferred_mentoring_domains", ""))
    guidance = str(mentor.get("career_guidance", ""))

    # Repeat core skills & expertise to weight them higher in TF-IDF space
    weighted_text = (
        f"{skills} {skills} "
        f"{expertise} {expertise} "
        f"{domain} "
        f"{preferred_domains} "
        f"{guidance}"
    )
    return clean_text(weighted_text)

def build_learner_feature_text(learner: dict) -> str:
    """
    Constructs a rich weighted textual representation for a learner profile.
    Prioritizes learner interests, career goals, technical skills, and preferred domains.
    """
    interests = str(learner.get("interests", ""))
    goals = str(learner.get("career_goals", ""))
    skills = str(learner.get("technical_skills", ""))
    domains = str(learner.get("preferred_domains", ""))

    # Repeat interests & goals for higher relevance weighting
    weighted_text = (
        f"{interests} {interests} "
        f"{goals} "
        f"{skills} "
        f"{domains}"
    )
    return clean_text(weighted_text)

def find_matching_skills(learner_skills_text: str, mentor_skills_text: str) -> list:
    """Extracts overlapping technical skill tokens between a learner and a mentor."""
    if not learner_skills_text or not mentor_skills_text:
        return []

    learner_tokens = set(clean_text(learner_skills_text).split())
    mentor_tokens = set(clean_text(mentor_skills_text).split())

    overlap = learner_tokens.intersection(mentor_tokens)
    return sorted(list(overlap))
