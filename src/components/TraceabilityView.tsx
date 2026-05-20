/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  Search, 
  MapPin, 
  Calendar, 
  Truck, 
  GitCommit, 
  Activity, 
  Layers, 
  CheckCircle, 
  Tag, 
  ArrowRight,
  Database,
  FolderOpen,
  User as UserIcon
} from 'lucide-react';
import { User, Benih, Produksi, Distribusi } from '../types';

interface TraceabilityViewProps {
  currentUser: User;
}

export default function TraceabilityView({ currentUser }: TraceabilityViewProps) {
  const [lineage, setLineage] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchTraceabilityData = async () => {
    try {
      setLoading(true);
      const q = new URLSearchParams();
      if (search) q.append('search', search);

      const res = await fetch(`/api/traceability?${q.toString()}`, {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setLineage(data.lineage);
        if (data.lineage.length > 0) {
          setSelectedItem(data.lineage[0]);
        } else {
          setSelectedItem(null);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTraceabilityData();
  }, [search]);

  return (
    <div className="space-y-6">
      {/* Upper Title block */}
      <div className="border-b border-slate-200 pb-5">
        <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-650 animate-pulse" />
          <span>Silsilah Rantai Traceability Benih (Silsilah Lacak)</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Pertanggungjawaban silsilah benih murni yang diproduksi UPBS BRMP Kementerian Pertanian dari indukan penjenis pembiak sains sampai ke tangan kelompok tani penerima diseminasi nasional.
        </p>
      </div>

      {/* Lookup Bar */}
      <div className="relative bg-white p-3.5 border border-slate-200 rounded-xl shadow-xs">
        <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </span>
        <input
          type="text"
          placeholder="Masukkan kode unik benih atau nama varietas (e.g. PADI-INP32 atau Ciherang)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="block w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 placeholder-slate-400 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-semibold"
        />
      </div>

      {/* Main Grid: Left side list cultivars, Right side visualization flowchart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Cultivar Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3.5 h-[500px] overflow-y-auto">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200 pb-2.5">Komoditas Terdaftar</h4>
          
          {loading ? (
            <div className="text-center py-20 text-slate-400 text-xs font-bold animate-pulse">
              Mengambil rantai komoditas...
            </div>
          ) : lineage.length === 0 ? (
            <div className="text-center py-20 text-slate-450 text-xs flex flex-col items-center font-bold">
              <FolderOpen className="h-8 w-8 text-slate-350 mb-2" />
              <span>Tidak ada varietas benih yang murni terlacak.</span>
            </div>
          ) : (
            lineage.map((item, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedItem(item)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 flex items-center justify-between cursor-pointer ${
                  selectedItem?.benih.id === item.benih.id 
                    ? 'bg-emerald-50/70 border-emerald-450 text-emerald-950 shadow-xs font-bold' 
                    : 'bg-white border-slate-150 text-slate-700 hover:bg-slate-50/50 hover:border-slate-300'
                }`}
              >
                <div>
                  <p className="font-extrabold text-sm text-slate-800">{item.benih.nama_benih}</p>
                  <p className="text-[10px] text-slate-450 font-mono mt-0.5 font-bold">{item.benih.kode_benih}</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-1.5 py-0.5 text-[8px] font-extrabold rounded bg-slate-100 text-slate-500 border border-slate-200 uppercase">
                    Klas: {item.benih.klasifikasi}
                  </span>
                  <p className="text-[9px] text-slate-500 mt-1 font-mono font-bold">{item.benih.stok} {item.benih.satuan}</p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Right Side: Flowchart visual timeline tracker */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
          
          {!selectedItem ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs py-20 font-bold">
              <Database className="h-10 w-10 text-slate-300 mb-2 animate-bounce" />
              <span>Pilih salah satu varietas benih di panel kiri untuk menampilkan silsilah asalnya.</span>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Header block within visualizer */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <h4 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                    <Layers className="h-5 w-5 text-emerald-600" />
                    <span>Visualisasi Silsilah: {selectedItem.benih.nama_benih}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-semibold">Kode Autentik: <strong className="font-mono text-slate-705">{selectedItem.benih.kode_benih}</strong> • Klasifikasi Varietas: {selectedItem.benih.klasifikasi}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-extrabold block">Status Stok</span>
                  <span className="text-base font-extrabold text-emerald-650 font-mono mt-0.5 inline-block">{selectedItem.benih.stok} {selectedItem.benih.satuan}</span>
                </div>
              </div>

              {/* Dynamic visual lineage vertical nodes */}
              <div className="relative pl-6 space-y-8 border-l border-emerald-500/20 ml-3">
                
                {/* NODE 1: BREEDER SAINS ORIGIN */}
                <div className="relative">
                  {/* Point bullet icon decoration */}
                  <span className="absolute -left-9 top-0.5 bg-blue-50 border-4 border-white h-7 w-7 rounded-full flex items-center justify-center text-blue-700 shadow-sm ring-2 ring-blue-100">
                    <Tag className="h-3.5 w-3.5" />
                  </span>
                  
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 text-[8px] font-extrabold text-blue-750 bg-blue-50 border border-blue-200 rounded uppercase tracking-wider">Tahap I</span>
                      <h5 className="text-xs font-bold text-slate-800">Katalog Induk Sumber Penelitian</h5>
                    </div>
                    <div className="bg-slate-50/75 p-4 border border-slate-205 rounded-xl space-y-1 text-xs">
                      <p className="text-slate-700 font-bold">Varietas murni diregistrasi sebagai: <strong>{selectedItem.benih.varietas}</strong></p>
                      <p className="text-slate-500 text-[11px] font-semibold">Sertifikasi Laboratorium: BPSB Kementan Sukamandi, Jawa Barat.</p>
                      <p className="text-[10px] text-slate-450 pt-1 flex items-center gap-1 font-mono font-bold">
                        <CheckCircle className="h-3.5 w-3.5 text-blue-600" /> Varietas bersertifikasi asersi SNI
                      </p>
                    </div>
                  </div>
                </div>

                {/* NODE 2: PRODUCTION/HARVEST YIELDS */}
                <div className="relative">
                  <span className="absolute -left-9 top-0.5 bg-emerald-50 border-4 border-white h-7 w-7 rounded-full flex items-center justify-center text-emerald-700 shadow-sm ring-2 ring-emerald-100">
                    <Sprout className="h-3.5 w-3.5" />
                  </span>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 text-[8px] font-extrabold text-emerald-750 bg-emerald-50 border border-emerald-200 rounded uppercase tracking-wider">Tahap II</span>
                      <h5 className="text-xs font-bold text-slate-800">Riwayat Budidaya/Penangkaran Penangkaran UPBS ({selectedItem.riwayat_produksi.length} Log Panen)</h5>
                    </div>

                    <div className="space-y-2">
                      {selectedItem.riwayat_produksi.length === 0 ? (
                        <div className="p-3.5 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl text-slate-400 text-[11px] font-bold">
                          Belum ada catatan panen budidaya lokal terarsip untuk varietas ini.
                        </div>
                      ) : (
                        selectedItem.riwayat_produksi.map((prod: any, idx: number) => (
                           <div key={idx} className="bg-slate-50/75 p-4 border border-slate-200 rounded-xl text-xs space-y-2 font-bold">
                             <div className="flex justify-between items-start">
                               <div>
                                 <p className="font-extrabold text-slate-800 flex items-center gap-1">
                                   <MapPin className="h-3.5 w-3.5 text-red-500/80" />
                                   <span>{prod.lokasi}</span>
                                 </p>
                                 <p className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1 font-medium">
                                   <Calendar className="h-3 w-3 text-slate-400" /> Tanggal Pemanenan: {prod.tanggal_produksi}
                                 </p>
                               </div>
                               <span className="font-extrabold text-emerald-650 font-mono">+{prod.jumlah.toLocaleString()} {selectedItem.benih.satuan}</span>
                             </div>
                             <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-2 flex justify-between items-center font-medium">
                               <span>Sumber Asal: {prod.sumber_benih}</span>
                               <span className="font-mono text-[9px] text-slate-450 font-bold">Oleh: {prod.nama_operator}</span>
                             </div>
                           </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* NODE 3: SHIPMENTS / DISTRIBUTIONS */}
                <div className="relative">
                  <span className="absolute -left-9 top-0.5 bg-indigo-50 border-4 border-white h-7 w-7 rounded-full flex items-center justify-center text-indigo-700 shadow-sm ring-2 ring-indigo-100">
                    <Truck className="h-3.5 w-3.5" />
                  </span>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 text-[8px] font-extrabold text-indigo-750 bg-indigo-50 border border-indigo-200 rounded uppercase tracking-wider">Tahap III</span>
                      <h5 className="text-xs font-bold text-slate-800">Log Aliran Penyaluran & Penerima Lapangan ({selectedItem.riwayat_distribusi.length} Penyaluran)</h5>
                    </div>

                    <div className="space-y-2">
                      {selectedItem.riwayat_distribusi.length === 0 ? (
                        <div className="p-3.5 bg-slate-50/50 border border-slate-205 border-dashed rounded-xl text-slate-400 text-[11px] font-bold">
                          Belum ada volume distribusi resmi yang tersalur dari batch benih ini.
                        </div>
                      ) : (
                        selectedItem.riwayat_distribusi.map((dist: any, idx: number) => (
                           <div key={idx} className="bg-slate-50/75 p-4 border border-slate-200 rounded-xl text-xs space-y-2 font-bold">
                             <div className="flex justify-between items-start">
                               <div>
                                 <p className="font-extrabold text-slate-800">{dist.instansi}</p>
                                 <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1 font-medium">
                                   <UserIcon className="h-3 w-3 text-slate-400" />
                                   <span>UP: {dist.penerima} (Kemitraan {dist.jenis_distribusi.toUpperCase()})</span>
                                 </p>
                                 <p className="text-[10px] text-slate-450 font-mono mt-0.5 flex items-center gap-1 font-medium">
                                   <Calendar className="h-3 w-3 text-slate-400" /> Tgl Salur: {dist.tanggal_distribusi}
                                 </p>
                               </div>
                               <span className="font-extrabold text-indigo-600 font-mono">-{dist.jumlah.toLocaleString()} {selectedItem.benih.satuan}</span>
                             </div>
                             <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-2 flex justify-between items-center font-mono text-[9px] font-bold">
                               <span className="font-medium">Otoritas: {dist.nama_approver || 'Prof. Dr. Hermanto'}</span>
                               <span className="text-emerald-600">Tuntas Salur✓</span>
                             </div>
                           </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
