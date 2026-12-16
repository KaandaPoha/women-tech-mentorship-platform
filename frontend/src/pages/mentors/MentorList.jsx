import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mentorApi } from '../../api/mentor.api';
import MentorCard from '../../components/mentor/MentorCard';
import MentorFilters from '../../components/mentor/MentorFilters';
import MentorSearchBar from '../../components/mentor/MentorSearchBar';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { useDebounce } from '../../hooks/useDebounce';

const MentorList = () => {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExpertise, setSelectedExpertise] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [minExperience, setMinExperience] = useState('');
  const [minRating, setMinRating] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const debouncedSearch = useDebounce(searchTerm, 350);
  const debouncedSkills = useDebounce(skillsFilter, 350);

  const fetchMentors = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 9,
        search: debouncedSearch || undefined,
        expertise: selectedExpertise || undefined,
        skills: debouncedSkills || undefined,
        minExperience: minExperience || undefined,
        minRating: minRating || undefined,
      };

      const res = await mentorApi.getMentors(params);
      if (res.success) {
        setMentors(res.data || []);
        setTotalPages(res.pagination?.pages || 1);
        setTotalCount(res.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load mentors', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentors();
  }, [debouncedSearch, debouncedSkills, selectedExpertise, minExperience, minRating, currentPage]);

  const handleResetFilters = () => {
    setSelectedExpertise('');
    setSkillsFilter('');
    setMinExperience('');
    setMinRating('');
    setSearchTerm('');
    setCurrentPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Browse Tech Mentors
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Discover {totalCount} approved mentors across engineering, AI, product, and systems architecture.
          </p>
        </div>
        <Link to="/become-a-mentor">
          <Button variant="outline" size="sm">
            Become a Mentor →
          </Button>
        </Link>
      </div>

      <div className="mb-6">
        <MentorSearchBar
          value={searchTerm}
          onChange={(val) => {
            setSearchTerm(val);
            setCurrentPage(1);
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Filters sidebar */}
        <aside className="lg:col-span-1">
          <MentorFilters
            selectedExpertise={selectedExpertise}
            onSelectExpertise={(exp) => {
              setSelectedExpertise(exp);
              setCurrentPage(1);
            }}
            skillsFilter={skillsFilter}
            onChangeSkills={(val) => {
              setSkillsFilter(val);
              setCurrentPage(1);
            }}
            minExperience={minExperience}
            onSelectMinExperience={(exp) => {
              setMinExperience(exp);
              setCurrentPage(1);
            }}
            minRating={minRating}
            onSelectMinRating={(r) => {
              setMinRating(r);
              setCurrentPage(1);
            }}
            onReset={handleResetFilters}
          />
        </aside>

        {/* Mentors grid */}
        <main className="lg:col-span-3">
          {loading ? (
            <Loader text="Finding mentors..." />
          ) : mentors.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <p className="text-slate-500 font-medium">No mentors match your criteria. Try adjusting filters.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {mentors.map((mentor) => (
                  <MentorCard key={mentor._id} mentor={mentor} />
                ))}
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => setCurrentPage(page)}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default MentorList;
