import React from 'react';
import { EXPERTISE_LIST } from '../../utils/constants';

const POPULAR_SKILLS = ['Python', 'PyTorch', 'React', 'Kubernetes', 'AWS', 'SQL', 'Go', 'TypeScript'];

const MentorFilters = ({
  selectedExpertise,
  onSelectExpertise,
  skillsFilter = '',
  onChangeSkills,
  minExperience = '',
  onSelectMinExperience,
  minRating,
  onSelectMinRating,
  onReset,
}) => {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h4 className="font-bold text-slate-800 text-sm">Filter Mentors</h4>
        <button
          onClick={onReset}
          className="text-xs font-semibold text-brand-600 hover:text-brand-700"
        >
          Reset
        </button>
      </div>

      {/* Skills filter */}
      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
          Skills
        </label>
        <input
          type="text"
          value={skillsFilter}
          onChange={(e) => onChangeSkills(e.target.value)}
          placeholder="e.g. Python, React, AWS"
          className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800 focus:ring-brand-500 focus:border-brand-500"
        />
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {POPULAR_SKILLS.map((skill) => {
            const active = skillsFilter.toLowerCase() === skill.toLowerCase();
            return (
              <button
                key={skill}
                type="button"
                onClick={() => onChangeSkills(active ? '' : skill)}
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border transition ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-brand-300'
                }`}
              >
                {skill}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expertise filter */}
      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
          Area of Expertise
        </label>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          <label className="flex items-center space-x-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer">
            <input
              type="radio"
              name="expertise"
              checked={!selectedExpertise}
              onChange={() => onSelectExpertise('')}
              className="text-brand-600 focus:ring-brand-500 rounded border-slate-300"
            />
            <span>All Expertise</span>
          </label>
          {EXPERTISE_LIST.map((exp) => (
            <label
              key={exp}
              className="flex items-center space-x-2.5 text-xs text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <input
                type="radio"
                name="expertise"
                checked={selectedExpertise === exp}
                onChange={() => onSelectExpertise(exp)}
                className="text-brand-600 focus:ring-brand-500 rounded border-slate-300"
              />
              <span>{exp}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Experience Filter */}
      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
          Years of Experience
        </label>
        <select
          value={minExperience}
          onChange={(e) => onSelectMinExperience(e.target.value)}
          className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800 focus:ring-brand-500 focus:border-brand-500"
        >
          <option value="">Any Experience</option>
          <option value="2">2+ Years</option>
          <option value="5">5+ Years</option>
          <option value="8">8+ Years</option>
          <option value="10">10+ Years</option>
        </select>
      </div>

      {/* Rating Filter */}
      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
          Minimum Rating
        </label>
        <select
          value={minRating}
          onChange={(e) => onSelectMinRating(e.target.value)}
          className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800 focus:ring-brand-500 focus:border-brand-500"
        >
          <option value="">Any Rating</option>
          <option value="4.5">★ 4.5 & above</option>
          <option value="4.0">★ 4.0 & above</option>
          <option value="3.5">★ 3.5 & above</option>
        </select>
      </div>
    </div>
  );
};

export default MentorFilters;
