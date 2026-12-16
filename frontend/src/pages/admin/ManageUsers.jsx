import React, { useState, useEffect } from 'react';
import { userApi } from '../../api/user.api';
import Button from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import Loader from '../../components/common/Loader';
import { useDebounce } from '../../hooks/useDebounce';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const debouncedSearch = useDebounce(searchTerm, 400);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await userApi.getAllUsers({
        page: currentPage,
        limit: 10,
        search: debouncedSearch || undefined,
        role: selectedRole || undefined,
      });
      if (res.success) {
        setUsers(res.data || []);
        setTotalPages(res.pagination?.pages || 1);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [debouncedSearch, selectedRole, currentPage]);

  const handleToggleStatus = async (userId) => {
    try {
      const res = await userApi.toggleUserStatus(userId);
      if (res.success) {
        setUsers((prev) =>
          prev.map((u) => (u._id === userId ? { ...u, isActive: res.data.isActive } : u))
        );
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle user status');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manage Platform Users</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review accounts, verify credentials, and manage platform permissions.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search by name or email..."
          className="flex-grow text-xs border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white shadow-sm"
        />

        <select
          value={selectedRole}
          onChange={(e) => {
            setSelectedRole(e.target.value);
            setCurrentPage(1);
          }}
          className="text-xs border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-700"
        >
          <option value="">All Roles</option>
          <option value="learner">Learner</option>
          <option value="mentor">Mentor</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? (
        <Loader text="Loading user accounts..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {users.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">
                        {user.firstName} {user.lastName}
                      </div>
                      <div className="text-slate-400 text-[11px]">{user.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          user.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {user.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => handleToggleStatus(user._id)}
                        className={`text-xs font-semibold hover:underline ${
                          user.isActive ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {user.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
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
    </div>
  );
};

export default ManageUsers;
