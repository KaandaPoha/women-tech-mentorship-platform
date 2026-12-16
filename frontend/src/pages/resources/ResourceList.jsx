import React, { useState, useEffect } from 'react';
import { resourceApi } from '../../api/resource.api';
import ResourceCard from '../../components/resources/ResourceCard';
import ResourceFilters from '../../components/resources/ResourceFilters';
import Pagination from '../../components/common/Pagination';
import Loader from '../../components/common/Loader';
import { useDebounce } from '../../hooks/useDebounce';

const ResourceList = () => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const debouncedSearch = useDebounce(searchTerm, 400);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 9,
        search: debouncedSearch || undefined,
        category: selectedCategory || undefined,
        difficulty: selectedDifficulty || undefined,
      };

      const res = await resourceApi.getResources(params);
      if (res.success) {
        setResources(res.data || []);
        setTotalPages(res.pagination?.pages || 1);
        setTotalCount(res.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load resources:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [debouncedSearch, selectedCategory, selectedDifficulty, currentPage]);

  const handleLike = async (id) => {
    try {
      const res = await resourceApi.toggleLike(id);
      if (res.success) {
        setResources((prev) =>
          prev.map((r) =>
            r._id === id
              ? {
                  ...r,
                  likes: res.data.isLiked
                    ? [...(r.likes || []), 'me']
                    : (r.likes || []).slice(0, -1),
                }
              : r
          )
        );
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  const handleReset = () => {
    setSelectedCategory('');
    setSelectedDifficulty('');
    setSearchTerm('');
    setCurrentPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Curated Tech Learning Resources
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Explore {totalCount} handpicked books, courses, tutorials, and guides recommended by mentors.
        </p>
      </div>

      <div className="mb-6 relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-400">
          🔍
        </span>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by title, topic, or keyword..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        <aside className="lg:col-span-1">
          <ResourceFilters
            selectedCategory={selectedCategory}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              setCurrentPage(1);
            }}
            selectedDifficulty={selectedDifficulty}
            onSelectDifficulty={(diff) => {
              setSelectedDifficulty(diff);
              setCurrentPage(1);
            }}
            onReset={handleReset}
          />
        </aside>

        <main className="lg:col-span-3">
          {loading ? (
            <Loader text="Loading resources..." />
          ) : resources.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <p className="text-slate-500 font-medium">No resources match your filters.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {resources.map((resource) => (
                  <ResourceCard key={resource._id} resource={resource} onLike={handleLike} />
                ))}
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(p) => setCurrentPage(p)}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default ResourceList;
