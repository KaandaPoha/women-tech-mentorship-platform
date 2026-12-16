# EmpowerHer Synthetic Demonstration Dataset

This directory contains synthetic datasets created for the Machine Learning Mentor Recommendation Module of the EmpowerHer Women in Tech Mentorship Platform.

> **Notice:** All profiles, names, and contact details are purely synthetic and created specifically for algorithm evaluation, demonstration, and benchmarking without relying on external real-world personal data.

---

## Files

1. `mentors_sample.csv` & `mentors_sample.json`:
   - 55 comprehensive, diverse mentor profiles spanning 10 key technical domains.
2. `learners_sample.csv` & `learners_sample.json`:
   - 12 realistic learner query profiles representing different career transition pathways and skill levels.

---

## Mentor Profile Schema

| Field | Type | Description | Example |
| :--- | :--- | :--- | :--- |
| `mentor_id` | String | Unique synthetic identifier | `MEN-001` |
| `name` | String | Demonstration mentor name | `Dr. Sarah Chen (Synthetic Demo)` |
| `technical_skills` | String | Comma-delimited list of technical skills and tools | `Python, PyTorch, Transformers, BERT, HuggingFace` |
| `years_of_experience` | Integer | Total years in industry/academia | `10` |
| `professional_domain` | String | Broad technology domain | `Artificial Intelligence & ML` |
| `areas_of_expertise` | String | Deep technical focus areas | `Natural Language Processing, Large Language Models` |
| `career_guidance` | String | Areas of mentorship and guidance offered | `Transitioning from academia to industry AI research` |
| `preferred_mentoring_domains` | String | Specialized mentoring tracks | `Career Transition into AI, NLP Research` |
| `mentoring_mode` | String | Format of mentorship | `1-on-1 Video Call, Resume Review, Code Review` |
| `languages` | String | Spoken languages | `English, Mandarin` |
| `hourly_rate` | Number | Rate in USD (`0` for free/volunteer mentorship) | `0` |
| `company` | String | Demonstration company / organization | `DeepNLP Labs` |
| `job_title` | String | Professional title | `Principal NLP Research Scientist` |

---

## Learner Profile Schema

| Field | Type | Description | Example |
| :--- | :--- | :--- | :--- |
| `learner_id` | String | Unique synthetic identifier | `LEA-001` |
| `name` | String | Demonstration learner name | `Maya Johnson (Learner Test)` |
| `technical_skills` | String | Current technical skillset | `Python, Pandas, Scikit-learn, Basic PyTorch` |
| `interests` | String | Primary areas of interest | `Natural Language Processing, Large Language Models` |
| `career_goals` | String | Short and long-term career goals | `Transition to Machine Learning Engineer in NLP` |
| `preferred_domains` | String | Target industry domain | `Artificial Intelligence & ML` |
| `experience_level` | String | Current experience stage | `Beginner / Junior (1 year)` |
| `preferred_mentoring_mode` | String | Desired format | `1-on-1 Video Call, Resume Review` |

---

## Data Quality Assurance

- **Zero Missing Values:** All required fields are validated non-null.
- **Unique Primary Keys:** Checked for uniqueness across all `mentor_id` and `learner_id` entries.
- **Dual Representation:** CSV and JSON files are guaranteed 1-to-1 parity via automated verification scripts.
