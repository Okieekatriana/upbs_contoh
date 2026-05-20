/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import { User, RoleType, Benih } from './src/types';

// Extend Express Request interface to store standard Auth details safely
interface AuthenticatedRequest extends Request {
  user?: User;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser limit increased for file evidence upload base64
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  // --- REST API FOR SESSIONS & AUTHENTICATION (4.1) ---

  // Simple Request contextual user resolver
  const resolveUser = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const userId = authHeader.substring(7);
      const users = db.getUsers();
      const currentUser = users.find(u => u.id === userId && u.status === 'aktif');
      if (currentUser) {
        req.user = currentUser;
      }
    }
    next();
  };

  app.use(resolveUser);

  // Authentication Guard Middleware
  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Rincian otorisasi tidak valid' });
    }
    next();
  };

  // RBAC Role Guard Middleware
  const requireRole = (allowedRoles: RoleType[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.user) {
        return res.status(401).json({ status: 'error', message: 'Akses ditolak. Silakan login terlebih dahulu.' });
      }
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ status: 'error', message: 'Hak akses tidak mencukupi untuk modul ini.' });
      }
      next();
    };
  };

  // POST /login (7.0 & 4.1)
  app.post('/api/login', (req: Request, res: Response) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ status: 'error', message: 'Username dan Password wajib diisi.' });
    }

    const matchedUser = db.validateUser(username, password);
    if (!matchedUser) {
      return res.status(401).json({ status: 'error', message: 'Kombinasi sandi atau nama pengguna salah.' });
    }

    // Log Action
    db.logAction(
      matchedUser.id, 
      matchedUser.username, 
      matchedUser.role, 
      'AUTH_LOGIN', 
      `User ${matchedUser.nama} berhasil masuk ke sistem informasi UPBS.`,
      undefined,
      undefined,
      req
    );

    res.json({
      status: 'success',
      message: 'Berhasil login',
      user: matchedUser
    });
  });

  // POST /logout (7.0 & 4.1)
  app.post('/api/logout', (req: AuthenticatedRequest, res: Response) => {
    if (req.user) {
      db.logAction(
        req.user.id, 
        req.user.username, 
        req.user.role, 
        'AUTH_LOGOUT', 
        `User ${req.user.nama} keluar dari sistem.`,
        undefined,
        undefined,
        req
      );
    }
    res.json({ status: 'success', message: 'Berhasil logout' });
  });

  // GET /api/me (Resolves session details)
  app.get('/api/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ status: 'success', user: req.user });
  });

  // POST /api/change-password
  app.post('/api/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ status: 'error', message: 'Sandi saat ini dan sandi baru wajib diisi.' });
    }
    
    const user = req.user!;
    const validated = db.validateUser(user.username, currentPassword);
    if (!validated) {
      return res.status(400).json({ status: 'error', message: 'Sandi saat ini salah.' });
    }

    db.updatePassword(user.username, newPassword);
    db.logAction(
      user.id,
      user.username,
      user.role,
      'UPDATE_PASSWORD',
      `User ${user.nama} memperbarui kata sandi login.`,
      undefined,
      undefined,
      req
    );
    res.json({ status: 'success', message: 'Kata sandi berhasil diperbarui.' });
  });


  // --- REST API FOR USER MANAGEMENT (4.2 & 7.0) ---

  // GET /users
  app.get('/api/users', requireAuth, requireRole(['Administrator', 'Pimpinan']), (req: Request, res: Response) => {
    const search = (req.query.search as string || '').toLowerCase();
    const roleId = req.query.roleId as string;
    const status = req.query.status as string;

    let users = db.getUsers();

    if (search) {
      users = users.filter(u => 
        u.nama.toLowerCase().includes(search) || 
        u.username.toLowerCase().includes(search) || 
        u.email.toLowerCase().includes(search)
      );
    }

    if (roleId) {
      users = users.filter(u => u.roleId === roleId);
    }

    if (status) {
      users = users.filter(u => u.status === status);
    }

    res.json({ status: 'success', users });
  });

  // GET /roles
  app.get('/api/roles', requireAuth, (req: Request, res: Response) => {
    res.json({ status: 'success', roles: db.getRoles() });
  });

  // POST /users
  app.post('/api/users', requireAuth, requireRole(['Administrator']), (req: AuthenticatedRequest, res: Response) => {
    const { nama, username, email, roleId, status, password } = req.body;
    if (!nama || !username || !email || !roleId || !status || !password) {
      return res.status(400).json({ status: 'error', message: 'Seluruh kolom mandatory wajib dilengkapi.' });
    }

    const users = db.getUsers();
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).json({ status: 'error', message: `Username '${username}' sudah terpakai.` });
    }

    const roles = db.getRoles();
    const roleObj = roles.find(r => r.id === roleId);
    if (!roleObj) {
      return res.status(400).json({ status: 'error', message: 'Role tidak terdaftar.' });
    }

    const newUser: User = {
      id: 'u-' + Date.now(),
      nama,
      username: username.toLowerCase().trim(),
      email,
      roleId,
      role: roleObj.nama,
      status,
      foto_profil: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150`,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    db.saveUsers(users);

    // Persist default plain password securely
    db.updatePassword(newUser.username, password);

    // Audit Log
    db.logAction(
      req.user!.id,
      req.user!.username,
      req.user!.role,
      'CREATE_USER',
      `Membuat pengguna baru: ${newUser.nama} (${newUser.role})`,
      undefined,
      newUser,
      req
    );

    res.json({ status: 'success', message: 'Pengguna baru berhasil ditambahkan.', user: newUser });
  });

  // PUT /users/{id}
  app.put('/api/users/:id', requireAuth, requireRole(['Administrator']), (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { nama, email, roleId, status, password } = req.body;

    const users = db.getUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Pengguna tidak ditemukan.' });
    }

    const oldUser = { ...users[idx] };
    const roles = db.getRoles();
    const roleObj = roles.find(r => r.id === roleId);

    users[idx].nama = nama || users[idx].nama;
    users[idx].email = email || users[idx].email;
    users[idx].status = status || users[idx].status;
    if (roleObj) {
      users[idx].roleId = roleId;
      users[idx].role = roleObj.nama;
    }

    db.saveUsers(users);

    if (password && password.trim() !== '') {
      db.updatePassword(users[idx].username, password);
    }

    // Audit Log
    db.logAction(
      req.user!.id,
      req.user!.username,
      req.user!.role,
      'UPDATE_USER',
      `Memperbarui profil pengguna: ${users[idx].nama}`,
      oldUser,
      users[idx],
      req
    );

    res.json({ status: 'success', message: 'Profil pengguna berhasil diperbarui.', user: users[idx] });
  });

  // DELETE /users/{id}
  app.delete('/api/users/:id', requireAuth, requireRole(['Administrator']), (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    if (req.user!.id === id) {
      return res.status(400).json({ status: 'error', message: 'Anda tidak dapat menghapus akun Anda sendiri.' });
    }

    const users = db.getUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Pengguna tidak ditemukan.' });
    }

    const deletedUser = users[idx];
    users.splice(idx, 1);
    db.saveUsers(users);

    // Audit Log
    db.logAction(
      req.user!.id,
      req.user!.username,
      req.user!.role,
      'DELETE_USER',
      `Menghapus pengguna: ${deletedUser.nama} (${deletedUser.role})`,
      deletedUser,
      undefined,
      req
    );

    res.json({ status: 'success', message: 'Pengguna berhasil diturunkan atau dihapus.' });
  });


  // --- REST API FOR SEED/BENIH MASTER (4.3) ---

  // GET /api/benih
  app.get('/api/benih', requireAuth, (req: Request, res: Response) => {
    const search = (req.query.search as string || '').toLowerCase();
    const kategori = req.query.kategori as string;
    const klasifikasi = req.query.klasifikasi as string;

    let benihList = db.getBenih();

    if (search) {
      benihList = benihList.filter(b => 
        b.nama_benih.toLowerCase().includes(search) || 
        b.kode_benih.toLowerCase().includes(search) || 
        b.varietas.toLowerCase().includes(search)
      );
    }

    if (kategori) {
      benihList = benihList.filter(b => b.kategori === kategori);
    }

    if (klasifikasi) {
      benihList = benihList.filter(b => b.klasifikasi === klasifikasi);
    }

    res.json({ status: 'success', benih: benihList });
  });

  // GET /api/kategori
  app.get('/api/kategori', requireAuth, (req: Request, res: Response) => {
    res.json({ status: 'success', kategori: db.getKategori() });
  });

  // POST /api/benih
  app.post('/api/benih', requireAuth, requireRole(['Administrator', 'Pengelola UPBS']), (req: AuthenticatedRequest, res: Response) => {
    const { kode_benih, nama_benih, varietas, kategori, klasifikasi, stok, satuan } = req.body;
    if (!kode_benih || !nama_benih || !varietas || !kategori || !klasifikasi || stok === undefined || !satuan) {
      return res.status(400).json({ status: 'error', message: 'Seluruh data benih wajib diisi.' });
    }

    const list = db.getBenih();
    if (list.find(b => b.kode_benih.toLowerCase() === kode_benih.toLowerCase())) {
      return res.status(400).json({ status: 'error', message: `Kode Benih '${kode_benih}' sudah didaftarkan.` });
    }

    let status: 'tersedia' | 'hampir habis' | 'habis' = 'tersedia';
    const numStok = Number(stok);
    if (numStok === 0) status = 'habis';
    else if (numStok < 50) status = 'hampir habis';

    const newBenih: Benih = {
      id: 'b-' + Date.now(),
      kode_benih: kode_benih.toUpperCase().trim(),
      nama_benih,
      varietas,
      kategori,
      klasifikasi,
      stok: numStok,
      satuan,
      status,
      updatedAt: new Date().toISOString()
    };

    list.push(newBenih);
    db.saveBenih(list);

    db.logAction(
      req.user!.id,
      req.user!.username,
      req.user!.role,
      'CREATE_BENIH',
      `Mendaftarkan master benih baru: ${newBenih.nama_benih} [${newBenih.kode_benih}]`,
      undefined,
      newBenih,
      req
    );

    res.json({ status: 'success', message: 'Data master benih berhasil diregistrasi.', benih: newBenih });
  });

  // PUT /api/benih/:id
  app.put('/api/benih/:id', requireAuth, requireRole(['Administrator', 'Pengelola UPBS']), (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { nama_benih, varietas, kategori, klasifikasi, stok, satuan } = req.body;

    const list = db.getBenih();
    const idx = list.findIndex(b => b.id === id);
    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Data benih tidak ditemukan.' });
    }

    const oldBenih = { ...list[idx] };
    const numStok = stok !== undefined ? Number(stok) : list[idx].stok;

    let status: 'tersedia' | 'hampir habis' | 'habis' = 'tersedia';
    if (numStok === 0) status = 'habis';
    else if (numStok < 50) status = 'hampir habis';

    list[idx].nama_benih = nama_benih || list[idx].nama_benih;
    list[idx].varietas = varietas || list[idx].varietas;
    list[idx].kategori = kategori || list[idx].kategori;
    list[idx].klasifikasi = klasifikasi || list[idx].klasifikasi;
    list[idx].stok = numStok;
    list[idx].satuan = satuan || list[idx].satuan;
    list[idx].status = status;
    list[idx].updatedAt = new Date().toISOString();

    db.saveBenih(list);

    db.logAction(
      req.user!.id,
      req.user!.username,
      req.user!.role,
      'UPDATE_BENIH',
      `Memperbarui profil master benih: ${list[idx].nama_benih}`,
      oldBenih,
      list[idx],
      req
    );

    res.json({ status: 'success', message: 'Spesifikasi benih berhasil diperbarui.', benih: list[idx] });
  });

  // DELETE /api/benih/:id
  app.delete('/api/benih/:id', requireAuth, requireRole(['Administrator']), (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const list = db.getBenih();
    const idx = list.findIndex(b => b.id === id);
    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Data benih tidak ditemukan.' });
    }

    const deletedBenih = list[idx];
    list.splice(idx, 1);
    db.saveBenih(list);

    db.logAction(
      req.user!.id,
      req.user!.username,
      req.user!.role,
      'DELETE_BENIH',
      `Menghapus data katalog benih: ${deletedBenih.nama_benih} [${deletedBenih.kode_benih}]`,
      deletedBenih,
      undefined,
      req
    );

    res.json({ status: 'success', message: 'Master benih berhasil dihapus dari katalog.' });
  });


  // --- REST API FOR PRODUCTION / PRODUKSI (4.4 & 7.0) ---

  // GET /api/produksi
  app.get('/api/produksi', requireAuth, (req: Request, res: Response) => {
    res.json({ status: 'success', produksi: db.getProduksi() });
  });

  // POST /api/produksi
  app.post('/api/produksi', requireAuth, requireRole(['Administrator', 'Pengelola UPBS']), (req: AuthenticatedRequest, res: Response) => {
    const { kode_benih, tanggal_produksi, jumlah, sumber_benih, lokasi, dokumentasi } = req.body;
    if (!kode_benih || !tanggal_produksi || !jumlah || !sumber_benih || !lokasi) {
      return res.status(400).json({ status: 'error', message: 'Rincian transaksi produksi harus lengkap.' });
    }

    const matchedBenihList = db.getBenih();
    const targetBenihIdx = matchedBenihList.findIndex(b => b.kode_benih === kode_benih);
    if (targetBenihIdx === -1) {
      return res.status(404).json({ status: 'error', message: `Kode Master Benih '${kode_benih}' tidak aktif.` });
    }

    const user = req.user!;
    const prodQty = Number(jumlah);

    const newPrd = {
      id: 'p-' + Date.now(),
      kode_benih,
      nama_benih: matchedBenihList[targetBenihIdx].nama_benih,
      varietas: matchedBenihList[targetBenihIdx].varietas,
      klasifikasi: matchedBenihList[targetBenihIdx].klasifikasi,
      tanggal_produksi,
      jumlah: prodQty,
      sumber_benih,
      lokasi,
      dokumentasi: dokumentasi || 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400',
      operator_id: user.id,
      nama_operator: user.nama,
      createdAt: new Date().toISOString()
    };

    // Save Produksi record
    const prodList = db.getProduksi();
    prodList.unshift(newPrd); // newest first
    db.saveProduksi(prodList);

    // AUTOMATIC STOCK TRANSACTIONS (Produksi menambah stok!)
    const oldBenihState = { ...matchedBenihList[targetBenihIdx] };
    matchedBenihList[targetBenihIdx].stok += prodQty;
    
    // Status adjustment
    if (matchedBenihList[targetBenihIdx].stok > 50) {
      matchedBenihList[targetBenihIdx].status = 'tersedia';
    } else if (matchedBenihList[targetBenihIdx].stok > 0) {
      matchedBenihList[targetBenihIdx].status = 'hampir habis';
    }
    matchedBenihList[targetBenihIdx].updatedAt = new Date().toISOString();
    db.saveBenih(matchedBenihList);

    // Send Alert Notification if threshold resolved
    const notes = db.getNotifications();
    notes.unshift({
      id: 'nt-' + Date.now(),
      type: 'success',
      title: 'Stok Benih Bertambah',
      message: `Penerimaan produksi baru sebanyak +${prodQty} ${matchedBenihList[targetBenihIdx].satuan} untuk benih ${newPrd.nama_benih}. Stok saat ini: ${matchedBenihList[targetBenihIdx].stok} ${matchedBenihList[targetBenihIdx].satuan}.`,
      isRead: false,
      createdAt: new Date().toISOString()
    });
    db.saveNotifications(notes);

    // Audit logs for stock changes
    db.logAction(
      user.id,
      user.username,
      user.role,
      'CREATE_PRODUKSI',
      `Menambahkan hasil panen produksi benih +${prodQty} ${matchedBenihList[targetBenihIdx].satuan} ke ${newPrd.nama_benih}. Lokasi: ${lokasi}`,
      oldBenihState,
      matchedBenihList[targetBenihIdx],
      req
    );

    res.json({ 
      status: 'success', 
      message: 'Transaksi panen produksi didokumentasikan dan stok otomatis ditambahkan.', 
      produksi: newPrd,
      benihUpdated: matchedBenihList[targetBenihIdx]
    });
  });


  // --- REST API FOR DISTRIBUTION / DISTRIBUSI (4.5 & 7.0) ---

  // GET /api/distribusi
  app.get('/api/distribusi', requireAuth, (req: Request, res: Response) => {
    res.json({ status: 'success', distribusi: db.getDistribusi() });
  });

  // POST /api/distribusi (Submit a new distribution request)
  app.post('/api/distribusi', requireAuth, requireRole(['Administrator', 'Pengelola UPBS']), (req: AuthenticatedRequest, res: Response) => {
    const { kode_benih, penerima, instansi, alamat, tanggal_distribusi, jumlah, jenis_distribusi, surat_permintaan } = req.body;
    if (!kode_benih || !penerima || !instansi || !alamat || !tanggal_distribusi || !jumlah || !jenis_distribusi) {
      return res.status(400).json({ status: 'error', message: 'Rincian permohonan pengiriman benih tidak lengkap.' });
    }

    const seeds = db.getBenih();
    const seed = seeds.find(b => b.kode_benih === kode_benih);
    if (!seed) {
      return res.status(404).json({ status: 'error', message: 'Varietas benih yang dipilih salah.' });
    }

    const reqQty = Number(jumlah);
    // Note: in high-audit safety we check stock in request submission or block if requested is bigger than current stock
    if (reqQty > seed.stok) {
      return res.status(400).json({ status: 'error', message: `Permintaan (${reqQty} ${seed.satuan}) melebih stok gudang yang tersedia (${seed.stok} ${seed.satuan}).` });
    }

    const user = req.user!;
    const newDist = {
      id: 'd-' + Date.now(),
      kode_benih,
      nama_benih: seed.nama_benih,
      varietas: seed.varietas,
      klasifikasi: seed.klasifikasi,
      penerima,
      instansi,
      alamat,
      tanggal_distribusi,
      jumlah: reqQty,
      jenis_distribusi,
      status: 'pending' as const,
      surat_permintaan: surat_permintaan || 'SURAT_PERMINTAAN_RESMI.pdf',
      operator_id: user.id,
      nama_operator: user.nama,
      createdAt: new Date().toISOString()
    };

    const distributions = db.getDistribusi();
    distributions.unshift(newDist);
    db.saveDistribusi(distributions);

    // Notification for Pimpinan/Approvers
    const alertList = db.getNotifications();
    alertList.unshift({
      id: 'nt-' + Date.now(),
      type: 'info',
      title: 'Permohonan Otorisasi Distribusi',
      message: `Pengajuan penyaluran ${reqQty} ${seed.satuan} ${seed.nama_benih} ke ${instansi} menunggu persetujuan Pimpinan.`,
      isRead: false,
      createdAt: new Date().toISOString()
    });
    db.saveNotifications(alertList);

    db.logAction(
      user.id,
      user.username,
      user.role,
      'CREATE_DISTRIBUSI_REQ',
      `Membuat usulan permohonan penyaluran benih sebanyak ${reqQty} ${seed.satuan} ke ${instansi}.`,
      undefined,
      newDist,
      req
    );

    res.json({ status: 'success', message: 'Permohonan berhasil diajukan dan sedang menunggu verifikasi Pimpinan.', distribusi: newDist });
  });

  // POST /api/distribusi/:id/approve (Pimpinan Approves distribution & stock automatically decrements)
  app.post('/api/distribusi/:id/approve', requireAuth, requireRole(['Administrator', 'Pimpinan']), (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { catatan_approval } = req.body;

    const distributions = db.getDistribusi();
    const idx = distributions.findIndex(d => d.id === id);
    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Permohonan distribusi tidak terdaftar.' });
    }

    if (distributions[idx].status !== 'pending') {
      return res.status(400).json({ status: 'error', message: `Permohonan sudah berstatus '${distributions[idx].status}'` });
    }

    const seeds = db.getBenih();
    const sIdx = seeds.findIndex(b => b.kode_benih === distributions[idx].kode_benih);
    if (sIdx === -1) {
      return res.status(404).json({ status: 'error', message: 'Katalog benih yang ditargetkan tidak terdaftar.' });
    }

    const availableStok = seeds[sIdx].stok;
    const reqQty = distributions[idx].jumlah;

    if (reqQty > availableStok) {
      return res.status(400).json({ 
        status: 'error', 
        message: `Penyetujuan dibatalkan. Stok benih saat ini (${availableStok} ${seeds[sIdx].satuan}) tidak mencukupi permintaan (${reqQty} ${seeds[sIdx].satuan}).` 
      });
    }

    // Otorisasi dan update status
    const oldDistState = { ...distributions[idx] };
    const user = req.user!;
    
    distributions[idx].status = 'disetujui';
    distributions[idx].catatan_approval = catatan_approval || 'Disetujui untuk disalurkan.';
    distributions[idx].approver_id = user.id;
    distributions[idx].nama_approver = user.nama;
    distributions[idx].approvedAt = new Date().toISOString();
    
    db.saveDistribusi(distributions);

    // AUTOMATIC STOCK TRANSACTIONS (Penyaluran mengurangi stok!)
    const oldBenihState = { ...seeds[sIdx] };
    seeds[sIdx].stok -= reqQty;

    // Status safety threshold monitoring (notifikasi stok habis/limit)
    let triggeredAlert = false;
    let alertMsg = '';
    
    if (seeds[sIdx].stok === 0) {
      seeds[sIdx].status = 'habis';
      triggeredAlert = true;
      alertMsg = `Stok benih ${seeds[sIdx].nama_benih} telah habis total setelah penyaluran.`;
    } else if (seeds[sIdx].stok < 50) {
      seeds[sIdx].status = 'hampir habis';
      triggeredAlert = true;
      alertMsg = `Stok benih ${seeds[sIdx].nama_benih} hampir habis (sisa: ${seeds[sIdx].stok} ${seeds[sIdx].satuan}).`;
    } else {
      seeds[sIdx].status = 'tersedia';
    }
    seeds[sIdx].updatedAt = new Date().toISOString();
    db.saveBenih(seeds);

    // Push threshold notifications if triggered
    const alertList = db.getNotifications();
    alertList.unshift({
      id: 'nt-' + Date.now(),
      type: seeds[sIdx].stok === 0 ? 'error' : ('warning' as any),
      title: seeds[sIdx].stok === 0 ? 'Stok Habis' : 'Peringatan Stok Rendah',
      message: alertMsg || `Sisa stok ${seeds[sIdx].nama_benih} terpantau rendah.`,
      isRead: false,
      createdAt: new Date().toISOString()
    });
    db.saveNotifications(alertList);

    db.logAction(
      user.id,
      user.username,
      user.role,
      'APPROVE_DISTRIBUSI',
      `Otorisasi persetujuan pengapalan benih ${reqQty} ${seeds[sIdx].satuan} ke ${distributions[idx].instansi}. Sisa Stok: ${seeds[sIdx].stok} ${seeds[sIdx].satuan}.`,
      oldDistState,
      distributions[idx],
      req
    );

    res.json({ 
      status: 'success', 
      message: 'Otorisasi berhasil. Stok benih otomatis dikurangi dan dicatat.', 
      distribusi: distributions[idx],
      benihUpdated: seeds[sIdx]
    });
  });

  // POST /api/distribusi/:id/reject
  app.post('/api/distribusi/:id/reject', requireAuth, requireRole(['Administrator', 'Pimpinan']), (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { catatan_approval } = req.body;

    const distributions = db.getDistribusi();
    const idx = distributions.findIndex(d => d.id === id);
    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Permohonan distribusi tidak terdaftar.' });
    }

    if (distributions[idx].status !== 'pending') {
      return res.status(400).json({ status: 'error', message: 'Status permohonan sudah dikunci.' });
    }

    const oldDistState = { ...distributions[idx] };
    const user = req.user!;

    distributions[idx].status = 'ditolak';
    distributions[idx].catatan_approval = catatan_approval || 'Permohonan ditolak oleh pimpinan karena dokumen kurang lengkap.';
    distributions[idx].approver_id = user.id;
    distributions[idx].nama_approver = user.nama;
    distributions[idx].approvedAt = new Date().toISOString();

    db.saveDistribusi(distributions);

    db.logAction(
      user.id,
      user.username,
      user.role,
      'REJECT_DISTRIBUSI',
      `Menolak pengajuan distribusi benih ke ${distributions[idx].instansi} dengan alasan: ${distributions[idx].catatan_approval}`,
      oldDistState,
      distributions[idx],
      req
    );

    res.json({ status: 'success', message: 'Permohonan berhasil ditolak.', distribusi: distributions[idx] });
  });


  // --- REST API FOR TRACEABILITY (4.6 & 7.0) ---

  // GET /api/traceability
  app.get('/api/traceability', requireAuth, (req: Request, res: Response) => {
    const search = req.query.search as string || ''; // seed code or variety name
    
    const matchedBenih = db.getBenih();
    const prodHistory = db.getProduksi();
    const distHistory = db.getDistribusi();

    // Map each seed to see where it was produced, how stock evolved, and where it went.
    const tree = matchedBenih.map(b => {
      const matchProd = prodHistory.filter(p => p.kode_benih === b.kode_benih);
      const matchDist = distHistory.filter(d => d.kode_benih === b.kode_benih && d.status === 'disetujui');

      return {
        benih: b,
        riwayat_produksi: matchProd,
        riwayat_distribusi: matchDist
      };
    });

    if (search) {
      const query = search.toLowerCase();
      const filtered = tree.filter(t => 
        t.benih.kode_benih.toLowerCase().includes(query) || 
        t.benih.nama_benih.toLowerCase().includes(query) || 
        t.benih.varietas.toLowerCase().includes(query)
      );
      return res.json({ status: 'success', lineage: filtered });
    }

    res.json({ status: 'success', lineage: tree });
  });


  // --- REST API FOR AUDIT LOGS (4.9) ---

  // GET /api/audit-logs
  app.get('/api/audit-logs', requireAuth, requireRole(['Administrator', 'Pimpinan']), (req: Request, res: Response) => {
    res.json({ status: 'success', logs: db.getAuditLogs() });
  });


  // --- REST API FOR EVIDENCE SPBE & DOCUMENTS (4.10) ---

  // GET /api/documents
  app.get('/api/documents', requireAuth, (req: Request, res: Response) => {
    res.json({ status: 'success', documents: db.getDokumen() });
  });

  // POST /api/documents (Upload SPBE paper/certification)
  app.post('/api/documents', requireAuth, requireRole(['Administrator', 'Pengelola UPBS']), (req: AuthenticatedRequest, res: Response) => {
    const { nama_dokumen, kategori, deskripsi, file_name, file_size } = req.body;
    if (!nama_dokumen || !kategori || !file_name) {
      return res.status(400).json({ status: 'error', message: 'Informasi metadata dokumen tidak lengkap.' });
    }

    const user = req.user!;
    const newDoc = {
      id: 'doc-' + Date.now(),
      nama_dokumen,
      kategori,
      file_name,
      file_size: file_size || '150 KB',
      uploader_id: user.id,
      uploader_name: user.nama,
      deskripsi: deskripsi || 'Dokumen arsitektur SPBE pertanian.',
      createdAt: new Date().toISOString()
    };

    const docList = db.getDokumen();
    docList.unshift(newDoc);
    db.saveDokumen(docList);

    db.logAction(
      user.id,
      user.username,
      user.role,
      'CREATE_DOCUMENT',
      `Mengunggah dokumen evidence SPBE: [${kategori}] ${nama_dokumen}`,
      undefined,
      newDoc,
      req
    );

    res.json({ status: 'success', message: 'Dokumen evidence SPBE berhasil diunggah.', document: newDoc });
  });


  // --- REST API FOR STATS / DASHBOARD (4.7 & 7.0) ---

  // GET /api/dashboard/statistik
  app.get('/api/dashboard/statistik', requireAuth, (req: Request, res: Response) => {
    const seeds = db.getBenih();
    const production = db.getProduksi();
    const distribution = db.getDistribusi().filter(d => d.status === 'disetujui');
    const logs = db.getAuditLogs().slice(0, 10); // recent 10 logs
    const notifications = db.getNotifications().filter(n => !n.isRead);

    // Totals
    const totalStok = seeds.reduce((acc, curr) => acc + curr.stok, 0);
    const totalProduksi = production.reduce((acc, curr) => acc + curr.jumlah, 0);
    const totalDistribusi = distribution.reduce((acc, curr) => acc + curr.jumlah, 0);
    const almostOutOfStockCount = seeds.filter(b => b.status === 'hampir habis' || b.status === 'habis').length;

    // Production charts aggregates by categories
    const categoryChart: Record<string, { kategori: string; stok: number; produksi: number; distribusi: number }> = {};
    
    seeds.forEach(s => {
      if (!categoryChart[s.kategori]) {
        categoryChart[s.kategori] = { kategori: s.kategori, stok: 0, produksi: 0, distribusi: 0 };
      }
      categoryChart[s.kategori].stok += s.stok;
    });

    production.forEach(p => {
      const matchSeed = seeds.find(s => s.kode_benih === p.kode_benih);
      const cat = matchSeed ? matchSeed.kategori : 'Lainnya';
      if (!categoryChart[cat]) {
        categoryChart[cat] = { kategori: cat, stok: 0, produksi: 0, distribusi: 0 };
      }
      categoryChart[cat].produksi += p.jumlah;
    });

    distribution.forEach(d => {
      const matchSeed = seeds.find(s => s.kode_benih === d.kode_benih);
      const cat = matchSeed ? matchSeed.kategori : 'Lainnya';
      if (!categoryChart[cat]) {
        categoryChart[cat] = { kategori: cat, stok: 0, produksi: 0, distribusi: 0 };
      }
      categoryChart[cat].distribusi += d.jumlah;
    });

    // Statistical list of distribution types
    const regularDist = distribution.filter(d => d.jenis_distribusi === 'regular').reduce((a, c) => a + c.jumlah, 0);
    const diseminasiDist = distribution.filter(d => d.jenis_distribusi === 'diseminasi').reduce((a, c) => a + c.jumlah, 0);
    const kerjasamaDist = distribution.filter(d => d.jenis_distribusi === 'kerja sama').reduce((a, c) => a + c.jumlah, 0);

    res.json({
      status: 'success',
      data: {
        totalStok,
        totalProduksi,
        totalDistribusi,
        almostOutOfStockCount,
        categoryChart: Object.values(categoryChart),
        distributionTypes: {
          regular: regularDist,
          diseminasi: diseminasiDist,
          kerjasama: kerjasamaDist
        },
        recentLogs: logs,
        notificationsCount: notifications.length
      }
    });
  });


  // --- REST API FOR NOTIFICATIONS ---

  // GET /api/notifications
  app.get('/api/notifications', requireAuth, (req: Request, res: Response) => {
    res.json({ status: 'success', notifications: db.getNotifications() });
  });

  // POST /api/notifications/read-all
  app.post('/api/notifications/read-all', requireAuth, (req: Request, res: Response) => {
    const list = db.getNotifications();
    list.forEach(n => { n.isRead = true; });
    db.saveNotifications(list);
    res.json({ status: 'success', message: 'Semua notifikasi ditandai telah dibaca.' });
  });


  // --- INTEGRATING VITE MIDDLEWARE FOR DEVELOPMENT (OR SERVER AS SPA STATIC FILES IN PRODUCTION) ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Sistem Informasi UPBS running on http://localhost:${PORT}`);
  });
}

startServer();
