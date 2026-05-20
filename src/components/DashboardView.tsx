/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  Sprout, 
  Send, 
  Database, 
  AlertTriangle, 
  TrendingUp, 
  Bell, 
  Clock, 
  ShieldCheck, 
  CheckCircle,
  TrendingDown
} from 'lucide-react';
import { User } from '../types';

interface DashboardViewProps {
  user: User;
  onNavigateToTab: (tab: string) => void;
}

export default function DashboardView({ user, onNavigateToTab }: DashboardViewProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Stats
      const statRes = await fetch('/api/dashboard/statistik', {
        headers: {
          'Authorization': `Bearer ${user.id}`
        }
      });
      const statData = await statRes.json();
      if (statData.status === 'success') {
        setStats(statData.data);
      }

      // Notifications
      const noteRes = await fetch('/api/notifications', {
        headers: {
          'Authorization': `Bearer ${user.id}`
        }
      });
      const noteData = await noteRes.json();
      if (noteData.status === 'success') {
        setNotifications(noteData.notifications);
      }
    } catch (err) {
      console.error('Error fetching dashboard statistics: ', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user.id]);

  const handleClearNotifications = async () => {
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center p-12 min-h-[500px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
        <span className="ml-3 text-slate-400 font-medium">Memuat data dashboard statistik mard...</span>
      </div>
    );
  }

  // Pure SVG Bar Charts Data Normalization for professional rendering
  const maxVal = Math.max(...stats.categoryChart.map((c: any) => Math.max(c.stok, c.produksi, c.distribusi)), 100);

  return (
    <div className="space-y-6 animate-fade-in text-slate-900">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Dashboard Ringkasan Eksekutif</h2>
          <p className="text-xs text-slate-500 mt-1">
            Balai Besar Penerapan dan Modernisasi Pertanian (BRMP Penerapan) Kementerian Pertanian RI
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center gap-3">
          <div className="px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-600 font-mono flex items-center gap-2 font-bold">
            <Clock className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
            <span>WIB (UTC+7)</span>
          </div>
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-100 rounded-lg text-xs text-emerald-800 font-bold flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Sertifikasi SPBE Aktif</span>
          </div>
        </div>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Stok Benih</p>
            <h3 className="text-2xl font-black text-slate-800 mt-2">{(stats.totalStok).toLocaleString()} <span className="text-xs text-slate-400 font-semibold font-sans">Kg</span></h3>
            <span className="text-[10px] text-emerald-650 font-bold mt-1 flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-600" /> Tersedia di gudang
            </span>
          </div>
          <div className="bg-blue-50 p-3.5 rounded-xl border border-blue-105 text-blue-600">
            <Database className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Akumulasi Produksi</p>
            <h3 className="text-2xl font-black text-slate-800 mt-2">{(stats.totalProduksi).toLocaleString()} <span className="text-xs text-slate-400 font-semibold font-sans">Kg</span></h3>
            <span className="text-[10px] text-emerald-650 font-bold mt-1 flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-emerald-600" /> Sertifikasi BPSB
            </span>
          </div>
          <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-105 text-emerald-600">
            <Sprout className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Benih Tersalurkan</p>
            <h3 className="text-2xl font-black text-slate-800 mt-2">{(stats.totalDistribusi).toLocaleString()} <span className="text-xs text-slate-400 font-semibold font-sans">Kg</span></h3>
            <span className="text-[10px] text-slate-550 font-medium mt-1 inline-block">
              Keandalan diseminasi
            </span>
          </div>
          <div className="bg-indigo-50 p-3.5 rounded-xl border border-indigo-105 text-indigo-600">
            <Send className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kritis & Habis</p>
            <h3 className={`text-2xl font-black mt-2 ${stats.almostOutOfStockCount > 0 ? 'text-amber-600' : 'text-slate-700'}`}>
              {stats.almostOutOfStockCount} Varietas
            </h3>
            <span className="text-[10px] text-slate-550 font-medium mt-1 inline-block">
              Stok hampir habis
            </span>
          </div>
          <div className={`p-3.5 rounded-xl border ${stats.almostOutOfStockCount > 0 ? 'bg-amber-50 border-amber-205 text-amber-600' : 'bg-slate-50 border-slate-200 text-slate-550'}`}>
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Primary Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Stock & Yield visualizer chart (2 Columns) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-slate-800">Komparasi Berdasarkan Kategori Benih</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">Analisis kuantitas gabungan Stok, Panen Produksi, dan Penyaluran Distribusi (Kg)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-slate-500">
                <span className="w-2.5 h-2.5 bg-blue-500 rounded-full inline-block"></span>
                <span>Stok</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block"></span>
                <span className="text-slate-500">Produksi</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 bg-indigo-500 rounded-full inline-block"></span>
                <span className="text-slate-500">Distribusi</span>
              </div>
            </div>
          </div>

          {/* Render Vector Bar-graph chart dynamically */}
          <div className="pt-4 relative">
            <div className="space-y-6">
              {stats.categoryChart.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-semibold">Belum ada komparasi data statistik.</div>
              ) : (
                stats.categoryChart.map((cat: any, i: number) => {
                  const percentStok = Math.max((cat.stok / maxVal) * 100, 3);
                  const percentProd = Math.max((cat.produksi / maxVal) * 100, 3);
                  const percentDist = Math.max((cat.distribusi / maxVal) * 100, 3);

                  return (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between items-center text-xs text-slate-650 font-bold">
                        <span className="text-sm font-bold text-slate-800">{cat.kategori}</span>
                        <div className="flex items-center gap-3 text-[10px] text-slate-400 font-bold font-mono">
                          <span>S: {cat.stok} Kg</span>
                          <span>P: {cat.produksi} Kg</span>
                          <span>D: {cat.distribusi} Kg</span>
                        </div>
                      </div>
                      
                      {/* Bar Rows */}
                      <div className="space-y-1.5 bg-slate-50/50 p-3.5 rounded-xl border border-slate-150">
                        {/* Stok */}
                        <div className="flex items-center gap-3">
                          <span className="w-10 text-[9px] font-bold font-mono text-slate-400 text-right shrink-0 uppercase tracking-wider">STOK</span>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${percentStok}%` }}
                              className="h-full bg-blue-550 rounded-full transition-all"
                            ></div>
                          </div>
                        </div>
                        {/* Produksi */}
                        <div className="flex items-center gap-3">
                          <span className="w-10 text-[9px] font-bold font-mono text-slate-400 text-right shrink-0 uppercase tracking-wider">PROD</span>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${percentProd}%` }}
                              className="h-full bg-emerald-600 rounded-full transition-all"
                            ></div>
                          </div>
                        </div>
                        {/* Distribusi */}
                        <div className="flex items-center gap-3">
                          <span className="w-10 text-[9px] font-bold font-mono text-slate-400 text-right shrink-0 uppercase tracking-wider">DIST</span>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${percentDist}%` }}
                              className="h-full bg-indigo-550 rounded-full transition-all"
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right side: Alert levels & Type Allocation breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-2 uppercase tracking-wider">
                <Bell className="h-4 w-4 text-amber-500 animate-pulse" />
                <span>Notifikasi SPBE</span>
              </h4>
              <button 
                onClick={handleClearNotifications}
                className="text-[9px] font-extrabold text-emerald-750 hover:text-emerald-800 bg-emerald-50 py-1 px-2.5 border border-emerald-100 rounded cursor-pointer uppercase transition-colors"
              >
                Tandai Dibaca
              </button>
            </div>

            <div className="space-y-3 max-h-[190px] overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-semibold">Belum ada notifikasi krusial baru.</div>
              ) : (
                notifications.slice(0, 5).map((n, i) => (
                  <div key={i} className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${
                    n.type === 'error' ? 'bg-red-50 border-red-200/60 text-red-800' :
                    n.type === 'warning' ? 'bg-amber-50 border-amber-200/65 text-amber-800' :
                    'bg-slate-50 border-slate-200 text-slate-755'
                  }`}>
                    <div className="flex justify-between items-center font-bold">
                      <span className="uppercase tracking-wider text-[9px]">{n.title}</span>
                      <span className="text-[8px] bg-white px-1.5 py-0.5 border border-slate-200 rounded font-mono text-slate-400">Baru</span>
                    </div>
                    <p className="text-[11px] font-medium">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Allocation */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
            <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Alokasi Saluran Distribusi</h5>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-xs">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Regular</p>
                <p className="text-xs font-black text-slate-800 mt-1">{(stats.distributionTypes.regular).toLocaleString()}</p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-xs">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Diseminasi</p>
                <p className="text-xs font-black text-emerald-600 mt-1">{(stats.distributionTypes.diseminasi).toLocaleString()}</p>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-xs">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Kerjasama</p>
                <p className="text-xs font-black text-indigo-600 mt-1">{(stats.distributionTypes.kerjasama).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Dashboard bento: Quick Navigation actions & real recent system logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Action links tailored to active roles */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Akses Pintasan Cepat</h4>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button 
              onClick={() => onNavigateToTab('master-benih')}
              className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl text-left hover:border-emerald-500 hover:bg-white transition-all cursor-pointer group shadow-xs"
            >
              <Database className="h-5 w-5 text-emerald-600 group-hover:scale-105 transition-all" />
              <p className="text-xs font-bold text-slate-800 mt-2">Katalog Benih</p>
              <p className="text-[9px] text-slate-400 mt-0.5 font-medium">Pantau status & stok</p>
            </button>
            <button 
              onClick={() => onNavigateToTab('produksi')}
              className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl text-left hover:border-emerald-500 hover:bg-white transition-all cursor-pointer group shadow-xs"
            >
              <Sprout className="h-5 w-5 text-emerald-600 group-hover:scale-105 transition-all" />
              <p className="text-xs font-bold text-slate-800 mt-2">Ambil Panen</p>
              <p className="text-[9px] text-slate-400 mt-0.5 font-medium">Input produksi harian</p>
            </button>
            <button 
              onClick={() => onNavigateToTab('distribusi')}
              className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl text-left hover:border-emerald-500 hover:bg-white transition-all cursor-pointer group shadow-xs"
            >
              <Send className="h-5 w-5 text-indigo-650 group-hover:scale-105 transition-all" />
              <p className="text-xs font-bold text-slate-800 mt-2">Penyaluran Benih</p>
              <p className="text-[9px] text-slate-400 mt-0.5 font-medium">Proses penyerahan</p>
            </button>
            <button 
              onClick={() => onNavigateToTab('traceability')}
              className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl text-left hover:border-emerald-500 hover:bg-white transition-all cursor-pointer group shadow-xs"
            >
              <TrendingUp className="h-5 w-5 text-indigo-650 group-hover:scale-105 transition-all" />
              <p className="text-xs font-bold text-slate-800 mt-2">Traceability</p>
              <p className="text-[9px] text-slate-400 mt-0.5 font-medium">Rantai lacak asal-usul</p>
            </button>
          </div>
        </div>

        {/* Audit trail preview (SPBE requirement verification) (2 Columns) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Aktivitas & Log Audit Keamanan</h4>
            <button 
              onClick={() => onNavigateToTab('audit-logs')}
              className="text-xs font-bold text-slate-500 hover:text-emerald-700 transition-colors"
            >
              Semua Audit Log →
            </button>
          </div>

          <div className="space-y-4">
            {stats.recentLogs.slice(0, 3).map((log: any, idx: number) => (
              <div key={idx} className="flex gap-4 text-xs border-b border-slate-100 pb-4 last:border-0 last:pb-0 items-start">
                <div className="bg-slate-100 p-2.5 rounded-lg text-slate-700 shrink-0 border border-slate-200 font-mono text-[9px] font-bold">
                  {log.aktivitas}
                </div>
                <div className="space-y-1">
                  <p className="text-slate-800 font-semibold leading-normal">{log.detail}</p>
                  <div className="flex items-center gap-2.5 text-[10px] text-slate-400 font-bold font-mono">
                    <span className="text-slate-500 uppercase">Oleh: {log.username} ({log.role})</span>
                    <span>•</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString('id-ID')}</span>
                    <span>•</span>
                    <span>IP: {log.ipAddress}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
