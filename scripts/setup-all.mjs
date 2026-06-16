/**
 * Full setup: run migrations, create admin, seed sample videos.
 * Usage: node scripts/setup-all.mjs
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadEnv() {
  const envPath = join(root, '.env');
  if (!existsSync(envPath)) {
    console.error('Missing .env file. Copy .env.example to .env first.');
    process.exit(1);
  }
  const lines = readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const key = trimmed.slice(0, eq);
      const val = trimmed.slice(eq + 1);
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

loadEnv();

const DATABASE_URL = process.env.DATABASE_URL;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@officekit.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'OfficeKit@2026';

console.log('\n=== OfficeKit Setup ===\n');

// Step 1: Run migrations
if (!DATABASE_URL || DATABASE_URL.includes('YOUR_PASSWORD')) {
  console.warn('⚠ DATABASE_URL not set — skip SQL migration.');
  console.warn('  Run migrations manually in Supabase SQL Editor.\n');
} else {
  console.log('1. Running database migrations...');
  try {
    const { default: pg } = await import('pg');
    const client = new pg.Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
    await client.connect();
    const migrations = [
      '001_initial_schema.sql',
      '002_fix_search_and_suggestions.sql',
      '003_grants_and_permissions.sql',
    ];
    const { readFileSync } = await import('fs');
    const { join } = await import('path');
    for (const file of migrations) {
      const sql = readFileSync(join(root, 'supabase/migrations', file), 'utf8');
      try {
        await client.query(sql);
        console.log(`   ✓ ${file}`);
      } catch (err) {
        if (err.message?.includes('already exists')) {
          console.log(`   ~ ${file} (already applied)`);
        } else {
          console.error(`   ✗ ${file}:`, err.message?.slice(0, 120));
        }
      }
    }
    await client.end();
  } catch (err) {
    console.error('   ✗ Migration failed:', err.message);
    console.warn('   Paste SQL files into Supabase → SQL Editor manually.\n');
  }
}

// Step 2: Create admin user
if (!SERVICE_KEY || SERVICE_KEY.includes('your_')) {
  console.warn('\n⚠ SUPABASE_SERVICE_ROLE_KEY not set — skip admin creation.');
  console.warn('  Set it in .env and run: node scripts/create-admin.mjs\n');
} else {
  console.log('\n2. Creating admin user...');
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: existing } = await supabase.auth.admin.listUsers();
  const found = existing?.users?.find((u) => u.email === ADMIN_EMAIL);

  if (found) {
    await supabase.auth.admin.updateUserById(found.id, { password: ADMIN_PASSWORD });
    await supabase.from('profiles').upsert({ id: found.id, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
    console.log(`   ~ Admin exists, password reset: ${ADMIN_EMAIL}`);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { role: 'admin' },
    });
    if (error) {
      console.error('   ✗', error.message);
    } else {
      await supabase.from('profiles').upsert({ id: data.user.id, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
      console.log(`   ✓ Admin created: ${ADMIN_EMAIL}`);
      console.log(`   ✓ Password: ${ADMIN_PASSWORD}`);
    }
  }
}

// Step 3: Seed sample data
if (!SERVICE_KEY || SERVICE_KEY.includes('your_')) {
  console.warn('\n⚠ Skip seed data (no service key).\n');
} else {
  console.log('\n3. Seeding sample videos...');
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { count } = await supabase.from('videos').select('*', { count: 'exact', head: true });
  if (count && count > 0) {
    console.log(`   ~ ${count} videos already exist, skipping seed.`);
  } else {
    const SAMPLE_VIDEO =
      'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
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
      const { data: video, error } = await supabase
        .from('videos')
        .insert({
          title: sample.title,
          category: sample.category,
          subcategory: 'General',
          description: sample.description,
          detailed_description: sample.description,
          video_url: SAMPLE_VIDEO,
          thumbnail: SAMPLE_THUMB,
          status: 'Published',
          tags: [],
        })
        .select()
        .single();

      if (error) {
        console.error(`   ✗ ${sample.title}:`, error.message);
        continue;
      }

      await supabase.from('question_mappings').insert(
        sample.questions.map((q) => ({ video_id: video.id, question: q }))
      );
      console.log(`   ✓ ${sample.title}`);
    }
  }
}

console.log('\n=== Setup Complete ===');
console.log('\nAdmin login:');
console.log(`  Email:    ${ADMIN_EMAIL}`);
console.log(`  Password: ${ADMIN_PASSWORD}`);
console.log('\nRun: npm run dev');
console.log('  Public:  http://localhost:5173');
console.log('  Admin:   http://localhost:5173/admin/login\n');
