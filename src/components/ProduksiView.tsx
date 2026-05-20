/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sprout, 
  Plus, 
  MapPin, 
  Calendar, 
  FileText, 
  User as UserIcon, 
  Archive,
  RefreshCw,
  Search,
  CheckCircle,
  FolderOpen
} from 'lucide-react';
import { User, Produksi, Benih } from '../types';

interface ProduksiViewProps {
  currentUser: User;
}

export default function ProduksiView({ currentUser }: ProduksiViewProps) {
  const [produksiList, setProduksiList] = useState<Produksi[]>([]);
  const [masterBenih, setMasterBenih] = useState<Benih[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [formKodeBenih, setFormKodeBenih] = useState('');
  const [formTanggal, setFormTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [formJumlah, setFormJumlah] = useState<number>(100);
  const [formSumber, setFormSumber] = useState('');
  const [formLokasi, setFormLokasi] = useState('');
  const [formDokumentasi, setFormDokumentasi] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/produksi', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setProduksiList(data.produksi);
      }

      const benihRes = await fetch('/api/benih', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const benihData = await benihRes.json();
      if (benihData.status === 'success') {
        setMasterBenih(benihData.benih);
        if (benihData.benih.length > 0) {
          setFormKodeBenih(benihData.benih[0].kode_benih);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser.id]);

  const handleOpenCreate = () => {
    setFormTanggal(new Date().toISOString().split('T')[0]);
    setFormJumlah(100);
    setFormSumber('');
    setFormLokasi('');
    setFormDokumentasi('');
    setFormError('');
    setFormSuccess('');
    if (masterBenih.length > 0) {
      setFormKodeBenih(masterBenih[0].kode_benih);
    }
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formKodeBenih || !formTanggal || formJumlah <= 0 || !formSumber || !formLokasi) {
      setFormError('Rincian informasi produksi wajib dilengkapi secara valid.');
      return;
    }

    const payload = {
      kode_benih: formKodeBenih,
      tanggal_produksi: formTanggal,
      jumlah: formJumlah,
      sumber_benih: formSumber,
      lokasi: formLokasi,
      dokumentasi: formDokumentasi
    };

    try {
      const res = await fetch('/api/produksi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.id}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.status === 'success') {
        setFormSuccess('Hasil panen didokumentasikan. Jumlah stok otomatis ditambahkan!');
        setTimeout(() => {
          setShowModal(false);
          fetchData();
        }, 1200);
      } else {
        setFormError(data.message || 'Gagal menyimpan transaksi produksi.');
      }
    } catch (err) {
      setFormError('Gangguan interaksi api server.');
    }
  };

  const filteredProduksi = produksiList.filter(p => 
    p.nama_benih.toLowerCase().includes(search.toLowerCase()) ||
    p.kode_benih.toLowerCase().includes(search.toLowerCase()) ||
    p.varietas.toLowerCase().includes(search.toLowerCase()) ||
    p.lokasi.toLowerCase().includes(search.toLowerCase())
  );

  const isAccessAllowed = currentUser.role === 'Administrator' || currentUser.role === 'Pengelola UPBS';

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
            <Archive className="h-5 w-5 text-emerald-650" />
            <span>Riwayat Produksi & Pemanenan Benih</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Input hasil panen murni di kebun percobaan, catat asal-usul tanah, dan set otomatis penambahan stok (Traceability).
          </p>
        </div>

        {isAccessAllowed && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Dokumentasikan Hasil Produksi</span>
          </button>
        )}
      </div>

      {/* Lookup Bar */}
      <div className="relative bg-white p-3.5 border border-slate-200 rounded-xl shadow-sm">
        <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </span>
        <input
          type="text"
          placeholder="Cari berdasarkan nama benih, lokasi demplot, atau kode varietas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="block w-full pl-9 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-700 placeholder-slate-400 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white"
        />
      </div>

      {/* Production history log list */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs text-slate-700">
            <thead className="bg-slate-50/75 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-4">Komoditas Benih (Kode)</th>
                <th className="px-5 py-4">Tanggal Panen</th>
                <th className="px-6 py-4">Situs / Lahan Demplot</th>
                <th className="px-6 py-4">Sumber Asal Pembiakan</th>
                <th className="px-6 py-4 text-center">Jumlah Yield</th>
                <th className="px-6 py-4 text-right">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 font-bold text-slate-400 font-sans">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Menyusun Riwayat Produksi Penangkaran...
                  </td>
                </tr>
              ) : filteredProduksi.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-bold">
                    <FolderOpen className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                    Tidak ada log panen produksi benih yang terekam.
                  </td>
                </tr>
              ) : (
                filteredProduksi.map(p => {
                  const correlatedBenih = masterBenih.find(b => b.kode_benih === p.kode_benih);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/75 transition-all">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <Sprout className="h-5 w-5 text-emerald-600 shrink-0" />
                          <div>
                            <p className="font-extrabold text-slate-850 text-sm">{p.nama_benih}</p>
                            <p className="text-[10px] text-slate-450 mt-0.5">
                              Kode: <strong className="font-mono text-slate-600 font-extrabold">{p.kode_benih}</strong> • Kelas: {p.klasifikasi}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-slate-600">
                        {p.tanggal_produksi}
                      </td>
                      <td className="px-6 py-4 text-slate-705">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[200px] font-bold" title={p.lokasi}>{p.lokasi}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500 italic font-normal text-[11px]" title={p.sumber_benih}>
                        <span className="truncate max-w-[220px] block">{p.sumber_benih}</span>
                      </td>
                      <td className="px-6 py-4 text-center font-black text-emerald-650 font-mono text-sm">
                        +{p.jumlah.toLocaleString()} <span className="text-[10px] text-slate-400 font-sans font-semibold">{correlatedBenih?.satuan || 'Kg'}</span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="flex justify-end items-center gap-2 font-mono text-[10px] text-slate-500 font-bold">
                          <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                          <span>{p.nama_operator}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add production harvest modal dialog */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl p-6 relative overflow-hidden space-y-5 animate-scale-up">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">
                Input Verifikasi Hasil Produksi UPBS
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">Setelah disimpan, stok benih terelasi di gudang akan otomatis disesuaikan secara dinamis.</p>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold">
                {formError}
              </div>
            )}

            {formSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-semibold flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs font-bold text-slate-650">
              <div>
                <label className="block text-slate-500 mb-1">Pilih Komoditas Benih Terdaftar</label>
                <select
                  value={formKodeBenih}
                  onChange={(e) => setFormKodeBenih(e.target.value)}
                  className="block w-full px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-bold text-xs"
                >
                  {masterBenih.map(b => (
                    <option key={b.id} value={b.kode_benih}>
                      {b.nama_benih} [{b.kode_benih}] — (Stok: {b.stok} {b.satuan})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Tanggal Panen / Sortasi</label>
                  <div className="relative">
                    <Calendar className="absolute inset-y-0 left-3 h-4 w-4 text-slate-400 my-auto" />
                    <input
                      type="date"
                      required
                      value={formTanggal}
                      onChange={(e) => setFormTanggal(e.target.value)}
                      className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Jumlah Yield Panen</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formJumlah}
                    onChange={(e) => setFormJumlah(Number(e.target.value))}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Lahan Demplot / Lokasi Spesifik UPBS</label>
                <div className="relative">
                  <MapPin className="absolute inset-y-0 left-3 h-4 w-4 text-slate-400 my-auto" />
                  <input
                    type="text"
                    required
                    value={formLokasi}
                    onChange={(e) => setFormLokasi(e.target.value)}
                    placeholder="e.g. Lahan Percobaan Modern Sukamandi Sektor D-1"
                    className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Keterangan Sumber Penjenis Benih</label>
                <textarea
                  required
                  rows={2}
                  value={formSumber}
                  onChange={(e) => setFormSumber(e.target.value)}
                  placeholder="e.g. BPSB Jawa Barat atau Laboratorium Balai Penelitian Tanaman Padi"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Dokumentasi Uji Lab / Foto (URL opsional)</label>
                <div className="relative">
                  <FileText className="absolute inset-y-0 left-3 h-4 w-4 text-slate-400 my-auto" />
                  <input
                    type="text"
                    value={formDokumentasi}
                    onChange={(e) => setFormDokumentasi(e.target.value)}
                    placeholder="e.g. https://domain.go.id/sertifikat-lab.jpg"
                    className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition font-extrabold cursor-pointer text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition font-extrabold cursor-pointer text-xs"
                >
                  Dokumentasikan & Sinkronisasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
