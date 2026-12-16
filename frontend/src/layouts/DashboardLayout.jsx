import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Navbar from '../components/common/Navbar';

const DashboardLayout = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isLearner = user?.role === 'learner';
  const isMentor = user?.role === 'mentor';
  const isAdmin = user?.role === 'admin';

  const navLinks = isLearner
    ? [
        { label: 'Overview', to: '/learner/dashboard' },
        { label: 'My Bookings', to: '/learner/bookings' },
        { label: 'Messages', to: '/learner/messages' },
        { label: 'My Wallet', to: '/learner/wallet' },
        { label: 'Certificates', to: '/learner/certificates' },
        { label: 'My Profile & Goals', to: '/learner/profile' },
      ]
    : isMentor
    ? [
        { label: 'Overview', to: '/mentor/dashboard' },
        { label: 'Session Requests', to: '/mentor/bookings' },
        { label: 'Messages', to: '/mentor/messages' },
        { label: 'Earnings & Wallet', to: '/mentor/wallet' },
        { label: 'Availability', to: '/mentor/availability' },
        { label: 'Mentor Profile', to: '/mentor/profile' },
      ]
    : [
        { label: 'Admin Dashboard', to: '/admin/dashboard' },
        { label: 'Manage Mentors', to: '/admin/mentors' },
        { label: 'Manage Users', to: '/admin/users' },
        { label: 'All Sessions', to: '/admin/sessions' },
        { label: 'Wallet Ledger', to: '/admin/wallets' },
        { label: 'Message Oversight', to: '/admin/messages' },
        { label: 'Manage Resources', to: '/admin/resources' },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="md:col-span-1">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm sticky top-24">
              <div className="flex items-center space-x-3 pb-4 mb-4 border-b border-slate-100">
                <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-lg">
                  {user?.firstName?.[0] || 'U'}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">{user?.fullName || `${user?.firstName} ${user?.lastName}`}</h4>
                  <span className="text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-brand-50 text-brand-600">
                    {user?.role}
                  </span>
                </div>
              </div>

              <nav className="space-y-1">
                {navLinks.map((link) => {
                  const isActive = location.pathname === link.to;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                        isActive
                          ? 'bg-brand-50 text-brand-700 font-bold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main Content Area */}
          <section className="md:col-span-3">
            <Outlet />
          </section>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
