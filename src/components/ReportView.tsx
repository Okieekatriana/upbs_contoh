/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Printer, 
  Search, 
  Calendar, 
  Filter, 
  Sprout, 
  Send, 
  Database,
  BarChart,
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { User, Benih, Produksi, Distribusi } from '../types';

interface ReportViewProps {
  currentUser: User;
}

export default function ReportView({ currentUser }: ReportViewProps) {
  const [benihList, setBenihList] = useState<Benih[]>([]);
  const [produksiList, setProduksiList] = useState<Produksi[]>([]);
  const [distribusiList, setDistribusiList] = useState<Distribusi[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter conditions
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);

      const bRes = await fetch('/api/benih', { headers: { 'Authorization': `Bearer ${currentUser.id}` } });
      const bData = await bRes.json();
      if (bData.status === 'success') setBenihList(bData.benih);

      const pRes = await fetch('/api/produksi', { headers: { 'Authorization': `Bearer ${currentUser.id}` } });
      const pData = await pRes.json();
      if (pData.status === 'success') setProduksiList(pData.produksi);

      const dRes = await fetch('/api/distribusi', { headers: { 'Authorization': `Bearer ${currentUser.id}` } });
      const dData = await dRes.json();
      if (dData.status === 'success') setDistribusiList(dData.distribusi);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser.id]);

  // Apply visual filtering clientside for precise report exports
  const filteredBenih = benihList.filter(b => {
    if (kategoriFilter && b.kategori !== kategoriFilter) return false;
    if (classificationFilter && b.klasifikasi !== classificationFilter) return false;
    return true;
  });

  const filteredProduksi = produksiList.filter(p => {
    const matchSeed = benihList.find(b => b.kode_benih === p.kode_benih);
    if (kategoriFilter && matchSeed?.kategori !== kategoriFilter) return false;
    if (startDate && p.tanggal_produksi < startDate) return false;
    if (endDate && p.tanggal_produksi > endDate) return false;
    return true;
  });

  const filteredDistribusi = distribusiList.filter(d => {
    const matchSeed = benihList.find(b => b.kode_benih === d.kode_benih);
    if (kategoriFilter && matchSeed?.kategori !== kategoriFilter) return false;
    if (startDate && d.tanggal_distribusi < startDate) return false;
    if (endDate && d.tanggal_distribusi > endDate) return false;
    return true;
  });

  // Calculate totals
  const totalStok = filteredBenih.reduce((acc, curr) => acc + curr.stok, 0);
  const totalPanen = filteredProduksi.reduce((acc, curr) => acc + curr.jumlah, 0);
  const totalSalur = filteredDistribusi.filter(d => d.status === 'disetujui').reduce((acc, curr) => acc + curr.jumlah, 0);

  // Dynamic CSV formatting for Excel download compatibility (Laravel Excel client proxy)
  const downloadExcelMock = (type: 'stok' | 'produksi' | 'distribusi') => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = '';

    if (type === 'stok') {
      filename = `Laporan_Stok_UPBS_${new Date().toISOString().split('T')[0]}.csv`;
      headers = ['KODE BENIH', 'NAMA BENIH', 'VARIETAS', 'KATEGORI', 'KELAS', 'SALDO STOK', 'SATUAN', 'STATUS'];
      rows = filteredBenih.map(b => [
        b.kode_benih, b.nama_benih, b.varietas, b.kategori, b.klasifikasi, b.stok.toString(), b.satuan, b.status
      ]);
    } else if (type === 'produksi') {
      filename = `Laporan_Produksi_UPBS_${new Date().toISOString().split('T')[0]}.csv`;
      headers = ['ID PROD', 'KODE BENIH', 'NAMA BENIH', 'KELAS', 'TGL PANEN', 'JUMLAH (KG)', 'LOKASI LAHAN', 'OPERATOR'];
      rows = filteredProduksi.map(p => [
        p.id, p.kode_benih, p.nama_benih, p.klasifikasi, p.tanggal_produksi, p.jumlah.toString(), p.lokasi, p.nama_operator
      ]);
    } else {
      filename = `Laporan_Distribusi_UPBS_${new Date().toISOString().split('T')[0]}.csv`;
      headers = ['ID DIST', 'KODE BENIH', 'NAMA BENIH', 'KELAS', 'INSTANSI PENERIMA', 'TGL SALUR', 'JUMLAH (KG)', 'JENIS ALOKASI', 'VERIFIKASI'];
      rows = filteredDistribusi.map(d => [
        d.id, d.kode_benih, d.nama_benih, d.klasifikasi, d.instansi, d.tanggal_distribusi, d.jumlah.toString(), d.jenis_distribusi, d.status
      ]);
    }

    // Build comma separated block
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 no-print">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-205 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-850 flex items-center gap-2">
            <BarChart className="h-5 w-5 text-emerald-655" />
            <span>Pusat Pelaporan dan Ekspor Data Daring</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Rekapitulasi berkas pertanggungjawaban penangkaran benih, cetak sirkulasi fisik (PDF), atau ekspor berformat Microsoft Excel (CSV).
          </p>
        </div>
        
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-2 border border-slate-200 transition shadow-sm cursor-pointer shrink-0 font-extrabold"
        >
          <Printer className="h-4 w-4" />
          <span>Cetak Dokumen Laporan Penuh</span>
        </button>
      </div>

      {/* Structured Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-500 mb-1 flex items-center gap-1">
            <Filter className="h-3 w-3" /> Kategori Komoditi
          </label>
          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value)}
            className="block w-full py-2.5 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-bold"
          >
            <option value="">Semua Kategori</option>
            <option value="Padi">Padi</option>
            <option value="Jagung">Jagung</option>
            <option value="Kedelai">Kedelai</option>
            <option value="Hortikultura">Hortikultura</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-500 mb-1 flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Tanggal Mulai
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="block w-full py-2 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:outline-none focus:ring-emerald-500 focus:bg-white font-bold"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-500 mb-1 flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Tanggal Selesai
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="block w-full py-2 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:outline-none focus:ring-emerald-500 focus:bg-white font-bold"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-500 mb-1 flex items-center gap-1">
            <Filter className="h-3 w-3" /> Kelas Benih
          </label>
          <select
            value={classificationFilter}
            onChange={(e) => setClassificationFilter(e.target.value)}
            className="block w-full py-2.5 px-3 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none focus:bg-white font-bold"
          >
            <option value="">Semua Kelas</option>
            <option value="NS">Nucleus Seed</option>
            <option value="BS">Breeder Seed</option>
            <option value="FS">Foundation Seed</option>
            <option value="SS">Stock Seed</option>
            <option value="ES">Extension Seed</option>
          </select>
        </div>
      </div>

      {/* Aggregate metrics rekapitulasi */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-4.5 border border-slate-200 shadow-xs rounded-xl text-center">
          <p className="text-[10px] text-slate-500 uppercase font-extrabold font-sans">Total Stok Terhitung</p>
          <h4 className="text-xl font-extrabold text-blue-700 mt-1 font-mono">{totalStok.toLocaleString()} Kg</h4>
        </div>
        <div className="bg-white p-4.5 border border-slate-200 shadow-xs rounded-xl text-center">
          <p className="text-[10px] text-slate-500 uppercase font-extrabold font-sans">Panen Produksi Rekap</p>
          <h4 className="text-xl font-extrabold text-emerald-650 mt-1 font-mono">{totalPanen.toLocaleString()} Kg</h4>
        </div>
        <div className="bg-white p-4.5 border border-slate-200 shadow-xs rounded-xl text-center">
          <p className="text-[10px] text-slate-500 uppercase font-extrabold font-sans">Total Saluran Dilepas</p>
          <h4 className="text-xl font-extrabold text-indigo-750 mt-1 font-mono">{totalSalur.toLocaleString()} Kg</h4>
        </div>
      </div>

      {/* Exports Center grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Card 1: Stocks excel */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="space-y-2">
            <Database className="h-6 w-6 text-blue-600" />
            <h4 className="text-sm font-bold text-slate-800">Berkas Inventaris Saldo Stok</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">Ekspor daftar saldo stok riil varietas benih murni di seluruh gudang penyimpanan UPBS.</p>
          </div>
          <button
            onClick={() => downloadExcelMock('stok')}
            className="w-full mt-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition"
          >
            <FileSpreadsheet className="h-4 w-4" /> Unduh Berkas Excel (.csv)
          </button>
        </div>

        {/* Card 2: Production xls */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="space-y-2">
            <Sprout className="h-6 w-6 text-emerald-655" />
            <h4 className="text-sm font-bold text-slate-800">Log Aktivitas Pemanenan/Yield</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">Buka data historis pembiakan, lokasi demplot, tanggal penetapan, dan volume crops.</p>
          </div>
          <button
            onClick={() => downloadExcelMock('produksi')}
            className="w-full mt-4 py-2.5 bg-emerald-650 hover:bg-emerald-500 text-white font-extrabold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition"
          >
            <FileSpreadsheet className="h-4 w-4" /> Unduh Berkas Excel (.csv)
          </button>
        </div>

        {/* Card 3: Distributions xls */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="space-y-2">
            <Send className="h-6 w-6 text-indigo-650" />
            <h4 className="text-sm font-bold text-slate-800">Metrik Penyaluran Diseminasi</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">Penyaluran bersertifikasi regular, diseminasi sasaran, dan kerja sama kemitraan BUMN.</p>
          </div>
          <button
            onClick={() => downloadExcelMock('distribusi')}
            className="w-full mt-4 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white font-extrabold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition"
          >
            <FileSpreadsheet className="h-4 w-4" /> Unduh Berkas Excel (.csv)
          </button>
        </div>
      </div>

      {/* Inline statistical preview table for validation review */}
      <div className="bg-white p-4.5 border border-slate-200 rounded-xl space-y-3 shadow-xs">
        <h5 className="text-xs font-bold text-slate-800 uppercase tracking-widest pl-2">Peninjau Cepat Varietas Tersaring ({filteredBenih.length} Matriks)</h5>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-[11px] text-slate-650 text-left">
            <thead className="bg-slate-50/75 border-b border-slate-200 font-bold text-slate-500">
              <tr>
                <th className="px-4 py-3">ID Kode</th>
                <th className="px-4 py-3">Nama Benih</th>
                <th className="px-4 py-3">Varietas</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3 text-right">Saldo Stok</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-slate-600">
              {filteredBenih.slice(0, 5).map(b => (
                <tr key={b.id} className="hover:bg-slate-50/50 transition">
                  <td className="px-4 py-3 font-extrabold">{b.kode_benih}</td>
                  <td className="px-4 py-3 font-sans font-extrabold text-slate-800">{b.nama_benih}</td>
                  <td className="px-4 py-3 font-sans font-semibold">{b.varietas}</td>
                  <td className="px-4 py-3 font-bold">{b.klasifikasi}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-655">{b.stok} {b.satuan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
