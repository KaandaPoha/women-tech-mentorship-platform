const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const configuredOrigin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/+$/, '');

// A host may hand over its own hostname without a scheme (Render's
// RENDER_EXTERNAL_HOSTNAME does), so add one: https for a real host, http for
// localhost, so a bare value works either way.
const withScheme = (value) => {
  if (!value || /^https?:\/\//i.test(value)) return value;
  return `${/^(localhost|127\.0\.0\.1)/i.test(value) ? 'http' : 'https'}://${value}`;
};

// VITE_API_ORIGIN is the deployment convenience: a host can hand over the
// backend's own URL and the /api prefix is added here. VITE_API_BASE_URL still
// wins when it is set, which is what local development uses.
//
// With neither set, a production build falls back to the relative `/api`. That is
// the right answer on every host where the API serves the build itself (Vercel,
// the share-link tunnel), because the path resolves against whatever domain the
// host handed out — no env var to set, nothing to update when the URL changes.
// `npm run dev` keeps pointing at the API on :5000.
const defaultBase = import.meta.env.PROD ? '/api' : 'http://localhost:5000/api';

export const API_BASE_URL = configuredBase
  || (configuredOrigin ? `${withScheme(configuredOrigin)}/api` : defaultBase);

export const DOMAINS = [
  'Artificial Intelligence & ML',
  'Software Engineering',
  'Cloud Architecture & DevOps',
  'Data Science & Analytics',
  'Cybersecurity & InfoSec',
  'Mobile Development',
  'Product Management',
  'UI/UX Design',
  'Career Transition',
  'Tech Leadership & Management',
];

export const EXPERTISE_LIST = [
  'Machine Learning',
  'Deep Learning',
  'Natural Language Processing',
  'Computer Vision',
  'Full Stack Development',
  'Backend Engineering',
  'Frontend Architecture',
  'DevOps & Kubernetes',
  'Cloud Infrastructure (AWS/GCP/Azure)',
  'System Design',
  'Database Optimization',
  'Security Architecture',
  'Product Strategy',
  'Technical Writing',
];

export const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
