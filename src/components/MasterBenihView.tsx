/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  Database, 
  Tag, 
  AlertOctagon, 
  CheckCircle2, 
  AlertTriangle,
  FolderOpen,
  Sprout
} from 'lucide-react';
import { User, Benih, KategoriBenih, KlasifikasiBenih } from '../types';

interface MasterBenihViewProps {
  currentUser: User;
}

export default function MasterBenihView({ currentUser }: MasterBenihViewProps) {
  const [benihList, setBenihList] = useState<Benih[]>([]);
  const [kategoriList, setKategoriList] = useState<KategoriBenih[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('');
  const [selectedKlasifikasi, setSelectedKlasifikasi] = useState('');

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formKode, setFormKode] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formVarietas, setFormVarietas] = useState('');
  const [formKategori, setFormKategori] = useState('');
  const [formKlasifikasi, setFormKlasifikasi] = useState<KlasifikasiBenih>('BS');
  const [formStok, setFormStok] = useState<number>(0);
  const [formSatuan, setFormSatuan] = useState('Kg');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchBenih = async () => {
    try {
      setLoading(true);
      const q = new URLSearchParams();
      if (search) q.append('search', search);
      if (selectedKategori) q.append('kategori', selectedKategori);
      if (selectedKlasifikasi) q.append('klasifikasi', selectedKlasifikasi);

      const res = await fetch(`/api/benih?${q.toString()}`, {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setBenihList(data.benih);
      }

      const catRes = await fetch('/api/kategori', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const catData = await catRes.json();
      if (catData.status === 'success') {
        setKategoriList(catData.kategori);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBenih();
  }, [search, selectedKategori, selectedKlasifikasi]);

  const handleOpenCreate = () => {
    setEditId(null);
    setFormKode('');
    setFormNama('');
    setFormVarietas('');
    setFormKategori(kategoriList[0]?.nama || 'Padi');
    setFormKlasifikasi('BS');
    setFormStok(0);
    setFormSatuan('Kg');
    setFormError('');
    setFormSuccess('');
    setShowModal(true);
  };

  const handleOpenEdit = (b: Benih) => {
    setEditId(b.id);
    setFormKode(b.kode_benih);
    setFormNama(b.nama_benih);
    setFormVarietas(b.varietas);
    setFormKategori(b.kategori);
    setFormKlasifikasi(b.klasifikasi);
    setFormStok(b.stok);
    setFormSatuan(b.satuan);
    setFormError('');
    setFormSuccess('');
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formKode || !formNama || !formVarietas) {
      setFormError('Sertifikasi kode, nama benih, dan varietas wajib diisi.');
      return;
    }

    const payload = {
      kode_benih: formKode,
      nama_benih: formNama,
      varietas: formVarietas,
      kategori: formKategori,
      klasifikasi: formKlasifikasi,
      stok: formStok,
      satuan: formSatuan
    };

    try {
      const url = editId ? `/api/benih/${editId}` : '/api/benih';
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
        setFormSuccess(editId ? 'Sertifikasi master benih berhasil diedit.' : 'Registrasi komoditas benih baru tuntas.');
        setTimeout(() => {
          setShowModal(false);
          fetchBenih();
        }, 1200);
      } else {
        setFormError(data.message || 'Gagal menyimpan varietas benih.');
      }
    } catch (err) {
      setFormError('Sistem mengalami gangguan API.');
    }
  };

  const handleDeleteBenih = async (id: string, nama: string) => {
    if (!window.confirm(`Menghapus "${nama}" berpotensi merusak relasi audit transaksi produksi dan distribusi. Lanjutkan?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/benih/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        alert('Master benih berhasil ditiadakan.');
        fetchBenih();
      } else {
        alert(data.message || 'Pembatalan penghapusan.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isAccessAllowed = currentUser.role === 'Administrator' || currentUser.role === 'Pengelola UPBS';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Sprout className="h-5 w-5 text-emerald-650 animate-pulse" />
            <span>Katalog Master Benih Sumber UPBS</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Standardisasi data benih penjenis, benih dasar, benih pokok, dan benih sebar (NS, BS, FS, SS, ES) di Balai Besar.
          </p>
        </div>

        {isAccessAllowed && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Registrasi Benih Baru</span>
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
            placeholder="Cari berdasarkan kode benih, varietas, nama dagang..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-9 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-700 placeholder-slate-400 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <select
            value={selectedKategori}
            onChange={(e) => setSelectedKategori(e.target.value)}
            className="block w-full py-2.5 px-3 bg-slate-50/50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-medium"
          >
            <option value="">Semua Kategori</option>
            {kategoriList.map(c => (
              <option key={c.id} value={c.nama}>{c.nama}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedKlasifikasi}
            onChange={(e) => setSelectedKlasifikasi(e.target.value)}
            className="block w-full py-2.5 px-3 bg-slate-50/50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-medium"
          >
            <option value="">Semua Kelas Benih</option>
            <option value="NS">Nucleus Seed (Benih Inti - NS)</option>
            <option value="BS">Breeder Seed (Benih Penjenis - BS)</option>
            <option value="FS">Foundation Seed (Benih Dasar - FS)</option>
            <option value="SS">Stock Seed (Benih Pokok - SS)</option>
            <option value="ES">Extension Seed (Benih Sebar - ES)</option>
          </select>
        </div>
      </div>

      {/* Database Catalog Representation */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 text-center py-10 font-bold text-slate-400">
            <Database className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" />
            Mengakses Portal Inkubator Gudang...
          </div>
        ) : benihList.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-slate-400 font-bold">
            <FolderOpen className="h-10 w-10 mx-auto mb-2 text-slate-350" />
            Vektor indeks benih tidak ditemukan. Silakan tambahkan registrasi.
          </div>
        ) : (
          benihList.map(b => (
            <div 
              key={b.id} 
              className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative group hover:shadow-md hover:border-emerald-305 transition-all"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <span className={`inline-flex px-2 py-0.5 text-[9px] font-bold rounded-lg border ${
                    b.klasifikasi === 'BS' ? 'bg-amber-50 text-amber-700 border-amber-200/50' :
                    b.klasifikasi === 'FS' ? 'bg-blue-50 text-blue-700 border-blue-200/50' :
                    b.klasifikasi === 'SS' ? 'bg-indigo-50 text-indigo-700 border-indigo-200/50' :
                    'bg-slate-50 text-slate-600 border-slate-200'
                  }`}>
                    Kelas: {b.klasifikasi}
                  </span>
                  
                  {/* Stock status tag */}
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[9px] font-bold rounded-lg ${
                    b.status === 'tersedia' ? 'text-emerald-700 bg-emerald-50 border border-emerald-100' :
                    b.status === 'hampir habis' ? 'text-amber-700 bg-amber-50 border border-amber-100' :
                    'text-red-700 bg-red-50 border border-red-100'
                  }`}>
                    {b.status === 'tersedia' ? <CheckCircle2 className="h-3 w-3 text-emerald-650" /> :
                     b.status === 'hampir habis' ? <AlertTriangle className="h-3 w-3 text-amber-600" /> :
                     <AlertOctagon className="h-3 w-3 text-red-600" />}
                    {b.status.toUpperCase()}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-slate-800 group-hover:text-emerald-700 transition">{b.nama_benih}</h4>
                  <p className="text-[11px] font-mono text-slate-400 mt-1">ID: {b.kode_benih}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-50/50 p-2.5 border border-slate-150 rounded-xl text-[11px]">
                  <div>
                    <span className="text-slate-400 block font-bold text-[9px] uppercase tracking-wider">Kategori</span>
                    <span className="font-bold text-slate-705 flex items-center gap-1 mt-0.5">
                      <Tag className="h-3 w-3 text-emerald-600" />
                      {b.kategori}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-bold text-[9px] uppercase tracking-wider">Varietas Asli</span>
                    <span className="font-bold text-slate-705 mt-0.5 block truncate">{b.varietas}</span>
                  </div>
                </div>
              </div>

              {/* Lower segment stock representation */}
              <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Stok Saat Ini</span>
                  <p className="text-lg font-black text-slate-800 font-mono">
                    {b.stok.toLocaleString()} <span className="text-xs text-slate-400 font-semibold font-sans">{b.satuan}</span>
                  </p>
                </div>

                {isAccessAllowed && (
                  <div className="flex gap-1.5 opacity-90 group-hover:opacity-100 transition-all">
                    <button
                      onClick={() => handleOpenEdit(b)}
                      className="p-1.5 px-3 text-slate-605 hover:text-emerald-700 bg-slate-50 hover:bg-emerald-50/45 border border-slate-250 hover:border-emerald-250 rounded-lg flex items-center gap-1 transition-all cursor-pointer text-[10px] font-bold"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    {currentUser.role === 'Administrator' && (
                      <button
                        onClick={() => handleDeleteBenih(b.id, b.nama_benih)}
                        className="p-1.5 text-slate-550 hover:text-red-650 bg-slate-50 hover:bg-red-50 border border-slate-250 hover:border-red-250 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Database seed item creation dialog */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl p-6 relative overflow-hidden space-y-5 animate-scale-up">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wide">
                {editId ? 'Ubah Karakteristik Varietas Benih' : 'Registrasi Sertifikasi Benih Baru'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Mendaftarkan varietas benih ke balitbangtan kementerian pusat.</p>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold">
                {formError}
              </div>
            )}

            {formSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-semibold">
                {formSuccess}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs font-bold text-slate-650">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Kode Integrasi Benih</label>
                  <input
                    type="text"
                    required
                    disabled={!!editId}
                    value={formKode}
                    onChange={(e) => setFormKode(e.target.value)}
                    placeholder="e.g. BNH-PADI-HIBRID"
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white disabled:opacity-50 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Nama Dagang Benih</label>
                  <input
                    type="text"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="e.g. Padi Inpari Mujarab"
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Varietas Spesifik</label>
                  <input
                    type="text"
                    required
                    value={formVarietas}
                    onChange={(e) => setFormVarietas(e.target.value)}
                    placeholder="e.g. Inpari-32 Sub-L"
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Kategori Tani</label>
                  <select
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none text-xs font-bold"
                  >
                    {kategoriList.map(c => (
                      <option key={c.id} value={c.nama}>{c.nama}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-500 mb-1">Kelas Benih (Klasifikasi)</label>
                  <select
                    value={formKlasifikasi}
                    onChange={(e) => setFormKlasifikasi(e.target.value as any)}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none text-xs font-bold"
                  >
                    <option value="NS">Nucleus Seed (Benih Inti - NS)</option>
                    <option value="BS">Breeder Seed (Benih Penjenis - BS)</option>
                    <option value="FS">Foundation Seed (Benih Dasar - FS)</option>
                    <option value="SS">Stock Seed (Benih Pokok - SS)</option>
                    <option value="ES">Extension Seed (Benih Sebar - ES)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Satuan Ukur</label>
                  <select
                    value={formSatuan}
                    onChange={(e) => setFormSatuan(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none text-xs font-bold"
                  >
                    <option value="Kg">Kilogram (Kg)</option>
                    <option value="Ton">Ton</option>
                    <option value="Grams">Grams</option>
                    <option value="Butir">Butir</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Stok Awal di Gudang</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formStok}
                  onChange={(e) => setFormStok(Number(e.target.value))}
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white text-xs font-bold"
                />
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
                  {editId ? 'Simpan Karakteristik' : 'Daftarkan Master'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
