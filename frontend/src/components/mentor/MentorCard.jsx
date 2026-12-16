import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../common/Button';

const MentorCard = ({ mentor }) => {
  const user = mentor?.user || {};
  const fullName = user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Tech Mentor';
  const avatar = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=fce7f3&color=be185d`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
      <div>
        <div className="flex items-start space-x-4 mb-4">
          <img
            src={avatar}
            alt={fullName}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shadow-sm"
          />
          <div>
            <h3 className="font-bold text-slate-900 group-hover:text-brand-600 transition text-lg">
              {fullName}
            </h3>
            <p className="text-sm font-medium text-slate-500">
              {mentor.jobTitle ? `${mentor.jobTitle} at ${mentor.company}` : mentor.headline}
            </p>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-amber-500 font-bold text-xs">★ {mentor.averageRating?.toFixed(1) || '5.0'}</span>
              <span className="text-slate-400 text-xs">({mentor.totalReviews || 0} reviews)</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500 text-xs">{mentor.yearsOfExperience || 0}+ yrs exp</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed">
          {mentor.about || mentor.headline || 'Passionate about mentoring and empowering women in technology.'}
        </p>

        {/* Expertise tags */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {mentor.expertise?.slice(0, 3).map((exp, idx) => (
            <span
              key={idx}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700"
            >
              {exp}
            </span>
          ))}
          {mentor.skills?.slice(0, 2).map((skill, idx) => (
            <span
              key={idx}
              className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-xs text-slate-400 uppercase font-semibold">Rate</span>
          <p className="text-base font-extrabold text-slate-900">
            {mentor.hourlyRate === 0 ? 'Free' : `$${mentor.hourlyRate}/hr`}
          </p>
        </div>
        <Link to={`/mentors/${mentor._id || user._id}`}>
          <Button variant="primary" size="sm">
            View Profile
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default MentorCard;
