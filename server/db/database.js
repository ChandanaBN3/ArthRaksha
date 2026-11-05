import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import fs from 'node:fs'
import bcrypt from 'bcryptjs'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dataDir = path.join(__dirname, '..', 'data')
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

const dbPath = path.join(dataDir, 'arthraksha.db')
export const db = new DatabaseSync(dbPath)

// Initialize Schema

export function initDatabase() {
  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      preferred_language TEXT NOT NULL DEFAULT 'en',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('credit', 'debit')),
      status TEXT NOT NULL DEFAULT 'Completed',
      anomaly_flag INTEGER NOT NULL DEFAULT 0,
      anomaly_reason TEXT,
      initials TEXT,
      color TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT,
      risk_level TEXT NOT NULL CHECK(risk_level IN ('high', 'medium', 'low', 'info')),
      status TEXT NOT NULL DEFAULT 'needs_review' CHECK(status IN ('needs_review', 'under_investigation', 'dismissed', 'confirmed_fraud')),
      details_json TEXT,
      analyst_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS message_analyses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      message_text TEXT NOT NULL,
      risk_category TEXT NOT NULL,
      risk_score INTEGER NOT NULL,
      indicators_json TEXT,
      explanation TEXT,
      recommendations_json TEXT,
      sources_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recovery_checklist (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS agent_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      trace_id TEXT NOT NULL,
      agent_name TEXT NOT NULL,
      workflow TEXT NOT NULL,
      step_name TEXT NOT NULL,
      input_data TEXT,
      output_data TEXT,
      execution_time_ms INTEGER,
      status TEXT NOT NULL DEFAULT 'success',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedInitialData();
}


function seedInitialData() {
  // Ensure a demo user exists and capture its id
  const demoEmail = 'demo@arthraksha.com'
  const demoUserStmt = db.prepare('SELECT id FROM users WHERE email = ?')
  let demoUser = demoUserStmt.get(demoEmail)
  if (!demoUser) {
    const salt = bcrypt.genSaltSync(10)
    const hash = bcrypt.hashSync('Demo@1234', salt)
    const insertDemo = db.prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    const info = insertDemo.run('Demo User', demoEmail, hash, 'demo')
    demoUser = { id: info.lastInsertRowid }
  }
  const userId = demoUser.id


  // Check if transactions exist
  const countStmt = db.prepare('SELECT COUNT(*) as count FROM transactions')
  const countRow = countStmt.get()
  
  if (countRow.count === 0) {
    const insertTx = db.prepare(`
      INSERT INTO transactions (user_id, date, description, category, amount, type, status, anomaly_flag, anomaly_reason, initials, color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const initialTransactions = [
      ['04 Nov 2026, 10:42 AM', 'FreshMart Supermarket', 'Groceries', 1840, 'debit', 'Completed', 0, null, 'FM', 'mint'],
      ['04 Nov 2026, 09:18 AM', 'Monthly Salary Credit', 'Income', 42000, 'credit', 'Completed', 0, null, 'SC', 'blue'],
      ['03 Nov 2026, 07:35 PM', 'QuickRide Mobility', 'Transport', 245, 'debit', 'Completed', 0, null, 'QR', 'purple'],
      ['03 Nov 2026, 02:12 PM', 'Express Pay Online - Unregistered', 'Online Payment', 3299, 'debit', 'Review', 1, 'Unusually high amount for unfamiliar payee in short time window', 'EP', 'orange'],
      ['02 Nov 2026, 11:20 AM', 'Café Coffee Brew', 'Food & Dining', 320, 'debit', 'Completed', 0, null, 'CC', 'mint'],
      ['01 Nov 2026, 06:15 PM', 'Electricity Bill Payment (BESCOM)', 'Utilities', 1450, 'debit', 'Completed', 0, null, 'UB', 'blue'],
      ['31 Oct 2026, 08:30 PM', 'Zomato Dining & Delivery', 'Food & Dining', 680, 'debit', 'Completed', 0, null, 'ZD', 'purple'],
      ['30 Oct 2026, 01:10 PM', 'Amazon India Marketplace', 'Shopping', 2150, 'debit', 'Completed', 0, null, 'AM', 'blue']
    ]

    for (const tx of initialTransactions) {
      insertTx.run(...tx)
    }

    // Seed alerts
    const insertAlert = db.prepare(`
      INSERT INTO alerts (type, title, subtitle, risk_level, status, details_json, analyst_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    insertAlert.run(
      'transaction',
      'Unusual online payment detected',
      '₹3,299 to Express Pay Online',
      'medium',
      'needs_review',
      JSON.stringify({
        transaction_amount: 3299,
        category: 'Online Payment',
        median_category_spend: 680,
        deviation: '3.8x above monthly median',
        recommendation: 'Verify whether you authorized this online merchant'
      }),
      'Initial automated alert created by Transaction Monitoring Agent.'
    )

    insertAlert.run(
      'message',
      'Suspicious electricity bill disconnection SMS',
      'Reported message pretending to be State Electricity Board',
      'high',
      'needs_review',
      JSON.stringify({
        sender: 'VM-DISCOM-ALERT',
        text: 'Dear consumer your electricity will be disconnected tonight 9:30pm due to unpaid bill. Immediately contact officer 9876543210 or install update APK.',
        indicators: ['Urgency threat', 'Unverified mobile number contact', 'APK file request']
      }),
      'Flagged as classic electricity disconnection phishing heuristic.'
    )
  }

  // Seed Recovery Checklist if empty
  const chkCount = db.prepare('SELECT COUNT(*) as count FROM recovery_checklist').get()
  if (chkCount.count === 0) {
    const insertChk = db.prepare(`
      INSERT INTO recovery_checklist (id, title, description, priority, completed)
      VALUES (?, ?, ?, ?, ?)
    `)

    const recoveryItems = [
      ['step-1', 'Call Bank Helpline Immediately to Freeze Accounts/Cards', 'Contact your bank nodal officer or 24x7 toll-free helpline. Ask to temporarily freeze net banking, UPI, and debit card channels.', 'urgent', 0],
      ['step-2', 'Report to National Cybercrime Helpline 1930', 'Call 1930 within the golden hour to trigger the Citizen Financial Cyber Fraud Reporting & Management System (CFCFRMS) to hold funds in transit.', 'urgent', 0],
      ['step-3', 'File Official Complaint on cybercrime.gov.in', 'Submit incident details, suspect account/UPI handle, screenshots, and bank transaction reference numbers (UTR/RRN).', 'high', 0],
      ['step-4', 'Preserve All Evidence & Transaction Receipts', 'Save SMS messages, WhatsApp chats, call logs, bank account statements, and payment gateway acknowledgement emails.', 'high', 0],
      ['step-5', 'Revoke Device Access & Change Credentials', 'Uninstall any suspicious remote apps (AnyDesk, TeamViewer, RustDesk). Reset net banking passwords, UPI PINs, and email recovery factors.', 'medium', 0],
      ['step-6', 'Obtain Written Acknowledgment from Bank Branch', 'Submit a formal written dispute letter to your home branch within 3 days for zero/limited customer liability protection under RBI guidelines.', 'medium', 0]
    ]

    for (const item of recoveryItems) {
      insertChk.run(...item)
    }
  }
}
