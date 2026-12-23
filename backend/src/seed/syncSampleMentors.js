const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const Availability = require('../models/Availability');

const splitCsv = (val) => {
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  if (!val || typeof val !== 'string') return [];
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

const parseSampleName = (rawName = '') => {
  const cleaned = rawName.replace(/\s*\(Synthetic Demo\)\s*/gi, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Sample', lastName: 'Mentor' };
  if (parts.length === 1) return { firstName: parts[0], lastName: 'Mentor' };
  const lastName = parts[parts.length - 1];
  const firstName = parts.slice(0, -1).join(' ');
  return { firstName, lastName };
};

/**
 * Idempotently syncs the 55 sample mentors from ml-service/data/mentors_sample.json into MongoDB
 * without duplicating existing records. Also normalizes legacy profiles missing approvalStatus.
 */
const syncSampleMentors = async ({ log = false } = {}) => {
  // Backfill legacy MentorProfiles missing approvalStatus / source / isActive
  await MentorProfile.updateMany(
    { approvalStatus: { $exists: false } },
    [
      {
        $set: {
          approvalStatus: { $cond: [{ $eq: ['$isApproved', false] }, 'pending', 'approved'] },
          isActive: { $ifNull: ['$isActive', true] },
          source: { $ifNull: ['$source', 'sample'] },
        },
      },
    ]
  );

  const samplePath = path.resolve(__dirname, '../../../ml-service/data/mentors_sample.json');
  if (!fs.existsSync(samplePath)) {
    if (log) console.warn(`Sample mentors file not found at ${samplePath}`);
    return { created: 0, skipped: 0, totalSamples: 0 };
  }

  const raw = fs.readFileSync(samplePath, 'utf-8');
  const sampleMentors = JSON.parse(raw);

  // The loop below asks the database once per sample mentor, and on a serverless
  // host each of those is a round trip. Once the corpus is complete there is
  // nothing to do, so answer with one count and return: a cold start costs two
  // queries instead of a hundred and eleven.
  const alreadySynced = await MentorProfile.countDocuments({ sampleMentorId: { $exists: true } });
  if (alreadySynced >= sampleMentors.length) {
    if (log) console.log(`✅ Sample mentors already present (${alreadySynced} of ${sampleMentors.length})`);
    return { created: 0, skipped: alreadySynced, totalSamples: sampleMentors.length };
  }

  let created = 0;
  let skipped = 0;

  for (let idx = 0; idx < sampleMentors.length; idx++) {
    const m = sampleMentors[idx];
    const sampleId = m.mentor_id;
    const sampleEmail = `${String(sampleId).toLowerCase()}@sample.empowerher.org`;

    // Check if already synced via sampleMentorId or email to prevent duplicates
    const existingProfile = await MentorProfile.findOne({ sampleMentorId: sampleId });
    if (existingProfile) {
      skipped++;
      continue;
    }

    let user = await User.findOne({ email: sampleEmail });
    const { firstName, lastName } = parseSampleName(m.name);

    if (!user) {
      user = await User.create({
        firstName,
        lastName,
        email: sampleEmail,
        password: 'SampleMentor#2026!',
        role: 'mentor',
        bio: m.career_guidance || '',
        isActive: true,
        isEmailVerified: true,
      });
    }

    const existingForUser = await MentorProfile.findOne({ user: user._id });
    if (existingForUser) {
      if (!existingForUser.sampleMentorId) {
        existingForUser.sampleMentorId = sampleId;
        existingForUser.source = 'sample';
        await existingForUser.save();
      }
      skipped++;
      continue;
    }

    const expertiseList = splitCsv(m.areas_of_expertise);
    const skillsList = splitCsv(m.technical_skills);
    const domainList = splitCsv(m.professional_domain);
    const preferredList = splitCsv(m.preferred_mentoring_domains);
    const languageList = splitCsv(m.languages);

    const headlineText = `${m.job_title || 'Tech Mentor'} at ${m.company || 'EmpowerHer Network'}`.slice(0, 120);
    const rating = Number((4.6 + ((idx % 5) * 0.1)).toFixed(1));

    await MentorProfile.create({
      user: user._id,
      sampleMentorId: sampleId,
      source: 'sample',
      headline: headlineText,
      expertise: expertiseList.length > 0 ? expertiseList : ['Software Engineering'],
      domains: domainList,
      preferredMentoringDomains: preferredList,
      skills: skillsList,
      company: m.company || '',
      jobTitle: m.job_title || '',
      yearsOfExperience: Number(m.years_of_experience) || 0,
      hourlyRate: Number(m.hourly_rate) || 0,
      currency: 'USD',
      languages: languageList.length > 0 ? languageList : ['English'],
      about: m.career_guidance || '',
      careerGuidance: m.career_guidance || '',
      mentoringMode: m.mentoring_mode || '1-on-1 Video Call',
      averageRating: rating,
      totalReviews: 5 + (idx % 20),
      totalSessions: 8 + (idx % 25),
      isApproved: true,
      approvalStatus: 'approved',
      isActive: true,
    });

    // Seed default weekly availability if none exists
    const existingAvailCount = await Availability.countDocuments({ mentor: user._id });
    if (existingAvailCount === 0) {
      const dayA = (idx % 5) + 1; // Mon-Fri
      const dayB = ((idx + 2) % 5) + 1;
      const slots = [{ mentor: user._id, dayOfWeek: dayA, startTime: '16:00', endTime: '18:00', isActive: true }];
      if (dayB !== dayA) {
        slots.push({ mentor: user._id, dayOfWeek: dayB, startTime: '14:00', endTime: '16:00', isActive: true });
      }
      await Availability.insertMany(slots);
    }

    created++;
  }

  if (log) {
    console.log(`✅ Sample mentors synced: ${created} created, ${skipped} already present (total ${sampleMentors.length})`);
  }

  return { created, skipped, totalSamples: sampleMentors.length };
};

module.exports = { syncSampleMentors };
