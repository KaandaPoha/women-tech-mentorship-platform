import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mentorApi } from '../../api/mentor.api';
import { useAuth } from '../../hooks/useAuth';
import { isValidEmail, isValidPassword } from '../../utils/validators';
import { DAYS_OF_WEEK, DOMAINS, EXPERTISE_LIST } from '../../utils/constants';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const ApplyMentor = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    avatar: '',
    jobTitle: '',
    company: '',
    headline: '',
    yearsOfExperience: 3,
    hourlyRate: 0,
    linkedIn: '',
    about: '',
    expertise: [],
    domains: [],
    skills: [],
    languages: ['English'],
  });

  const [customExpertise, setCustomExpertise] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [availability, setAvailability] = useState([
    { dayOfWeek: 2, startTime: '17:00', endTime: '19:00' },
  ]);
  const [slotDay, setSlotDay] = useState(4);
  const [slotStart, setSlotStart] = useState('16:00');
  const [slotEnd, setSlotEnd] = useState('18:00');

  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleItem = (field, value) => {
    setFormData((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value],
      };
    });
  };

  const handleAddCustomExpertise = () => {
    const val = customExpertise.trim();
    if (val && !formData.expertise.includes(val)) {
      setFormData((prev) => ({ ...prev, expertise: [...prev.expertise, val] }));
      setCustomExpertise('');
    }
  };

  const handleAddSkill = () => {
    const parts = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setFormData((prev) => {
      const merged = [...prev.skills];
      parts.forEach((p) => {
        if (!merged.includes(p)) merged.push(p);
      });
      return { ...prev, skills: merged };
    });
    setSkillInput('');
  };

  const handleRemoveSkill = (skill) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleAddSlot = () => {
    if (slotStart >= slotEnd) {
      setError('Availability end time must be after start time.');
      return;
    }
    const dayNum = parseInt(slotDay, 10);
    const exists = availability.some(
      (s) => s.dayOfWeek === dayNum && s.startTime === slotStart
    );
    if (!exists) {
      setAvailability((prev) => [
        ...prev,
        { dayOfWeek: dayNum, startTime: slotStart, endTime: slotEnd },
      ]);
    }
    setError('');
  };

  const handleRemoveSlot = (idx) => {
    setAvailability((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorDetails([]);

    const issues = [];
    if (!formData.firstName.trim()) issues.push('First name is required');
    if (!formData.lastName.trim()) issues.push('Last name is required');
    if (!formData.email.trim() || !isValidEmail(formData.email.trim())) {
      issues.push('Please enter a valid email address');
    }
    if (!isValidPassword(formData.password)) {
      issues.push('Password must be at least 6 characters');
    }
    if (!formData.company.trim()) issues.push('Company or organization is required');
    if (formData.expertise.length === 0) {
      issues.push('Please select or add at least one area of expertise');
    }
    if (!formData.about.trim()) issues.push('Professional bio is required');

    if (issues.length > 0) {
      setError('Please complete all required application fields:');
      setErrorDetails(issues);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        company: formData.company.trim(),
        jobTitle: formData.jobTitle.trim(),
        headline: formData.headline.trim(),
        avatar: formData.avatar.trim(),
        linkedIn: formData.linkedIn.trim(),
        about: formData.about.trim(),
        bio: formData.about.trim(),
        yearsOfExperience: parseInt(formData.yearsOfExperience, 10) || 0,
        hourlyRate: parseFloat(formData.hourlyRate) || 0,
        availability,
      };

      const res = await mentorApi.applyAsMentor(payload);
      if (res.success) {
        if (res.data?.token && res.data?.user) {
          login(res.data.token, res.data.user);
        }
        setSubmitted(true);
      }
    } catch (err) {
      const data = err.response?.data;
      const details = Array.isArray(data?.errors)
        ? data.errors.map((item) => (typeof item === 'string' ? item : item?.msg || '')).filter(Boolean)
        : [];
      setError(data?.message || 'Failed to submit mentor application.');
      setErrorDetails(details);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-lg text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto">
            ✓
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Mentor Application Submitted!
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Thank you for applying to mentor with EmpowerHer, <strong>{formData.firstName}</strong>.
            Your profile has been saved and is currently <strong>pending administrator approval</strong>.
            Once approved, you will automatically appear in mentor discovery and AI recommendations.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Button variant="primary" size="md" onClick={() => navigate('/mentor/dashboard')}>
              Go to Mentor Portal
            </Button>
            <Link to="/mentors">
              <Button variant="outline" size="md">
                Browse Mentors
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const previewAvatar =
    formData.avatar.trim() ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      `${formData.firstName || 'M'} ${formData.lastName || 'T'}`
    )}&background=fce7f3&color=be185d`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-xs font-bold uppercase tracking-wider mb-3">
          Mentor Application
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Apply to Become an EmpowerHer Mentor
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl mx-auto">
          Share your industry expertise, support women advancing in tech, and get matched with learners through our AI mentorship platform.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-lg p-6 sm:p-8 space-y-6">
        {(error || errorDetails.length > 0) && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold space-y-1"
          >
            {error && <p>{error}</p>}
            {errorDetails.length > 0 && (
              <ul className="list-disc list-inside space-y-0.5 font-medium">
                {errorDetails.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Personal & Account Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              1. Personal & Account Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="firstName"
                label="First Name"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Ada"
              />
              <Input
                id="lastName"
                label="Last Name"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Lovelace"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="email"
                label="Email Address"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="ada@gmail.com"
              />
              <Input
                id="password"
                label="Account Password (min 6 chars)"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={previewAvatar}
                alt="Profile preview"
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
              <Input
                id="avatar"
                label="Profile Photo URL"
                type="url"
                value={formData.avatar}
                onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                placeholder="https://example.com/your-photo.jpg (optional)"
              />
            </div>
          </div>

          {/* Professional Background */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              2. Professional Background
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="jobTitle"
                label="Current Role / Job Title"
                value={formData.jobTitle}
                onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                placeholder="e.g. Staff Machine Learning Engineer"
              />
              <Input
                id="company"
                label="Company / Organization"
                required
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                placeholder="e.g. Google, Stripe, Stanford"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                id="yearsOfExperience"
                label="Years of Experience"
                type="number"
                min="0"
                max="80"
                required
                value={formData.yearsOfExperience}
                onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
              />
              <Input
                id="hourlyRate"
                label="Hourly Rate USD (0 = Free)"
                type="number"
                min="0"
                value={formData.hourlyRate}
                onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
              />
              <Input
                id="linkedIn"
                label="LinkedIn Profile URL"
                type="url"
                value={formData.linkedIn}
                onChange={(e) => setFormData({ ...formData, linkedIn: e.target.value })}
                placeholder="https://linkedin.com/in/yourprofile"
              />
            </div>

            <Input
              id="headline"
              label="Professional Headline (optional)"
              value={formData.headline}
              onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
              placeholder="e.g. Principal AI Architect & Career Mentor"
            />

            <div>
              <label htmlFor="about" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Professional Bio <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="about"
                rows={4}
                required
                value={formData.about}
                onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                placeholder="Share your career journey, key accomplishments, and what you love mentoring learners on..."
                className="w-full text-sm border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Expertise & Skills */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              3. Expertise, Domains & Skills
            </h3>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Areas of Expertise <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {EXPERTISE_LIST.map((exp) => {
                  const selected = formData.expertise.includes(exp);
                  return (
                    <button
                      key={exp}
                      type="button"
                      onClick={() => toggleItem('expertise', exp)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                        selected
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'
                      }`}
                    >
                      {selected ? `✓ ${exp}` : `+ ${exp}`}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customExpertise}
                  onChange={(e) => setCustomExpertise(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomExpertise();
                    }
                  }}
                  placeholder="Add custom expertise (e.g. Quantum Computing, Robotics)"
                  className="flex-grow text-xs border border-slate-300 rounded-xl px-3 py-2"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddCustomExpertise}>
                  + Add Expertise
                </Button>
              </div>

              {formData.expertise.filter((e) => !EXPERTISE_LIST.includes(e)).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {formData.expertise
                    .filter((e) => !EXPERTISE_LIST.includes(e))
                    .map((custom) => (
                      <span
                        key={custom}
                        className="inline-flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-brand-600 text-white"
                      >
                        <span>{custom}</span>
                        <button type="button" onClick={() => toggleItem('expertise', custom)}>
                          ✕
                        </button>
                      </span>
                    ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Industry Domains
              </label>
              <div className="flex flex-wrap gap-2">
                {DOMAINS.map((dom) => {
                  const selected = formData.domains.includes(dom);
                  return (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => toggleItem('domains', dom)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                        selected
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                      }`}
                    >
                      {selected ? `✓ ${dom}` : `+ ${dom}`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Technical Skills & Tools
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Enter skills separated by commas (e.g. Python, PyTorch, AWS)"
                  className="flex-grow text-xs border border-slate-300 rounded-xl px-3 py-2"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleAddSkill}>
                  + Add Skill
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {formData.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Weekly Availability */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              4. Weekly Availability
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Day</label>
                <select
                  value={slotDay}
                  onChange={(e) => setSlotDay(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
                >
                  {DAYS_OF_WEEK.map((day, idx) => (
                    <option key={idx} value={idx}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Start Time</label>
                <input
                  type="time"
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">End Time</label>
                <input
                  type="time"
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800"
                />
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddSlot}>
                + Add Slot
              </Button>
            </div>

            {availability.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
                {availability.map((slot, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-slate-800 w-28">
                      {DAYS_OF_WEEK[slot.dayOfWeek]}
                    </span>
                    <span className="text-slate-600 font-mono">
                      {slot.startTime} - {slot.endTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(idx)}
                      className="text-rose-500 hover:text-rose-700 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="font-bold text-brand-600 hover:underline">
                Sign In
              </Link>
            </p>
            <Button type="submit" variant="primary" size="lg" loading={loading}>
              Submit Mentor Application
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyMentor;
