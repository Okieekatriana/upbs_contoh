/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, User as UserIcon, Lock, Landmark, Flame } from 'lucide-react';
import { User } from '../types';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      const result = await response.json();
      if (result.status === 'success') {
        localStorage.setItem('upbs_session_id', result.user.id);
        onLoginSuccess(result.user);
      } else {
        setError(result.message || 'Kredensial salah.');
      }
    } catch (err) {
      setError('Koneksi ke server terputus. Pastikan backend server berjalan.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (userType: string) => {
    switch (userType) {
      case 'admin':
        setUsername('admin');
        setPassword('admin');
        break;
      case 'pengelola':
        setUsername('pengelola');
        setPassword('pengelola123');
        break;
      case 'pimpinan':
        setUsername('pimpinan');
        setPassword('pimpinan123');
        break;
      case 'umum':
        setUsername('user umum');
        setPassword('user123');
        break;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      {/* Visual background details */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="flex justify-center items-center gap-3">
          <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-sm">S</div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">SI - UPBS</h2>
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Kementerian Pertanian</p>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500 max-w-xs mx-auto">
          Unit Pengelola Benih Sumber — BRMP Penerapan Kementerian Pertanian Republik Indonesia
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-200 rounded-2xl sm:px-10">
          <p className="mb-6 text-center text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-3">
            Sistem Informasi Audit Evaluasi Terintegrasi SPBE
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="username" className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                Username Pegawai
              </label>
              <div className="mt-1 relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <UserIcon className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white text-xs font-medium"
                  placeholder="e.g. admin"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                Kata Sandi (Password)
              </label>
              <div className="mt-1 relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white text-xs font-medium"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-505 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 transition-all cursor-pointer"
              >
                {loading ? 'Memvalidasi...' : 'Masuk Aplikasi'}
              </button>
            </div>
          </form>

          {/* Developer quick logins support */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex items-center justify-between mb-3 text-slate-400">
              <span className="text-[10px] font-bold uppercase tracking-wider">Uji Role (Prototyping)</span>
              <Flame className="h-4 w-4 text-amber-500 animate-pulse" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin')}
                className="py-2 px-3.5 bg-slate-50 text-[11px] text-slate-700 font-semibold rounded-lg hover:bg-emerald-50/50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-all text-left cursor-pointer"
              >
                🛠️ Admin (Full)
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('pengelola')}
                className="py-2 px-3.5 bg-slate-50 text-[11px] text-slate-700 font-semibold rounded-lg hover:bg-emerald-50/50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-all text-left cursor-pointer"
              >
                ✏️ Pengelola UPBS
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('pimpinan')}
                className="py-2 px-3.5 bg-slate-50 text-[11px] text-slate-700 font-semibold rounded-lg hover:bg-emerald-50/50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-all text-left cursor-pointer"
              >
                👑 Pimpinan
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('umum')}
                className="py-2 px-3.5 bg-slate-50 text-[11px] text-slate-700 font-semibold rounded-lg hover:bg-emerald-50/50 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 transition-all text-left cursor-pointer"
              >
                👤 User Umum (View)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
