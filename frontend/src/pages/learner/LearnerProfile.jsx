import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { userApi } from '../../api/user.api';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { DOMAINS, EXPERTISE_LIST } from '../../utils/constants';

const LearnerProfile = () => {
  const { user, updateUser } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    bio: '',
    background: '',
    careerGoals: '',
    interests: [],
    skills: [],
  });
  const [interestInput, setInterestInput] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await userApi.getUserProfile();
        if (res.success && res.data) {
          setFormData({
            firstName: res.data.firstName || '',
            lastName: res.data.lastName || '',
            bio: res.data.bio || '',
            background: res.data.background || '',
            careerGoals: res.data.careerGoals || '',
            interests: res.data.interests || [],
            skills: res.data.skills || [],
          });
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleAddInterest = (item) => {
    const interest = item || interestInput.trim();
    if (interest && !formData.interests.includes(interest)) {
      setFormData({ ...formData, interests: [...formData.interests, interest] });
      setInterestInput('');
    }
  };

  const handleRemoveInterest = (item) => {
    setFormData({
      ...formData,
      interests: formData.interests.filter((i) => i !== item),
    });
  };

  const handleAddSkill = (item) => {
    const skill = item || skillInput.trim();
    if (skill && !formData.skills.includes(skill)) {
      setFormData({ ...formData, skills: [...formData.skills, skill] });
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (item) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter((s) => s !== item),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await userApi.updateProfile(formData);
      if (res.success) {
        updateUser(res.data);
        setMessage({ type: 'success', text: 'Profile & goals updated successfully!' });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update profile. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading your profile..." />;

  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Learner Profile & Career Goals</h2>
        <p className="text-xs text-slate-500 mt-1">
          Keep your skills, interests, and goals updated to receive highly tailored mentor matches.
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="firstName"
            label="First Name"
            required
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
          />
          <Input
            id="lastName"
            label="Last Name"
            required
            value={formData.lastName}
            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Short Bio
          </label>
          <textarea
            rows={2}
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            placeholder="Tell mentors a bit about yourself..."
            className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Educational & Professional Background
          </label>
          <textarea
            rows={2}
            value={formData.background}
            onChange={(e) => setFormData({ ...formData, background: e.target.value })}
            placeholder="e.g. CS Student at University, Junior Front-end Engineer looking to transition into ML..."
            className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Target Career Goals
          </label>
          <textarea
            rows={3}
            value={formData.careerGoals}
            onChange={(e) => setFormData({ ...formData, careerGoals: e.target.value })}
            placeholder="What roles, skills, or promotions are you aiming for in the next 6-12 months?"
            className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-brand-500 focus:border-brand-500"
          />
        </div>

        {/* Technical Interests */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Areas of Interest / Mentoring Focus
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddInterest();
                }
              }}
              placeholder="Type an interest & hit Enter (e.g. Machine Learning, Cloud Architecture)"
              className="flex-grow text-xs border border-slate-300 rounded-xl px-3 py-2"
            />
            <Button variant="secondary" size="sm" onClick={() => handleAddInterest()}>
              + Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {formData.interests.map((item, idx) => (
              <span
                key={idx}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-100"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveInterest(item)}
                  className="text-brand-500 hover:text-brand-700"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>

          {/* Quick suggestions */}
          <div className="flex flex-wrap gap-1">
            <span className="text-[11px] text-slate-400 mr-1 self-center">Suggestions:</span>
            {DOMAINS.slice(0, 5).map((dom, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAddInterest(dom)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                + {dom}
              </button>
            ))}
          </div>
        </div>

        {/* Current Skills */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Current Technical Skills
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
              placeholder="e.g. Python, SQL, React, Git"
              className="flex-grow text-xs border border-slate-300 rounded-xl px-3 py-2"
            />
            <Button variant="secondary" size="sm" onClick={() => handleAddSkill()}>
              + Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {formData.skills.map((item, idx) => (
              <span
                key={idx}
                className="inline-flex items-center space-x-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(item)}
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
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
};

export default LearnerProfile;
