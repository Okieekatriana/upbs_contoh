/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  UserPlus, 
  Search, 
  Edit3, 
  Trash2, 
  ShieldAlert, 
  UserCheck, 
  Lock, 
  UserX,
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { User, Role } from '../types';

interface UserManagementViewProps {
  currentUser: User;
}

export default function UserManagementView({ currentUser }: UserManagementViewProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formNama, setFormNama] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRoleId, setFormRoleId] = useState('');
  const [formStatus, setFormStatus] = useState<'aktif' | 'nonaktif'>('aktif');
  const [formPassword, setFormPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const q = new URLSearchParams();
      if (search) q.append('search', search);
      if (selectedRoleFilter) q.append('roleId', selectedRoleFilter);
      if (selectedStatusFilter) q.append('status', selectedStatusFilter);

      const res = await fetch(`/api/users?${q.toString()}`, {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setUsers(data.users);
      }

      const roleRes = await fetch('/api/roles', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const roleData = await roleRes.json();
      if (roleData.status === 'success') {
        setRoles(roleData.roles);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, selectedRoleFilter, selectedStatusFilter]);

  const handleOpenCreate = () => {
    setEditId(null);
    setFormNama('');
    setFormUsername('');
    setFormEmail('');
    setFormRoleId(roles[1]?.id || '2'); // default Pengelola
    setFormStatus('aktif');
    setFormPassword('');
    setFormError('');
    setFormSuccess('');
    setShowModal(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditId(user.id);
    setFormNama(user.nama);
    setFormUsername(user.username);
    setFormEmail(user.email);
    setFormRoleId(user.roleId);
    setFormStatus(user.status);
    setFormPassword(''); // blank unless renewing
    setFormError('');
    setFormSuccess('');
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formNama || !formUsername || !formEmail) {
      setFormError('Nama umum, username, dan email dinas wajib diisi.');
      return;
    }

    const payload: any = {
      nama: formNama,
      username: formUsername,
      email: formEmail,
      roleId: formRoleId,
      status: formStatus
    };

    if (formPassword) {
      payload.password = formPassword;
    } else if (!editId) {
      setFormError('Sandi awal wajib dilampirkan untuk pengguna baru.');
      return;
    }

    try {
      const url = editId ? `/api/users/${editId}` : '/api/users';
      const method = editId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.id}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.status === 'success') {
        setFormSuccess(editId ? 'Profil pegawai berhasil diperbarui.' : 'Pegawai baru terdaftar.');
        setTimeout(() => {
          setShowModal(false);
          fetchUsers();
        }, 1200);
      } else {
        setFormError(data.message || 'Gagal menyimpan data.');
      }
    } catch (err) {
      setFormError('Gangguan interaksi API server.');
    }
  };

  const handleDeleteUser = async (id: string, nama: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus data kepegawaian untuk "${nama}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        alert('Pengguna berhasil dihapus.');
        fetchUsers();
      } else {
        alert(data.message || 'Sistem membatalkan penghapusan.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper header action lines */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
            <Lock className="h-5 w-5 text-emerald-650" />
            <span>Manajemen Pengguna & Otorisasi Hak Akses</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Daftarkan personil fungsional, definisikan kredensial, dan sesuaikan peran unit kerja (Role Base Access Control).
          </p>
        </div>
        
        {currentUser.role === 'Administrator' && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition shadow-sm cursor-pointer shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>Tambah Pegawai Baru</span>
          </button>
        )}
      </div>

      {/* Filter Options */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
        <div className="relative md:col-span-2">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </span>
          <input
            type="text"
            placeholder="Cari berdasarkan nama, email, NIP atau username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 placeholder-slate-400 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-semibold"
          />
        </div>

        <div>
          <select
            value={selectedRoleFilter}
            onChange={(e) => setSelectedRoleFilter(e.target.value)}
            className="block w-full py-2.5 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-bold"
          >
            <option value="">Semua Jabatan / Role</option>
            {roles.map(r => (
              <option key={r.id} value={r.id}>{r.nama}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="block w-full py-2.5 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-bold"
          >
            <option value="">Semua Status Keaktifan</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Non-Aktif</option>
          </select>
        </div>
      </div>

      {/* Database grid panel representation */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs text-slate-700">
            <thead className="bg-slate-50/75 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-4">Pegawai / Profil</th>
                <th className="px-6 py-4">NIP / Username</th>
                <th className="px-5 py-4">Alamat Surat Elektronik</th>
                <th className="px-6 py-4">Wewenang Role</th>
                <th className="px-6 py-4 text-center">Status Dinas</th>
                {currentUser.role === 'Administrator' && <th className="px-6 py-4 text-right">Kelola</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 font-bold text-slate-400 font-sans">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Menghubungi Pusat Komputasi Kepegawaian...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-bold">
                    <FolderOpen className="h-10 w-10 mx-auto mb-2 text-slate-305" />
                    Belum ada kecocokan data pegawai dalam database.
                  </td>
                </tr>
              ) : (
                users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/75 transition-all">
                    <td className="px-6 py-4 flex items-center gap-3">
                      <img 
                        src={u.foto_profil} 
                        alt={u.nama} 
                        className="w-8 h-8 rounded-full border border-slate-200 object-cover shadow-xs"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <p className="font-extrabold text-slate-850 text-sm">{u.nama}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-bold">Didaftar: {new Date(u.createdAt).toLocaleDateString('id-ID')}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-650">
                      {u.username}
                    </td>
                    <td className="px-5 py-4 font-bold text-slate-600">
                      {u.email}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2.5 py-0.5 text-[10px] font-extrabold rounded-full ${
                        u.role === 'Administrator' ? 'bg-blue-50 text-blue-700 border border-blue-250' :
                        u.role === 'Pengelola UPBS' ? 'bg-emerald-50 text-emerald-700 border border-emerald-250' :
                        u.role === 'Pimpinan' ? 'bg-purple-50 text-purple-700 border border-purple-250' :
                        'bg-slate-105 text-slate-600 border border-slate-200'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-extrabold rounded-lg ${
                        u.status === 'aktif' ? 'text-emerald-700 bg-emerald-50 border border-emerald-100' : 'text-red-700 bg-red-50 border border-red-100'
                      }`}>
                        {u.status === 'aktif' ? <UserCheck className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                        {u.status === 'aktif' ? 'Aktif' : 'Disuspend'}
                      </span>
                    </td>
                    {currentUser.role === 'Administrator' && (
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2.5">
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="px-2.5 py-1.5 text-slate-705 hover:bg-slate-50 bg-white border border-slate-200 rounded-lg flex items-center gap-1 transition-all cursor-pointer text-[10px] font-extrabold shadow-sm"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </button>
                          {currentUser.id !== u.id && (
                            <button
                              onClick={() => handleDeleteUser(u.id, u.nama)}
                              className="px-2.5 py-1.5 text-red-700 hover:text-white bg-white hover:bg-red-650 border border-red-200 hover:border-red-650 rounded-lg flex items-center gap-1 transition-all cursor-pointer text-[10px] font-extrabold shadow-sm"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Static RBAC Rules notice cards for SPBE support */}
      <div className="bg-white border border-slate-200 p-4.5 rounded-xl shadow-xs flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-500 space-y-1">
          <p className="font-extrabold text-slate-800">Catatan Keamanan SPBE Kementan RI:</p>
          <p className="font-medium">Sistem merekam setiap operasi pengubahan profile, penyetelan role, dan inisiasi user baru dalam log terisolasi. Log audit ini tidak dapat dimanipulasi oleh administrator umum sekalipun demi kredibilitas asersi audit pemerintah.</p>
        </div>
      </div>

      {/* CRUD User Dialog Modal (Conditional Slide over Layout) */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl p-6 relative overflow-hidden animate-scale-up space-y-5 text-slate-700">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">
                {editId ? 'Ubah Informasi Pegawai Dinas' : 'Daftarkan Pegawai UPBS Baru'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 font-semibold">Semua data formulir diteruskan ke database dinas secara aman.</p>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-bold">
                {formError}
              </div>
            )}

            {formSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-bold">
                {formSuccess}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs font-bold text-slate-650">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="e.g. Dr. Ir. Joko, M.Si."
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Username (NIP / Sandi)</label>
                  <input
                    type="text"
                    required
                    disabled={!!editId}
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    placeholder="e.g. joko.pertanian"
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-bold disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Alamat Email Dinas Pegawai</label>
                <input
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="e.g. joko@pertanian.go.id"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Otoritas Jabatan (Role)</label>
                  <select
                    value={formRoleId}
                    onChange={(e) => setFormRoleId(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 rounded-lg focus:outline-none font-bold text-xs"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.nama}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Status Keaktifan</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 rounded-lg focus:outline-none font-bold text-xs"
                  >
                    <option value="aktif">Aktif Dinas</option>
                    <option value="nonaktif">Suspend (Non-Aktif)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">
                  {editId ? 'Atur Ulang Sandi Baru (Kosongkan bila tidak diubah)' : 'Kata Sandi Awal'}
                </label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg transition font-extrabold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition font-extrabold cursor-pointer"
                >
                  {editId ? 'Simpan Pembaruan' : 'Daftarkan Pegawai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
