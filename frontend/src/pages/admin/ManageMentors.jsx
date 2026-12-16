import React, { useState, useEffect } from 'react';
import { mentorApi } from '../../api/mentor.api';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import Loader from '../../components/common/Loader';
import { useDebounce } from '../../hooks/useDebounce';
import { DOMAINS, EXPERTISE_LIST } from '../../utils/constants';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  avatar: '',
  headline: '',
  jobTitle: '',
  company: '',
  yearsOfExperience: 3,
  hourlyRate: 0,
  linkedIn: '',
  about: '',
  expertise: ['Software Engineering'],
  domains: [],
  skillsText: '',
  approvalStatus: 'approved',
};

const ManageMentors = () => {
  const [mentors, setMentors] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState('all'); // all | pending | approved | rejected | inactive
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingMentor, setEditingMentor] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [rejectModalMentor, setRejectModalMentor] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const debouncedSearch = useDebounce(searchTerm, 350);

  const fetchMentors = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 12,
        search: debouncedSearch || undefined,
      };
      if (statusTab === 'inactive') {
        params.isActive = 'false';
      } else if (statusTab !== 'all') {
        params.approvalStatus = statusTab;
      }

      const res = await mentorApi.getAdminMentors(params);
      if (res.success) {
        setMentors(res.data || []);
        setCounts(res.counts || { pending: 0, approved: 0, rejected: 0, inactive: 0 });
        setTotalPages(res.pagination?.pages || 1);
      }
    } catch (err) {
      console.error('Error fetching admin mentors:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMentors();
  }, [debouncedSearch, statusTab, currentPage]);

  const openCreateModal = () => {
    setEditingMentor(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (mentor) => {
    const u = mentor.user || {};
    setEditingMentor(mentor);
    setFormData({
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      email: u.email || '',
      password: '',
      avatar: u.avatar || '',
      headline: mentor.headline || '',
      jobTitle: mentor.jobTitle || '',
      company: mentor.company || '',
      yearsOfExperience: mentor.yearsOfExperience || 0,
      hourlyRate: mentor.hourlyRate || 0,
      linkedIn: mentor.linkedIn || '',
      about: mentor.about || u.bio || '',
      expertise: mentor.expertise || [],
      domains: mentor.domains || [],
      skillsText: (mentor.skills || []).join(', '),
      approvalStatus: mentor.approvalStatus || (mentor.isApproved ? 'approved' : 'pending'),
    });
    setFormError('');
    setFormModalOpen(true);
  };

  const toggleFormArray = (field, item) => {
    setFormData((prev) => {
      const arr = prev[field] || [];
      return {
        ...prev,
        [field]: arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item],
      };
    });
  };

  const handleSaveMentor = async (e) => {
    e.preventDefault();
    setFormError('');

    if (formData.expertise.length === 0) {
      setFormError('Please select at least one area of expertise.');
      return;
    }

    setSubmitting(true);
    try {
      const skills = formData.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        avatar: formData.avatar.trim(),
        headline: formData.headline.trim(),
        jobTitle: formData.jobTitle.trim(),
        company: formData.company.trim(),
        yearsOfExperience: parseInt(formData.yearsOfExperience, 10) || 0,
        hourlyRate: parseFloat(formData.hourlyRate) || 0,
        linkedIn: formData.linkedIn.trim(),
        about: formData.about.trim(),
        bio: formData.about.trim(),
        expertise: formData.expertise,
        domains: formData.domains,
        skills,
      };

      if (editingMentor) {
        payload.approvalStatus = formData.approvalStatus;
        payload.isApproved = formData.approvalStatus === 'approved';
        await mentorApi.adminUpdateMentor(editingMentor._id, payload);
      } else {
        if (formData.password) payload.password = formData.password;
        payload.isApproved = true;
        await mentorApi.adminCreateMentor(payload);
      }

      setFormModalOpen(false);
      fetchMentors();
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.errors?.[0]?.msg || data?.message || 'Failed to save mentor profile.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await mentorApi.approveMentor(id);
      fetchMentors();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve mentor');
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectModalMentor) return;
    try {
      await mentorApi.rejectMentor(rejectModalMentor._id, rejectionReason);
      setRejectModalMentor(null);
      setRejectionReason('');
      fetchMentors();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject mentor');
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await mentorApi.toggleMentorStatus(id);
      fetchMentors();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle mentor status');
    }
  };

  const handleDelete = async (mentor) => {
    const name = `${mentor.user?.firstName || ''} ${mentor.user?.lastName || ''}`.trim() || 'this mentor';
    if (!window.confirm(`Delete mentor profile for ${name}? This cannot be undone.`)) return;
    try {
      await mentorApi.deleteMentor(mentor._id);
      fetchMentors();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete mentor');
    }
  };

  const tabs = [
    { key: 'all', label: 'All Mentors' },
    { key: 'pending', label: `Pending Approval (${counts.pending})` },
    { key: 'approved', label: `Approved (${counts.approved})` },
    { key: 'rejected', label: `Rejected (${counts.rejected})` },
    { key: 'inactive', label: `Deactivated (${counts.inactive})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Mentors</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review external mentor applications, approve or reject profiles, add mentors manually, and control AI recommendation eligibility.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={openCreateModal}>
          + Add New Mentor
        </Button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setStatusTab(tab.key);
              setCurrentPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              statusTab === tab.key
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-brand-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search mentors by name, email, company, skills, or expertise..."
          className="w-full text-xs border border-slate-300 rounded-xl px-4 py-2.5 bg-white shadow-sm"
        />
      </div>

      {loading ? (
        <Loader text="Loading mentor directory..." />
      ) : mentors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No mentors found in this category.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Mentor</th>
                  <th className="px-4 py-3">Expertise & Skills</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {mentors.map((mentor) => {
                  const u = mentor.user || {};
                  const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Mentor';
                  const avatar =
                    u.avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=fce7f3&color=be185d`;
                  const isMentorActive = mentor.isActive !== false && u.isActive !== false;
                  const status = mentor.approvalStatus || (mentor.isApproved ? 'approved' : 'pending');

                  return (
                    <tr key={mentor._id} className="hover:bg-slate-50/50 align-top">
                      <td className="px-4 py-3.5">
                        <div className="flex items-start space-x-3">
                          <img
                            src={avatar}
                            alt={fullName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900">{fullName}</div>
                            <div className="text-[11px] text-slate-500">{u.email}</div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              {mentor.jobTitle || mentor.headline}
                              {mentor.company ? ` • ${mentor.company}` : ''} ({mentor.yearsOfExperience || 0} yrs)
                            </div>
                            <span className="inline-block mt-1 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                              {mentor.source || 'external'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="flex flex-wrap gap-1 mb-1">
                          {mentor.expertise?.slice(0, 3).map((exp, i) => (
                            <span
                              key={i}
                              className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-50 text-brand-700"
                            >
                              {exp}
                            </span>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {mentor.skills?.slice(0, 4).map((skill, i) => (
                            <span
                              key={i}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 space-y-1">
                        <div>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full capitalize ${
                              status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : status === 'rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <div>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              isMentorActive
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {isMentorActive ? 'Active' : 'Deactivated'}
                          </span>
                        </div>
                        {mentor.rejectionReason && status === 'rejected' && (
                          <p className="text-[10px] text-rose-600 max-w-[160px] truncate" title={mentor.rejectionReason}>
                            Reason: {mentor.rejectionReason}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                        {status !== 'approved' && (
                          <button
                            onClick={() => handleApprove(mentor._id)}
                            className="font-bold text-emerald-600 hover:underline"
                          >
                            Approve
                          </button>
                        )}
                        {status !== 'rejected' && (
                          <button
                            onClick={() => {
                              setRejectModalMentor(mentor);
                              setRejectionReason('');
                            }}
                            className="font-bold text-amber-600 hover:underline"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(mentor)}
                          className="font-semibold text-brand-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleStatus(mentor._id)}
                          className={`font-semibold hover:underline ${
                            isMentorActive ? 'text-slate-600' : 'text-emerald-600'
                          }`}
                        >
                          {isMentorActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDelete(mentor)}
                          className="font-semibold text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(p) => setCurrentPage(p)}
          />
        </div>
      )}

      {/* Add / Edit Mentor Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingMentor ? 'Edit Mentor Profile' : 'Add New Mentor'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveMentor} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="admin-firstName"
              label="First Name"
              required
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
            <Input
              id="admin-lastName"
              label="Last Name"
              required
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="admin-email"
              label="Email Address"
              type="email"
              required
              disabled={Boolean(editingMentor)}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            {!editingMentor && (
              <Input
                id="admin-password"
                label="Initial Password (optional)"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Min 6 chars (auto-generated if blank)"
              />
            )}
            {editingMentor && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Approval Status
                </label>
                <select
                  value={formData.approvalStatus}
                  onChange={(e) => setFormData({ ...formData, approvalStatus: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="admin-jobTitle"
              label="Job Title"
              value={formData.jobTitle}
              onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
            />
            <Input
              id="admin-company"
              label="Company"
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              id="admin-exp"
              label="Years Experience"
              type="number"
              min="0"
              value={formData.yearsOfExperience}
              onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
            />
            <Input
              id="admin-rate"
              label="Hourly Rate (USD)"
              type="number"
              min="0"
              value={formData.hourlyRate}
              onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
            />
            <Input
              id="admin-avatar"
              label="Profile Photo URL"
              type="url"
              value={formData.avatar}
              onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="admin-headline"
              label="Headline"
              value={formData.headline}
              onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
            />
            <Input
              id="admin-linkedin"
              label="LinkedIn URL"
              type="url"
              value={formData.linkedIn}
              onChange={(e) => setFormData({ ...formData, linkedIn: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Professional Bio
            </label>
            <textarea
              rows={3}
              value={formData.about}
              onChange={(e) => setFormData({ ...formData, about: e.target.value })}
              className="w-full text-xs border border-slate-300 rounded-xl p-3"
            />
          </div>

          <Input
            id="admin-skills"
            label="Skills (comma-separated)"
            value={formData.skillsText}
            onChange={(e) => setFormData({ ...formData, skillsText: e.target.value })}
            placeholder="Python, PyTorch, Kubernetes, System Design"
          />

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Expertise <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EXPERTISE_LIST.map((exp) => {
                const selected = formData.expertise.includes(exp);
                return (
                  <button
                    key={exp}
                    type="button"
                    onClick={() => toggleFormArray('expertise', exp)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      selected
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {exp}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Industry Domains
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DOMAINS.map((dom) => {
                const selected = formData.domains.includes(dom);
                return (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => toggleFormArray('domains', dom)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                      selected
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {dom}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
            <Button variant="ghost" size="md" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md" loading={submitting}>
              {editingMentor ? 'Save Changes' : 'Create Mentor'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectModalMentor)}
        onClose={() => setRejectModalMentor(null)}
        title="Reject Mentor Application"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <p className="text-xs text-slate-600">
            Provide an optional reason for rejecting{' '}
            <strong>
              {rejectModalMentor?.user?.firstName} {rejectModalMentor?.user?.lastName}
            </strong>
            . They will remain hidden from mentor discovery and AI recommendations.
          </p>
          <textarea
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="e.g. Please complete your bio and add specific technical skills before reapplying."
            className="w-full text-xs border border-slate-300 rounded-xl p-3"
          />
          <div className="flex justify-end space-x-2">
            <Button variant="ghost" size="sm" onClick={() => setRejectModalMentor(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageMentors;
