const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'platform.db');

let dbInstance = null;

function getDb(inMemory = false) {
  if (dbInstance && !inMemory) return dbInstance;

  if (!inMemory) {
    const dbDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
  }

  const db = new DatabaseSync(inMemory ? ':memory:' : DB_PATH);
  
  // Pragmas for performance and data integrity
  db.exec('PRAGMA foreign_keys = ON;');

  // Schema Initialization
  db.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      custom_domain TEXT UNIQUE,
      logo_url TEXT,
      primary_color TEXT DEFAULT '#1E40AF',
      contact_email TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      settings_json TEXT DEFAULT '{}',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      phone_number TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE,
      full_name TEXT NOT NULL,
      is_platform_root INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_tenants (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT CHECK(role IN ('SUPER_ADMIN', 'INSTITUTE_ADMIN', 'FACULTY', 'STUDENT', 'PARENT')) NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(tenant_id, user_id, role)
    );

    CREATE TABLE IF NOT EXISTS user_device_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      hardware_id TEXT NOT NULL,
      device_model TEXT NOT NULL,
      os_version TEXT NOT NULL,
      jwt_session_id TEXT UNIQUE NOT NULL,
      is_active INTEGER DEFAULT 1,
      last_active_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parent_student_mappings (
      id TEXT PRIMARY KEY,
      parent_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(parent_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      subject TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS batch_enrollments (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      roll_number TEXT,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(batch_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      batch_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT CHECK(status IN ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED')) DEFAULT 'PRESENT',
      source TEXT CHECK(source IN ('MANUAL', 'LIVE_STREAM_SYNC', 'BIOMETRIC_QR')) DEFAULT 'MANUAL',
      join_duration_seconds INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(batch_id, student_id, date)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      file_url TEXT,
      due_date TEXT NOT NULL,
      max_marks INTEGER DEFAULT 100,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      file_url TEXT,
      obtained_marks REAL,
      feedback TEXT,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(assignment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      thumbnail_url TEXT,
      price REAL DEFAULT 0.0,
      is_published INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER DEFAULT 0,
      is_free_trial INTEGER DEFAULT 0,
      video_url TEXT NOT NULL,
      encryption_key_id TEXT NOT NULL,
      duration_seconds INTEGER DEFAULT 0,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tests (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      batch_id TEXT,
      title TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      total_marks REAL NOT NULL,
      positive_marks REAL DEFAULT 4.0,
      negative_marks REAL DEFAULT 1.0,
      instructions TEXT,
      starts_at TEXT,
      ends_at TEXT,
      is_published INTEGER DEFAULT 1,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS test_questions (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      question_text TEXT NOT NULL,
      question_type TEXT CHECK(question_type IN ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'NUMERICAL')) DEFAULT 'SINGLE_CHOICE',
      options_json TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      solution_text TEXT,
      marks REAL DEFAULT 4.0,
      negative_marks REAL DEFAULT 1.0,
      order_index INTEGER DEFAULT 0,
      FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_submissions (
      id TEXT PRIMARY KEY,
      test_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      status TEXT CHECK(status IN ('IN_PROGRESS', 'SUBMITTED', 'EVALUATED')) DEFAULT 'IN_PROGRESS',
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      submitted_at DATETIME,
      total_score REAL,
      percentile REAL,
      rank INTEGER,
      answers_json TEXT DEFAULT '{}',
      FOREIGN KEY (test_id) REFERENCES tests(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(test_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS fee_structures (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      batch_id TEXT,
      title TEXT NOT NULL,
      total_amount REAL NOT NULL,
      plan_type TEXT CHECK(plan_type IN ('LUMP_SUM', 'RECURRING_MONTHLY', 'INSTALLMENT_SCHEDULE')) DEFAULT 'LUMP_SUM',
      installments_json TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      fee_structure_id TEXT,
      invoice_number TEXT UNIQUE NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0.0,
      due_date TEXT NOT NULL,
      status TEXT CHECK(status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED')) DEFAULT 'UNPAID',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (fee_structure_id) REFERENCES fee_structures(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      gateway_ref_id TEXT UNIQUE NOT NULL,
      idempotency_key TEXT UNIQUE NOT NULL,
      amount REAL NOT NULL,
      payment_provider TEXT DEFAULT 'RAZORPAY',
      status TEXT CHECK(status IN ('INITIATED', 'SUCCESS', 'FAILED', 'REFUNDED')) DEFAULT 'SUCCESS',
      payload_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      batch_id TEXT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      priority TEXT CHECK(priority IN ('NORMAL', 'IMPORTANT', 'URGENT')) DEFAULT 'NORMAL',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS import_logs (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      import_type TEXT CHECK(import_type IN ('QUESTIONS', 'STUDENTS')) NOT NULL,
      file_name TEXT NOT NULL,
      target_id TEXT,
      imported_count INTEGER DEFAULT 0,
      skipped_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_accounts (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admin_folders (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      folder_type TEXT CHECK(folder_type IN ('COURSE', 'QUIZ', 'EXAM', 'GENERAL')) DEFAULT 'GENERAL',
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      color TEXT DEFAULT '#2563eb',
      parent_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_id) REFERENCES admin_folders(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS admin_folder_materials (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      folder_id TEXT NOT NULL,
      title TEXT NOT NULL,
      item_type TEXT CHECK(item_type IN ('NOTE', 'LINK')) DEFAULT 'NOTE',
      content TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
      FOREIGN KEY (folder_id) REFERENCES admin_folders(id) ON DELETE CASCADE
    );
  `);

  // Safe migrations for existing platform.db files
  function ensureColumn(tableName, columnName, columnDef) {
    const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
    if (!cols.some(c => c.name === columnName)) {
      db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef};`);
    }
  }

  ensureColumn('tests', 'kind', "TEXT DEFAULT 'EXAM'");
  ensureColumn('tests', 'share_code', 'TEXT');
  ensureColumn('tests', 'is_share_enabled', 'INTEGER DEFAULT 0');
  ensureColumn('tests', 'allow_retake', 'INTEGER DEFAULT 0');
  ensureColumn('courses', 'category', "TEXT DEFAULT 'General'");
  ensureColumn('courses', 'instructor', "TEXT DEFAULT ''");
  ensureColumn('lessons', 'content_notes', "TEXT DEFAULT ''");
  ensureColumn('users', 'guardian_phone', "TEXT DEFAULT ''");
  ensureColumn('users', 'password_hash', 'TEXT');
  ensureColumn('courses', 'folder_id', 'TEXT');
  ensureColumn('tests', 'folder_id', 'TEXT');
  ensureColumn('transactions', 'payment_mode', "TEXT DEFAULT 'ONLINE'");
  ensureColumn('transactions', 'notes', "TEXT DEFAULT ''");

  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_tests_share_code ON tests(share_code) WHERE share_code IS NOT NULL;`);

  // Branding migration for existing databases (preserves all data & tenant IDs/slugs)
  db.prepare(`
    UPDATE tenants
    SET name = 'Arpan Digital Education'
    WHERE id = 'ten-zenith-001' AND name = 'Zenith IIT-JEE Academy'
  `).run();

  if (!inMemory) dbInstance = db;
  return db;
}

module.exports = { getDb };
