const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { exec } = require('child_process');

dotenv.config();

/* ==========================================
   SECURITY HELPERS (Built-in Node crypto — $0, zero extra deps)
   ========================================== */
const JWT_SECRET = process.env.JWT_SECRET || (() => {
  const generated = crypto.randomBytes(48).toString('hex');
  console.warn('[SECURITY WARNING] JWT_SECRET is not set in .env. Using a temporary secret — set JWT_SECRET in .env / Railway env vars so logins persist across restarts.');
  return generated;
})();
const JWT_EXPIRES_IN_HOURS = Math.max(1, parseInt(process.env.JWT_EXPIRES_IN_HOURS || '12', 10) || 12);

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

function safeEqualText(a, b) {
  const ha = crypto.createHash('sha256').update(String(a || '')).digest();
  const hb = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !password) return false;
  const parts = String(storedHash).split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signToken(payload) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify({
    ...payload,
    iat: nowSec,
    exp: nowSec + JWT_EXPIRES_IN_HOURS * 3600
  }));
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  if (!safeEqualText(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(body));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) return null;
    if (!payload.username || !payload.role) return null;
    return payload;
  } catch {
    return null;
  }
}

// Simple login rate limiter (max 12 failed attempts per 15 min per username only — shared office PC friendly)
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 12;

function getLoginRateKey(username) {
  return String(username || '').toLowerCase().trim();
}

function isLoginRateLimited(key) {
  const rec = loginAttempts.get(key);
  if (!rec) return false;
  if (Date.now() - rec.firstAttemptAt > LOGIN_WINDOW_MS) {
    loginAttempts.delete(key);
    return false;
  }
  return rec.count >= LOGIN_MAX_FAILS;
}

function recordLoginFailure(key) {
  const now = Date.now();
  const rec = loginAttempts.get(key);
  if (!rec || now - rec.firstAttemptAt > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, firstAttemptAt: now });
  } else {
    rec.count += 1;
  }
}

function clearLoginFailures(key) {
  loginAttempts.delete(key);
}

function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
  req.user = {
    username: decoded.username,
    role: decoded.role,
    name: decoded.name || decoded.username
  };
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
}

function getWritableBackupFolder(preferredPath) {
  const candidates = [
    preferredPath,
    'C:\\AmsamBackups\\',
    path.join(os.homedir(), 'AmsamBackups'),
    path.join(os.tmpdir(), 'AmsamBackups')
  ].filter(Boolean);

  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const testFile = path.join(dir, `.perm_test_${Date.now()}`);
      fs.writeFileSync(testFile, 'test');
      fs.unlinkSync(testFile);
      return dir;
    } catch (e) {
      // try next candidate
    }
  }
  return os.tmpdir();
}

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

app.disable('x-powered-by');

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Restricted CORS allowlist (set ALLOWED_ORIGINS comma-separated in .env / Railway)
const defaultAllowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3001',
  'http://127.0.0.1:3001'
];
const envAllowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);
const allowedOrigins = new Set([...defaultAllowedOrigins, ...envAllowedOrigins]);
const allowElectronFileOrigin = process.env.ALLOW_ELECTRON_FILE_ORIGIN !== 'false';

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser / same-origin requests (no Origin header)
    if (!origin) return callback(null, true);
    // Allow packaged Electron file:// window origin ('null') unless explicitly disabled
    if (origin === 'null' && allowElectronFileOrigin) return callback(null, true);
    if (allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked for origin: ${origin}`), false);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Basic health check route (public)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Amsam Agency API is running' });
});

/* ==========================================
   AUTH VERIFY / LOGIN API (JWT + Rate Limit + scrypt)
   Checks both .env SECRET_USER_* accounts and hashed DB User accounts
   ========================================== */
app.post('/api/auth/verify', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ success: false, error: 'Username and password are required.' });
  }

  const cleanUser = String(username).trim();
  const rateKey = getLoginRateKey(cleanUser);
  if (isLoginRateLimited(rateKey)) {
    return res.status(429).json({
      success: false,
      error: 'Too many failed login attempts. Please try again in 15 minutes.'
    });
  }

  try {
    // 1. Check secret users from environment variables (.env / Railway)
    const secretUsers = [
      process.env.SECRET_USER_1,
      process.env.SECRET_USER_2,
      process.env.SECRET_USER_3
    ]
      .filter(Boolean)
      .map(entry => {
        const parts = entry.split(':');
        return { username: parts[0], role: parts[1], password: parts.slice(2).join(':') };
      });

    const matchedSecret = secretUsers.find(
      u => (u.username === cleanUser || u.username === `JV${cleanUser}` || (cleanUser.startsWith('JV') && u.username === cleanUser.substring(2)))
        && safeEqualText(u.password, password)
    );

    let verifiedUser = null;

    if (matchedSecret) {
      const displayUsername = matchedSecret.username.startsWith('JV')
        ? matchedSecret.username.substring(2)
        : matchedSecret.username;
      verifiedUser = {
        username: displayUsername,
        role: matchedSecret.role,
        name: displayUsername
      };
    } else {
      // 2. Check PostgreSQL User table with scrypt password hashing
      const candidateUsernames = Array.from(new Set([
        cleanUser,
        cleanUser.startsWith('JV') ? cleanUser.substring(2) : `JV${cleanUser}`
      ]));

      const dbUser = await prisma.user.findFirst({
        where: { username: { in: candidateUsernames } }
      });

      if (dbUser && dbUser.isActive && verifyPassword(password, dbUser.passwordHash)) {
        const displayUsername = dbUser.username.startsWith('JV')
          ? dbUser.username.substring(2)
          : dbUser.username;
        verifiedUser = {
          username: displayUsername,
          role: dbUser.role,
          name: dbUser.name || displayUsername
        };
      }
    }

    if (!verifiedUser) {
      recordLoginFailure(rateKey);
      return res.status(401).json({ success: false, error: 'Invalid username or password.' });
    }

    clearLoginFailures(rateKey);

    // Ensure user exists in User table for audit logging (never stores plaintext passwords)
    try {
      const existing = await prisma.user.findUnique({ where: { username: verifiedUser.username } });
      if (!existing) {
        await prisma.user.create({
          data: {
            username: verifiedUser.username,
            name: verifiedUser.name,
            role: verifiedUser.role,
            passwordHash: ''
          }
        });
      }
    } catch (syncErr) {
      console.error('Error ensuring audit user record:', syncErr.message);
    }

    const token = signToken(verifiedUser);
    return res.json({
      success: true,
      token,
      expiresInHours: JWT_EXPIRES_IN_HOURS,
      user: verifiedUser
    });
  } catch (err) {
    console.error('Auth error:', err);
    return res.status(500).json({ success: false, error: 'Authentication service error.' });
  }
});

// Protect EVERY remaining /api/* route with JWT verification (never trusts spoofable x-user-* headers)
app.use('/api', requireAuth);

/* ==========================================
   USER MANAGEMENT API (Owner & Admin Only, Hashed Passwords)
   ========================================== */
app.get('/api/users', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        isActive: true,
        passwordHash: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { username: 'asc' }
    });
    res.json(users.map(u => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      isActive: u.isActive,
      hasPassword: Boolean(u.passwordHash),
      createdAt: u.createdAt,
      updatedAt: u.updatedAt
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const { username, name, password, role } = req.body || {};
    const cleanUsername = String(username || '').trim();
    const cleanRole = String(role || 'Team').trim();

    if (!cleanUsername || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    if (!['Owner', 'Team'].includes(cleanRole)) {
      return res.status(400).json({ error: 'Only Owner or Team accounts can be created.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const storedUsername = cleanUsername.startsWith('JV') ? cleanUsername.substring(2) : cleanUsername;
    const existing = await prisma.user.findUnique({ where: { username: storedUsername } });
    if (existing && existing.passwordHash) {
      return res.status(409).json({ error: 'Username already exists.' });
    }

    const saved = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: String(name || storedUsername).trim(),
            role: cleanRole,
            passwordHash: hashPassword(password),
            isActive: true
          },
          select: { id: true, username: true, name: true, role: true, isActive: true }
        })
      : await prisma.user.create({
          data: {
            username: storedUsername,
            name: String(name || storedUsername).trim(),
            role: cleanRole,
            passwordHash: hashPassword(password),
            isActive: true
          },
          select: { id: true, username: true, name: true, role: true, isActive: true }
        });

    await logAction(req.user.username, 'CREATE_USER', `Created/updated user account ${saved.username} (${saved.role})`);
    res.status(201).json({ ...saved, hasPassword: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID.' });

    const { username, name, password, role, isActive } = req.body || {};
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return res.status(404).json({ error: 'User not found.' });
    if (target.role === 'Admin') return res.status(403).json({ error: 'Admin account cannot be modified here.' });

    const data = {};
    if (username !== undefined) {
      const cleanU = String(username).trim();
      data.username = cleanU.startsWith('JV') ? cleanU.substring(2) : cleanU;
    }
    if (name !== undefined) data.name = String(name).trim();
    if (role !== undefined) {
      if (!['Owner', 'Team'].includes(String(role).trim())) {
        return res.status(400).json({ error: 'Role must be Owner or Team.' });
      }
      data.role = String(role).trim();
    }
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (password !== undefined && String(password).length > 0) {
      if (String(password).length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      }
      data.passwordHash = hashPassword(password);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, username: true, name: true, role: true, isActive: true }
    });
    await logAction(req.user.username, 'UPDATE_USER', `Updated user account ${updated.username} (${updated.role})`);
    res.json({ ...updated, hasPassword: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:id', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid user ID.' });

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return res.status(404).json({ error: 'User not found.' });
    if (target.role === 'Admin') return res.status(403).json({ error: 'Admin account cannot be deleted.' });
    if (target.username === req.user.username) {
      return res.status(400).json({ error: 'You cannot delete your own logged-in account.' });
    }

    await prisma.user.update({
      where: { id },
      data: { isActive: false, passwordHash: '' }
    });
    await logAction(req.user.username, 'DEACTIVATE_USER', `Deactivated user account ${target.username}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// One-time authenticated migration helper for legacy localStorage staff accounts
app.post('/api/users/sync-legacy', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const { users } = req.body || {};
    if (!Array.isArray(users)) return res.status(400).json({ error: 'users array required' });

    let migrated = 0;
    for (const u of users) {
      const rawName = String(u.username || '').trim();
      const cleanName = rawName.startsWith('JV') ? rawName.substring(2) : rawName;
      const role = String(u.role || 'Team').trim();
      const pwd = String(u.password || '');
      if (!cleanName || !pwd || !['Owner', 'Team'].includes(role)) continue;

      const existing = await prisma.user.findUnique({ where: { username: cleanName } });
      if (!existing) {
        await prisma.user.create({
          data: {
            username: cleanName,
            name: cleanName,
            role,
            passwordHash: hashPassword(pwd),
            isActive: true
          }
        });
        migrated += 1;
      } else if (!existing.passwordHash) {
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            role,
            passwordHash: hashPassword(pwd),
            isActive: true
          }
        });
        migrated += 1;
      }
    }

    if (migrated > 0) {
      await logAction(req.user.username, 'SYNC_LEGACY_USERS', `Migrated ${migrated} legacy user account(s) to hashed DB storage`);
    }
    res.json({ success: true, migrated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   AUDIT LOG LOGIC & UTILITY
   ========================================== */
async function logAction(username, action, details) {
  try {
    const cleanUsername = String(username || '').trim();
    const user = cleanUsername ? await prisma.user.findUnique({ where: { username: cleanUsername } }) : null;
    await prisma.auditLog.create({
      data: {
        userId: user ? user.id : null,
        action,
        details
      }
    });
  } catch (err) {
    console.error('Audit Logging Error:', err);
  }
}

function getLocalDateString() {
  const localDate = new Date();
  const offset = localDate.getTimezoneOffset();
  const adjustedDate = new Date(localDate.getTime() - (offset * 60 * 1000));
  return adjustedDate.toISOString().split('T')[0];
}

app.get('/api/audit-logs', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const list = await prisma.auditLog.findMany({
      include: {
        user: {
          select: { name: true, username: true, role: true }
        }
      },
      orderBy: { timestamp: 'desc' },
      take: 200
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/system/daily-check', async (req, res) => {
  try {
    const setting = await prisma.settings.findUnique({
      where: { key: 'lastDailyReportSentDate' }
    });
    const today = getLocalDateString();
    res.json({ sent: setting ? setting.value === today : false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/system/daily-check', async (req, res) => {
  try {
    const today = getLocalDateString();
    await prisma.settings.upsert({
      where: { key: 'lastDailyReportSentDate' },
      update: { value: today },
      create: { key: 'lastDailyReportSentDate', value: today }
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function resolveSalespersonId(val) {
  if (!val) return null;
  const parsedId = parseInt(val);
  if (!isNaN(parsedId)) {
    const sp = await prisma.salesPerson.findUnique({
      where: { id: parsedId }
    });
    return sp ? parsedId : null;
  }
  // Fallback: Look up by name if it's a string name
  const sp = await prisma.salesPerson.findFirst({
    where: { name: String(val) }
  });
  return sp ? sp.id : null;
}

/* ==========================================
   SALES PERSONS API
   ========================================== */
app.get('/api/salespersons', async (req, res) => {
  try {
    const list = await prisma.salesPerson.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/salespersons', async (req, res) => {
  try {
    const { name, phone } = req.body;
    const sp = await prisma.salesPerson.create({
      data: { name, phone }
    });
    res.json(sp);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/salespersons/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, phone } = req.body;
    const sp = await prisma.salesPerson.update({
      where: { id },
      data: { name, phone }
    });
    res.json(sp);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/salespersons/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.salesPerson.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Sales Person because they are assigned to existing sales entries.' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   BRANDS API
   ========================================== */
app.get('/api/brands', async (req, res) => {
  try {
    const list = await prisma.brand.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/brands', async (req, res) => {
  try {
    const { name, billCode, logo } = req.body;
    const brand = await prisma.brand.create({
      data: { name, billCode, logo }
    });
    res.json(brand);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/brands/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, billCode, logo } = req.body;
    const brand = await prisma.brand.update({
      where: { id },
      data: { name, billCode, logo }
    });
    res.json(brand);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/brands/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.brand.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Brand because it has active products or transactions linked to it.' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   BANK ACCOUNTS API
   ========================================== */
app.get('/api/bank-accounts', async (req, res) => {
  try {
    const list = await prisma.bankAccount.findMany({
      include: { transactions: true },
      orderBy: { accountName: 'asc' }
    });
    const formatted = list.map(b => {
      const oBal = parseFloat(b.openingBalance || 0);
      let balance = oBal;
      b.transactions.forEach(t => {
        const isCredit = t.classification !== 'SELLER_PAYMENT';
        const amt = parseFloat(t.amount);
        if (isCredit) {
          balance += amt;
        } else {
          balance -= amt;
        }
      });
      return {
        id: b.id,
        type: b.type,
        accountName: b.accountName,
        bankName: b.bankName,
        branch: b.branch,
        accountNo: b.accountNumber,
        ifsc: b.ifscCode,
        openingBalance: oBal,
        balance: balance
      };
    });
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/bank-accounts', async (req, res) => {
  try {
    const { accountName, bankName, branch, accountNo, ifsc, type, openingBalance } = req.body;
    const bank = await prisma.bankAccount.create({
      data: {
        accountName,
        bankName,
        branch,
        accountNumber: accountNo,
        ifscCode: ifsc,
        type: type || "GENERAL",
        openingBalance: parseFloat(openingBalance || 0)
      }
    });
    res.json(bank);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/bank-accounts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { accountName, bankName, branch, accountNo, ifsc, type, openingBalance } = req.body;
    const bank = await prisma.bankAccount.update({
      where: { id },
      data: {
        accountName,
        bankName,
        branch,
        accountNumber: accountNo,
        ifscCode: ifsc,
        type: type || "GENERAL",
        openingBalance: parseFloat(openingBalance || 0)
      }
    });
    res.json(bank);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/bank-accounts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.bankAccount.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Bank Account because there are receipts or transaction logs associated with it.' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bank-accounts/:id/transactions', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { startDate, endDate, dateFrom, dateTo } = req.query;

    const start = startDate || dateFrom;
    const end = endDate || dateTo;

    const bank = await prisma.bankAccount.findUnique({ where: { id } });
    if (!bank) return res.status(404).json({ error: 'Bank account not found' });

    const txs = await prisma.transaction.findMany({
      where: { bankAccountId: id },
      include: { customer: true, seller: true },
      orderBy: [
        { date: 'asc' },
        { id: 'asc' }
      ]
    });

    let startLimit = start ? new Date(start) : null;
    let endLimit = end ? new Date(end) : null;
    
    if (startLimit) startLimit.setHours(0, 0, 0, 0);
    if (endLimit) endLimit.setHours(23, 59, 59, 999);

    let runningBalance = parseFloat(bank.openingBalance || 0);
    let initialBalance = parseFloat(bank.openingBalance || 0);
    const formatted = [];

    for (const t of txs) {
      const isCredit = t.classification !== 'SELLER_PAYMENT';
      const amt = parseFloat(t.amount);
      const tDate = new Date(t.date);

      if (startLimit && tDate < startLimit) {
        if (isCredit) {
          initialBalance += amt;
        } else {
          initialBalance -= amt;
        }
        runningBalance = initialBalance;
      } else if (!endLimit || tDate <= endLimit) {
        if (isCredit) {
          runningBalance += amt;
        } else {
          runningBalance -= amt;
        }
        formatted.push({
          id: t.id,
          date: t.date.toISOString().split('T')[0],
          description: isCredit 
            ? `Customer Receipt - ${t.customer.name}` 
            : `Supplier Payment - ${t.seller?.name || 'Supplier'}`,
          type: isCredit ? 'CREDIT' : 'DEBIT',
          amount: amt,
          reference: t.reference || '—',
          balance: runningBalance
        });
      } else {
        if (isCredit) {
          runningBalance += amt;
        } else {
          runningBalance -= amt;
        }
      }
    }

    res.json({
      bank: {
        id: bank.id,
        type: bank.type,
        accountName: bank.accountName,
        bankName: bank.bankName,
        branch: bank.branch,
        accountNo: bank.accountNumber,
        ifsc: bank.ifscCode,
        openingBalance: parseFloat(bank.openingBalance || 0),
        initialBalance
      },
      transactions: formatted,
      totalCredit: formatted.filter(t => t.type === 'CREDIT').reduce((sum, item) => sum + item.amount, 0),
      totalDebit: formatted.filter(t => t.type === 'DEBIT').reduce((sum, item) => sum + item.amount, 0),
      closingBalance: runningBalance
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   DESPATCH LOCATIONS API
   ========================================== */
app.get('/api/despatch-locations', async (req, res) => {
  try {
    const list = await prisma.despatchLocation.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/despatch-locations', async (req, res) => {
  try {
    const { name, address, openingStock } = req.body;
    const loc = await prisma.despatchLocation.create({
      data: { name, address, openingStock: parseInt(openingStock || 0) }
    });
    res.json(loc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/despatch-locations/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, address, openingStock } = req.body;
    const loc = await prisma.despatchLocation.update({
      where: { id },
      data: { name, address, openingStock: parseInt(openingStock || 0) }
    });
    res.json(loc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/despatch-locations/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.despatchLocation.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Despatch Location because there are sales or purchase invoices linked to it.' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   PRODUCTS API
   ========================================== */
app.get('/api/products', async (req, res) => {
  try {
    const types = await prisma.cementType.findMany({
      include: { brand: true },
      orderBy: { brand: { name: 'asc' } }
    });
    // Format to match UI
    const formatted = types.map(t => ({
      key: String(t.id),
      code: `JVP${String(t.id).padStart(4, '0')}`,
      brand: t.brand.name,
      brandLogo: t.brand.logo || null,
      type: t.typeName,
      category: 'Cement',
      unit: 'Bag',
      size: t.bagSizeKg,
      bagsPerTon: t.bagsPerTon,
      priceBag: 400, // Fallback base price
      priceTon: 400 * t.bagsPerTon,
      hsn: t.hsnCode || '25232900',
      gst: 28,
      openingStock: t.openingStock || 0,
      status: 'Active'
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { brandId, brandName, typeName, size, hsnCode, openingStock } = req.body;
    
    let bName = (brandName || '').trim();
    let tName = (typeName || '').trim();
    
    if (!bName || !tName) {
      return res.status(400).json({ error: "Brand Name and Type/Grade are required." });
    }

    // 1. Find or create Brand
    let brand = await prisma.brand.findFirst({
      where: { name: { equals: bName, mode: 'insensitive' } }
    });
    
    if (!brand) {
      const baseCode = bName.substring(0, 3).toUpperCase();
      let code = baseCode;
      let counter = 1;
      let codeUnique = false;
      while (!codeUnique) {
        const existingCode = await prisma.brand.findFirst({ where: { billCode: code } });
        if (!existingCode) {
          codeUnique = true;
        } else {
          code = `${baseCode}${counter}`;
          counter++;
        }
      }
      
      brand = await prisma.brand.create({
        data: { name: bName, billCode: code }
      });
    }

    // 2. Check for duplicate CementType
    const duplicate = await prisma.cementType.findFirst({
      where: {
        brandId: brand.id,
        typeName: { equals: tName, mode: 'insensitive' }
      }
    });

    if (duplicate) {
      return res.status(400).json({ error: "Product with this Brand and Type already exists." });
    }

    const bagSize = parseInt(size || 50);
    const bagsPerTon = bagSize === 0 ? 0 : 1000 / bagSize;
    const ct = await prisma.cementType.create({
      data: {
        brandId: brand.id,
        typeName: tName,
        bagSizeKg: bagSize,
        bagsPerTon,
        hsnCode: hsnCode || '25232900',
        openingStock: parseInt(openingStock || 0)
      }
    });
    res.json(ct);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { brandName, typeName, size, hsnCode, openingStock } = req.body;
    
    let bName = (brandName || '').trim();
    let tName = (typeName || '').trim();
    
    if (!bName || !tName) {
      return res.status(400).json({ error: "Brand Name and Type/Grade are required." });
    }

    // 1. Find or create Brand
    let brand = await prisma.brand.findFirst({
      where: { name: { equals: bName, mode: 'insensitive' } }
    });
    
    if (!brand) {
      const baseCode = bName.substring(0, 3).toUpperCase();
      let code = baseCode;
      let counter = 1;
      let codeUnique = false;
      while (!codeUnique) {
        const existingCode = await prisma.brand.findFirst({ where: { billCode: code } });
        if (!existingCode) {
          codeUnique = true;
        } else {
          code = `${baseCode}${counter}`;
          counter++;
        }
      }
      
      brand = await prisma.brand.create({
        data: { name: bName, billCode: code }
      });
    }

    // 2. Check for duplicate CementType (excluding self)
    const duplicate = await prisma.cementType.findFirst({
      where: {
        brandId: brand.id,
        typeName: { equals: tName, mode: 'insensitive' },
        id: { not: id }
      }
    });

    if (duplicate) {
      return res.status(400).json({ error: "Product with this Brand and Type already exists." });
    }

    const bagSize = parseInt(size || 50);
    const bagsPerTon = bagSize === 0 ? 0 : 1000 / bagSize;
    const ct = await prisma.cementType.update({
      where: { id },
      data: {
        brandId: brand.id,
        typeName: tName,
        bagSizeKg: bagSize,
        bagsPerTon,
        hsnCode: hsnCode || '25232900',
        openingStock: parseInt(openingStock || 0)
      }
    });
    res.json(ct);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.cementType.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Product because it has associated sales or purchase invoices.' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   CUSTOMERS API
   ========================================== */
app.get('/api/customers', async (req, res) => {
  try {
    const list = await prisma.customer.findMany({
      include: { salesperson: true },
      orderBy: { id: 'asc' }
    });
    const formatted = list.map(c => ({
      key: String(c.id),
      code: c.code,
      name: c.name,
      phone: c.phone,
      phoneSecondary: c.phoneSecondary,
      address: c.address,
      type: c.customerType,
      creditLimit: parseFloat(c.creditLimit),
      openingBalance: parseFloat(c.openingBalance),
      balance: parseFloat(c.balance),
      notes: c.notes,
      salespersonId: c.salespersonId,
      salespersonName: c.salesperson?.name || '',
      status: c.isActive ? 'Active' : 'Inactive'
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', async (req, res) => {
  try {
    const { name, phone, phoneSecondary, address, type, creditLimit, openingBalance, notes, salespersonId, balance } = req.body;
    const username = req.user.username;
    
    let code = '';
    let counter = await prisma.customer.count() + 1;
    let isUnique = false;
    while (!isUnique) {
      code = `JVC${String(counter).padStart(4, '0')}`;
      const existing = await prisma.customer.findFirst({ where: { code } });
      if (!existing) {
        isUnique = true;
      } else {
        counter++;
      }
    }

    const oBal = parseFloat(openingBalance || 0);
    const bal = balance !== undefined ? parseFloat(balance) : oBal;

    const cust = await prisma.customer.create({
      data: {
        code,
        name,
        phone,
        phoneSecondary,
        address,
        customerType: type || 'Constructions',
        creditLimit: parseFloat(creditLimit || 0),
        openingBalance: oBal,
        balance: bal,
        notes,
        salespersonId: await resolveSalespersonId(salespersonId)
      }
    });
    await logAction(username, 'CREATE_CUSTOMER', `Created customer ${cust.name} (${cust.code}) with credit limit ₹${cust.creditLimit} and opening balance ₹${cust.openingBalance}`);
    res.json(cust);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, phone, phoneSecondary, address, type, creditLimit, openingBalance, notes, salespersonId, balance } = req.body;
    const username = req.user.username;
    
    const data = {
      name, phone, phoneSecondary, address,
      customerType: type,
      creditLimit: parseFloat(creditLimit || 0),
      notes,
      salespersonId: await resolveSalespersonId(salespersonId)
    };
    if (openingBalance !== undefined) data.openingBalance = parseFloat(openingBalance);
    if (balance !== undefined) data.balance = parseFloat(balance);

    const updated = await prisma.customer.update({
      where: { id },
      data
    });
    await logAction(username, 'UPDATE_CUSTOMER', `Updated customer details for ${updated.name} (${updated.code})`);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/customers/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const username = req.user.username;
    const deleted = await prisma.customer.delete({ where: { id } });
    await logAction(username, 'DELETE_CUSTOMER', `Deleted customer ${deleted.name} (${deleted.code})`);
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Customer because they have associated sales invoices, receipts, or purchase entries.' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   SELLERS API
   ========================================== */
app.get('/api/sellers', async (req, res) => {
  try {
    const list = await prisma.seller.findMany({ orderBy: { id: 'asc' } });
    const formatted = list.map(s => ({
      key: String(s.id),
      code: s.code,
      name: s.name,
      phone: s.phone,
      city: s.address,
      address: s.address,
      gst: s.gstin || 'N/A',
      brands: s.brandsSupplied || '',
      balance: parseFloat(s.balance),
      openingBalance: parseFloat(s.openingBalance),
      debitLimit: parseFloat(s.debitLimit),
      email: s.email || '',
      notes: s.notes,
      status: s.isActive ? 'Active' : 'Inactive'
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sellers', async (req, res) => {
  try {
    const { name, phone, city, gst, brands, notes, openingBalance, debitLimit, email, balance } = req.body;
    const username = req.user.username;
    
    let code = '';
    let counter = await prisma.seller.count() + 1;
    let isUnique = false;
    while (!isUnique) {
      code = `JVS${String(counter).padStart(4, '0')}`;
      const existing = await prisma.seller.findFirst({ where: { code } });
      if (!existing) {
        isUnique = true;
      } else {
        counter++;
      }
    }

    const oBal = parseFloat(openingBalance || 0);
    const dLim = parseFloat(debitLimit || 0);
    const bal = balance !== undefined ? parseFloat(balance) : oBal;

    const seller = await prisma.seller.create({
      data: {
        code,
        name,
        phone,
        address: city || '',
        gstin: gst,
        brandsSupplied: brands,
        notes,
        openingBalance: oBal,
        debitLimit: dLim,
        email,
        balance: bal
      }
    });
    await logAction(username, 'CREATE_SUPPLIER', `Created supplier ${seller.name} (${seller.code}) with debit limit ₹${seller.debitLimit} and opening balance ₹${seller.openingBalance}`);
    res.json(seller);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/sellers/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, phone, city, gst, brands, notes, openingBalance, debitLimit, email, balance } = req.body;
    const username = req.user.username;
    
    const data = {
      name, phone, address: city, gstin: gst, brandsSupplied: brands, notes, email
    };
    if (openingBalance !== undefined) data.openingBalance = parseFloat(openingBalance);
    if (debitLimit !== undefined) data.debitLimit = parseFloat(debitLimit);
    if (balance !== undefined) data.balance = parseFloat(balance);

    const updated = await prisma.seller.update({
      where: { id },
      data
    });
    await logAction(username, 'UPDATE_SUPPLIER', `Updated supplier details for ${updated.name} (${updated.code})`);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sellers/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const username = req.user.username;
    const deleted = await prisma.seller.delete({ where: { id } });
    await logAction(username, 'DELETE_SUPPLIER', `Deleted supplier ${deleted.name} (${deleted.code})`);
    res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'Cannot delete Supplier because they have associated purchase entries or payments.' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   SALES (INVOICES) API
   ========================================== */
app.get('/api/sales', async (req, res) => {
  try {
    const list = await prisma.sale.findMany({
      include: {
        customer: true,
        salesperson: true,
        items: {
          orderBy: { id: 'asc' },
          include: { cementType: { include: { brand: true } } }
        }
      },
      orderBy: [
        { date: 'desc' },
        { id: 'desc' }
      ]
    });
    const formatted = [];
    list.forEach(s => {
      s.items.forEach((item, idx) => {
        formatted.push({
          key: `${s.id}-${idx}`,
          saleId: s.id,
          entryNo: s.entryNo,
          date: s.date.toISOString().split('T')[0],
          customer: s.customer.name,
          customerId: String(s.customerId),
          brand: item?.cementType?.brand?.name || 'N/A',
          type: item?.cementType?.typeName || 'N/A',
          qtyBags: item?.qtyBags || 0,
          qtyTons: parseFloat(item?.qtyTons || 0),
          rate: parseFloat(item?.ratePerBag || 0),
          amount: parseFloat(item?.subtotal || 0),
          invoiceTotal: parseFloat(s.totalAmount),
          classification: s.classification,
          paymentType: s.totalAmount > 0 ? 'Credit' : 'Cash Pay',
          vehicleNo: s.vehicleNo,
          remarks: s.remarks,
          despatchFrom: s.despatchFrom,
          freightRate: parseFloat(s.freightRate || 0),
          unloadingRate: parseFloat(s.unloadingRate || 0),
          salespersonId: s.salespersonId,
          salespersonName: s.salesperson?.name || '',
          addedBy: s.createdBy,
          status: 'Paid'
        });
      });
    });
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', async (req, res) => {
  try {
    const { classification, date, customerId, items, brand, type, qtyBags, rate, vehicleNo, remarks, despatchFrom, salespersonId, createdBy, freightRate, unloadingRate } = req.body;
    const username = req.user.username;
    const cId = parseInt(customerId);
    const isCashPay = cId === 1;

    // Verify that the customer exists
    const customerObj = await prisma.customer.findUnique({ where: { id: cId } });
    if (!customerObj) {
      return res.status(400).json({ error: 'Selected Customer does not exist in the master list.' });
    }

    // Backward compatibility check
    let itemsArray = items;
    if (!itemsArray) {
      itemsArray = [{ brand, type, qtyBags: parseInt(qtyBags || 0), rate: parseFloat(rate || 0) }];
    }

    // Calculate total amount and lookup items
    let totalAmt = 0;
    const saleItemsData = [];

    for (const item of itemsArray) {
      let qty = parseInt(item.qtyBags);
      if (isNaN(qty)) qty = 0;
      let rt = parseFloat(item.rate);
      if (isNaN(rt)) rt = 0;
      const subtotal = qty * rt;
      totalAmt += subtotal;

      // Find cementType
      const cementType = await prisma.cementType.findFirst({
        where: { typeName: item.type, brand: { name: item.brand } }
      });

      if (!cementType) {
        return res.status(400).json({ error: `Selected Brand/Type combo (${item.brand} ${item.type}) does not exist in the product master list.` });
      }

      saleItemsData.push({
        cementTypeId: cementType.id,
        qtyBags: qty,
        qtyTons: qty / 20,
        ratePerBag: rt,
        subtotal
      });
    }

    const fRate = isNaN(parseFloat(freightRate)) ? 0 : parseFloat(freightRate);
    const uRate = isNaN(parseFloat(unloadingRate)) ? 0 : parseFloat(unloadingRate);

    // Auto-generate invoice number
    const saleDate = date ? new Date(date) : new Date();
    const year = saleDate.getFullYear();
    const month = String(saleDate.getMonth() + 1).padStart(2, '0');
    const prefix = `${classification || 'JV'}/${year}/${month}/S`;

    const lastSale = await prisma.sale.findFirst({
      where: {
        entryNo: {
          startsWith: prefix
        }
      },
      orderBy: {
        entryNo: 'desc'
      }
    });

    let nextNum = 1;
    if (lastSale) {
      const parts = lastSale.entryNo.split('/S');
      if (parts.length > 1) {
        const numPart = parseInt(parts[1], 10);
        if (!isNaN(numPart)) {
          nextNum = numPart + 1;
        }
      }
    }

    let entryNo;
    let isUnique = false;
    while (!isUnique) {
      const paddedNum = String(nextNum).padStart(3, '0');
      entryNo = `${prefix}${paddedNum}`;
      const existing = await prisma.sale.findUnique({
        where: { entryNo }
      });
      if (!existing) {
        isUnique = true;
      } else {
        nextNum++;
      }
    }

    const sale = await prisma.sale.create({
      data: {
        classification: classification || 'JV',
        entryNo,
        customerId: cId,
        date: new Date(date),
        totalAmount: totalAmt,
        vehicleNo,
        remarks,
        despatchFrom,
        freightRate: fRate,
        unloadingRate: uRate,
        salespersonId: await resolveSalespersonId(salespersonId),
        createdBy: createdBy || 'Staff',
        items: {
          create: saleItemsData
        }
      }
    });

    // Update customer balance if Credit
    if (!isCashPay) {
      const totalBags = itemsArray.reduce((sum, item) => {
        let q = parseInt(item.qtyBags);
        return sum + (isNaN(q) ? 0 : q);
      }, 0);
      const totalFU = totalBags * (fRate + uRate);
      await prisma.customer.update({
        where: { id: cId },
        data: { balance: { increment: totalAmt + totalFU } }
      });
    }

    // Get customer name for log
    const itemsLogStr = itemsArray.map(i => `${i.qtyBags} bags of ${i.brand} ${i.type}`).join(', ');
    await logAction(username, 'CREATE_SALE', `Created sales invoice #${sale.entryNo} for customer ${customerObj.name} - Amount: ₹${sale.totalAmount} (${itemsLogStr})`);

    res.json(sale);
  } catch (err) {
    console.error("CREATE_SALE error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/sales/:id', async (req, res) => {
  try {
    console.log("DEBUG PUT /api/sales payload:", JSON.stringify(req.body, null, 2));
    const id = parseInt(req.params.id);
    const { date, customerId, items, qtyBags, rate, vehicleNo, remarks, despatchFrom, salespersonId, freightRate, unloadingRate } = req.body;
    const username = req.user.username;
    const cId = parseInt(customerId);

    // Verify that the customer exists
    const customerObj = await prisma.customer.findUnique({ where: { id: cId } });
    if (!customerObj) {
      return res.status(400).json({ error: 'Selected Customer does not exist in the master list.' });
    }

    // Backward compatibility check
    let itemsArray = items;
    if (!itemsArray) {
      itemsArray = [{ brand: req.body.brand, type: req.body.type, qtyBags: parseInt(qtyBags || 0), rate: parseFloat(rate || 0) }];
    }

    const oldSale = await prisma.sale.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!oldSale) {
      return res.status(404).json({ error: 'Sales invoice not found.' });
    }

    // Calculate new total amount and lookup items
    let newAmt = 0;
    const saleItemsData = [];

    for (const item of itemsArray) {
      let qty = parseInt(item.qtyBags);
      if (isNaN(qty)) qty = 0;
      let rt = parseFloat(item.rate);
      if (isNaN(rt)) rt = 0;
      const subtotal = qty * rt;
      newAmt += subtotal;

      const cementType = await prisma.cementType.findFirst({
        where: { typeName: item.type, brand: { name: item.brand } }
      });

      if (!cementType) {
        return res.status(400).json({ error: `Selected Brand/Type combo (${item.brand} ${item.type}) does not exist in the product master list.` });
      }

      saleItemsData.push({
        cementTypeId: cementType.id,
        qtyBags: qty,
        qtyTons: qty / 20,
        ratePerBag: rt,
        subtotal
      });
    }

    const oldTotalBags = oldSale.items.reduce((sum, item) => sum + item.qtyBags, 0);
    const oldFU = oldTotalBags * (parseFloat(oldSale.freightRate || 0) + parseFloat(oldSale.unloadingRate || 0));
    const oldTotalWithFU = parseFloat(oldSale.totalAmount) + oldFU;

    const newTotalBags = itemsArray.reduce((sum, item) => {
      let q = parseInt(item.qtyBags);
      return sum + (isNaN(q) ? 0 : q);
    }, 0);
    const fRate = isNaN(parseFloat(freightRate)) ? 0 : parseFloat(freightRate);
    const uRate = isNaN(parseFloat(unloadingRate)) ? 0 : parseFloat(unloadingRate);
    const newFU = newTotalBags * (fRate + uRate);
    const newTotalWithFU = newAmt + newFU;

    const diffWithFU = newTotalWithFU - oldTotalWithFU;

    // Delete old items and insert new ones
    await prisma.saleItem.deleteMany({
      where: { saleId: id }
    });

    const updated = await prisma.sale.update({
      where: { id },
      data: {
        date: new Date(date),
        customerId: cId,
        totalAmount: newAmt,
        vehicleNo, remarks, despatchFrom,
        freightRate: fRate,
        unloadingRate: uRate,
        salespersonId: await resolveSalespersonId(salespersonId),
        items: {
          create: saleItemsData
        }
      }
    });

    // Adjust customer balance
    if (oldSale.customerId === cId) {
      if (cId !== 1) {
        await prisma.customer.update({
          where: { id: cId },
          data: { balance: { increment: diffWithFU } }
        });
      }
    } else {
      if (oldSale.customerId !== 1) {
        await prisma.customer.update({
          where: { id: oldSale.customerId },
          data: { balance: { decrement: oldTotalWithFU } }
        });
      }
      if (cId !== 1) {
        await prisma.customer.update({
          where: { id: cId },
          data: { balance: { increment: newTotalWithFU } }
        });
      }
    }

    await logAction(username, 'UPDATE_SALE', `Updated sales invoice #${updated.entryNo} for customer ${customerObj.name} - New Amount: ₹${updated.totalAmount} (Old: ₹${oldSale.totalAmount})`);

    res.json(updated);
  } catch (err) {
    console.error("UPDATE_SALE error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sales/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const username = req.user.username;
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!sale) {
      return res.status(404).json({ error: 'Sales invoice not found.' });
    }

    const totalBags = sale.items.reduce((sum, item) => sum + item.qtyBags, 0);
    const totalFU = totalBags * (parseFloat(sale.freightRate || 0) + parseFloat(sale.unloadingRate || 0));
    const totalAmtWithFU = parseFloat(sale.totalAmount) + totalFU;

    await prisma.sale.delete({ where: { id } });

    // Deduct customer outstanding balance
    if (sale.customerId !== 1) {
      await prisma.customer.update({
        where: { id: sale.customerId },
        data: { balance: { decrement: totalAmtWithFU } }
      });
    }

    const customerObj = await prisma.customer.findUnique({ where: { id: sale.customerId } });
    await logAction(username, 'DELETE_SALE', `Deleted sales invoice #${sale.entryNo} for customer ${customerObj?.name || 'Cash'} - Amount: ₹${sale.totalAmount}`);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   PURCHASE API
   ========================================== */
app.get('/api/purchases', async (req, res) => {
  try {
    const list = await prisma.purchase.findMany({
      include: {
        seller: true,
        customer: true,
        items: {
          orderBy: { id: 'asc' },
          include: { cementType: { include: { brand: true } } }
        }
      },
      orderBy: [
        { date: 'desc' },
        { id: 'desc' }
      ]
    });
    
    // Fetch all discounts with products
    const discounts = await prisma.discount.findMany({
      include: { products: true }
    });

    // Precalculate total bags and perBagDiscount for all campaigns
    const discountStats = discounts.map(d => {
      const pids = d.products.map(dp => dp.cementTypeId);
      const campaignLocs = d.despatchLocations ? d.despatchLocations.split(',').map(s => s.trim()).filter(Boolean) : [];
      let totalBags = 0;
      
      const start = new Date(d.fromDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d.toDate);
      end.setHours(23, 59, 59, 999);

      list.forEach(p => {
        const pDate = new Date(p.date);
        // 1. MUST match selected supplier
        if (p.sellerId !== d.sellerId) return;

        // 2. MUST fall within date range
        if (pDate < start || pDate > end) return;

        // 4. MUST match despatch location if specified
        if (campaignLocs.length > 0) {
          const pLoc = (p.despatchFrom || '').toLowerCase().trim();
          const locMatch = campaignLocs.some(loc => loc.toLowerCase().trim() === pLoc);
          if (!locMatch) return;
        }

        // 3. Sum bags ONLY for chosen products
        p.items.forEach(item => {
          if (pids.includes(item.cementTypeId)) {
            totalBags += item.qtyBags;
          }
        });
      });
      
      const totalVal = parseFloat(d.discountVal);
      const perBag = totalBags > 0 ? (totalVal / totalBags) : 0;
      
      return {
        id: d.id,
        name: d.name,
        sellerId: d.sellerId,
        fromDate: d.fromDate,
        toDate: d.toDate,
        pids,
        despatchLocations: campaignLocs,
        perBag
      };
    });

    const formatted = [];
    list.forEach(p => {
      p.items.forEach((item, idx) => {
        const cementTypeId = item?.cementTypeId;
        const qtyBags = item?.qtyBags || 0;
        const costRate = parseFloat(item?.costPerBag || 0);
        const itemAmount = parseFloat(item?.subtotal || 0);
        
        // Find all matching discount campaigns
        let matchedCampaignNames = [];
        let perBagDiscount = 0;
        const pDate = new Date(p.date);
        
        const matches = discountStats.filter(ds => {
          const start = new Date(ds.fromDate);
          start.setHours(0, 0, 0, 0);
          const end = new Date(ds.toDate);
          end.setHours(23, 59, 59, 999);

          // 1. MUST match selected Supplier
          if (ds.sellerId !== p.sellerId) return false;

          // 2. MUST fall within date range
          if (pDate < start || pDate > end) return false;

          // 3. Line item product MUST be one of the chosen products
          if (!ds.pids.includes(cementTypeId)) return false;
          
          // 4. If Despatch Location is specified, must match purchase despatchFrom
          if (ds.despatchLocations.length > 0) {
            const pLoc = (p.despatchFrom || '').toLowerCase().trim();
            const locMatch = ds.despatchLocations.some(loc => loc.toLowerCase().trim() === pLoc);
            if (!locMatch) return false;
          }

          return true;
        });
        
        if (matches.length > 0) {
          matchedCampaignNames = matches.map(m => m.name);
          perBagDiscount = matches.reduce((sum, m) => sum + m.perBag, 0);
        }
        const matchedCampaignName = matchedCampaignNames.length > 0 ? matchedCampaignNames.join(' + ') : 'None';
        
        const discountedAmount = itemAmount - (qtyBags * perBagDiscount);
        const netCostRate = costRate - perBagDiscount;

        formatted.push({
          key: `${p.id}-${idx}`,
          purchaseId: p.id,
          entryNo: p.entryNo,
          invoiceNo: p.invoiceNo || '',
          date: p.date.toISOString().split('T')[0],
          seller: p.seller.name,
          customer: p.customer?.name || 'Direct Load',
          brand: item?.cementType?.brand?.name || 'N/A',
          type: item?.cementType?.typeName || 'N/A',
          qtyBags: qtyBags,
          qtyTons: parseFloat(item?.qtyTons || 0),
          costRate: costRate,
          amount: itemAmount,
          appliedDiscount: matchedCampaignName,
          discountedAmount: parseFloat(discountedAmount.toFixed(2)),
          netCostRate: parseFloat(netCostRate.toFixed(2)),
          perBagDiscount: parseFloat(perBagDiscount.toFixed(2)),
          classification: p.classification,
          vehicleNo: p.vehicleNo,
          despatchFrom: p.despatchFrom || '',
          remarks: p.remarks || '',
          addedBy: p.createdBy
        });
      });
    });
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/purchases', async (req, res) => {
  try {
    const { classification, date, sellerId, customerId, invoiceNo, vehicleNo, despatchFrom, remarks, createdBy, items } = req.body;
    const username = req.user.username;
    const sId = parseInt(sellerId);
    
    let totalAmt = 0;
    const itemsToCreate = [];
    
    // Backward compatibility check
    let itemsArray = items;
    if (!itemsArray || !Array.isArray(itemsArray) || itemsArray.length === 0) {
      const { brand, type, qtyBags, costRate, totalAmount } = req.body;
      const qty = parseInt(qtyBags || 0);
      const amt = totalAmount ? parseFloat(totalAmount) : (qty * parseFloat(costRate || 0));
      itemsArray = [{ brand, type, qtyBags: qty, totalAmount: amt }];
    }
    
    for (const item of itemsArray) {
      let qty = parseInt(item.qtyBags);
      if (isNaN(qty)) qty = 0;
      let amt = parseFloat(item.totalAmount);
      if (isNaN(amt)) amt = 0;
      const rate = qty > 0 ? amt / qty : 0;
      
      const cementType = await prisma.cementType.findFirst({
        where: { typeName: item.type, brand: { name: item.brand } }
      });
      
      if (!cementType) {
        return res.status(400).json({ error: `Selected Brand/Type combo (${item.brand} ${item.type}) does not exist in the product master list.` });
      }
      
      itemsToCreate.push({
        cementTypeId: cementType.id,
        qtyBags: qty,
        qtyTons: qty / 20,
        costPerBag: rate,
        subtotal: amt
      });
      totalAmt += amt;
    }
    
    // Auto-generate invoice number
    const prefix = 'PUR/';
    const lastPurchase = await prisma.purchase.findFirst({
      where: {
        entryNo: {
          startsWith: prefix
        }
      },
      orderBy: {
        entryNo: 'desc'
      }
    });

    let nextNum = 1;
    if (lastPurchase) {
      const parts = lastPurchase.entryNo.split('/');
      if (parts.length > 1) {
        const numPart = parseInt(parts[1], 10);
        if (!isNaN(numPart)) {
          nextNum = numPart + 1;
        }
      }
    }

    let entryNo;
    let isUnique = false;
    while (!isUnique) {
      entryNo = `PUR/${String(nextNum).padStart(4, '0')}`;
      const existing = await prisma.purchase.findUnique({
        where: { entryNo }
      });
      if (!existing) {
        isUnique = true;
      } else {
        nextNum++;
      }
    }
    
    const purchase = await prisma.purchase.create({
      data: {
        classification: classification || 'JV',
        entryNo,
        invoiceNo,
        sellerId: sId,
        customerId: customerId ? parseInt(customerId) : null,
        date: new Date(date),
        totalAmount: totalAmt,
        discountedAmount: totalAmt,
        vehicleNo: vehicleNo || 'N/A',
        despatchFrom: despatchFrom,
        remarks: remarks || '',
        createdBy: createdBy || 'Staff',
        items: {
          create: itemsToCreate
        }
      }
    });
    
    // Increment seller balance we owe
    await prisma.seller.update({
      where: { id: sId },
      data: { balance: { increment: totalAmt } }
    });
    
    const supplierObj = await prisma.seller.findUnique({ where: { id: sId } });
    await logAction(username, 'CREATE_PURCHASE', `Created purchase invoice #${purchase.invoiceNo} (${purchase.entryNo}) from supplier ${supplierObj?.name} - Amount: ₹${purchase.totalAmount}`);
    
    res.json(purchase);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/purchases/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { classification, date, sellerId, customerId, invoiceNo, vehicleNo, despatchFrom, remarks, items } = req.body;
    const username = req.user.username;

    // Backward compatibility check
    let itemsArray = items;
    if (!itemsArray || !Array.isArray(itemsArray) || itemsArray.length === 0) {
      const { brand, type, qtyBags, costRate, totalAmount } = req.body;
      const qty = parseInt(qtyBags || 0);
      const amt = totalAmount ? parseFloat(totalAmount) : (qty * parseFloat(costRate || 0));
      itemsArray = [{ brand, type, qtyBags: qty, totalAmount: amt }];
    }

    const oldPurchase = await prisma.purchase.findUnique({
      where: { id },
      include: { items: true }
    });

    if (!oldPurchase) {
      return res.status(404).json({ error: "Purchase entry not found" });
    }

    const sId = parseInt(sellerId);
    let newAmt = 0;
    const purchaseItemsData = [];

    for (const item of itemsArray) {
      let qty = parseInt(item.qtyBags);
      if (isNaN(qty)) qty = 0;
      let amt = parseFloat(item.totalAmount);
      if (isNaN(amt)) amt = 0;
      const rate = qty > 0 ? amt / qty : 0;

      const cementType = await prisma.cementType.findFirst({
        where: { typeName: item.type, brand: { name: item.brand } }
      });

      if (!cementType) {
        return res.status(400).json({ error: `Selected Brand/Type combo (${item.brand} ${item.type}) does not exist in the product master list.` });
      }

      purchaseItemsData.push({
        cementTypeId: cementType.id,
        qtyBags: qty,
        qtyTons: qty / 20,
        costPerBag: rate,
        subtotal: amt
      });
      newAmt += amt;
    }

    const diff = newAmt - parseFloat(oldPurchase.totalAmount);

    // Delete old items and insert new ones
    await prisma.purchaseItem.deleteMany({
      where: { purchaseId: id }
    });

    const updated = await prisma.purchase.update({
      where: { id },
      data: {
        classification: classification || 'JV',
        date: new Date(date),
        sellerId: sId,
        customerId: customerId ? parseInt(customerId) : null,
        invoiceNo,
        vehicleNo: vehicleNo || 'N/A',
        despatchFrom,
        remarks: remarks || '',
        totalAmount: newAmt,
        discountedAmount: newAmt,
        items: {
          create: purchaseItemsData
        }
      }
    });

    // Adjust seller outstanding balance we owe
    if (oldPurchase.sellerId === sId) {
      await prisma.seller.update({
        where: { id: sId },
        data: { balance: { increment: diff } }
      });
    } else {
      // Deduct old amount from old supplier
      await prisma.seller.update({
        where: { id: oldPurchase.sellerId },
        data: { balance: { decrement: oldPurchase.totalAmount } }
      });
      // Add new amount to new supplier
      await prisma.seller.update({
        where: { id: sId },
        data: { balance: { increment: newAmt } }
      });
    }

    const supplierObj = await prisma.seller.findUnique({ where: { id: updated.sellerId } });
    await logAction(username, 'UPDATE_PURCHASE', `Updated purchase invoice #${updated.invoiceNo} (${updated.entryNo}) from supplier ${supplierObj?.name} - New Amount: ₹${updated.totalAmount} (Old: ₹${oldPurchase.totalAmount})`);

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/purchases/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const username = req.user.username;
    const purchase = await prisma.purchase.findUnique({ where: { id } });
    await prisma.purchase.delete({ where: { id } });

    // Deduct seller outstanding balance we owe
    await prisma.seller.update({
      where: { id: purchase.sellerId },
      data: { balance: { decrement: purchase.discountedAmount } }
    });

    const supplierObj = await prisma.seller.findUnique({ where: { id: purchase.sellerId } });
    await logAction(username, 'DELETE_PURCHASE', `Deleted purchase invoice #${purchase.invoiceNo} (${purchase.entryNo}) from supplier ${supplierObj?.name} - Amount: ₹${purchase.totalAmount}`);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   CUSTOMER RECEIPTS (TRANSACTIONS) API
   ========================================== */
app.get('/api/receipts', async (req, res) => {
  try {
    const list = await prisma.transaction.findMany({
      where: { classification: { not: 'SELLER_PAYMENT' } },
      include: { customer: true, bankAccount: true },
      orderBy: [
        { date: 'desc' },
        { id: 'desc' }
      ]
    });
    const formatted = list.map(r => ({
      key: String(r.id),
      receiptNo: `RCPT/${r.id}`,
      date: r.date.toISOString().split('T')[0],
      customer: r.customer.name,
      customerId: String(r.customerId),
      receiptType: 'Against Invoice',
      mode: r.mode,
      bankName: r.bankAccount ? `${r.bankAccount.accountName} (${r.bankAccount.bankName})` : (r.bankName || ''),
      bankAccountId: r.bankAccountId,
      amount: parseFloat(r.amount),
      reference: r.reference || '',
      classification: r.classification,
      addedBy: r.createdBy
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post('/api/receipts', async (req, res) => {
  try {
    const { classification, date, customerId, amount, mode, bankAccountId, bankName, reference, createdBy } = req.body;
    const username = req.user.username;
    let amt = parseFloat(amount);
    if (isNaN(amt)) amt = 0;
    const cId = parseInt(customerId);
    const bAccId = bankAccountId ? parseInt(bankAccountId) : null;

    const receipt = await prisma.transaction.create({
      data: {
        classification: classification || 'JV',
        customerId: cId,
        date: new Date(date),
        amount: amt,
        mode,
        bankName,
        bankAccountId: bAccId,
        reference: reference || null,
        createdBy: createdBy || 'Staff'
      }
    });

    // Deduct customer balance
    if (cId !== 1) {
      await prisma.customer.update({
        where: { id: cId },
        data: { balance: { decrement: amt } }
      });
    }

    const customerObj = await prisma.customer.findUnique({ where: { id: cId } });
    await logAction(username, 'CREATE_RECEIPT', `Recorded customer payment receipt #${receipt.receiptNo || receipt.id} from ${customerObj?.name} - Amount: ₹${receipt.amount} via ${receipt.mode}`);

    res.json(receipt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/receipts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { date, customerId, amount, mode, bankAccountId, bankName, reference } = req.body;
    const username = req.user.username;
    let amt = parseFloat(amount);
    if (isNaN(amt)) amt = 0;
    const bAccId = bankAccountId ? parseInt(bankAccountId) : null;
    const cId = parseInt(customerId);

    const old = await prisma.transaction.findUnique({ where: { id } });
    const diff = amt - parseFloat(old.amount);

    const updated = await prisma.transaction.update({
      where: { id },
      data: {
        date: new Date(date),
        customerId: cId,
        amount: amt,
        mode,
        bankName,
        bankAccountId: bAccId,
        reference: reference || null
      }
    });

    // Adjust customer balance
    if (old.customerId === cId) {
      if (cId !== 1) {
        await prisma.customer.update({
          where: { id: cId },
          data: { balance: { decrement: diff } }
        });
      }
    } else {
      if (old.customerId !== 1) {
        await prisma.customer.update({
          where: { id: old.customerId },
          data: { balance: { increment: parseFloat(old.amount) } }
        });
      }
      if (cId !== 1) {
        await prisma.customer.update({
          where: { id: cId },
          data: { balance: { decrement: amt } }
        });
      }
    }

    const customerObj = await prisma.customer.findUnique({ where: { id: updated.customerId } });
    await logAction(username, 'UPDATE_RECEIPT', `Updated customer receipt #${updated.receiptNo || updated.id} from ${customerObj?.name} - New Amount: ₹${updated.amount} (Old: ₹${old.amount})`);

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/receipts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const username = req.user.username;
    const r = await prisma.transaction.findUnique({ where: { id } });
    await prisma.transaction.delete({ where: { id } });

    // Add back outstanding balance to customer
    if (r.customerId !== 1) {
      await prisma.customer.update({
        where: { id: r.customerId },
        data: { balance: { increment: r.amount } }
      });
    }

    const customerObj = await prisma.customer.findUnique({ where: { id: r.customerId } });
    await logAction(username, 'DELETE_RECEIPT', `Deleted customer receipt #${r.receiptNo || r.id} from ${customerObj?.name} - Amount: ₹${r.amount}`);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   SELLER PAYMENTS (TRANSACTIONS) API
   ========================================== */
app.get('/api/seller-payments', async (req, res) => {
  try {
    const list = await prisma.transaction.findMany({
      where: { classification: 'SELLER_PAYMENT' },
      include: { seller: true, bankAccount: true },
      orderBy: [
        { date: 'desc' },
        { id: 'desc' }
      ]
    });
    const formatted = list.map(r => ({
      key: String(r.id),
      paymentNo: `PAY/${r.id}`,
      date: r.date.toISOString().split('T')[0],
      sellerId: r.sellerId,
      seller: r.seller?.name || r.bankName || 'Supplier',
      amount: parseFloat(r.amount),
      mode: r.mode,
      reference: r.reference || '',
      bankDetails: r.bankAccount ? `${r.bankAccount.accountName} (${r.bankAccount.bankName})` : (r.notes || ''),
      bankAccountId: r.bankAccountId,
      addedBy: r.createdBy
    }));
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/seller-payments', async (req, res) => {
  try {
    const { date, sellerId, amount, mode, bankAccountId, bankDetails, reference, createdBy } = req.body;
    const username = req.user.username;
    let amt = parseFloat(amount);
    if (isNaN(amt)) amt = 0;
    const sId = parseInt(sellerId);
    const bAccId = bankAccountId ? parseInt(bankAccountId) : null;
    const sellerObj = await prisma.seller.findUnique({ where: { id: sId } });

    const fallbackCustomer = await prisma.customer.findFirst();
    const custId = fallbackCustomer ? fallbackCustomer.id : 1;

    const payment = await prisma.transaction.create({
      data: {
        classification: 'SELLER_PAYMENT',
        customerId: custId, // Dynamic fallback default customer index for non-null relation
        sellerId: sId,
        date: new Date(date),
        amount: amt,
        mode,
        bankName: sellerObj.name,
        notes: bankDetails,
        bankAccountId: bAccId,
        reference: reference || null,
        createdBy: createdBy || 'Staff'
      }
    });

    // Deduct outstanding we owe supplier
    await prisma.seller.update({
      where: { id: sId },
      data: { balance: { decrement: amt } }
    });

    await logAction(username, 'CREATE_PAYMENT', `Recorded supplier payment #${payment.paymentNo || payment.id} to ${sellerObj.name} - Amount: ₹${payment.amount} via ${payment.mode}`);

    res.json(payment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/seller-payments/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { date, sellerId, amount, mode, bankAccountId, bankDetails, reference } = req.body;
    const username = req.user.username;
    let amt = parseFloat(amount);
    if (isNaN(amt)) amt = 0;
    const sId = parseInt(sellerId);
    const bAccId = bankAccountId ? parseInt(bankAccountId) : null;

    const old = await prisma.transaction.findUnique({ where: { id } });
    const diff = amt - parseFloat(old.amount);

    const updated = await prisma.transaction.update({
      where: { id },
      data: {
        date: new Date(date),
        amount: amt,
        mode,
        sellerId: sId,
        bankAccountId: bAccId,
        notes: bankDetails,
        reference: reference || null
      }
    });

    if (old.sellerId === sId) {
      await prisma.seller.update({
        where: { id: sId },
        data: { balance: { decrement: diff } }
      });
    } else {
      if (old.sellerId) {
        await prisma.seller.update({
          where: { id: old.sellerId },
          data: { balance: { increment: parseFloat(old.amount) } }
        });
      }
      await prisma.seller.update({
        where: { id: sId },
        data: { balance: { decrement: amt } }
      });
    }

    const sellerObj = await prisma.seller.findUnique({ where: { id: updated.sellerId } });
    await logAction(username, 'UPDATE_PAYMENT', `Updated supplier payment #${updated.paymentNo || updated.id} to ${sellerObj?.name} - New Amount: ₹${updated.amount} (Old: ₹${old.amount})`);

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/seller-payments/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const username = req.user.username;
    const pay = await prisma.transaction.findUnique({ where: { id } });
    
    const sId = pay.sellerId;
    let sellerObj = null;
    if (sId) {
      sellerObj = await prisma.seller.findUnique({ where: { id: sId } });
    } else {
      sellerObj = await prisma.seller.findFirst({ where: { name: pay.bankName } });
    }
    
    await prisma.transaction.delete({ where: { id } });

    if (sellerObj) {
      await prisma.seller.update({
        where: { id: sellerObj.id },
        data: { balance: { increment: pay.amount } }
      });
    }

    await logAction(username, 'DELETE_PAYMENT', `Deleted supplier payment #${pay.paymentNo || pay.id} to ${sellerObj?.name || pay.bankName} - Amount: ₹${pay.amount}`);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   DISCOUNTS API
   ========================================== */
app.get('/api/discounts', async (req, res) => {
  try {
    const list = await prisma.discount.findMany({
      include: { 
        seller: true, 
        products: { include: { cementType: { include: { brand: true } } } }
      }
    });

    // Fetch all purchases to calculate total bags for matching product ids in matching date range
    const allPurchases = await prisma.purchase.findMany({
      include: { items: true }
    });

    const formatted = list.map(d => {
      const pids = d.products.map(dp => dp.cementTypeId);
      const campaignLocs = d.despatchLocations ? d.despatchLocations.split(',').map(s => s.trim()).filter(Boolean) : [];
      
      // Calculate total bags in matching date range for matching products
      let totalBags = 0;
      const start = new Date(d.fromDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d.toDate);
      end.setHours(23, 59, 59, 999);

      allPurchases.forEach(p => {
        const pDate = new Date(p.date);
        // 1. MUST match supplier
        if (p.sellerId !== d.sellerId) return;

        // 2. MUST match date range
        if (pDate < start || pDate > end) return;

        // 4. MUST match despatch location if specified
        if (campaignLocs.length > 0) {
          const pLoc = (p.despatchFrom || '').toLowerCase().trim();
          const locMatch = campaignLocs.some(loc => loc.toLowerCase().trim() === pLoc);
          if (!locMatch) return;
        }

        // 3. Sum bags ONLY for chosen products
        p.items.forEach(item => {
          if (pids.includes(item.cementTypeId)) {
            totalBags += item.qtyBags;
          }
        });
      });

      const totalVal = parseFloat(d.discountVal);
      const perBag = totalBags > 0 ? (totalVal / totalBags) : 0;

      return {
        key: String(d.id),
        name: d.name,
        sellerId: d.sellerId,
        seller: d.seller.name,
        brand: d.products[0]?.cementType?.brand?.name || 'Multi',
        type: d.products[0]?.cementType?.typeName || 'Multi',
        productIds: pids.map(String),
        fromDate: d.fromDate.toISOString().split('T')[0],
        toDate: d.toDate.toISOString().split('T')[0],
        discountVal: totalVal,
        perBagDiscount: parseFloat(perBag.toFixed(2)),
        despatchLocations: campaignLocs,
        addedBy: d.createdBy
      };
    });
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/discounts', async (req, res) => {
  try {
    const { name, sellerId, fromDate, toDate, discountVal, productIds, despatchLocations, createdBy } = req.body;
    const sId = parseInt(sellerId);
    const val = parseFloat(discountVal);

    const discount = await prisma.discount.create({
      data: {
        name,
        sellerId: sId,
        fromDate: new Date(fromDate),
        toDate: new Date(toDate),
        discountVal: val,
        despatchLocations: Array.isArray(despatchLocations) ? despatchLocations.join(', ') : (despatchLocations || ''),
        createdBy: createdBy || 'Owner',
        products: {
          create: productIds.map(pid => ({ cementTypeId: parseInt(pid) }))
        }
      }
    });

    // Debit the total discount value directly from supplier's balance
    await prisma.seller.update({
      where: { id: sId },
      data: { balance: { decrement: val } }
    });

    res.json(discount);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/discounts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, sellerId, fromDate, toDate, discountVal, productIds, despatchLocations } = req.body;
    const sId = parseInt(sellerId);
    const val = parseFloat(discountVal);
    
    const old = await prisma.discount.findUnique({ where: { id } });
    const diff = val - parseFloat(old.discountVal);

    const updated = await prisma.discount.update({
      where: { id },
      data: {
        name,
        sellerId: sId,
        fromDate: new Date(fromDate),
        toDate: new Date(toDate),
        discountVal: val,
        despatchLocations: Array.isArray(despatchLocations) ? despatchLocations.join(', ') : (despatchLocations || ''),
        products: {
          deleteMany: {},
          create: productIds.map(pid => ({ cementTypeId: parseInt(pid) }))
        }
      }
    });

    if (old.sellerId === sId) {
      await prisma.seller.update({
        where: { id: sId },
        data: { balance: { decrement: diff } }
      });
    } else {
      await prisma.seller.update({
        where: { id: old.sellerId },
        data: { balance: { increment: parseFloat(old.discountVal) } }
      });
      await prisma.seller.update({
        where: { id: sId },
        data: { balance: { decrement: val } }
      });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/discounts/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const old = await prisma.discount.findUnique({ where: { id } });
    if (old) {
      await prisma.seller.update({
        where: { id: old.sellerId },
        data: { balance: { increment: parseFloat(old.discountVal) } }
      });
      await prisma.discount.delete({ where: { id } });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   SETTINGS & DYNAMIC CONFIGURATION API
   ========================================== */
const defaultSettings = [
  { key: 'companyName', value: 'AMSAM AGENCY / J V TRADERS' },
  { key: 'companyAddress', value: 'Thangasalai Street, Punjai Pulliampatti - 638459' },
  { key: 'companyPhone', value: '+91 82486 44610, +91 98417 75578' },
  { key: 'companyEmail', value: 'jvtraders961@gmail.com' },
  { key: 'whatsappEnabled', value: 'true' },
  { key: 'whatsappSenderPhone', value: 'Staff Own Device' },
  { key: 'whatsappQuickDays', value: '8' },
  { key: 'backupFolder', value: 'D:\\Backups\\' },
  { key: 'backupTime', value: '11:00' },
  { key: 'backupKeepDays', value: '30' },
  { key: 'backupCloudPath', value: '' },
  { key: 'ownerWhatsApp', value: '8248644610' }
];

async function initializeSettings() {
  try {
    for (const item of defaultSettings) {
      const existing = await prisma.settings.findUnique({
        where: { key: item.key }
      });
      if (!existing) {
        await prisma.settings.create({
          data: { key: item.key, value: item.value }
        });
      } else if (item.key === 'backupTime' && existing.value === '23:00') {
        // Upgrade legacy default setting to 11:00 AM
        await prisma.settings.update({
          where: { key: item.key },
          data: { value: '11:00' }
        });
      }
    }
    console.log("Settings table successfully initialized.");
  } catch (err) {
    console.error("Error initializing settings:", err);
  }
}

async function initializeDatabase() {
  let attempts = 0;
  const maxAttempts = 2;
  
  while (attempts < maxAttempts) {
    try {
      // Check if Customer table exists by trying to read the count
      await prisma.customer.count();
      break; // Tables exist, exit migration check loop
    } catch (err) {
      const errMsg = err.message || '';
      const isMissingTables = errMsg.includes("does not exist") || 
                              errMsg.includes("Relation") || 
                              errMsg.includes("P2021") || 
                              errMsg.includes("P2015");
                              
      if (isMissingTables && attempts === 0) {
        console.log("⚠️ Database tables are missing! Attempting to automatically initialize them...");
        try {
          const { execSync } = require('child_process');
          const nodeBinary = process.execPath;
          const prismaCliPath = path.join(__dirname, 'node_modules', 'prisma', 'build', 'index.js');
          const schemaPath = path.join(__dirname, 'prisma', 'schema.prisma');
          
          console.log(`Running database initialization: "${nodeBinary}" "${prismaCliPath}" db push --schema="${schemaPath}" --accept-data-loss`);
          
          execSync(`"${nodeBinary}" "${prismaCliPath}" db push --schema="${schemaPath}" --accept-data-loss`, {
            cwd: __dirname,
            env: {
              ...process.env,
              ELECTRON_RUN_AS_NODE: '1'
            },
            stdio: 'inherit'
          });
          
          console.log("✅ Database schema initialized successfully!");
        } catch (pushErr) {
          console.error("❌ Failed to automatically initialize database schema:", pushErr);
          break; // Stop checking if schema push fails
        }
      } else {
        console.error("❌ Database initialization connection/query error:", err);
        break; // Stop checking for other errors
      }
    }
    attempts++;
  }

  try {
    // 1. Seed Customer (ID 1)
    const customerCount = await prisma.customer.count();
    if (customerCount === 0) {
      await prisma.customer.create({
        data: {
          id: 1,
          code: 'JVC0001',
          name: 'Cash Customer',
          phone: '0000000000',
          address: 'Counter Sales',
          customerType: 'Retailer',
          creditLimit: 0,
          openingBalance: 0,
          balance: 0
        }
      });
      await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"Customer"', 'id'), COALESCE((SELECT MAX(id) FROM "Customer"), 1), true)`);
      console.log("Default Cash Customer initialized and sequence reset.");
    }

    // 2. Seed Brand (ID 1)
    const brandCount = await prisma.brand.count();
    let defaultBrandId = 1;
    if (brandCount === 0) {
      const brand = await prisma.brand.create({
        data: {
          id: 1,
          name: 'UltraTech',
          billCode: 'UT'
        }
      });
      defaultBrandId = brand.id;
      await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"Brand"', 'id'), COALESCE((SELECT MAX(id) FROM "Brand"), 1), true)`);
      console.log("Default Brand initialized and sequence reset.");
    } else {
      const b = await prisma.brand.findFirst();
      defaultBrandId = b ? b.id : 1;
    }

    // 3. Seed CementType (ID 1)
    const cementTypeCount = await prisma.cementType.count();
    if (cementTypeCount === 0) {
      await prisma.cementType.create({
        data: {
          id: 1,
          brandId: defaultBrandId,
          typeName: 'PPC',
          bagSizeKg: 50,
          bagsPerTon: 20,
          openingStock: 0
        }
      });
      await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"CementType"', 'id'), COALESCE((SELECT MAX(id) FROM "CementType"), 1), true)`);
      console.log("Default Cement Type initialized and sequence reset.");
    }

    // 4. Seed Seller (ID 1)
    const sellerCount = await prisma.seller.count();
    if (sellerCount === 0) {
      await prisma.seller.create({
        data: {
          id: 1,
          code: 'JVS0001',
          name: 'Default Supplier',
          phone: '0000000000',
          address: 'Default Location',
          balance: 0,
          openingBalance: 0,
          debitLimit: 0
        }
      });
      await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"Seller"', 'id'), COALESCE((SELECT MAX(id) FROM "Seller"), 1), true)`);
      console.log("Default Supplier initialized and sequence reset.");
    }

    // Auto-migration for optional phoneSecondary field
    try {
      await prisma.$executeRawUnsafe('ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "phoneSecondary" TEXT;');
      console.log("✅ Auto-migration: checked and added phoneSecondary column to Customer table if needed.");
    } catch (e) {
      console.warn("Auto-migration phoneSecondary warning (ignored):", e.message);
    }

    // Auto-migration for optional remarks field in Purchase table
    try {
      await prisma.$executeRawUnsafe('ALTER TABLE "Purchase" ADD COLUMN IF NOT EXISTS "remarks" TEXT;');
      console.log("✅ Auto-migration: checked and added remarks column to Purchase table if needed.");
    } catch (e) {
      console.warn("Auto-migration remarks warning (ignored):", e.message);
    }
  } catch (err) {
    console.error("Error during database seeding:", err);
  }
}

app.get('/api/settings', async (req, res) => {
  try {
    const list = await prisma.settings.findMany();
    const settingsObj = {};
    list.forEach(item => {
      settingsObj[item.key] = item.value;
    });
    res.json(settingsObj);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const settings = req.body;
    for (const key of Object.keys(settings)) {
      await prisma.settings.upsert({
        where: { key },
        update: { value: String(settings[key]) },
        create: { key, value: String(settings[key]) }
      });
    }
    const list = await prisma.settings.findMany();
    const settingsObj = {};
    list.forEach(item => {
      settingsObj[item.key] = item.value;
    });
    res.json(settingsObj);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ==========================================
   SQL DATABASE BACKUP API (pg_dump)
   ========================================== */
app.post('/api/backup', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const list = await prisma.settings.findMany();
    const settings = {};
    list.forEach(item => { settings[item.key] = item.value; });

    let backupFolder = getWritableBackupFolder(settings.backupFolder || 'D:\\Backups\\');
    const keepDays = parseInt(settings.backupKeepDays || '30');
    const cloudPath = settings.backupCloudPath || '';

    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) throw new Error("DATABASE_URL environment variable is not set");

    let username, password, host, port, dbName;
    try {
      const prefix = "postgresql://";
      if (!dbUrl.startsWith(prefix)) {
        throw new Error("DATABASE_URL must start with postgresql://");
      }
      
      const withoutPrefix = dbUrl.substring(prefix.length);
      const lastAtIndex = withoutPrefix.lastIndexOf('@');
      if (lastAtIndex === -1) {
        throw new Error("Invalid connection string: missing '@'");
      }
      
      const credentials = withoutPrefix.substring(0, lastAtIndex);
      const remainder = withoutPrefix.substring(lastAtIndex + 1);
      
      const colonIndex = credentials.indexOf(':');
      if (colonIndex === -1) {
        username = credentials;
        password = '';
      } else {
        username = credentials.substring(0, colonIndex);
        password = credentials.substring(colonIndex + 1);
      }
      
      const slashIndex = remainder.indexOf('/');
      if (slashIndex === -1) {
        throw new Error("Invalid connection string: missing database path");
      }
      
      const hostPort = remainder.substring(0, slashIndex);
      const dbPath = remainder.substring(slashIndex + 1);
      
      const portColonIndex = hostPort.indexOf(':');
      if (portColonIndex === -1) {
        host = hostPort;
        port = '5432';
      } else {
        host = hostPort.substring(0, portColonIndex);
        port = hostPort.substring(portColonIndex + 1);
      }
      
      const qIndex = dbPath.indexOf('?');
      dbName = qIndex === -1 ? dbPath : dbPath.substring(0, qIndex);
      
      console.log(`Successfully parsed connection details for backup: User=${username}, Host=${host}, Port=${port}, DB=${dbName}`);
    } catch (parseErr) {
      console.warn("Fast DATABASE_URL parsing failed, trying simple URL/regex:", parseErr.message);
      try {
        const parsedUrl = new URL(dbUrl);
        username = parsedUrl.username;
        password = parsedUrl.password;
        host = parsedUrl.hostname;
        port = parsedUrl.port || '5432';
        dbName = parsedUrl.pathname.replace(/^\//, '');
      } catch (urlErr) {
        const dbUriRegex = /postgresql:\/\/([^:]+):(.+)@([^:]+):(\d+)\/([^?]+)/;
        const match = dbUrl.match(dbUriRegex);
        if (!match) throw new Error("Could not parse DATABASE_URL connection details");
        username = match[1];
        password = match[2];
        host = match[3];
        port = match[4];
        dbName = match[5];
      }
    }

    const possiblePaths = [
      'pg_dump',
      'C:\\Program Files\\PostgreSQL\\19\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\16\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\15\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\14\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\13\\bin\\pg_dump.exe',
      'C:\\Program Files\\PostgreSQL\\12\\bin\\pg_dump.exe'
    ];

    let pgDumpPath = 'pg_dump';
    for (const p of possiblePaths) {
      if (p === 'pg_dump') continue;
      if (fs.existsSync(p)) {
        pgDumpPath = p;
        break;
      }
    }

    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-');
    const fileName = `amsam_db_backup_${timestamp}.sql`;
    const filePath = path.join(backupFolder, fileName);

    const env = { ...process.env, PGPASSWORD: decodeURIComponent(password) };
    const cmd = `"${pgDumpPath}" -h ${host} -p ${port} -U ${username} -d ${dbName} -f "${filePath}"`;

    exec(cmd, { env }, async (error, stdout, stderr) => {
      if (error) {
        console.error("pg_dump error:", error, stderr);
        return res.status(500).json({ error: `pg_dump failed: ${error.message}. Stderr: ${stderr}` });
      }

      // Run Excel backup manually to run alongside SQL backup
      try {
        await runExcelBackupScheduled(backupFolder, keepDays, cloudPath, now);
      } catch (excelErr) {
        console.error("Manual Excel backup failed during DB backup:", excelErr);
      }

      let cloudFilePath = '';
      if (cloudPath) {
        try {
          if (!fs.existsSync(cloudPath)) {
            fs.mkdirSync(cloudPath, { recursive: true });
          }
          cloudFilePath = path.join(cloudPath, fileName);
          fs.copyFileSync(filePath, cloudFilePath);
        } catch (copyErr) {
          console.error("Cloud backup copy failed:", copyErr);
        }
      }

      try {
        const files = fs.readdirSync(backupFolder);
        const nowMs = Date.now();
        files.forEach(f => {
          if ((f.startsWith('amsam_db_backup_') || f.startsWith('amsam_db_backup_scheduled_')) && f.endsWith('.sql')) {
            const fPath = path.join(backupFolder, f);
            const stats = fs.statSync(fPath);
            const ageDays = (nowMs - stats.mtimeMs) / (1000 * 60 * 60 * 24);
            if (ageDays > keepDays) {
              fs.unlinkSync(fPath);
            }
          }
        });
      } catch (pruneErr) {
        console.error("Error pruning old SQL backups:", pruneErr);
      }

      res.json({
        success: true,
        message: 'Backup completed successfully',
        filePath,
        cloudFilePath: cloudFilePath || 'Not configured'
      });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function sanitizeCellValue(val) {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'bigint') return val.toString();
  if (typeof val === 'number') {
    if (isNaN(val) || !isFinite(val)) return 0;
    return val;
  }
  if (typeof val === 'boolean') return val;
  if (typeof val === 'object') {
    if (typeof val.toNumber === 'function') return val.toNumber();
    if (val.constructor && val.constructor.name === 'Decimal') return parseFloat(val.toString());
    try {
      const jsonStr = JSON.stringify(val);
      return jsonStr.length > 30000 ? jsonStr.slice(0, 30000) : jsonStr;
    } catch (_) {
      return String(val).slice(0, 30000);
    }
  }
  const str = String(val);
  return str.length > 30000 ? str.slice(0, 30000) : str;
}

/* ==========================================
   EXCEL BACKUP & IMPORT/RESTORE API
   ========================================== */
app.get('/api/backup/excel', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const tables = [
      { name: 'User', model: prisma.user },
      { name: 'SalesPerson', model: prisma.salesPerson },
      { name: 'Brand', model: prisma.brand },
      { name: 'CementType', model: prisma.cementType },
      { name: 'Price', model: prisma.price },
      { name: 'Customer', model: prisma.customer },
      { name: 'Seller', model: prisma.seller },
      { name: 'Discount', model: prisma.discount },
      { name: 'DiscountProduct', model: prisma.discountProduct },
      { name: 'Sale', model: prisma.sale },
      { name: 'SaleItem', model: prisma.saleItem },
      { name: 'Purchase', model: prisma.purchase },
      { name: 'PurchaseItem', model: prisma.purchaseItem },
      { name: 'Transaction', model: prisma.transaction },
      { name: 'BankAccount', model: prisma.bankAccount },
      { name: 'DespatchLocation', model: prisma.despatchLocation },
      { name: 'Settings', model: prisma.settings },
      { name: 'AuditLog', model: prisma.auditLog }
    ];

    const wb = XLSX.utils.book_new();

    for (const t of tables) {
      try {
        if (!t.model || typeof t.model.findMany !== 'function') {
          console.warn(`[Excel Export] Model ${t.name} not found on Prisma client.`);
          continue;
        }
        const data = await t.model.findMany();
        const formatted = (data || []).map(row => {
          const copy = {};
          for (const k of Object.keys(row)) {
            copy[k] = sanitizeCellValue(row[k]);
          }
          return copy;
        });

        const ws = formatted.length > 0 
          ? XLSX.utils.json_to_sheet(formatted) 
          : XLSX.utils.aoa_to_sheet([['No Records']]);
        XLSX.utils.book_append_sheet(wb, ws, t.name);
      } catch (tblErr) {
        console.error(`[Excel Export] Error querying table ${t.name}:`, tblErr);
        const wsErr = XLSX.utils.aoa_to_sheet([['Error', tblErr.message || String(tblErr)]]);
        XLSX.utils.book_append_sheet(wb, wsErr, t.name);
      }
    }

    if (wb.SheetNames.length === 0) {
      const emptyWs = XLSX.utils.aoa_to_sheet([['Empty Backup']]);
      XLSX.utils.book_append_sheet(wb, emptyWs, 'Backup');
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    try {
      const list = await prisma.settings.findMany().catch(() => []);
      const settings = {};
      list.forEach(item => { settings[item.key] = item.value; });
      let backupFolder = getWritableBackupFolder(settings.backupFolder || 'D:\\Backups\\');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `amsam_excel_backup_${timestamp}.xlsx`;
      fs.writeFileSync(path.join(backupFolder, fileName), buf);
      
      const cloudPath = settings.backupCloudPath || '';
      if (cloudPath && fs.existsSync(cloudPath)) {
        fs.writeFileSync(path.join(cloudPath, fileName), buf);
      }
    } catch (saveErr) {
      console.error("[Excel Export] Failed to save local Excel backup copy:", saveErr);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=amsam_excel_backup.xlsx');
    return res.send(buf);
  } catch (err) {
    console.error("[Excel Export Error]:", err);
    return res.status(500).json({ error: err.message || 'Failed to export Excel backup.' });
  }
});

const excelSchemaDefinitions = {
  User: {
    ints: ['id'],
    booleans: ['isActive'],
    dates: ['createdAt', 'updatedAt'],
    strings: ['username', 'name', 'passwordHash', 'role']
  },
  SalesPerson: {
    ints: ['id'],
    booleans: ['isActive'],
    dates: ['createdAt', 'updatedAt'],
    strings: ['name'],
    nullableStrings: ['phone']
  },
  Brand: {
    ints: ['id'],
    strings: ['name', 'billCode'],
    nullableStrings: ['logo']
  },
  CementType: {
    ints: ['id', 'brandId', 'bagSizeKg', 'bagsPerTon', 'alertThreshold', 'openingStock'],
    strings: ['typeName'],
    nullableStrings: ['hsnCode']
  },
  Price: {
    ints: ['id', 'cementTypeId'],
    decimals: ['pricePerBag', 'pricePerTon'],
    dates: ['effectiveFrom']
  },
  Customer: {
    ints: ['id'],
    nullableInts: ['salespersonId'],
    strings: ['code', 'name', 'phone', 'address', 'customerType'],
    nullableStrings: ['phoneSecondary', 'gstin', 'notes'],
    decimals: ['creditLimit', 'openingBalance', 'balance'],
    booleans: ['isActive'],
    dates: ['createdAt', 'updatedAt']
  },
  Seller: {
    ints: ['id'],
    strings: ['code', 'name', 'phone', 'address'],
    nullableStrings: ['gstin', 'brandsSupplied', 'notes', 'email'],
    decimals: ['balance', 'openingBalance', 'debitLimit'],
    booleans: ['isActive'],
    dates: ['createdAt', 'updatedAt']
  },
  BankAccount: {
    ints: ['id'],
    strings: ['accountName', 'bankName', 'branch', 'accountNumber', 'ifscCode', 'type'],
    decimals: ['openingBalance'],
    dates: ['createdAt', 'updatedAt']
  },
  DespatchLocation: {
    ints: ['id', 'openingStock'],
    strings: ['name'],
    nullableStrings: ['address'],
    dates: ['createdAt']
  },
  Discount: {
    ints: ['id', 'sellerId'],
    strings: ['name', 'createdBy'],
    nullableStrings: ['despatchLocations'],
    decimals: ['discountVal'],
    dates: ['fromDate', 'toDate', 'createdAt']
  },
  DiscountProduct: {
    ints: ['id', 'discountId', 'cementTypeId']
  },
  Sale: {
    ints: ['id', 'customerId'],
    nullableInts: ['salespersonId'],
    strings: ['classification', 'entryNo', 'createdBy'],
    nullableStrings: ['notes', 'vehicleNo', 'remarks', 'despatchFrom'],
    decimals: ['totalAmount', 'freightRate', 'unloadingRate'],
    dates: ['date', 'createdAt']
  },
  SaleItem: {
    ints: ['id', 'saleId', 'cementTypeId', 'qtyBags'],
    decimals: ['qtyTons', 'ratePerBag', 'subtotal']
  },
  Purchase: {
    ints: ['id', 'sellerId'],
    nullableInts: ['customerId', 'discountId'],
    strings: ['classification', 'entryNo', 'vehicleNo', 'createdBy'],
    nullableStrings: ['invoiceNo', 'despatchFrom', 'notes', 'remarks'],
    decimals: ['totalAmount', 'discountedAmount'],
    dates: ['date', 'createdAt']
  },
  PurchaseItem: {
    ints: ['id', 'purchaseId', 'cementTypeId', 'qtyBags'],
    decimals: ['qtyTons', 'costPerBag', 'subtotal']
  },
  Transaction: {
    ints: ['id', 'customerId'],
    nullableInts: ['sellerId', 'bankAccountId'],
    strings: ['classification', 'mode', 'createdBy'],
    nullableStrings: ['bankName', 'reference', 'notes'],
    decimals: ['amount'],
    dates: ['date', 'createdAt']
  },
  Settings: {
    ints: ['id'],
    strings: ['key', 'value']
  },
  AuditLog: {
    ints: ['id'],
    nullableInts: ['userId'],
    strings: ['action', 'details'],
    dates: ['timestamp']
  }
};

function sanitizeImportRow(tableName, rawRow) {
  if (!rawRow || typeof rawRow !== 'object') return null;
  if (rawRow['No Records'] !== undefined || rawRow['Error'] !== undefined) return null;

  const def = excelSchemaDefinitions[tableName];
  if (!def) return null;

  const sanitized = {};
  let hasValidField = false;

  // 1. Integers
  (def.ints || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== '' && rawRow[f] !== null) {
      const parsed = parseInt(rawRow[f], 10);
      if (!isNaN(parsed)) {
        sanitized[f] = parsed;
        hasValidField = true;
      }
    }
  });

  // 2. Nullable Integers
  (def.nullableInts || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== '' && rawRow[f] !== null) {
      const parsed = parseInt(rawRow[f], 10);
      sanitized[f] = isNaN(parsed) ? null : parsed;
      if (!isNaN(parsed)) hasValidField = true;
    } else {
      sanitized[f] = null;
    }
  });

  // 3. Decimals
  (def.decimals || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== '' && rawRow[f] !== null) {
      const parsed = parseFloat(rawRow[f]);
      sanitized[f] = isNaN(parsed) ? 0 : parsed;
      hasValidField = true;
    } else {
      sanitized[f] = 0;
    }
  });

  // 4. Booleans
  (def.booleans || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== '' && rawRow[f] !== null) {
      const val = rawRow[f];
      sanitized[f] = val === true || String(val).toLowerCase() === 'true' || val === 1 || String(val) === '1';
      hasValidField = true;
    } else {
      sanitized[f] = true;
    }
  });

  // 5. Strings
  (def.strings || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== null) {
      sanitized[f] = String(rawRow[f]);
      hasValidField = true;
    } else {
      sanitized[f] = '';
    }
  });

  // 6. Nullable Strings
  (def.nullableStrings || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== null && String(rawRow[f]).trim() !== '') {
      sanitized[f] = String(rawRow[f]);
      hasValidField = true;
    } else {
      sanitized[f] = null;
    }
  });

  // 7. Dates
  (def.dates || []).forEach(f => {
    if (rawRow[f] !== undefined && rawRow[f] !== null && rawRow[f] !== '') {
      const d = new Date(rawRow[f]);
      sanitized[f] = isNaN(d.getTime()) ? new Date() : d;
      hasValidField = true;
    } else {
      sanitized[f] = new Date();
    }
  });

  return hasValidField ? sanitized : null;
}

app.post('/api/backup/excel/import', requireRole('Owner', 'Admin'), async (req, res) => {
  if (process.env.ALLOW_EXCEL_IMPORT === 'false') {
    return res.status(403).json({ error: 'Excel database import is disabled on this server for safety.' });
  }
  try {
    const { fileData, confirmOverwrite } = req.body || {};
    if (confirmOverwrite !== true) {
      return res.status(400).json({ error: 'Missing overwrite confirmation (confirmOverwrite: true).' });
    }
    if (!fileData) return res.status(400).json({ error: "Missing Excel fileData payload" });

    const buf = Buffer.from(fileData, 'base64');
    const wb = XLSX.read(buf, { type: 'buffer' });

    const requiredSheets = [
      'User', 'SalesPerson', 'Brand', 'CementType', 'Price', 'Customer', 'Seller',
      'Discount', 'DiscountProduct', 'Sale', 'SaleItem', 'Purchase', 'PurchaseItem',
      'Transaction', 'BankAccount', 'DespatchLocation', 'Settings', 'AuditLog'
    ];

    for (const sheetName of requiredSheets) {
      if (!wb.SheetNames.includes(sheetName)) {
        return res.status(400).json({ error: `Invalid backup. Missing required sheet: ${sheetName}` });
      }
    }

    console.log("Restoring database from Excel backup. Deleting old records...");

    // Clear all tables in dependency order
    await prisma.auditLog.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.saleItem.deleteMany();
    await prisma.sale.deleteMany();
    await prisma.purchaseItem.deleteMany();
    await prisma.purchase.deleteMany();
    await prisma.discountProduct.deleteMany();
    await prisma.discount.deleteMany();
    await prisma.price.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.seller.deleteMany();
    await prisma.bankAccount.deleteMany();
    await prisma.despatchLocation.deleteMany();
    await prisma.cementType.deleteMany();
    await prisma.brand.deleteMany();
    await prisma.salesPerson.deleteMany();
    await prisma.user.deleteMany();
    await prisma.settings.deleteMany();

    const insertOrder = [
      { name: 'User', model: prisma.user },
      { name: 'SalesPerson', model: prisma.salesPerson },
      { name: 'Brand', model: prisma.brand },
      { name: 'CementType', model: prisma.cementType },
      { name: 'Price', model: prisma.price },
      { name: 'Customer', model: prisma.customer },
      { name: 'Seller', model: prisma.seller },
      { name: 'BankAccount', model: prisma.bankAccount },
      { name: 'DespatchLocation', model: prisma.despatchLocation },
      { name: 'Discount', model: prisma.discount },
      { name: 'DiscountProduct', model: prisma.discountProduct },
      { name: 'Sale', model: prisma.sale },
      { name: 'SaleItem', model: prisma.saleItem },
      { name: 'Purchase', model: prisma.purchase },
      { name: 'PurchaseItem', model: prisma.purchaseItem },
      { name: 'Transaction', model: prisma.transaction },
      { name: 'Settings', model: prisma.settings },
      { name: 'AuditLog', model: prisma.auditLog }
    ];

    for (const table of insertOrder) {
      const sheet = wb.Sheets[table.name];
      if (!sheet) continue;
      const rows = XLSX.utils.sheet_to_json(sheet);
      if (!rows || rows.length === 0) continue;

      const validRows = [];
      for (const r of rows) {
        const clean = sanitizeImportRow(table.name, r);
        if (clean) validRows.push(clean);
      }

      if (validRows.length > 0) {
        const batchSize = 500;
        for (let i = 0; i < validRows.length; i += batchSize) {
          const batch = validRows.slice(i, i + batchSize);
          await table.model.createMany({ data: batch });
        }
        console.log(`Successfully restored ${validRows.length} rows to ${table.name}`);
      }
    }

    // Reset Postgres sequences safely
    for (const tableName of requiredSheets) {
      try {
        const seqCheck = await prisma.$queryRawUnsafe(`SELECT pg_get_serial_sequence('"${tableName}"', 'id') as seq_name`).catch(() => []);
        if (seqCheck && seqCheck[0] && seqCheck[0].seq_name) {
          const seqName = seqCheck[0].seq_name;
          await prisma.$executeRawUnsafe(`SELECT setval('${seqName}', COALESCE((SELECT MAX(id) FROM "${tableName}"), 1), true)`);
        }
      } catch (seqErr) {
        console.warn(`Sequence reset skipped for table ${tableName}:`, seqErr.message);
      }
    }

    // Recalculate customer balances to ensure they are correct (including freight and unloading)
    try {
      const customers = await prisma.customer.findMany({
        include: {
          sales: {
            include: {
              items: true
            }
          },
          transactions: true
        }
      });
      for (const customer of customers) {
        if (customer.id === 1) continue; // Skip cash customer
        const openingBalance = parseFloat(customer.openingBalance || 0);
        let totalSalesWithFU = 0;
        for (const sale of customer.sales) {
          const cementAmt = parseFloat(sale.totalAmount || 0);
          const totalBags = sale.items.reduce((sum, item) => sum + (item.qtyBags || 0), 0);
          const freightRate = parseFloat(sale.freightRate || 0);
          const unloadingRate = parseFloat(sale.unloadingRate || 0);
          const totalFU = totalBags * (freightRate + unloadingRate);
          totalSalesWithFU += (cementAmt + totalFU);
        }
        const totalReceipts = customer.transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
        const newBalance = openingBalance + totalSalesWithFU - totalReceipts;
        await prisma.customer.update({
          where: { id: customer.id },
          data: { balance: newBalance }
        });
      }
      console.log("Recalculated all customer balances successfully after restore.");
    } catch (recalcErr) {
      console.error("Failed to recalculate customer balances after restore:", recalcErr);
    }

    // Recalculate supplier balances to ensure they are correct (including discounts and payments)
    try {
      const sellers = await prisma.seller.findMany({
        include: {
          purchases: true,
          transactions: { where: { classification: 'SELLER_PAYMENT' } },
          discounts: true
        }
      });
      for (const seller of sellers) {
        const openingBalance = parseFloat(seller.openingBalance || 0);
        const totalPurchases = seller.purchases.reduce((sum, p) => sum + parseFloat(p.totalAmount || 0), 0);
        const totalPayments = seller.transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
        const totalDiscounts = (seller.discounts || []).reduce((sum, d) => sum + parseFloat(d.discountVal || 0), 0);
        const newBalance = openingBalance + totalPurchases - totalPayments - totalDiscounts;
        await prisma.seller.update({
          where: { id: seller.id },
          data: { balance: newBalance }
        });
      }
      console.log("Recalculated all supplier balances successfully after restore.");
    } catch (sellerRecalcErr) {
      console.error("Failed to recalculate supplier balances after restore:", sellerRecalcErr);
    }

    res.json({ success: true, message: 'Database restored successfully from Excel' });
  } catch (err) {
    console.error("Excel import restore error:", err);
    res.status(500).json({ error: `Restore execution failed: ${err.message}` });
  }
});

/* ==========================================
   SCHEDULED BACKUP RUNNER (INTERVAL TASK)
   ========================================== */
async function runExcelBackupScheduled(backupFolder, keepDays, cloudPath, now) {
  try {
    const tables = [
      { name: 'User', model: prisma.user },
      { name: 'SalesPerson', model: prisma.salesPerson },
      { name: 'Brand', model: prisma.brand },
      { name: 'CementType', model: prisma.cementType },
      { name: 'Price', model: prisma.price },
      { name: 'Customer', model: prisma.customer },
      { name: 'Seller', model: prisma.seller },
      { name: 'Discount', model: prisma.discount },
      { name: 'DiscountProduct', model: prisma.discountProduct },
      { name: 'Sale', model: prisma.sale },
      { name: 'SaleItem', model: prisma.saleItem },
      { name: 'Purchase', model: prisma.purchase },
      { name: 'PurchaseItem', model: prisma.purchaseItem },
      { name: 'Transaction', model: prisma.transaction },
      { name: 'BankAccount', model: prisma.bankAccount },
      { name: 'DespatchLocation', model: prisma.despatchLocation },
      { name: 'Settings', model: prisma.settings },
      { name: 'AuditLog', model: prisma.auditLog }
    ];

    const wb = XLSX.utils.book_new();

    for (const t of tables) {
      try {
        if (!t.model || typeof t.model.findMany !== 'function') continue;
        const data = await t.model.findMany();
        const formatted = (data || []).map(row => {
          const copy = {};
          for (const k of Object.keys(row)) {
            copy[k] = sanitizeCellValue(row[k]);
          }
          return copy;
        });
        const ws = formatted.length > 0 
          ? XLSX.utils.json_to_sheet(formatted) 
          : XLSX.utils.aoa_to_sheet([['No Records']]);
        XLSX.utils.book_append_sheet(wb, ws, t.name);
      } catch (tblErr) {
        console.error(`[Scheduled Backup] Error querying table ${t.name}:`, tblErr);
      }
    }

    if (wb.SheetNames.length === 0) {
      const emptyWs = XLSX.utils.aoa_to_sheet([['Empty Backup']]);
      XLSX.utils.book_append_sheet(wb, emptyWs, 'Backup');
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const timestamp = now.toISOString().replace(/[:.]/g, '-');
    const fileName = `amsam_excel_backup_scheduled_${timestamp}.xlsx`;
    const filePath = path.join(backupFolder, fileName);

    fs.writeFileSync(filePath, buf);
    console.log(`[Scheduled Backup] Excel Backup Succeeded. Saved to: ${filePath}`);

    if (cloudPath && fs.existsSync(cloudPath)) {
      try {
        fs.writeFileSync(path.join(cloudPath, fileName), buf);
      } catch (cloudErr) {
        console.error("[Scheduled Backup] Excel Cloud copy failed:", cloudErr);
      }
    }

    try {
      const files = fs.readdirSync(backupFolder);
      const nowMs = Date.now();
      files.forEach(f => {
        if (f.startsWith('amsam_excel_backup_') && f.endsWith('.xlsx')) {
          const fPath = path.join(backupFolder, f);
          const stats = fs.statSync(fPath);
          const ageDays = (nowMs - stats.mtimeMs) / (1000 * 60 * 60 * 24);
          if (ageDays > keepDays) {
            fs.unlinkSync(fPath);
          }
        }
      });
    } catch (pruneErr) {
      console.error("[Scheduled Backup] Pruning old Excel backups failed:", pruneErr);
    }
  } catch (err) {
    console.error("[Scheduled Backup] Excel backup execution failed:", err);
  }
}

let lastBackupDateStr = '';

setInterval(async () => {
  try {
    const list = await prisma.settings.findMany();
    const settings = {};
    list.forEach(item => { settings[item.key] = item.value; });

    const backupTime = settings.backupTime;
    if (!backupTime) return;

    const now = new Date();
    const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayDateStr = getLocalDateString();

    if (currentHHMM === backupTime && lastBackupDateStr !== todayDateStr) {
      lastBackupDateStr = todayDateStr; // Lock to prevent repeat execution in the same minute
      console.log(`[Scheduled Backup] Current time (${currentHHMM}) matches scheduled backup time (${backupTime}). Running pg_dump & Excel backups...`);
      let backupFolder = getWritableBackupFolder(settings.backupFolder || 'D:\\Backups\\');
      const keepDays = parseInt(settings.backupKeepDays || '30');
      const cloudPath = settings.backupCloudPath || '';

      // 1. Run Excel backup
      runExcelBackupScheduled(backupFolder, keepDays, cloudPath, now);

      // 2. Run SQL pg_dump backup
      const dbUrl = process.env.DATABASE_URL;
      if (!dbUrl) return;

      let username, password, host, port, dbName;
      try {
        const parsedUrl = new URL(dbUrl);
        username = parsedUrl.username;
        password = parsedUrl.password;
        host = parsedUrl.hostname;
        port = parsedUrl.port || '5432';
        dbName = parsedUrl.pathname.replace(/^\//, '');
      } catch (urlErr) {
        const dbUriRegex = /postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/([^?]+)/;
        const match = dbUrl.match(dbUriRegex);
        if (!match) return;
        username = match[1];
        password = match[2];
        host = match[3];
        port = match[4];
        dbName = match[5];
      }

      const possiblePaths = [
        'pg_dump',
        'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\16\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\15\\bin\\pg_dump.exe',
        'C:\\Program Files\\PostgreSQL\\14\\bin\\pg_dump.exe'
      ];

      let pgDumpPath = 'pg_dump';
      for (const p of possiblePaths) {
        if (p === 'pg_dump') continue;
        if (fs.existsSync(p)) {
          pgDumpPath = p;
          break;
        }
      }

      const timestamp = now.toISOString().replace(/[:.]/g, '-');
      const fileName = `amsam_db_backup_scheduled_${timestamp}.sql`;
      const filePath = path.join(backupFolder, fileName);

      const env = { ...process.env, PGPASSWORD: decodeURIComponent(password) };
      const cmd = `"${pgDumpPath}" -h ${host} -p ${port} -U ${username} -d ${dbName} -f "${filePath}"`;

      exec(cmd, { env }, (error, stdout, stderr) => {
        if (error) {
          console.error("[Scheduled Backup] pg_dump failed:", error, stderr);
          return;
        }
        console.log(`[Scheduled Backup] SQL Succeeded. Saved to: ${filePath}`);

        if (cloudPath && fs.existsSync(cloudPath)) {
          try {
            fs.copyFileSync(filePath, path.join(cloudPath, fileName));
          } catch (cloudErr) {
            console.error("[Scheduled Backup] SQL Cloud copy failed:", cloudErr);
          }
        }

        try {
          const files = fs.readdirSync(backupFolder);
          const nowMs = Date.now();
          files.forEach(f => {
            if ((f.startsWith('amsam_db_backup_') || f.startsWith('amsam_db_backup_scheduled_')) && f.endsWith('.sql')) {
              const fPath = path.join(backupFolder, f);
              const stats = fs.statSync(fPath);
              const ageDays = (nowMs - stats.mtimeMs) / (1000 * 60 * 60 * 24);
              if (ageDays > keepDays) {
                fs.unlinkSync(fPath);
              }
            }
          });
        } catch (pruneErr) {
          console.error("[Scheduled Backup] Pruning old SQL backups failed:", pruneErr);
        }
      });
    }
  } catch (err) {
    console.error("[Scheduled Backup Runner Error]:", err);
  }
}, 60000);

/* ==========================================
   BALANCE SYNCHRONIZATION & RECALCULATION
   Automatically verifies and syncs Customer & Supplier balances
   ========================================== */
async function recalculateAllBalances() {
  try {
    console.log("🔄 Starting automatic customer & supplier balance recalculation...");
    
    // 1. Recalculate customer balances
    const customers = await prisma.customer.findMany({
      include: {
        sales: { include: { items: true } },
        transactions: true
      }
    });

    let custUpdated = 0;
    for (const customer of customers) {
      if (customer.id === 1) continue; // Skip Cash customer
      const openingBalance = parseFloat(customer.openingBalance || 0);

      let totalSalesWithFU = 0;
      for (const sale of customer.sales) {
        const cementAmt = parseFloat(sale.totalAmount || 0);
        const totalBags = (sale.items || []).reduce((sum, item) => sum + (item.qtyBags || 0), 0);
        const freightRate = parseFloat(sale.freightRate || 0);
        const unloadingRate = parseFloat(sale.unloadingRate || 0);
        const totalFU = totalBags * (freightRate + unloadingRate);
        totalSalesWithFU += (cementAmt + totalFU);
      }

      const totalReceipts = (customer.transactions || []).reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
      const newBalance = openingBalance + totalSalesWithFU - totalReceipts;
      const oldBalance = parseFloat(customer.balance || 0);

      if (Math.abs(newBalance - oldBalance) > 0.01) {
        await prisma.customer.update({
          where: { id: customer.id },
          data: { balance: newBalance }
        });
        custUpdated++;
      }
    }

    // 2. Recalculate supplier balances
    const sellers = await prisma.seller.findMany({
      include: {
        purchases: { include: { items: true } },
        transactions: { where: { classification: 'SELLER_PAYMENT' } },
        discounts: true
      }
    });

    let sellerUpdated = 0;
    for (const seller of sellers) {
      const openingBalance = parseFloat(seller.openingBalance || 0);
      const totalPurchases = (seller.purchases || []).reduce((sum, p) => sum + parseFloat(p.totalAmount || 0), 0);
      const totalPayments = (seller.transactions || []).reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
      const totalDiscounts = (seller.discounts || []).reduce((sum, d) => sum + parseFloat(d.discountVal || 0), 0);

      const newBalance = openingBalance + totalPurchases - totalPayments - totalDiscounts;
      const oldBalance = parseFloat(seller.balance || 0);

      if (Math.abs(newBalance - oldBalance) > 0.01) {
        await prisma.seller.update({
          where: { id: seller.id },
          data: { balance: newBalance }
        });
        sellerUpdated++;
      }
    }

    console.log(`✅ Automatic balance recalculation complete: ${custUpdated} customers updated, ${sellerUpdated} suppliers updated.`);
    return { success: true, custUpdated, sellerUpdated };
  } catch (err) {
    console.error("❌ Error during automatic balance recalculation:", err);
    return { success: false, error: err.message };
  }
}

app.post('/api/system/recalculate-balances', requireRole('Owner', 'Admin'), async (req, res) => {
  try {
    const result = await recalculateAllBalances();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error occurred' });
});

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await initializeDatabase();
  await initializeSettings();
  await recalculateAllBalances();
});
