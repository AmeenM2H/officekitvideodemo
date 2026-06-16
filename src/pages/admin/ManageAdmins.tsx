import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Save, Trash2, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../lib/supabase';

interface AdminProfile {
  id: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

const emptyForm = { email: '', password: '', role: 'admin' as UserRole };

export function ManageAdmins() {
  const { sessionToken, profile } = useAuth();
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadAdmins = useCallback(async () => {
    if (!sessionToken) return;
    setLoading(true);
    setError('');

    const { data, error: listError } = await supabase.rpc('admin_list_profiles', {
      p_token: sessionToken,
    });

    if (listError) {
      setError(listError.message);
      setLoading(false);
      return;
    }

    setAdmins((data as AdminProfile[]) ?? []);
    setLoading(false);
  }, [sessionToken]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    if (!form.email.trim() || !form.password.trim()) {
      setError('Email and password are required.');
      return;
    }

    setSaving(true);
    setError('');

    if (editingId) {
      const { error: updateError } = await supabase.rpc('admin_update_profile', {
        p_token: sessionToken,
        p_profile_id: editingId,
        p_email: form.email.trim(),
        p_password: form.password,
        p_role: form.role,
      });
      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }
    } else {
      const { error: createError } = await supabase.rpc('admin_create_profile', {
        p_token: sessionToken,
        p_email: form.email.trim(),
        p_password: form.password,
        p_role: form.role,
      });
      if (createError) {
        setError(createError.message);
        setSaving(false);
        return;
      }
    }

    resetForm();
    await loadAdmins();
    setSaving(false);
  };

  const handleEdit = (admin: AdminProfile) => {
    setEditingId(admin.id);
    setForm({ email: admin.email, password: admin.password, role: admin.role });
  };

  const handleDelete = async (id: string) => {
    if (!sessionToken) return;
    if (!confirm('Delete this user? They will no longer be able to sign in.')) return;

    const { error: deleteError } = await supabase.rpc('admin_delete_profile', {
      p_token: sessionToken,
      p_profile_id: id,
    });

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    if (editingId === id) resetForm();
    await loadAdmins();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Admin Users</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Create and edit login accounts stored in the database.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
          {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {editingId ? 'Edit User' : 'Create New User'}
        </h3>
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
              placeholder="user@officekit.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="text"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none font-mono"
              placeholder="plain password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
            >
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>
          <div className="md:col-span-4 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update User' : 'Create User'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="w-5 h-5 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">{admins.length} user{admins.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Email</th>
                <th className="px-6 py-4 font-medium">Password</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admins.map((admin) => (
                <tr key={admin.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">
                    {admin.email}
                    {admin.id === profile?.id && (
                      <span className="ml-2 text-xs text-brand-600 font-semibold">(you)</span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-600">{admin.password}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                        admin.role === 'admin'
                          ? 'bg-green-50 text-green-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {admin.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(admin)}
                        className="px-3 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(admin.id)}
                        disabled={admin.id === profile?.id}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md disabled:opacity-30"
                        title="Delete user"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
