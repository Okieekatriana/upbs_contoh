/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Landmark, 
  User as UserIcon, 
  Lock, 
  LogOut, 
  Menu, 
  X, 
  ChevronRight, 
  Sprout, 
  Send, 
  Database, 
  Activity, 
  BarChart, 
  FolderLock, 
  History, 
  ShieldCheck, 
  ChevronDown,
  LayoutDashboard
} from 'lucide-react';

import { User, RoleType } from './types';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import UserManagementView from './components/UserManagementView';
import MasterBenihView from './components/MasterBenihView';
import ProduksiView from './components/ProduksiView';
import DistribusiView from './components/DistribusiView';
import TraceabilityView from './components/TraceabilityView';
import ReportView from './components/ReportView';
import EvidenceView from './components/EvidenceView';
import AuditLogView from './components/AuditLogView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [loading, setLoading] = useState(true);

  // Settings dropdown and modal states
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  // Mobile navigation
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Session Resolver on Boot
  const resolveActiveSession = async () => {
    const sessId = localStorage.getItem('upbs_session_id');
    if (!sessId) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/me', {
        headers: {
          'Authorization': `Bearer ${sessId}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setCurrentUser(data.user);
      } else {
        localStorage.removeItem('upbs_session_id');
      }
    } catch (err) {
      console.error('Session verification fail', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    resolveActiveSession();
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    const sessId = localStorage.getItem('upbs_session_id');
    try {
      await fetch('/api/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sessId}`
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      localStorage.removeItem('upbs_session_id');
      setCurrentUser(null);
      setShowUserDropdown(false);
    }
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (!currentPass || !newPass) {
      setPassError('Seluruh kata sandi wajib disetel.');
      return;
    }

    const sessId = localStorage.getItem('upbs_session_id');
    try {
      const res = await fetch('/api/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessId}`
        },
        body: JSON.stringify({ currentPassword: currentPass, newPassword: newPass })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setPassSuccess('Sandi berhasil diperbarui. Halaman direset.');
        setTimeout(() => {
          setShowPassModal(false);
          setCurrentPass('');
          setNewPass('');
        }, 1200);
      } else {
        setPassError(data.message || 'Sandi saat ini tidak sesuai.');
      }
    } catch (err) {
      setPassError('Gagal menyambung ke server.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <div className="animate-pulse flex items-center gap-2 mb-4">
          <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-sm">S</div>
          <div>
            <h1 className="font-bold text-slate-800 text-sm leading-none">SI - UPBS</h1>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Kementerian Pertanian</p>
          </div>
        </div>
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-emerald-600 border-t-transparent"></div>
        <p className="mt-4 text-[10px] text-slate-400 font-bold tracking-widest uppercase">Memuat Berkas Otoritas Negara...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView onLoginSuccess={handleLogin} />;
  }

  // RBAC Tab authorization mapping
  const navigationItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, roles: ['Administrator', 'Pengelola UPBS', 'Pimpinan', 'User umum'] },
    { id: 'master-benih', name: 'Katalog Master Benih', icon: Database, roles: ['Administrator', 'Pengelola UPBS', 'Pimpinan', 'User umum'] },
    { id: 'produksi', name: 'Riwayat & Input Produksi', icon: Sprout, roles: ['Administrator', 'Pengelola UPBS'] },
    { id: 'distribusi', name: 'Aliran Penyaluran Distribusi', icon: Send, roles: ['Administrator', 'Pengelola UPBS', 'Pimpinan', 'User umum'] },
    { id: 'traceability', name: 'Silsilah Lacak Traceability', icon: Activity, roles: ['Administrator', 'Pengelola UPBS', 'Pimpinan', 'User umum'] },
    { id: 'reports', name: 'Laporan & Ekspor Center', icon: BarChart, roles: ['Administrator', 'Pengelola UPBS', 'Pimpinan', 'User umum'] },
    { id: 'evidence', name: 'Arsip Evidence SPBE', icon: FolderLock, roles: ['Administrator', 'Pengelola UPBS', 'Pimpinan', 'User umum'] },
    { id: 'user-management', name: 'Pegawai & Hak RBAC', icon: UserIcon, roles: ['Administrator', 'Pimpinan'] },
    { id: 'audit-logs', name: 'Log Audit Keamanan SPBE', icon: History, roles: ['Administrator', 'Pimpinan'] }
  ];

  const filteredNavItems = navigationItems.filter(item => item.roles.includes(currentUser.role));

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView user={currentUser} onNavigateToTab={(tab) => setActiveTab(tab)} />;
      case 'master-benih':
        return <MasterBenihView currentUser={currentUser} />;
      case 'produksi':
        return <ProduksiView currentUser={currentUser} />;
      case 'distribusi':
        return <DistribusiView currentUser={currentUser} />;
      case 'traceability':
        return <TraceabilityView currentUser={currentUser} />;
      case 'reports':
        return <ReportView currentUser={currentUser} />;
      case 'evidence':
        return <EvidenceView currentUser={currentUser} />;
      case 'user-management':
        return <UserManagementView currentUser={currentUser} />;
      case 'audit-logs':
        return <AuditLogView currentUser={currentUser} />;
      default:
        return <DashboardView user={currentUser} onNavigateToTab={(tab) => setActiveTab(tab)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans leading-relaxed">
      
      {/* SIDEBAR: Desktop Container */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 sidebar-container shrink-0">
        {/* Core title badge */}
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-sm">S</div>
          <div>
            <h1 className="font-bold text-sm leading-tight text-emerald-800">SI-UPBS SYSTEM</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Kementan RI</p>
          </div>
        </div>

        {/* User simple welcome card */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
          <img 
            src={currentUser.foto_profil} 
            alt={currentUser.nama} 
            className="w-10 h-10 rounded-full border border-slate-200 object-cover shadow-sm"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-800 truncate">{currentUser.nama}</h4>
            <span className="inline-block px-2 py-0.5 rounded text-[9px] font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-100 mt-1">
              {currentUser.role}
            </span>
          </div>
        </div>

        {/* Dynamic RBAC items */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {filteredNavItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg border transition-all text-sm font-semibold cursor-pointer ${
                  isActive 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100 shadow-sm font-bold' 
                    : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </div>
                {isActive && <ChevronRight className="h-4.5 w-4.5 text-emerald-600" />}
              </button>
            );
          })}
        </nav>

        {/* System safety progress in sidebar (Status SPBE block) */}
        <div className="p-4 border-t border-slate-100">
          <div className="bg-slate-900 rounded-xl p-4 text-white">
            <p className="text-[10px] text-slate-450 mb-1 uppercase tracking-wider font-semibold">Status Keandalan SPBE</p>
            <p className="text-xs font-semibold mb-3">Audit Terverifikasi</p>
            <div className="h-1.5 w-full bg-slate-800 rounded-full">
              <div className="h-1.5 bg-emerald-400 rounded-full w-[94%]"></div>
            </div>
          </div>
        </div>

        {/* System copyright line */}
        <div className="p-4 border-t border-slate-150 text-[10px] text-slate-400 font-bold bg-slate-50/30 flex justify-between items-center">
          <span>© 2026 BRMP Kementan</span>
          <span>v2.4.0</span>
        </div>
      </aside>

      {/* MOBILE HEADER & SIDEBAR BARRIER */}
      {mobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        ></div>
      )}

      {/* MOBILE BAR CONTAINER */}
      <aside className={`fixed inset-y-0 left-0 w-64 bg-white z-50 lg:hidden flex flex-col justify-between border-r border-slate-200 transform transition-transform duration-200 ${
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div>
          <div className="p-5 border-b border-slate-150 flex justify-between items-center bg-slate-50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-md shadow-sm">S</div>
              <span className="text-sm font-black text-slate-800">SI - UPBS</span>
            </div>
            <button 
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1 text-slate-400 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-4 border-b border-slate-100 flex items-center gap-2.5 bg-slate-50/50">
            <img src={currentUser.foto_profil} alt={currentUser.nama} className="w-8 h-8 rounded-full border border-slate-200 object-cover shadow-sm" />
            <div>
              <p className="text-xs font-bold text-slate-800">{currentUser.nama}</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{currentUser.role}</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {filteredNavItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-xs font-semibold rounded-lg ${
                    isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 text-[10px] text-slate-400 bg-slate-50 flex justify-between">
          <span>© 2026 BRMP</span>
          <span>v2.4.0</span>
        </div>
      </aside>

      {/* MAIN CONTAINER WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        
        {/* UPPER NAVBAR HEADER */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between navbar-container shrink-0 z-30 shadow-none">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="hover:text-emerald-700 cursor-pointer" onClick={() => setActiveTab('dashboard')}>Dashboard</span>
              <span>/</span>
              <span className="text-slate-900 font-semibold uppercase tracking-wider text-[11px] bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                {navigationItems.find(nav => nav.id === activeTab)?.name || 'Monitoring Produksi Real-time'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5 relative">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-700">{currentUser.nama}</p>
              <p className="text-[10px] text-slate-450 font-bold uppercase tracking-widest mt-0.5">{currentUser.role}</p>
            </div>

            {/* Profile Dropdown control */}
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center gap-1 focus:outline-none cursor-pointer group"
            >
              <img 
                src={currentUser.foto_profil} 
                alt={currentUser.nama} 
                className="w-9 h-9 rounded-full border border-slate-200 group-hover:border-emerald-500 transition-all object-cover shadow-sm"
                referrerPolicy="no-referrer"
              />
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600" />
            </button>

            {/* Float Dropdown options */}
            {showUserDropdown && (
              <div className="absolute right-0 top-11 bg-white border border-slate-200 p-2 rounded-xl w-48 shadow-lg z-50 text-xs font-semibold space-y-0.5 animate-scale-up">
                <button
                  onClick={() => {
                    setPassError('');
                    setPassSuccess('');
                    setCurrentPass('');
                    setNewPass('');
                    setShowPassModal(true);
                    setShowUserDropdown(false);
                  }}
                  className="w-full text-left px-3 py-2 text-slate-700 hover:text-slate-900 rounded-lg hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-400" /> Atur Ulang Sandi
                </button>
                <div className="border-t border-slate-100 my-1"></div>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 text-red-605 hover:text-red-700 rounded-lg hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 text-red-500" /> Keluar Aplikasi
                </button>
              </div>
            )}
          </div>
        </header>

        {/* WORKSPACE ELEMENT PANEL */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6 bg-slate-50/50">
          {renderActiveView()}
        </main>

        {/* System Info Bar Footer matching the Minimalist design */}
        <footer className="h-10 bg-white border-t border-slate-200 flex items-center justify-between px-4 md:px-8 shrink-0 select-none text-[10px] text-slate-400 text-slate-400 no-print">
          <div className="flex items-center gap-4">
            <span>UPBS v2.4.0 (Enterprise Govt Edition)</span>
            <span className="flex items-center gap-1 font-bold text-emerald-600">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span> Server Terhubung
            </span>
          </div>
          <div className="hidden sm:block">
            © 2026 BRMP Penerapan • KEMENTERIAN PERTANIAN RI
          </div>
        </footer>

      </div>

      {/* Password reset panel modal */}
      {showPassModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-xl p-6 relative overflow-hidden space-y-4 animate-scale-up">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">Atur Ulang Sandi Dinas</h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">Definisikan sandi baru demi integritas akun log dinas Anda.</p>
            </div>

            {passError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs text-center font-bold">
                {passError}
              </div>
            )}

            {passSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs text-center font-bold">
                {passSuccess}
              </div>
            )}

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-500 mb-1">Kata Sandi Saat Ini</label>
                <input
                  type="password"
                  required
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Kata Sandi Baru</label>
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition text-xs font-bold cursor-pointer"
                >
                  Ubah Sandi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
