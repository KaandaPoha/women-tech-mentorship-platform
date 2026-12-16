import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-4">
            <span className="font-extrabold text-xl text-white tracking-tight">
              EmpowerHer Mentorship
            </span>
            <p className="text-sm text-slate-400 leading-relaxed">
              Empowering women and non-binary individuals in tech through 1-on-1 mentorship, career navigation, and structured growth pathways.
            </p>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Explore</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/mentors" className="hover:text-white transition">Browse Mentors</Link></li>
              <li><Link to="/resources" className="hover:text-white transition">Curated Resources</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Community</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register" className="hover:text-white transition">Become a Mentor</Link></li>
              <li><Link to="/mentors" className="hover:text-white transition">Find a Mentor</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Platform</h4>
            <p className="text-xs text-slate-400">
              Built with cutting-edge engineering and content-based recommendation technology.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-8 text-xs text-center text-slate-500">
          © {new Date().getFullYear()} Women in Tech Mentorship Platform. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
