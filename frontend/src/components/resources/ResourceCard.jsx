import React from 'react';
import Button from '../common/Button';

const ResourceCard = ({ resource, onLike }) => {
  const typeIcons = {
    article: '📄',
    video: '🎥',
    course: '🎓',
    tutorial: '💻',
    book: '📚',
    podcast: '🎙️',
    tool: '🛠️',
  };

  const difficultyColors = {
    beginner: 'bg-emerald-50 text-emerald-700',
    intermediate: 'bg-amber-50 text-amber-700',
    advanced: 'bg-purple-50 text-purple-700',
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-bold flex items-center space-x-1.5 text-slate-700">
            <span>{typeIcons[resource.type] || '📄'}</span>
            <span className="uppercase text-xs tracking-wider">{resource.type}</span>
          </span>
          <span className={`text-xs uppercase font-extrabold px-2.5 py-0.5 rounded-full ${difficultyColors[resource.difficulty] || 'bg-slate-100'}`}>
            {resource.difficulty}
          </span>
        </div>

        <h3 className="font-bold text-slate-900 text-base mb-2 line-clamp-1 hover:text-brand-600 transition">
          <a href={resource.url} target="_blank" rel="noopener noreferrer">
            {resource.title}
          </a>
        </h3>

        <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
          {resource.description}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-4">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-brand-50 text-brand-700">
            {resource.category}
          </span>
          {resource.tags?.slice(0, 2).map((tag, idx) => (
            <span key={idx} className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <button
          onClick={() => onLike && onLike(resource._id)}
          className="text-xs text-slate-500 hover:text-brand-600 font-semibold flex items-center space-x-1"
        >
          <span>❤️</span>
          <span>{resource.likes?.length || 0}</span>
        </button>

        <a href={resource.url} target="_blank" rel="noopener noreferrer">
          <Button variant="secondary" size="sm">
            Access Resource →
          </Button>
        </a>
      </div>
    </div>
  );
};

export default ResourceCard;
