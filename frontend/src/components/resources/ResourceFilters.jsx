import React from 'react';

const CATEGORIES = [
  'Machine Learning',
  'Data Science',
  'Web Development',
  'Cloud Computing',
  'Leadership',
  'Interview Prep',
];

const ResourceFilters = ({ selectedCategory, onSelectCategory, selectedDifficulty, onSelectDifficulty, onReset }) => {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h4 className="font-bold text-slate-800 text-sm">Filter Resources</h4>
        <button onClick={onReset} className="text-xs font-semibold text-brand-600 hover:text-brand-700">
          Reset
        </button>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Category</label>
        <div className="space-y-1">
          {CATEGORIES.map((cat) => (
            <label key={cat} className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="category"
                checked={selectedCategory === cat}
                onChange={() => onSelectCategory(cat)}
                className="text-brand-600 focus:ring-brand-500"
              />
              <span>{cat}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Difficulty</label>
        <select
          value={selectedDifficulty}
          onChange={(e) => onSelectDifficulty(e.target.value)}
          className="w-full text-xs font-medium border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800"
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>
    </div>
  );
};

export default ResourceFilters;
