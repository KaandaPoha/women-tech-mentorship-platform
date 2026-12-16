import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from './Button';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2.5">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-rose-400 flex items-center justify-center text-white font-black text-xl shadow-md">
                W
              </span>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-brand-600 to-slate-900 bg-clip-text text-transparent">
                EmpowerHer Mentorship
              </span>
            </Link>

            <div className="hidden md:flex items-center space-x-6 text-sm font-medium text-slate-600">
              <Link to="/mentors" className="hover:text-brand-600 transition">
                Find Mentors
              </Link>
              <Link to="/become-a-mentor" className="hover:text-brand-600 transition">
                Become a Mentor
              </Link>
              <Link to="/resources" className="hover:text-brand-600 transition">
                Resources
              </Link>
            </div>
          </div>

          {/* Right actions */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                {user?.role === 'learner' && (
                  <Link
                    to="/learner/dashboard"
                    className="text-sm font-semibold text-slate-700 hover:text-brand-600 transition"
                  >
                    Dashboard
                  </Link>
                )}
                {user?.role === 'mentor' && (
                  <Link
                    to="/mentor/dashboard"
                    className="text-sm font-semibold text-slate-700 hover:text-brand-600 transition"
                  >
                    Mentor Portal
                  </Link>
                )}
                {user?.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="text-sm font-semibold text-rose-600 hover:text-rose-700 transition"
                  >
                    Admin
                  </Link>
                )}

                <div className="flex items-center space-x-3 pl-3 border-l border-slate-200">
                  <span className="text-sm font-medium text-slate-800">
                    {user?.firstName}
                  </span>
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Join Platform
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900"
            >
              ☰
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 px-4 pt-3 pb-4 space-y-2 bg-white">
          <Link to="/mentors" className="block py-2 text-slate-700 font-medium">
            Find Mentors
          </Link>
          <Link to="/become-a-mentor" className="block py-2 text-slate-700 font-medium">
            Become a Mentor
          </Link>
          <Link to="/resources" className="block py-2 text-slate-700 font-medium">
            Resources
          </Link>
          {isAuthenticated ? (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <Link to={`/${user?.role || 'learner'}/dashboard`} className="block py-2 text-slate-700 font-medium">
                Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left py-2 text-rose-600 font-medium"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <Link to="/login" className="block py-2 text-brand-600 font-semibold">
                Sign In
              </Link>
              <Link to="/register" className="block py-2 text-brand-600 font-semibold">
                Join Platform
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
