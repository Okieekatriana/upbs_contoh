/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RoleType = 'Administrator' | 'Pengelola UPBS' | 'Pimpinan' | 'User umum';

export interface User {
  id: string;
  nama: string;
  username: string;
  email: string;
  roleId: string;
  role: RoleType;
  status: 'aktif' | 'nonaktif';
  foto_profil: string;
  createdAt: string;
}

export interface Role {
  id: string;
  nama: RoleType;
  deskripsi: string;
  permissions: string[];
}

export type KlasifikasiBenih = 'NS' | 'BS' | 'FS' | 'SS' | 'ES';

export interface Benih {
  id: string;
  kode_benih: string;
  nama_benih: string;
  varietas: string;
  kategori: string; // e.g., 'Padi', 'Jagung', 'Kedelai'
  klasifikasi: KlasifikasiBenih;
  stok: number;
  satuan: string; // e.g., 'Kg', 'Ton', 'Butir'
  status: 'tersedia' | 'hampir habis' | 'habis';
  updatedAt: string;
}

export interface KategoriBenih {
  id: string;
  nama: string;
  deskripsi: string;
}

export interface Produksi {
  id: string;
  kode_benih: string;
  nama_benih: string;
  varietas: string;
  klasifikasi: KlasifikasiBenih;
  tanggal_produksi: string;
  jumlah: number;
  sumber_benih: string;
  lokasi: string;
  dokumentasi: string; // URL or File placeholder
  operator_id: string;
  nama_operator: string;
  createdAt: string;
}

export interface Distribusi {
  id: string;
  kode_benih: string;
  nama_benih: string;
  varietas: string;
  klasifikasi: KlasifikasiBenih;
  penerima: string;
  instansi: string;
  alamat: string;
  tanggal_distribusi: string;
  jumlah: number;
  jenis_distribusi: 'regular' | 'diseminasi' | 'kerja sama';
  status: 'pending' | 'disetujui' | 'ditolak';
  surat_permintaan: string; // Document path or placeholder
  operator_id: string;
  nama_operator: string;
  approver_id?: string;
  nama_approver?: string;
  catatan_approval?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  role: RoleType;
  aktivitas: string; // e.g., 'LOGIN', 'CREATE_PRODUKSI', 'APPROVE_DISTRIBUSI', etc.
  detail: string;
  oldData?: string; // stringified JSON
  newData?: string; // stringified JSON
  timestamp: string;
  ipAddress: string;
  device: string;
}

export interface DokumenEvidence {
  id: string;
  nama_dokumen: string;
  kategori: 'SRS' | 'Design Specification' | 'Testing' | 'Maintenance' | 'Source Code' | 'SOP' | 'Deployment';
  file_name: string;
  file_size: string;
  uploader_id: string;
  uploader_name: string;
  deskripsi: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}
