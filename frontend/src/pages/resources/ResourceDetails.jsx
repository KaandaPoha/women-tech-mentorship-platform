import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { resourceApi } from '../../api/resource.api';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';

const ResourceDetails = () => {
  const { id } = useParams();
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResource = async () => {
      try {
        const res = await resourceApi.getResourceById(id);
        if (res.success) {
          setResource(res.data);
        }
      } catch (err) {
        console.error('Failed to fetch resource details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchResource();
  }, [id]);

  if (loading) return <Loader fullScreen />;
  if (!resource) {
    return <div className="text-center py-20 text-slate-500">Resource not found.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link to="/resources" className="text-xs font-bold text-brand-600 hover:text-brand-700 mb-6 inline-block">
        ← Back to all resources
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100">
            {resource.category}
          </span>
          <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-100 text-slate-700">
            {resource.difficulty} level
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
          {resource.title}
        </h1>

        <div className="flex items-center space-x-3 text-xs text-slate-500 pb-4 border-b border-slate-100">
          <span>Type: <strong>{resource.type}</strong></span>
          <span>•</span>
          <span>Added by: <strong>{resource.addedBy ? `${resource.addedBy.firstName} ${resource.addedBy.lastName}` : 'Platform Team'}</strong></span>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {resource.description}
        </p>

        {resource.tags?.length > 0 && (
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Tags</h4>
            <div className="flex flex-wrap gap-1.5">
              {resource.tags.map((tag, idx) => (
                <span key={idx} className="text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
          <span className="text-sm text-slate-500">❤️ {resource.likes?.length || 0} Learners found this helpful</span>
          <a href={resource.url} target="_blank" rel="noopener noreferrer">
            <Button variant="primary" size="lg">
              Open Resource Link ↗
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
};

export default ResourceDetails;
