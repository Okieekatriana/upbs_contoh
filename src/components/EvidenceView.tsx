/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FolderLock, 
  UploadCloud, 
  Search, 
  FileText, 
  Trash2, 
  Upload, 
  Landmark, 
  CheckCircle, 
  BookOpen, 
  ChevronRight,
  Database,
  FolderOpen
} from 'lucide-react';
import { User, DokumenEvidence } from '../types';

interface EvidenceViewProps {
  currentUser: User;
}

export default function EvidenceView({ currentUser }: EvidenceViewProps) {
  const [documents, setDocuments] = useState<DokumenEvidence[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Upload Form state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [formNama, setFormNama] = useState('');
  const [formKategori, setFormKategori] = useState<'SRS' | 'Design Specification' | 'Testing' | 'Maintenance' | 'Source Code' | 'SOP' | 'Deployment'>('SRS');
  const [formDeskripsi, setFormDeskripsi] = useState('');
  const [formFileName, setFormFileName] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Drag and drop helper
  const [dragActive, setDragActive] = useState(false);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/documents', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setDocuments(data.documents);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, [currentUser.id]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setFormFileName(file.name);
      setFormNama(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFormFileName(file.name);
      setFormNama(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formNama || !formFileName) {
      setFormError('Sila tentukan nama dokumen dan lampirkan berkas evidence fisik.');
      return;
    }

    const payload = {
      nama_dokumen: formNama,
      kategori: formKategori,
      deskripsi: formDeskripsi,
      file_name: formFileName,
      file_size: '1.4 MB' // Mock standard file weight
    };

    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.id}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.status === 'success') {
        setFormSuccess('Evidence audit SPBE terunggah dan diregistrasikan!');
        setTimeout(() => {
          setShowUploadModal(false);
          fetchDocs();
        }, 1200);
      } else {
        setFormError(data.message || 'Gagal menyimpan berkas.');
      }
    } catch (err) {
      setFormError('Gangguan interaksi api server.');
    }
  };

  const filteredDocs = documents.filter(doc => 
    doc.nama_dokumen.toLowerCase().includes(search.toLowerCase()) ||
    doc.kategori.toLowerCase().includes(search.toLowerCase()) ||
    doc.uploader_name.toLowerCase().includes(search.toLowerCase())
  );

  const canUpload = currentUser.role === 'Administrator' || currentUser.role === 'Pengelola UPBS';

  return (
    <div className="space-y-6">
      {/* Upper action headers */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
            <FolderLock className="h-5 w-5 text-emerald-650" />
            <span>Dokumentasi dan Evidence Audit SPBE</span>
          </h2>
          <p className="text-xs text-slate-505 mt-1 font-medium">
            Arsip instrumen bukti kepatuhan System Development Life Cycle (ISO/IEC/IEEE 12207:2017) untuk audit komisi SPBE pemerintah.
          </p>
        </div>

        {canUpload && (
          <button
            onClick={() => {
              setFormNama('');
              setFormFileName('');
              setFormDeskripsi('');
              setFormError('');
              setFormSuccess('');
              setShowUploadModal(true);
            }}
            className="px-4 py-2.5 bg-emerald-650 hover:bg-emerald-505 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition shadow-sm cursor-pointer shrink-0 font-extrabold"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Unggah Berkas Baru</span>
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
          placeholder="Cari berdasarkan nama dokumen, kategori SDLC, atau identitas petugas pengunggah..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-750 placeholder-slate-400 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-medium"
        />
      </div>

      {/* Grid List of Documents grouped by categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 text-center py-10 font-bold text-slate-500">
            <Database className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" />
            Membuka Brankas Evidence Repository...
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-slate-500 font-bold">
            <FolderOpen className="h-10 w-10 mx-auto mb-2 text-slate-400" />
            Tidak ada dokumen evidence yang tersimpan dalam repositori ini.
          </div>
        ) : (
          filteredDocs.map(doc => (
            <div 
              key={doc.id} 
              className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative group transition hover:border-slate-350 hover:shadow-md"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  {/* Category bullet */}
                  <span className="inline-flex px-2 py-0.5 text-[9px] font-extrabold rounded-lg border border-teal-200/50 bg-teal-50 text-teal-700 uppercase">
                    SDLC: {doc.kategori}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono font-bold">{doc.file_size}</span>
                </div>

                <div className="flex gap-3">
                  <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-100/50 text-emerald-650 flex items-center justify-center">
                    <FileText className="h-5.5 w-5.5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-800 group-hover:text-emerald-705 transition leading-tight line-clamp-2">{doc.nama_dokumen}</h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-1 break-all truncate max-w-[150px] font-bold">{doc.file_name}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 bg-slate-50 p-2.5 border border-slate-200/80 rounded-xl font-medium leading-relaxed italic">
                  "{doc.deskripsi}"
                </p>
              </div>

              {/* Lower sector tracking parameters */}
              <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between text-[11px] text-slate-500 font-extrabold font-mono">
                <span>By: {doc.uploader_name}</span>
                <span>{new Date(doc.createdAt).toLocaleDateString('id-ID')}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Institutional SPBE background context banner */}
      <div className="bg-emerald-50/60 p-4 border border-emerald-100 rounded-xl flex gap-3.5 text-xs text-emerald-850 leading-relaxed font-semibold">
        <BookOpen className="h-6 w-6 text-emerald-650 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-extrabold text-emerald-900">Penjelasan Asersi Audit SPBE (Sistem Pemerintahan Berbasis Elektronik):</p>
          <p className="text-[11px] text-emerald-800">Repositori ini khusus digunakan sebagai media verifikasi asersi mutu sistem terdistribusi, standar pengkodean, SOP operasional, instrumen SRS, dokumen perancangan, dan laporan pengujian fungsional unit UPBS terpadu Kementan dengan total compliance.</p>
        </div>
      </div>

      {/* Upload document overlay screen modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative overflow-hidden space-y-5 animate-scale-up">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 uppercase">
                Unggah Berkas Evidence Mutu SPBE
              </h3>
              <p className="text-[10px] text-slate-500 mt-0.5">Berkas dilisensikan aman di server internal sebagai pembuktian asersi audit reguler.</p>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs text-center font-extrabold">
                {formError}
              </div>
            )}

            {formSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs flex items-center justify-center gap-2 font-extrabold animate-pulse">
                <CheckCircle className="h-4 w-4 text-emerald-650" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs font-semibold">
              
              {/* Drag and Drop area */}
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition ${
                  dragActive ? 'border-emerald-500 bg-emerald-50' : 'border-slate-205 bg-slate-50/45'
                }`}
              >
                <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2.5" />
                <p className="text-slate-705">Tarik dan letakkan berkas lampiran di sini, atau</p>
                <label className="mt-2 inline-block px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-250 text-[11px] font-extrabold rounded-lg cursor-pointer transition">
                  <span>Pilih Berkas Manual</span>
                  <input 
                    type="file" 
                    className="hidden" 
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg"
                  />
                </label>
                {formFileName && (
                  <p className="mt-3 text-[11px] text-emerald-700 font-mono bg-emerald-50 p-2 border border-emerald-100 rounded-lg font-bold">
                    Sumber Berkas terpilih: {formFileName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Nama Judul Dokumen</label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="e.g. Surat SOP Penangkaran Benih Dasar Sawit"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-850 rounded-lg focus:outline-none focus:border-emerald-500 focus:bg-white font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Klasifikasi Kategori SDLC ISO/IEC 12207</label>
                <select
                  value={formKategori}
                  onChange={(e) => setFormKategori(e.target.value as any)}
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:bg-white font-bold"
                >
                  <option value="SRS">SRS (System Requirements Specification)</option>
                  <option value="Design Specification">Design Specification (Arsitektur Jaringan)</option>
                  <option value="Testing">Testing (Hasil Uji Mutu Lab Keaslian)</option>
                  <option value="Maintenance">Maintenance (Log Skema Perbaikan Sistem)</option>
                  <option value="Source Code">Source Code (Script Validasi Berkas Keamanan)</option>
                  <option value="SOP">SOP (Standar Operasional Prosedur Kebun)</option>
                  <option value="Deployment">Deployment (Skema Infrastruktur Kontainer)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Deskripsi Ringkas Dokumen</label>
                <textarea
                  required
                  rows={2}
                  value={formDeskripsi}
                  onChange={(e) => setFormDeskripsi(e.target.value)}
                  placeholder="Tuliskan tujuan fungsional dari lampiran ini..."
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:bg-white font-bold"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-lg font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-650 hover:bg-emerald-555 text-white font-extrabold rounded-lg transition cursor-pointer"
                >
                  Daftarkan & Upload Berkas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
