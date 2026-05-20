/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  History, 
  Search, 
  User as UserIcon, 
  Eye, 
  ChevronDown, 
  X, 
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { User, AuditLog } from '../types';

interface AuditLogViewProps {
  currentUser: User;
}

export default function AuditLogView({ currentUser }: AuditLogViewProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Highlight modal detailing comparative old vs new states
  const [activeDelta, setActiveDelta] = useState<AuditLog | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/audit-logs', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setLogs(data.logs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [currentUser.id]);

  const filteredLogs = logs.filter(log => 
    log.detail.toLowerCase().includes(search.toLowerCase()) ||
    log.username.toLowerCase().includes(search.toLowerCase()) ||
    log.aktivitas.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="border-b border-slate-200 pb-5">
        <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
          <History className="h-5 w-5 text-emerald-650" />
          <span>Sistem Informasi Audit Log Terpadu (SPBE)</span>
        </h2>
        <p className="text-xs text-slate-505 mt-1 font-medium">
          Pelacakan audit yang tidak dapat dihapus (non-repudiation). Rekam detail waktu, lokasi alamat IP, identitias agen perambah, dan delta pergeseran data.
        </p>
      </div>

      {/* Lookup Bar */}
      <div className="relative bg-white p-3.5 border border-slate-200 rounded-xl shadow-sm">
        <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </span>
        <input
          type="text"
          placeholder="Cari berdasarkan kata kunci detail log, pelaku operasional, atau kode aktivitas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-750 placeholder-slate-400 text-xs focus:ring-1 focus:outline-none focus:ring-emerald-500 focus:bg-white font-medium"
        />
      </div>

      {/* Database Listing Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs text-slate-655">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-4">Waktu Kejadian (WIB)</th>
                <th className="px-6 py-4">Sandi Aktivitas</th>
                <th className="px-6 py-4">Petugas / Pelaku</th>
                <th className="px-6 py-4">Uraian Detail Operasi</th>
                <th className="px-5 py-4">Metadata Akses (IP / User-Agent)</th>
                <th className="px-6 py-4 text-center">Tinjau Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium whitespace-normal">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 font-bold text-slate-400 animate-pulse">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Penelusuran Arsip Keamanan Transaksi...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-500 font-bold">
                    <FolderOpen className="h-10 w-10 mx-auto mb-2 text-slate-400" />
                    Tidak ada log audit terekam sesuai kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition text-slate-650">
                    <td className="px-6 py-4 font-mono text-[10px] leading-relaxed text-slate-500 font-bold">
                      {new Date(log.timestamp).toLocaleDateString('id-ID')}
                      <br />
                      {new Date(log.timestamp).toLocaleTimeString('id-ID')}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block px-2.5 py-1 text-[9px] font-extrabold rounded bg-emerald-50 text-emerald-705 border border-emerald-200/50 font-mono uppercase tracking-wider">
                        {log.aktivitas}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-800">
                      {log.username}
                      <p className="text-[10px] text-slate-400 font-sans font-semibold mt-0.5">{log.role}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-700 max-w-[280px]">
                      <p className="leading-relaxed line-clamp-2 md:line-clamp-none font-medium text-xs text-slate-800" title={log.detail}>{log.detail}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-[10px] text-slate-500 leading-normal max-w-[200px]">
                      <strong className="text-slate-700 block break-all font-extrabold">IP: {log.ipAddress}</strong>
                      <span className="block truncate mt-0.5 text-[9px] text-slate-400 font-semibold" title={log.device}>{log.device}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {(log.oldData || log.newData) ? (
                        <button
                          onClick={() => setActiveDelta(log)}
                          className="p-1 px-2.5 text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 rounded-lg inline-flex items-center gap-1 transition-all cursor-pointer text-[10px] font-extrabold"
                        >
                          <Eye className="h-3 w-3" /> Delta Data
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic font-mono font-bold">No Delta</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delta data view overlay modal */}
      {activeDelta && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl p-6 relative overflow-hidden space-y-4 animate-scale-up">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800 uppercase">
                  Tinjau Selisih Delta Data (Pertanggungjawaban SPBE)
                </h3>
                <p className="text-[10px] text-slate-550 mt-0.5 font-semibold">Operasi: <strong className="text-slate-800">{activeDelta.aktivitas}</strong> o/h {activeDelta.username}</p>
              </div>
              <button 
                onClick={() => setActiveDelta(null)}
                className="p-1.5 bg-slate-50 border border-slate-205 hover:border-red-400 rounded-lg text-slate-400 hover:text-red-500 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Side by side JSON comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] font-mono">
              <div className="space-y-1">
                <span className="block text-[9px] uppercase font-bold text-red-600">Sebelumnya (Lama)</span>
                <div className="bg-slate-50 p-3 h-[250px] overflow-auto border border-red-150 rounded-xl text-slate-650">
                  {activeDelta.oldData ? (
                    <pre className="whitespace-pre-wrap">{JSON.stringify(JSON.parse(activeDelta.oldData), null, 2)}</pre>
                  ) : (
                    <span className="italic text-slate-405 font-sans font-bold">[Inisiasi baru / Berkas Nil]</span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[9px] uppercase font-bold text-emerald-650">Sesudahnya (Baru)</span>
                <div className="bg-emerald-50/20 p-3 h-[250px] overflow-auto border border-emerald-100 rounded-xl text-slate-800 font-bold">
                  {activeDelta.newData ? (
                    <pre className="whitespace-pre-wrap">{JSON.stringify(JSON.parse(activeDelta.newData), null, 2)}</pre>
                  ) : (
                    <span className="italic text-slate-405 font-sans font-bold">[Penghapusan tuntas / Berkas Nil]</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                onClick={() => setActiveDelta(null)}
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg transition text-xs font-bold cursor-pointer"
              >
                Tutup Reviewer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
