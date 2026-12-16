const { ML_SERVICE_URL } = require('../config/env');
const { getApprovedMentorsForML } = require('./mentorSearch.service');

const tokenize = (text) =>
  String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1);

/**
 * Service communicating with Python Flask ML Recommender Service.
 * Dynamically injects all approved & active MongoDB mentors (both sample & newly approved).
 */
class RecommendationService {
  /**
   * Request content-based recommendations from the ML microservice.
   * Gracefully falls back to database skill/keyword matching if the ML service is offline.
   */
  static async getRecommendations(learnerData, topN = 5) {
    const approvedMentors = await getApprovedMentorsForML();
    const mentorById = new Map(approvedMentors.map((m) => [m.mentor_id, m]));

    const payload = {
      interests: learnerData.interests || [],
      technical_skills: learnerData.skills || [],
      career_goals: learnerData.careerGoals || '',
      preferred_domains: learnerData.interests || [],
      top_n: topN,
      mentors: approvedMentors,
    };

    try {
      const response = await fetch(`${ML_SERVICE_URL}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        const mlResult = await response.json();
        if (mlResult.success && Array.isArray(mlResult.recommendations)) {
          const enriched = mlResult.recommendations.map((rec) => {
            const dbMentor = mentorById.get(String(rec.mentor_id));
            return {
              ...rec,
              _id: dbMentor?._id || rec._id || rec.mentor_id,
              user_id: dbMentor?.user_id || rec.user_id,
              avatar: dbMentor?.avatar || rec.avatar || '',
              linkedIn: dbMentor?.linkedIn || rec.linkedIn || '',
              source: dbMentor?.source || rec.source || 'external',
            };
          });

          return {
            source: 'ml_service',
            total_indexed: approvedMentors.length,
            count: enriched.length,
            recommendations: enriched,
          };
        }
      }
    } catch (err) {
      console.warn(
        `[ML Service Warning] Could not reach ML service at ${ML_SERVICE_URL}: ${err.message}. Using fallback.`
      );
    }

    // Fallback: Score approved & active MongoDB mentors directly by token overlap
    const learnerTokens = new Set([
      ...tokenize((learnerData.interests || []).join(' ')),
      ...tokenize((learnerData.skills || []).join(' ')),
      ...tokenize(learnerData.careerGoals || ''),
    ]);

    const scored = approvedMentors.map((m) => {
      const mentorText = `${m.technical_skills} ${m.areas_of_expertise} ${m.professional_domain} ${m.career_guidance} ${m.preferred_mentoring_domains}`;
      const mentorTokens = new Set(tokenize(mentorText));
      const skillTokens = new Set(tokenize(m.technical_skills));

      const overlap = [...learnerTokens].filter((t) => mentorTokens.has(t));
      const skillOverlap = [...learnerTokens].filter((t) => skillTokens.has(t));
      const rawScore =
        learnerTokens.size > 0
          ? Math.min(0.98, overlap.length / Math.max(3, learnerTokens.size))
          : Math.min(0.95, 0.5 + (m.average_rating || 4.5) * 0.08);

      return {
        ...m,
        similarity_score: Number(rawScore.toFixed(4)),
        matching_skills: skillOverlap.slice(0, 5),
        explanation:
          overlap.length > 0
            ? `Matches your profile in ${overlap.slice(0, 4).join(', ')} with ${m.years_of_experience} years of experience.`
            : `Top-rated mentor specializing in ${m.areas_of_expertise.split(',')[0] || m.professional_domain}.`,
      };
    });

    scored.sort((a, b) => b.similarity_score - a.similarity_score || b.average_rating - a.average_rating);
    const topResults = scored.slice(0, topN);

    return {
      source: 'fallback_database',
      total_indexed: approvedMentors.length,
      count: topResults.length,
      recommendations: topResults,
    };
  }
}

module.exports = RecommendationService;
