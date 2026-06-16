/**
 * Remote setup via Supabase REST + Auth APIs (no direct Postgres required).
 * Run after pasting supabase/complete_setup.sql in Supabase SQL Editor.
 * Usage: node scripts/setup-remote.mjs
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadEnv() {
  const envPath = join(root, '.env');
  if (!existsSync(envPath)) {
    console.error('Missing .env file.');
    process.exit(1);
  }
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0 && !process.env[trimmed.slice(0, eq)]) {
      process.env[trimmed.slice(0, eq)] = trimmed.slice(eq + 1);
    }
  }
}

loadEnv();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@officekit.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'OfficeKit@2026';

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
};

async function api(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, { ...options, headers: { ...headers, ...options.headers } });
  const text = await res.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const msg = typeof body === 'object' ? body.message || JSON.stringify(body) : body;
    throw new Error(`${res.status} ${path}: ${msg}`);
  }
  return body;
}

console.log('\n=== OfficeKit Remote Setup ===\n');

console.log('1. Ensuring admin user...');
const usersRes = await api('/auth/v1/admin/users');
const existing = usersRes.users?.find((u) => u.email === ADMIN_EMAIL);
let adminId = existing?.id;

if (existing) {
  await api(`/auth/v1/admin/users/${existing.id}`, {
    method: 'PUT',
    body: JSON.stringify({ password: ADMIN_PASSWORD, email_confirm: true, user_metadata: { role: 'admin' } }),
  });
  console.log(`   ~ Admin updated: ${ADMIN_EMAIL}`);
} else {
  const created = await api('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { role: 'admin' },
    }),
  });
  adminId = created.user?.id || created.id;
  console.log(`   ✓ Admin created: ${ADMIN_EMAIL}`);
}

if (adminId) {
  try {
    await api('/rest/v1/profiles', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ id: adminId, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' }),
    });
    console.log('   ✓ Admin profile set to role=admin');
  } catch (err) {
    console.warn('   ⚠ Profile upsert failed:', err.message);
    console.warn('     Run supabase/complete_setup.sql in Supabase SQL Editor first.');
  }
}

console.log('\n2. Seeding sample videos...');
let videoCount = 0;
try {
  const countRes = await fetch(`${SUPABASE_URL}/rest/v1/videos?select=id`, {
    headers: { ...headers, Prefer: 'count=exact' },
  });
  videoCount = Number(countRes.headers.get('content-range')?.split('/')[1] || 0);
} catch {
  videoCount = 0;
}

if (videoCount > 0) {
  console.log(`   ~ ${videoCount} videos already exist, skipping seed.`);
} else {
  const SAMPLE_VIDEO = 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
  const SAMPLE_THUMB =
    'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800';

  const samples = [
    {
      title: 'How to Apply Leave',
      category: 'Leave Management',
      description: 'Learn how to submit a leave request through the employee portal.',
      questions: ['How to apply leave?', 'I need to request vacation', 'How do I take time off?'],
    },
    {
      title: 'Approving Team Attendance',
      category: 'Attendance',
      description: 'A guide for managers to review and approve daily attendance.',
      questions: ['How to approve attendance?', 'Review team timesheets', 'Fix missing punch in'],
    },
    {
      title: 'Processing Monthly Payroll',
      category: 'Payroll',
      description: 'Step-by-step instructions for running the monthly payroll batch.',
      questions: ['How to process payroll?', 'Run monthly salary', 'Generate payslips'],
    },
  ];

  for (const sample of samples) {
    const video = await api('/rest/v1/videos?select=*', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        title: sample.title,
        category: sample.category,
        subcategory: 'General',
        description: sample.description,
        detailed_description: sample.description,
        video_url: SAMPLE_VIDEO,
        thumbnail: SAMPLE_THUMB,
        status: 'Published',
        tags: [],
      }),
    });
    const row = Array.isArray(video) ? video[0] : video;
    await api('/rest/v1/question_mappings', {
      method: 'POST',
      body: JSON.stringify(sample.questions.map((q) => ({ video_id: row.id, question: q }))),
    });
    console.log(`   ✓ ${sample.title}`);
  }
}

console.log('\n=== Setup Complete ===');
console.log(`\nAdmin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
console.log('Run: npm run dev\n');
