import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { fetchUsers, updateUser } from '../../features/admin/adminSlice';

const UsersTab = () => {
  const [search, setSearch] = useState('');
  const dispatch = useDispatch();
  const { users, usersStatus } = useSelector((state) => state.admin);
  const { user: currentUser } = useSelector((state) => state.auth);

  useEffect(() => {
    const timeout = setTimeout(() => dispatch(fetchUsers({ search })), 300);
    return () => clearTimeout(timeout);
  }, [search, dispatch]);

  const handleToggleActive = async (u) => {
    const result = await dispatch(updateUser({ id: u._id, updates: { isActive: !u.isActive } }));
    if (updateUser.fulfilled.match(result)) {
      toast.success(u.isActive ? 'User deactivated' : 'User reactivated');
    } else {
      toast.error(result.payload || 'Failed to update user');
    }
  };

  const handleToggleRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    const result = await dispatch(updateUser({ id: u._id, updates: { role: nextRole } }));
    if (updateUser.fulfilled.match(result)) {
      toast.success(`${u.name} is now ${nextRole}`);
    } else {
      toast.error(result.payload || 'Failed to update user');
    }
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm mb-4 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />

      {usersStatus === 'loading' && <p className="text-gray-500">Loading...</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-sm bg-white border border-gray-200 rounded-lg overflow-hidden">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-t border-gray-100">
                <td className="px-4 py-2">{u.name}</td>
                <td className="px-4 py-2 text-gray-500">{u.email}</td>
                <td className="px-4 py-2 capitalize">{u.role}</td>
                <td className="px-4 py-2">
                  <span className={u.isActive ? 'text-green-700' : 'text-red-600'}>
                    {u.isActive ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td className="px-4 py-2 space-x-2">
                  {u._id !== currentUser.id && (
                    <>
                      <button
                        onClick={() => handleToggleActive(u)}
                        className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700"
                      >
                        {u.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                      <button
                        onClick={() => handleToggleRole(u)}
                        className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700"
                      >
                        {u.role === 'admin' ? 'Demote' : 'Make admin'}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsersTab;
