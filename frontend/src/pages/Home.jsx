import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { mentorApi } from '../api/mentor.api';
import MentorCard from '../components/mentor/MentorCard';
import Button from '../components/common/Button';
import Loader from '../components/common/Loader';

const Home = () => {
  const [featuredMentors, setFeaturedMentors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await mentorApi.getFeaturedMentors();
        if (res.success) {
          setFeaturedMentors(res.data || []);
        }
      } catch (err) {
        console.error('Error fetching featured mentors:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/60 to-white py-20 sm:py-28 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-100/70 text-brand-800 text-xs font-bold tracking-wide uppercase mb-6">
            ✨ Bridging the Gender Gap in Tech
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            Learn, Grow, and Lead with Inspiring <span className="text-brand-600">Women Mentors</span>
          </h1>
          <p className="mt-6 text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Connect 1-on-1 with industry leaders in Machine Learning, Cloud Architecture, Data Science, and Engineering. Accelerated career transitions backed by smart matching.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/mentors">
              <Button variant="primary" size="lg" className="w-full sm:w-auto shadow-lg shadow-brand-500/20">
                Explore Mentors 🚀
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="outline" size="lg" className="w-full sm:w-auto">
                Join as a Learner
              </Button>
            </Link>
            <Link to="/become-a-mentor">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                Apply as a Mentor
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          <div className="p-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="w-12 h-12 bg-pink-100 text-brand-600 rounded-xl flex items-center justify-center text-2xl mx-auto mb-4">
              🎯
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-2">Smart Skill & Goal Matching</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Find mentors aligned with your exact career ambitions, programming languages, and industry domains.
            </p>
          </div>

          <div className="p-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center text-2xl mx-auto mb-4">
              📅
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-2">Seamless 1-on-1 Scheduling</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Book dedicated time slots with calendar availability, integrated reminders, and meeting coordinates.
            </p>
          </div>

          <div className="p-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center text-2xl mx-auto mb-4">
              💡
            </div>
            <h3 className="font-bold text-slate-900 text-lg mb-2">Curated Tech Resources</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Access handpicked books, tutorials, roadmaps, and guides recommended by verified engineering mentors.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Mentors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Featured Mentors</h2>
            <p className="text-sm text-slate-500 mt-1">Leading engineers and researchers ready to support your tech journey.</p>
          </div>
          <Link to="/mentors" className="text-sm font-bold text-brand-600 hover:text-brand-700">
            View All Mentors →
          </Link>
        </div>

        {loading ? (
          <Loader />
        ) : featuredMentors.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
            <p className="text-slate-500 font-medium">Mentors are loading or onboarding. Explore our directory!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredMentors.map((mentor) => (
              <MentorCard key={mentor._id} mentor={mentor} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
