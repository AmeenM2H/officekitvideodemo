/**
 * Run SQL migrations using Node pg client (no psql required).
 * Usage: node scripts/run-migration.mjs
 */
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadEnv() {
  const envPath = join(root, '.env');
  if (!existsSync(envPath)) return;
  readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
    const t = line.trim();
    if (!t || t.startsWith('#')) return;
    const eq = t.indexOf('=');
    if (eq > 0 && !process.env[t.slice(0, eq)]) process.env[t.slice(0, eq)] = t.slice(eq + 1);
  });
}

loadEnv();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL not set in .env');
  process.exit(1);
}

const client = new pg.Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
await client.connect();

const migrations = [
  '001_initial_schema.sql',
  '002_fix_search_and_suggestions.sql',
  '003_grants_and_permissions.sql',
  '004_profile_password_auth.sql',
];

for (const file of migrations) {
  const sql = readFileSync(join(root, 'supabase/migrations', file), 'utf8');
  try {
    await client.query(sql);
    console.log(`✓ ${file}`);
  } catch (err) {
    if (err.message?.includes('already exists')) {
      console.log(`~ ${file} (already applied)`);
    } else {
      console.error(`✗ ${file}:`, err.message);
    }
  }
}

await client.end();
console.log('Migrations done.');
