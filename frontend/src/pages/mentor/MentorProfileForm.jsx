import React, { useState, useEffect } from 'react';
import { mentorApi } from '../../api/mentor.api';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { DOMAINS, EXPERTISE_LIST } from '../../utils/constants';

const MentorProfileForm = () => {
  const [formData, setFormData] = useState({
    headline: '',
    jobTitle: '',
    company: '',
    yearsOfExperience: 0,
    hourlyRate: 0,
    avatar: '',
    linkedIn: '',
    about: '',
    expertise: [],
    domains: [],
    preferredMentoringDomains: [],
    skills: [],
    languages: ['English'],
  });
  const [approvalStatus, setApprovalStatus] = useState('approved');

  const [skillInput, setSkillInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await mentorApi.getMyMentorProfile();
        if (res.success && res.data) {
          const p = res.data;
          setApprovalStatus(p.approvalStatus || (p.isApproved ? 'approved' : 'pending'));
          setFormData({
            headline: p.headline || '',
            jobTitle: p.jobTitle || '',
            company: p.company || '',
            yearsOfExperience: p.yearsOfExperience || 0,
            hourlyRate: p.hourlyRate || 0,
            avatar: p.user?.avatar || '',
            linkedIn: p.linkedIn || '',
            about: p.about || '',
            expertise: p.expertise || [],
            domains: p.domains || [],
            preferredMentoringDomains: p.preferredMentoringDomains || [],
            skills: p.skills || [],
            languages: p.languages?.length ? p.languages : ['English'],
          });
        }
      } catch (err) {
        console.error('Failed to fetch mentor profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const toggleArrayItem = (field, item) => {
    const current = formData[field] || [];
    if (current.includes(item)) {
      setFormData({ ...formData, [field]: current.filter((i) => i !== item) });
    } else {
      setFormData({ ...formData, [field]: [...current, item] });
    }
  };

  const handleAddSkill = () => {
    const skill = skillInput.trim();
    if (skill && !formData.skills.includes(skill)) {
      setFormData({ ...formData, skills: [...formData.skills, skill] });
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter((s) => s !== skill),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.expertise.length === 0) {
      alert('Please select at least one area of expertise');
      return;
    }

    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await mentorApi.saveMentorProfile(formData);
      if (res.success) {
        setMessage({ type: 'success', text: 'Mentor profile updated successfully!' });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save mentor profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading your mentor profile..." />;

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm max-w-3xl space-y-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">Mentor Profile & Expertise</h2>
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full capitalize ${
              approvalStatus === 'approved'
                ? 'bg-emerald-50 text-emerald-700'
                : approvalStatus === 'rejected'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {approvalStatus}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Provide detailed technical expertise and mentoring preferences to be matched with learners.
        </p>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Input
          id="headline"
          label="Professional Headline"
          required
          value={formData.headline}
          onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
          placeholder="e.g. Senior Machine Learning Engineer at Anthropic"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="jobTitle"
            label="Current Job Title"
            value={formData.jobTitle}
            onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
            placeholder="e.g. Staff Software Engineer"
          />
          <Input
            id="company"
            label="Company / Organization"
            value={formData.company}
            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            placeholder="e.g. Google, DeepMind, Stripe"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="yearsOfExperience"
            label="Years of Experience"
            type="number"
            min="0"
            value={formData.yearsOfExperience}
            onChange={(e) =>
              setFormData({ ...formData, yearsOfExperience: parseInt(e.target.value, 10) || 0 })
            }
          />
          <Input
            id="hourlyRate"
            label="Hourly Rate in USD (0 for Volunteer Free)"
            type="number"
            min="0"
            value={formData.hourlyRate}
            onChange={(e) =>
              setFormData({ ...formData, hourlyRate: parseFloat(e.target.value) || 0 })
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="avatar"
            label="Profile Photo URL"
            type="url"
            value={formData.avatar}
            onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
            placeholder="https://example.com/photo.jpg"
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

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            About You & Mentorship Philosophy
          </label>
          <textarea
            rows={4}
            value={formData.about}
            onChange={(e) => setFormData({ ...formData, about: e.target.value })}
            placeholder="Describe your background, what you enjoy helping mentees with, and your mentoring style..."
            className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-brand-500"
          />
        </div>

        {/* Expertise Multi-select */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Core Areas of Expertise <span className="text-rose-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {EXPERTISE_LIST.map((exp) => {
              const isSelected = formData.expertise.includes(exp);
              return (
                <button
                  key={exp}
                  type="button"
                  onClick={() => toggleArrayItem('expertise', exp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    isSelected
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'
                  }`}
                >
                  {isSelected ? `✓ ${exp}` : `+ ${exp}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Industry Domains */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Industry Domains
          </label>
          <div className="flex flex-wrap gap-2">
            {DOMAINS.map((dom) => {
              const isSelected = formData.domains.includes(dom);
              return (
                <button
                  key={dom}
                  type="button"
                  onClick={() => toggleArrayItem('domains', dom)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    isSelected
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                  }`}
                >
                  {isSelected ? `✓ ${dom}` : `+ ${dom}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Skills Tag Management */}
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
              placeholder="e.g. Python, PyTorch, Kubernetes, React"
              className="flex-grow text-xs border border-slate-300 rounded-xl px-3 py-2"
            />
            <Button variant="secondary" size="sm" onClick={handleAddSkill}>
              + Add Skill
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {formData.skills.map((skill, idx) => (
              <span
                key={idx}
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

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <Button type="submit" variant="primary" size="lg" loading={saving}>
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MentorProfileForm;
