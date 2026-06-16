/**
 * Creates an admin user in Supabase Auth and sets role=admin in profiles.
 * Usage: node scripts/create-admin.mjs
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env');
if (existsSync(envPath)) {
  readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
    const t = line.trim();
    if (!t || t.startsWith('#')) return;
    const eq = t.indexOf('=');
    if (eq > 0 && !process.env[t.slice(0, eq)]) process.env[t.slice(0, eq)] = t.slice(eq + 1);
  });
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://txsvllmhonsststpqbxw.supabase.co';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2] || process.env.ADMIN_EMAIL || 'admin@officekit.com';
const password = process.argv[3] || process.env.ADMIN_PASSWORD || 'OfficeKit@2026';

if (!SERVICE_ROLE_KEY) {
  console.error('Error: Set SUPABASE_SERVICE_ROLE_KEY environment variable');
  process.exit(1);
}

if (!email || !password) {
  console.error('Usage: node scripts/create-admin.mjs <email> <password>');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { role: 'admin' },
});

if (error) {
  console.error('Failed to create user:', error.message);
  process.exit(1);
}

const userId = data.user.id;

const { error: profileError } = await supabase
  .from('profiles')
  .upsert({ id: userId, email, password, role: 'admin' });

if (profileError) {
  console.error('User created but profile update failed:', profileError.message);
  process.exit(1);
}

console.log(`Admin user created: ${email} (${userId})`);
