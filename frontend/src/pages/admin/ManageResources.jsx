import React, { useState, useEffect } from 'react';
import { resourceApi } from '../../api/resource.api';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';

const CATEGORIES = [
  'Machine Learning',
  'Data Science',
  'Web Development',
  'Cloud Computing',
  'Leadership',
  'Interview Prep',
  'Cybersecurity',
  'UI/UX Design',
];

const ManageResources = () => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'article',
    url: '',
    category: 'Machine Learning',
    difficulty: 'beginner',
    tags: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await resourceApi.getResources({ limit: 50 });
      if (res.success) {
        setResources(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching resources:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        tags: formData.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
      const res = await resourceApi.createResource(payload);
      if (res.success) {
        setIsModalOpen(false);
        setFormData({
          title: '',
          description: '',
          type: 'article',
          url: '',
          category: 'Machine Learning',
          difficulty: 'beginner',
          tags: '',
        });
        fetchResources();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create resource');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Learning Resources</h1>
          <p className="text-xs text-slate-500 mt-1">
            Curate, edit, and organize recommended learning materials.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)}>
          + Add New Resource
        </Button>
      </div>

      {loading ? (
        <Loader text="Loading resources..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="divide-y divide-slate-100">
            {resources.map((res) => (
              <div key={res._id} className="p-4 flex items-center justify-between hover:bg-slate-50/50">
                <div className="max-w-xl">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-50 text-brand-700">
                      {res.category}
                    </span>
                    <span className="text-xs uppercase font-extrabold text-slate-400">
                      {res.type}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">{res.title}</h4>
                  <p className="text-xs text-slate-500 line-clamp-1">{res.description}</p>
                </div>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-brand-600 hover:text-brand-700"
                >
                  Visit Link ↗
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Resource Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Learning Resource">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            id="title"
            label="Resource Title"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. Clean Code in Python"
          />

          <Input
            id="url"
            label="Resource URL"
            type="url"
            required
            value={formData.url}
            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
            placeholder="https://example.com/guide"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white"
              >
                <option value="article">Article</option>
                <option value="video">Video</option>
                <option value="course">Course</option>
                <option value="tutorial">Tutorial</option>
                <option value="book">Book</option>
                <option value="tool">Tool</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Difficulty</label>
            <select
              value={formData.difficulty}
              onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Summary of this resource and what learners will gain..."
              className="w-full text-xs border border-slate-300 rounded-xl p-3 focus:ring-brand-500"
            />
          </div>

          <Input
            id="tags"
            label="Tags (comma-separated)"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="Machine Learning, Python, PyTorch"
          />

          <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
            <Button variant="ghost" size="md" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" loading={submitting}>
              Add Resource
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageResources;
