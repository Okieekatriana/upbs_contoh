/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { 
  User, Role, Benih, KategoriBenih, 
  Produksi, Distribusi, AuditLog, 
  DokumenEvidence, Notification, RoleType
} from '../src/types';

const DATA_DIR = path.join(process.cwd(), 'data');

// Helper to ensure target directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Custom simple salt-hash for secure password storage in files
export function hashPassword(password: string, salt: string = 'upbs_brmp_salt_2026'): string {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

// Database JSON filenames
const FILES = {
  users: path.join(DATA_DIR, 'users.json'),
  roles: path.join(DATA_DIR, 'roles.json'),
  benih: path.join(DATA_DIR, 'benih.json'),
  kategori: path.join(DATA_DIR, 'kategori.json'),
  produksi: path.join(DATA_DIR, 'produksi.json'),
  distribusi: path.join(DATA_DIR, 'distribusi.json'),
  audit_logs: path.join(DATA_DIR, 'audit_logs.json'),
  dokumen: path.join(DATA_DIR, 'dokumen.json'),
  notifications: path.join(DATA_DIR, 'notifications.json'),
};

// Generic read/write functions
function readJSON<T>(filePath: string, defaultData: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      writeJSON(filePath, defaultData);
      return defaultData;
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch (error) {
    console.error(`Error reading database file ${filePath}:`, error);
    return defaultData;
  }
}

function writeJSON<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error(`Error writing database file ${filePath}:`, error);
  }
}

// --- INITIAL SEED DATA ---
const defaultRoles: Role[] = [
  {
    id: '1',
    nama: 'Administrator',
    deskripsi: 'Mengelola seluruh pengguna, konfigurasi sistem, audit log, serta backup data.',
    permissions: ['manage_users', 'manage_benih', 'manage_produksi', 'manage_distribusi', 'approve_distribusi', 'view_audit_logs', 'manage_documents', 'view_reports']
  },
  {
    id: '2',
    nama: 'Pengelola UPBS',
    deskripsi: 'Petugas teknis UPBS yang bertanggung jawab menginput data produksi, melakukan penyesuaian stok, serta menerbitkan permintaan distribusi.',
    permissions: ['view_users', 'manage_benih', 'manage_produksi', 'manage_distribusi', 'manage_documents', 'view_reports']
  },
  {
    id: '3',
    nama: 'Pimpinan',
    deskripsi: 'Kepala Balai Besar / Kasubag yang bertugas memberikan otorisasi approval distribusi benih serta memantau laporan statistik dan SPBE.',
    permissions: ['view_users', 'view_benih', 'view_produksi', 'view_distribusi', 'approve_distribusi', 'view_reports', 'view_documents', 'view_audit_logs']
  },
  {
    id: '4',
    nama: 'User umum',
    deskripsi: 'Pengguna umum / fungsional peneliti yang dapat meninjau katalog benih, riwayat pelacakan, dan mengunduh format SOP terkait.',
    permissions: ['view_benih', 'view_produksi', 'view_distribusi', 'view_documents']
  }
];

const defaultUsers: User[] = [
  {
    id: '1',
    nama: 'Aditya Hermawan, S.Kom.',
    username: 'admin',
    email: 'admin.upbs@pertanian.go.id',
    roleId: '1',
    role: 'Administrator',
    status: 'aktif',
    foto_profil: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    createdAt: '2026-01-10T08:00:00Z'
  },
  {
    id: '2',
    nama: 'Dr. Ir. Suwardi, M.Sc.',
    username: 'pengelola',
    email: 'suwardi.upbs@pertanian.go.id',
    roleId: '2',
    role: 'Pengelola UPBS',
    status: 'aktif',
    foto_profil: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    createdAt: '2026-01-12T09:30:00Z'
  },
  {
    id: '3',
    nama: 'Prof. Dr. Hermanto (Kepala Balai)',
    username: 'pimpinan',
    email: 'hermanto.brmp@pertanian.go.id',
    roleId: '3',
    role: 'Pimpinan',
    status: 'aktif',
    foto_profil: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    createdAt: '2026-01-15T11:00:00Z'
  },
  {
    id: '4',
    nama: 'Larasati Putri, M.Si.',
    username: 'user umum',
    email: 'laras.umum@pertanian.go.id',
    roleId: '4',
    role: 'User umum',
    status: 'aktif',
    foto_profil: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    createdAt: '2026-02-01T14:45:00Z'
  }
];

// Seeded Hashed Passwords store in dedicated mapping file
// username -> hashed_password. Default is "admin" for admin, and other default 123 combinations
const DEFAULT_PASSWORDS: Record<string, string> = {
  'admin': hashPassword('admin'),
  'pengelola': hashPassword('pengelola123'),
  'pimpinan': hashPassword('pimpinan123'),
  'user umum': hashPassword('user123'),
};

const defaultKategori: KategoriBenih[] = [
  { id: '1', nama: 'Padi', deskripsi: 'Benih padi sawah, padi gogo, dan varietas hibrida Kementerian Pertanian.' },
  { id: '2', nama: 'Jagung', deskripsi: 'Varietas jagung hibrida dan open-pollinated dengan produktivitas tinggi.' },
  { id: '3', nama: 'Kedelai', deskripsi: 'Benih kedelai lokal unggulan tahan kekeringan dan hama penyakit.' },
  { id: '4', nama: 'Hortikultura', deskripsi: 'Benih hortikultura buah-buahan, sayur-sayuran, dan tanaman obat.' }
];

const defaultBenih: Benih[] = [
  {
    id: 'b1',
    kode_benih: 'BNH-PADI-INP32',
    nama_benih: 'Padi Unggul Inpari 32',
    varietas: 'Inpari 32 HDB',
    kategori: 'Padi',
    klasifikasi: 'BS', // Breeder Seed (Benih Penjenis)
    stok: 250,
    satuan: 'Kg',
    status: 'tersedia',
    updatedAt: '2026-05-18T10:00:00Z'
  },
  {
    id: 'b2',
    kode_benih: 'BNH-PADI-CIH',
    nama_benih: 'Padi Ciherang Premium',
    varietas: 'Ciherang',
    kategori: 'Padi',
    klasifikasi: 'FS', // Foundation Seed (Benih Dasar)
    stok: 1200,
    satuan: 'Kg',
    status: 'tersedia',
    updatedAt: '2026-05-19T14:30:00Z'
  },
  {
    id: 'b3',
    kode_benih: 'BNH-JG-JH37',
    nama_benih: 'Jagung Hibrida JH-37',
    varietas: 'JH-37 Bima',
    kategori: 'Jagung',
    klasifikasi: 'SS', // Stock Seed (Benih Pokok)
    stok: 15, // Low stock indicator
    satuan: 'Kg',
    status: 'hampir habis',
    updatedAt: '2026-05-15T08:15:00Z'
  },
  {
    id: 'b4',
    kode_benih: 'BNH-KD-ANJ',
    nama_benih: 'Kedelai Unggul Anjasmoro',
    varietas: 'Anjasmoro',
    kategori: 'Kedelai',
    klasifikasi: 'ES', // Extension Seed (Benih Sebar)
    stok: 3500,
    satuan: 'Kg',
    status: 'tersedia',
    updatedAt: '2026-05-20T04:22:00Z'
  },
  {
    id: 'b5',
    kode_benih: 'BNH-HOR-CB',
    nama_benih: 'Cabai Keriting Kencana',
    varietas: 'Kencana',
    kategori: 'Hortikultura',
    klasifikasi: 'NS', // Nucleus Seed
    stok: 0, // Out of stock indicator
    satuan: 'Grams',
    status: 'habis',
    updatedAt: '2026-05-10T12:00:00Z'
  }
];

const defaultProduksi: Produksi[] = [
  {
    id: 'p1',
    kode_benih: 'BNH-PADI-INP32',
    nama_benih: 'Padi Unggul Inpari 32',
    varietas: 'Inpari 32 HDB',
    klasifikasi: 'BS',
    tanggal_produksi: '2026-04-10',
    jumlah: 300,
    sumber_benih: 'Laboratorium Pemuliaan Balai Besar Penelitian Tanaman Padi Sukamandi',
    lokasi: 'Lahan Percobaan UPBS Sukamandi Sektor A',
    dokumentasi: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400',
    operator_id: '2',
    nama_operator: 'Dr. Ir. Suwardi, M.Sc.',
    createdAt: '2026-04-10T11:00:00Z'
  },
  {
    id: 'p2',
    kode_benih: 'BNH-PADI-CIH',
    nama_benih: 'Padi Ciherang Premium',
    varietas: 'Ciherang',
    klasifikasi: 'FS',
    tanggal_produksi: '2026-05-02',
    jumlah: 1500,
    sumber_benih: 'Balitbangtan Kebun Percobaan KP Muara Bogor',
    lokasi: 'Sawah Demplot Modern Sektor B-4 BRMP Sukamandi',
    dokumentasi: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400',
    operator_id: '2',
    nama_operator: 'Dr. Ir. Suwardi, M.Sc.',
    createdAt: '2026-05-02T13:40:00Z'
  },
  {
    id: 'p3',
    kode_benih: 'BNH-KD-ANJ',
    nama_benih: 'Kedelai Unggul Anjasmoro',
    varietas: 'Anjasmoro',
    klasifikasi: 'ES',
    tanggal_produksi: '2026-05-10',
    jumlah: 4000,
    sumber_benih: 'Balai Penelitian Tanaman Aneka Kacang dan Umbi (Balitkabi)',
    lokasi: 'Unit Penangkaran Benih Sektor C Subang',
    dokumentasi: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=400',
    operator_id: '2',
    nama_operator: 'Dr. Ir. Suwardi, M.Sc.',
    createdAt: '2026-05-10T09:15:00Z'
  }
];

const defaultDistribusi: Distribusi[] = [
  {
    id: 'd1',
    kode_benih: 'BNH-PADI-INP32',
    nama_benih: 'Padi Unggul Inpari 32',
    varietas: 'Inpari 32 HDB',
    klasifikasi: 'BS',
    penerima: 'Ir. Hendro Saputro (Kelompok Tani Tunas Makmur)',
    instansi: 'Dinas Pertanian dan Ketahanan Pangan Kabupaten Karawang',
    alamat: 'Jl. Ahmad Yani No. 12, Karawang, Jawa Barat',
    tanggal_distribusi: '2026-05-05',
    jumlah: 50,
    jenis_distribusi: 'diseminasi',
    status: 'disetujui',
    surat_permintaan: 'SURAT-REQ-KT-0021.pdf',
    operator_id: '2',
    nama_operator: 'Dr. Ir. Suwardi, M.Sc.',
    approver_id: '3',
    nama_approver: 'Prof. Dr. Hermanto',
    catatan_approval: 'Disetujui untuk kegiatan diseminasi varietas unggul baru nasional.',
    approvedAt: '2026-05-06T09:00:00Z',
    createdAt: '2026-05-05T15:20:00Z'
  },
  {
    id: 'd2',
    kode_benih: 'BNH-PADI-CIH',
    nama_benih: 'Padi Ciherang Premium',
    varietas: 'Ciherang',
    klasifikasi: 'FS',
    penerima: 'Haji Suparta',
    instansi: 'UPT Balai Benih Tanaman Pangan Wilayah I Purwakarta',
    alamat: 'Kecamatan Campaka, Purwakarta, Jawa Barat',
    tanggal_distribusi: '2026-05-18',
    jumlah: 300,
    jenis_distribusi: 'regular',
    status: 'disetujui',
    surat_permintaan: 'SURAT-REQ-UPT-332.pdf',
    operator_id: '2',
    nama_operator: 'Dr. Ir. Suwardi, M.Sc.',
    approver_id: '3',
    nama_approver: 'Prof. Dr. Hermanto',
    catatan_approval: 'Lolos verifikasi administrasi dan kelayakan penyaluran.',
    approvedAt: '2026-05-19T10:15:00Z',
    createdAt: '2026-05-18T11:00:00Z'
  },
  {
    id: 'd3',
    kode_benih: 'BNH-KD-ANJ',
    nama_benih: 'Kedelai Unggul Anjasmoro',
    varietas: 'Anjasmoro',
    klasifikasi: 'ES',
    penerima: 'Siti Rahmawati (Koperasi Produsen Agro Mandiri)',
    instansi: 'Koperasi Agro Mandiri Sejahtera',
    alamat: 'Jl. Raya Cipanas No. 45, Garut, Jawa Barat',
    tanggal_distribusi: '2026-05-20',
    jumlah: 500,
    jenis_distribusi: 'kerja sama',
    status: 'pending',
    surat_permintaan: 'REQ-KERJASAMA-GARUT-99.pdf',
    operator_id: '2',
    nama_operator: 'Dr. Ir. Suwardi, M.Sc.',
    createdAt: '2026-05-20T05:10:00Z'
  }
];

const defaultAuditLogs: AuditLog[] = [
  {
    id: 'al1',
    userId: '1',
    username: 'admin',
    role: 'Administrator',
    aktivitas: 'AUTH_LOGIN',
    detail: 'Pengguna melakukan login ke sistem informasi UPBS.',
    timestamp: '2026-05-20T05:30:10Z',
    ipAddress: '192.168.1.100',
    device: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0.0.0'
  },
  {
    id: 'al2',
    userId: '2',
    username: 'pengelola',
    role: 'Pengelola UPBS',
    aktivitas: 'CREATE_PRODUKSI',
    detail: 'Menambahkan riwayat produksi 4000 Kg Kedelai Unggul Anjasmoro Klasifikasi ES.',
    timestamp: '2026-05-10T09:15:00Z',
    ipAddress: '192.168.1.112',
    device: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/17.4'
  },
  {
    id: 'al3',
    userId: '3',
    username: 'pimpinan',
    role: 'Pimpinan',
    aktivitas: 'APPROVE_DISTRIBUSI',
    detail: 'Melakukan approval permohonan distribusi benih untuk UPT Wilayah I Purwakarta.',
    timestamp: '2026-05-19T10:15:00Z',
    ipAddress: '192.168.1.5',
    device: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4_1 like Mac OS X) WebKit/605.1.15'
  }
];

const defaultDokumen: DokumenEvidence[] = [
  {
    id: 'doc1',
    nama_dokumen: 'Dokumen SRS Sistem Informasi UPBS Pemerintah',
    kategori: 'SRS',
    file_name: 'SRS_UPBS_BRMP_PERTANIAN_V1.0.pdf',
    file_size: '2.4 MB',
    uploader_id: '1',
    uploader_name: 'Aditya Hermawan, S.Kom.',
    deskripsi: 'Requirement spec detail berdasarkan model ISO/IEC/IEEE 12207:2017 untuk SPBE.',
    createdAt: '2026-05-01T08:00:00Z'
  },
  {
    id: 'doc2',
    nama_dokumen: 'SOP Produksi dan Sifat Benih Sumber UPBS',
    kategori: 'SOP',
    file_name: 'SOP_PROSES_BENIH_SUMBER.docx',
    file_size: '1.2 MB',
    uploader_id: '2',
    uploader_name: 'Dr. Ir. Suwardi, M.Sc.',
    deskripsi: 'Standar Operasional Prosedur penangkaran, pengujian lab, dan sertifikasi benih.',
    createdAt: '2026-05-02T10:15:00Z'
  },
  {
    id: 'doc3',
    nama_dokumen: 'Laporan Hasil Pengujian Keaslian Varietas',
    kategori: 'Testing',
    file_name: 'LAB_TEST_REPORT_INPARI32_2026.pdf',
    file_size: '980 KB',
    uploader_id: '2',
    uploader_name: 'Dr. Ir. Suwardi, M.Sc.',
    deskripsi: 'Sertifikasi uji kemurnian laboratorium untuk Inpari 32 (Breeder Seed - BS).',
    createdAt: '2026-05-11T14:00:00Z'
  }
];

const defaultNotifications: Notification[] = [
  {
    id: 'nt1',
    type: 'warning',
    title: 'Stok Hampir Habis',
    message: 'Benih Jagung Hibrida JH-37 tersisa 15 Kg (Di bawah ambang batas 50 Kg).',
    isRead: false,
    createdAt: '2026-05-20T02:00:00Z'
  },
  {
    id: 'nt2',
    type: 'error',
    title: 'Stok Habis Total',
    message: 'Benih Cabai Keriting Kencana (Klasifikasi NS) habis total.',
    isRead: false,
    createdAt: '2026-05-18T05:22:00Z'
  },
  {
    id: 'nt3',
    type: 'info',
    title: 'Permintaan Distribusi Baru',
    message: 'Permintaan distribusi baru dari Koperasi Koperasi Agro Mandiri Sejahtera sedang menunggu approval.',
    isRead: false,
    createdAt: '2026-05-20T05:10:00Z'
  }
];

// Simple state database backup/passwords store
const PASSWORDS_FILE = path.join(DATA_DIR, 'passwords.json');
if (!fs.existsSync(PASSWORDS_FILE)) {
  writeJSON(PASSWORDS_FILE, DEFAULT_PASSWORDS);
} else {
  // Always migration: ensure 'admin' defaults to hash of 'admin' if it has the legacy 'admin123'
  const currentPWs = readJSON<Record<string, string>>(PASSWORDS_FILE, DEFAULT_PASSWORDS);
  const oldHashedAdmin = hashPassword('admin123');
  if (currentPWs['admin'] === oldHashedAdmin || !currentPWs['admin']) {
    currentPWs['admin'] = hashPassword('admin');
    writeJSON(PASSWORDS_FILE, currentPWs);
  }
}

const getStoredPasswords = () => readJSON<Record<string, string>>(PASSWORDS_FILE, DEFAULT_PASSWORDS);
const saveStoredPasswords = (pwMap: Record<string, string>) => writeJSON(PASSWORDS_FILE, pwMap);

export const db = {
  getUsers: () => readJSON<User[]>(FILES.users, defaultUsers),
  saveUsers: (data: User[]) => writeJSON<User[]>(FILES.users, data),

  getRoles: () => readJSON<Role[]>(FILES.roles, defaultRoles),
  saveRoles: (data: Role[]) => writeJSON<Role[]>(FILES.roles, data),

  getBenih: () => readJSON<Benih[]>(FILES.benih, defaultBenih),
  saveBenih: (data: Benih[]) => writeJSON<Benih[]>(FILES.benih, data),

  getKategori: () => readJSON<KategoriBenih[]>(FILES.kategori, defaultKategori),
  saveKategori: (data: KategoriBenih[]) => writeJSON<KategoriBenih[]>(FILES.kategori, data),

  getProduksi: () => readJSON<Produksi[]>(FILES.produksi, defaultProduksi),
  saveProduksi: (data: Produksi[]) => writeJSON<Produksi[]>(FILES.produksi, data),

  getDistribusi: () => readJSON<Distribusi[]>(FILES.distribusi, defaultDistribusi),
  saveDistribusi: (data: Distribusi[]) => writeJSON<Distribusi[]>(FILES.distribusi, data),

  getAuditLogs: () => readJSON<AuditLog[]>(FILES.audit_logs, defaultAuditLogs),
  saveAuditLogs: (data: AuditLog[]) => writeJSON<AuditLog[]>(FILES.audit_logs, data),

  getDokumen: () => readJSON<DokumenEvidence[]>(FILES.dokumen, defaultDokumen),
  saveDokumen: (data: DokumenEvidence[]) => writeJSON<DokumenEvidence[]>(FILES.dokumen, data),

  getNotifications: () => readJSON<Notification[]>(FILES.notifications, defaultNotifications),
  saveNotifications: (data: Notification[]) => writeJSON<Notification[]>(FILES.notifications, data),

  // Auth Operations
  validateUser: (username: string, passwordPlain: string): User | null => {
    const users = db.getUsers();
    const pwMap = getStoredPasswords();
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.status === 'aktif');
    if (!user) return null;
    
    const hashed = hashPassword(passwordPlain);
    if (pwMap[user.username.toLowerCase()] === hashed) {
      return user;
    }
    return null;
  },

  updatePassword: (username: string, passwordPlain: string): boolean => {
    const pwMap = getStoredPasswords();
    pwMap[username.toLowerCase()] = hashPassword(passwordPlain);
    saveStoredPasswords(pwMap);
    return true;
  },

  // Helper helper to write transactions & audit logs in a solid transaction
  logAction: (userId: string, username: string, role: RoleType, aktivitas: string, detail: string, oldData?: any, newData?: any, req?: any) => {
    const logs = db.getAuditLogs();
    const ip = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1') : '127.0.0.1';
    const ua = req ? (req.headers['user-agent'] || 'Server Agent') : 'Server Agent';
    
    const newLog: AuditLog = {
      id: 'al-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      userId,
      username,
      role,
      aktivitas,
      detail,
      oldData: oldData ? JSON.stringify(oldData) : undefined,
      newData: newData ? JSON.stringify(newData) : undefined,
      timestamp: new Date().toISOString(),
      ipAddress: Array.isArray(ip) ? ip[0] : ip,
      device: ua
    };
    
    logs.unshift(newLog); // Put newest logs first
    db.saveAuditLogs(logs);
    return newLog;
  }
};
