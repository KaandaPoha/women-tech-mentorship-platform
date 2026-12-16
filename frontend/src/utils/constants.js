const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const configuredOrigin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/+$/, '');

// VITE_API_ORIGIN is the deployment convenience: a host can hand over the
// backend's own URL and the /api prefix is added here. VITE_API_BASE_URL still
// wins when it is set, which is what local development uses.
export const API_BASE_URL = configuredBase
  || (configuredOrigin ? `${configuredOrigin}/api` : 'http://localhost:5000/api');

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
