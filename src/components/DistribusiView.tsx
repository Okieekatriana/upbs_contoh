/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Send, 
  Plus, 
  MapPin, 
  User as UserIcon, 
  Printer, 
  Check, 
  X, 
  AlertTriangle, 
  RefreshCw,
  Search,
  CheckCircle,
  Clock,
  Landmark,
  FileSpreadsheet,
  FolderOpen
} from 'lucide-react';
import { User, Distribusi, Benih } from '../types';

interface DistribusiViewProps {
  currentUser: User;
}

export default function DistribusiView({ currentUser }: DistribusiViewProps) {
  const [distribusiList, setDistribusiList] = useState<Distribusi[]>([]);
  const [masterBenih, setMasterBenih] = useState<Benih[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Active printable slip item details modal
  const [printSlip, setPrintSlip] = useState<Distribusi | null>(null);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [formKodeBenih, setFormKodeBenih] = useState('');
  const [formPenerima, setFormPenerima] = useState('');
  const [formInstansi, setFormInstansi] = useState('');
  const [formAlamat, setFormAlamat] = useState('');
  const [formTanggal, setFormTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [formJumlah, setFormJumlah] = useState<number>(50);
  const [formJenis, setFormJenis] = useState<'regular' | 'diseminasi' | 'kerja sama'>('regular');
  const [formSurat, setFormSurat] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Approval state notes
  const [approvalNote, setApprovalNote] = useState('');
  const [activeApprovalId, setActiveApprovalId] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject'>('approve');

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/distribusi', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const data = await res.json();
      if (data.status === 'success') {
        setDistribusiList(data.distribusi);
      }

      const benihRes = await fetch('/api/benih', {
        headers: {
          'Authorization': `Bearer ${currentUser.id}`
        }
      });
      const benihData = await benihRes.json();
      if (benihData.status === 'success') {
        const onlyInStock = benihData.benih.filter((b: Benih) => b.stok > 0);
        setMasterBenih(onlyInStock);
        if (onlyInStock.length > 0) {
          setFormKodeBenih(onlyInStock[0].kode_benih);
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
    if (masterBenih.length === 0) {
      alert('Maaf, saat ini seluruh stok komoditas benih di gudang habis total. Tidak dapat melakukan usulan distribusi.');
      return;
    }
    setFormTanggal(new Date().toISOString().split('T')[0]);
    setFormJumlah(50);
    setFormPenerima('');
    setFormInstansi('');
    setFormAlamat('');
    setFormSurat('');
    setFormError('');
    setFormSuccess('');
    setFormKodeBenih(masterBenih[0].kode_benih);
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const targetBenih = masterBenih.find(b => b.kode_benih === formKodeBenih);
    if (!targetBenih) {
      setFormError('Sila pilih komoditas benih.');
      return;
    }

    if (formJumlah > targetBenih.stok) {
      setFormError(`Jumlah permintaan melampaui sisa stok gudang (${targetBenih.stok} ${targetBenih.satuan} tersedia).`);
      return;
    }

    if (!formPenerima || !formInstansi || !formAlamat) {
      setFormError('Semua kolom profil penerima wajib diisi.');
      return;
    }

    const payload = {
      kode_benih: formKodeBenih,
      penerima: formPenerima,
      instansi: formInstansi,
      alamat: formAlamat,
      tanggal_distribusi: formTanggal,
      jumlah: formJumlah,
      jenis_distribusi: formJenis,
      surat_permintaan: formSurat
    };

    try {
      const res = await fetch('/api/distribusi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.id}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.status === 'success') {
        setFormSuccess('Permohonan distribusi berhasil diajukan! Menunggu verifikasi Pimpinan.');
        setTimeout(() => {
          setShowModal(false);
          fetchData();
        }, 1200);
      } else {
        setFormError(data.message || 'Gagal meregistrasi usulan distribusi.');
      }
    } catch (err) {
      setFormError('Gangguan interaksi api server.');
    }
  };

  const handleOpenApprovalDialog = (id: string, action: 'approve' | 'reject') => {
    setActiveApprovalId(id);
    setApprovalAction(action);
    setApprovalNote('');
    setShowApproveModal(true);
  };

  const submitApprovalAction = async () => {
    if (!activeApprovalId) return;

    try {
      const endpoint = `/api/distribusi/${activeApprovalId}/${approvalAction}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser.id}`
        },
        body: JSON.stringify({ catatan_approval: approvalNote })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setShowApproveModal(false);
        fetchData();
      } else {
        alert(data.message || 'Pembatalan transaksi otorisasi berkas.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePrintTrigger = (item: Distribusi) => {
    setPrintSlip(item);
  };

  const filteredDistribusi = distribusiList.filter(d => 
    d.nama_benih.toLowerCase().includes(search.toLowerCase()) ||
    d.instansi.toLowerCase().includes(search.toLowerCase()) ||
    d.penerima.toLowerCase().includes(search.toLowerCase()) ||
    d.status.toLowerCase().includes(search.toLowerCase())
  );

  const canRequest = currentUser.role === 'Administrator' || currentUser.role === 'Pengelola UPBS';
  const canApprove = currentUser.role === 'Administrator' || currentUser.role === 'Pimpinan';

  return (
    <div className="space-y-6">
      {/* Visual top grid */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
            <Send className="h-5 w-5 text-emerald-600" />
            <span>Alur Penyaluran & Distribusi Benih</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Validasi otorisasi penyaluran benih bersertifikat ke instansi & balai benih daerah dengan pemantauan safety-stock otomatis.
          </p>
        </div>

        {canRequest && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Ajukan Penyaluran Baru</span>
          </button>
        )}
      </div>

      {/* Lookup Block */}
      <div className="relative bg-white p-3.5 border border-slate-200 rounded-xl shadow-sm">
        <span className="absolute inset-y-0 left-0 pl-7 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </span>
        <input
          type="text"
          placeholder="Cari berdasarkan instansi penerima, pejabat penghubung, varietas benih, atau filter status..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="block w-full pl-9 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-700 placeholder-slate-400 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white"
        />
      </div>

      {/* Database Listing Grid representation */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs text-slate-700">
            <thead className="bg-slate-50/75 border-b border-slate-200 font-bold uppercase text-[10px] text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-4">Nama Benih (Jenis)</th>
                <th className="px-6 py-4">Instansi & Kontak Penerima</th>
                <th className="px-5 py-4">Tanggal Rencana</th>
                <th className="px-4 py-4 text-center">Beban Vol</th>
                <th className="px-6 py-4 text-center">Verifikasi Otentikasi</th>
                <th className="px-6 py-4 text-right">Kelola Berkas / Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 font-bold text-slate-400 font-sans">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-600" />
                    Menyinkronkan Berkas Distribusi Nasional...
                  </td>
                </tr>
              ) : filteredDistribusi.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-bold">
                    <FolderOpen className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                    Tidak ada log berkas sirkulasi distribusi yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredDistribusi.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50/75 transition-all">
                    <td className="px-6 py-4">
                      <p className="font-extrabold text-slate-850 text-sm">{d.nama_benih}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-bold">
                        Kelas: <strong className="text-slate-600 font-extrabold">{d.klasifikasi}</strong> • Tipe: <span className="text-emerald-600 font-extrabold">{d.jenis_distribusi}</span>
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-extrabold text-slate-705">{d.instansi}</p>
                      <div className="flex items-center gap-1 text-[10px] text-slate-450 mt-0.5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[200px]" title={d.penerima}>{d.penerima}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-mono font-bold text-slate-600">
                      {d.tanggal_distribusi}
                    </td>
                    <td className="px-4 py-4 text-center font-black text-indigo-650 font-mono text-sm">
                      {d.jumlah.toLocaleString()} <span className="text-[10px] text-slate-400 font-sans font-semibold">Kg</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-extrabold rounded-lg ${
                        d.status === 'disetujui' ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' :
                        d.status === 'ditolak' ? 'text-red-700 bg-red-50 border border-red-200' :
                        'text-amber-700 bg-amber-50 border border-amber-200'
                      }`}>
                        {d.status === 'disetujui' ? <Check className="h-3.5 w-3.5" /> :
                         d.status === 'ditolak' ? <X className="h-3.5 w-3.5" /> :
                         <Clock className="h-3.5 w-3.5" />}
                        {d.status === 'disetujui' ? 'Disetujui' : d.status === 'ditolak' ? 'Ditolak' : 'Proses Verifikasi'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center gap-1.5">
                        {d.status === 'pending' && canApprove ? (
                          <>
                            <button
                              onClick={() => handleOpenApprovalDialog(d.id, 'approve')}
                              className="px-2.5 py-1.5 text-emerald-700 hover:text-white bg-emerald-50 hover:bg-emerald-600 border border-emerald-200 rounded-lg flex items-center gap-1 transition-all cursor-pointer text-[10px] font-extrabold shadow-sm"
                              title="Setujui"
                            >
                              <Check className="h-3.5 w-3.5" /> Setuju
                            </button>
                            <button
                              onClick={() => handleOpenApprovalDialog(d.id, 'reject')}
                              className="px-2.5 py-1.5 text-red-700 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 rounded-lg flex items-center gap-1 transition-all cursor-pointer text-[10px] font-extrabold shadow-sm"
                              title="Tolak"
                            >
                              <X className="h-3.5 w-3.5" /> Tolak
                            </button>
                          </>
                        ) : d.status === 'disetujui' ? (
                          <button
                            onClick={() => handlePrintTrigger(d)}
                            className="px-2.5 py-1.5 text-slate-705 hover:bg-slate-50 bg-white border border-slate-200 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer text-[10px] font-extrabold shadow-sm"
                          >
                            <Printer className="h-3.5 w-3.5 text-indigo-500" /> Cetak Bukti SPB
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 block font-mono italic">
                            Otorisasi Selesai
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch form modal dialog */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl p-6 relative overflow-hidden space-y-5 animate-scale-up text-slate-700">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-805 uppercase tracking-wide">
                Pengajuan Usulan Pengapalan Distribusi Benih
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">Mengaktifkan verifikasi administrasi keselarasan kuantitas panen di gudang.</p>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs flex items-center gap-2 font-semibold">
                <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs font-bold text-slate-650">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Pilih Komoditas Benih Sumber</label>
                  <select
                    value={formKodeBenih}
                    onChange={(e) => setFormKodeBenih(e.target.value)}
                    className="block w-full px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none font-bold text-xs"
                  >
                    {masterBenih.map(b => (
                      <option key={b.id} value={b.kode_benih}>
                        {b.nama_benih} (Stok: {b.stok} {b.satuan})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Jenis Alokasi Penyaluran</label>
                  <select
                    value={formJenis}
                    onChange={(e) => setFormJenis(e.target.value as any)}
                    className="block w-full px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none font-bold text-xs"
                  >
                    <option value="regular">Regular (Katalog Komersial)</option>
                    <option value="diseminasi">Diseminasi (Program Pemerintah)</option>
                    <option value="kerja sama">Kerja Sama Litbangtan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Tanggal Rencana Penyaluran</label>
                  <input
                    type="date"
                    required
                    value={formTanggal}
                    onChange={(e) => setFormTanggal(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Jumlah Volume Permintaan (Kg)</label>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Nama Penerima / Kontak CP</label>
                  <input
                    type="text"
                    required
                    value={formPenerima}
                    onChange={(e) => setFormPenerima(e.target.value)}
                    placeholder="e.g. Ir. Hendro Saputro"
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Instansi / Poktan Penerima</label>
                  <input
                    type="text"
                    required
                    value={formInstansi}
                    onChange={(e) => setFormInstansi(e.target.value)}
                    placeholder="e.g. Dinas Pertanian Kab. Karawang"
                    className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Alamat Penyaluran Lengkap</label>
                <input
                  type="text"
                  required
                  value={formAlamat}
                  onChange={(e) => setFormAlamat(e.target.value)}
                  placeholder="e.g. Jl. Raya Siliwangi No. 10, Karawang, Jawa Barat"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Surat Permintaan Resmi (Nomor / File opsional)</label>
                <input
                  type="text"
                  value={formSurat}
                  onChange={(e) => setFormSurat(e.target.value)}
                  placeholder="e.g. SURAT-REQ-KT-0021.pdf"
                  className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs font-bold"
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
                  Ajukan Permohonan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pimpinan Notes Approval overlay modal */}
      {showApproveModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl p-5 relative overflow-hidden space-y-4 animate-scale-up text-slate-700">
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">
                {approvalAction === 'approve' ? 'Otorisasi Persetujuan Penyaluran' : 'Catatan Penolakan Surat'}
              </h3>
              <p className="text-[10px] text-slate-400 mt-1 font-semibold">Catatan ini didokumentasikan permanen dalam audit log SPBE kementerian.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Catatan Verifikasi Pimpinan</label>
              <textarea
                required
                rows={3}
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                placeholder={approvalAction === 'approve' ? 'Lolos administrasi kelayakan salur...' : 'Dokumen tidak valid atau stok kritis...'}
                className="block w-full p-2.5 bg-slate-50 border border-slate-200 text-slate-850 rounded-lg text-xs font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowApproveModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-extrabold rounded-lg transition cursor-pointer"
              >
                Kembali
              </button>
              <button
                onClick={submitApprovalAction}
                className={`px-4 py-2 text-white text-xs font-extrabold rounded-lg transition cursor-pointer ${
                  approvalAction === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500 shadow-sm' : 'bg-red-600 hover:bg-red-500 shadow-sm'
                }`}
              >
                {approvalAction === 'approve' ? 'Setujui Pengiriman' : 'Kunci Penolakan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Slip Overlay (Formal Government Surat Pengeluaran Barang / SPB) */}
      {printSlip && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 overflow-y-auto p-4 md:p-8 flex items-start justify-center">
          <div className="bg-white text-slate-900 rounded-xl max-w-2xl w-full p-6 md:p-8 shadow-2xl font-serif space-y-6 relative border border-slate-200">
            
            {/* Control buttons inside print overlay */}
            <div className="absolute top-4 right-4 flex gap-2 no-print">
              <button
                onClick={() => window.print()}
                className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-sans font-semibold flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Printer className="h-4.5 w-4.5" /> Cetak Lembar Dokumen (Fisik)
              </button>
              <button
                onClick={() => setPrintSlip(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-sans font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {/* Official Korp Surat (Kementerian Pertanian Republik Indonesia) */}
            <div className="flex items-center gap-4 border-b-4 border-double border-slate-900 pb-5 pt-8">
              <Landmark className="h-14 w-14 text-emerald-850 shrink-0" />
              <div className="text-center w-full">
                <h3 className="text-sm font-extrabold uppercase tracking-wide leading-tight">Kementerian Pertanian Republik Indonesia</h3>
                <h4 className="text-xs font-bold uppercase tracking-wide mt-0.5">Balai Besar Penerapan dan Modernisasi Pertanian (BRMP)</h4>
                <p className="text-[9px] font-sans text-slate-500 font-medium tracking-wide mt-1 italic">
                  Jalan Raya Sukamandi No. 09, Subang, Jawa Barat 41256 • Telp: (0260) 520157
                </p>
              </div>
            </div>

            {/* Header Document */}
            <div className="text-center py-2">
              <h5 className="text-base font-extrabold uppercase tracking-wide decoration-solid underline">Surat Penyerahan Barang (SPB) Benih Sumber</h5>
              <p className="text-xs font-sans text-slate-600 font-semibold font-mono mt-1">Nomor Pengapalan: SPB-{printSlip.id.substring(2)}/UPBS-BRMP/{new Date(printSlip.approvedAt || printSlip.createdAt).getFullYear()}</p>
            </div>

            {/* Content Details */}
            <div className="space-y-4 text-xs font-sans font-medium text-slate-800">
              <p className="leading-relaxed">
                Unit Pengelola Benih Sumber (UPBS) Balai Besar Penerapan dan Modernisasi Pertanian Kementerian Pertanian RI menyerahkan komoditas benih penangkaran murni bersertifikat berdasarkan instruksi penyaluran program <strong className="font-extrabold">{printSlip.jenis_distribusi.toUpperCase()}</strong>:
              </p>

              {/* Grid Attributes */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 bg-slate-50 p-4 border border-slate-200 rounded-lg">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Varietas Benih</span>
                  <span className="font-extrabold text-slate-900 text-sm mt-0.5 block">{printSlip.nama_benih}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Kelas Benih (Sertifikat)</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">
                    {printSlip.klasifikasi === 'BS' ? 'BS - Breeder Seed (Benih Penjenis)' :
                     printSlip.klasifikasi === 'FS' ? 'FS - Foundation Seed (Benih Dasar)' :
                     printSlip.klasifikasi === 'SS' ? 'SS - Stock Seed (Benih Pokok)' :
                     'ES - Extension Seed (Benih Sebar)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Jumlah Volume</span>
                  <span className="font-extrabold text-emerald-805 text-base mt-0.5 block">{printSlip.jumlah.toLocaleString()} Kilogram (Kg)</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Dokumen Permintaan</span>
                  <span className="font-bold text-slate-900 mt-0.5 block font-mono">{printSlip.surat_permintaan}</span>
                </div>
              </div>

              {/* Recipient info row */}
              <div className="space-y-2 pt-2">
                <h6 className="font-extrabold text-slate-900 text-[11px] uppercase tracking-wide">Pihak Penerima / Alokasi Sasaran:</h6>
                <div className="border border-slate-200 p-3 rounded-lg space-y-1.5 bg-slate-50/50">
                  <p><strong>Nama / Kontak CP:</strong> {printSlip.penerima}</p>
                  <p><strong>Instansi Penerima:</strong> {printSlip.instansi}</p>
                  <p><strong>Alamat Distribusi:</strong> {printSlip.alamat}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h6 className="font-extrabold text-slate-900 text-[11px] uppercase tracking-wide">Penerbitan Otorisasi & Keputusan Pimpinan:</h6>
                <div className="border border-slate-200 p-3 rounded-lg bg-emerald-50/20 text-emerald-850 italic font-serif">
                  "{printSlip.catatan_approval || 'Disetujui untuk kegiatan perluasan diseminasi komoditas varietas pertanian.'}"
                </div>
              </div>
            </div>

            {/* Signatures Row */}
            <div className="pt-8 grid grid-cols-2 gap-6 text-xs font-sans text-center">
              <div>
                <p className="text-slate-500">Petugas Pengelola UPBS,</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-900 decoration-solid underline">{printSlip.nama_operator}</p>
                <p className="text-[10px] text-slate-500">Staf Teknis UPBS</p>
              </div>
              <div>
                <p className="text-slate-500">Subang, {new Date(printSlip.approvedAt || printSlip.createdAt).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})}</p>
                <p className="text-slate-500">Kuasa Otorisasi / Pimpinan,</p>
                <div className="h-16"></div>
                <p className="font-bold text-slate-900 decoration-solid underline">{printSlip.nama_approver || 'Prof. Dr. Hermanto'}</p>
                <p className="text-[10px] text-slate-500">Kepala Balai Besar Pertanian</p>
              </div>
            </div>

            {/* Government seal disclaimer foot */}
            <div className="border-t border-slate-100 pt-5 text-center text-[9px] font-sans text-slate-400">
              Dokumen ini dicetak otomatis secara elektronik bermetadata asersi audit SPBE dan sah sebagai rujukan inventaris negara.
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
