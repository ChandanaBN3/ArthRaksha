# ArthRaksha (अर्थरक्षा)

**AI-Powered Financial Safety and Advisory System**

ArthRaksha is an educational financial safety application built to help ordinary Indian users identify scams, review bank statements, calculate loan affordability, understand recovery procedures after suspected cyber fraud, and ask financial questions grounded in official regulatory guidelines.

---

## Key Features & Modules

1. **Dashboard (Overview)**
   - Live metrics backed by a local SQLite database: Net Balance, Money Received, Money Spent, Items to Review.
   - Quick action shortcuts, recent transactions list, and active review alerts.
   - All sample figures are clearly labeled as synthetic demo data.

2. **Check Before You Act (Scam & Phishing Analyzer)**
   - Heuristic evaluation for SMS, WhatsApp messages, payment requests, and suspicious links.
   - Detects urgency/threats, requests for OTP/PIN/passwords, APK sideloading, remote screen-sharing tools (AnyDesk, TeamViewer), authority impersonation, and unrealistic investment yields.
   - Returns an explainable heuristic score (0–100), detected warning signs, why they matter, actionable advice, and official regulatory citations.
   - Never declares an input safe simply because no indicators were detected.

3. **Transaction Monitor (Bank Statement Anomaly Detection)**
   - Upload bank statement CSVs or load a pre-configured sample statement with one click.
   - Robust personal spending baseline using **Median and Median Absolute Deviation (MAD)**.
   - Identifies high-value statistical outliers, rapid repeated transactions (duplicate billing), and unfamiliar merchants.
   - Interactive category spending breakdown visualized with **Recharts**.
   - Search and filtering by keyword, merchant category, and review status.

4. **Financial Advisor**
   - **Loan EMI Calculator**: Reducing-balance mathematical calculation of monthly EMI, total interest, total repayment, and first-year amortization breakdown with a Recharts Donut Chart.
   - **Affordability & Debt-to-Income (DTI)**: Evaluates current vs projected leverage against standard Indian banking risk thresholds (≤ 35% healthy, 36–50% moderate, > 50% high risk).
   - **Stress Testing**: Simulates real-world financial stress scenarios: floating interest rate hikes (+2.0%) and household income loss shocks (-25%).
   - **50/30/20 Monthly Budget Planner**: Automatically splits take-home income into Essential Needs (50%), Personal Wants (30%), and Emergency Savings (20%).

5. **AI Financial Assistant (Local Grounded RAG)**
   - Grounded knowledge retrieval using local authentic circulars from:
     - **Reserve Bank of India (RBI)** (Kehta Hai, Zero Customer Liability circular, Digital Lending guidelines)
     - **Securities and Exchange Board of India (SEBI)** (Advisories on unregistered advisers, Telegram stock tips, dabba trading)
     - **National Payments Corporation of India (NPCI)** (UPI PIN golden rules, QR code cautions)
     - **Ministry of Home Affairs (MHA) & I4C** (Helpline 1930, CFCFRMS, Golden Hour reporting)
     - **CERT-In** (Remote access tool advisories)
   - Cites official sources with reference numbers, dates, and direct links.
   - Transparently communicates uncertainty if an answer cannot be grounded.

6. **Fraud Recovery Assistant**
   - Immediate emergency guidance highlighting the **National Cybercrime Helpline 1930** and **cybercrime.gov.in**.
   - Indian Bank Emergency Directory with 24x7 toll-free numbers and SMS blocking formats for SBI, HDFC, ICICI, Axis, PNB, Bank of Baroda, and Kotak.
   - Interactive Evidence Preservation Checklist with persistence in SQLite.
   - **Formal Complaint Draft Generator**: Automatically creates an official complaint letter formatted for `cybercrime.gov.in` and bank branch managers, ready to copy or download as a text file.

7. **Analyst Console**
   - Triage queue for flagged alerts with statuses: Needs Review, Under Investigation, Dismissed (Benign), Confirmed Fraud.
   - Human-in-the-loop disposition actions with custom analyst review notes recorded directly to SQLite.
   - Real-time agent orchestration trace and audit event timeline with execution durations in milliseconds.

8. **Agentic Coordinator Architecture**
   - JavaScript workflow coordinator that inspects requests, classifies intent, delegates to specialist agents (`FraudAgent`, `TransactionAgent`, `AdvisoryAgent`, `RecoveryAgent`, `RAGAgent`), validates grounding and safety disclaimers, and records audit logs to SQLite.

---

## Technology Stack

- **Frontend**: React 18, Vite 6, Lucide React icons, Recharts
- **Backend**: Node.js 22, Express
- **Database**: SQLite (via Node 22 built-in `node:sqlite` WAL mode)
- **RAG & Agents**: Pure JavaScript TF-IDF/BM25 retrieval engine with local knowledge documents

---

## How to Run Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Backend Server (Terminal 1)
```bash
npm run server
```
*The backend API starts on `http://localhost:3001`.*

### 3. Run the Frontend (Terminal 2)
```bash
npm run dev
```
*The Vite frontend starts on `http://localhost:5173`.*

Open your browser at **http://localhost:5173**.

---

## Running Automated Tests

Run the backend unit tests:
```bash
npm run test:backend
```

Run the full end-to-end integration test suite:
```bash
node server/test-e2e.js
```

Verify production frontend build:
```bash
npm run build
```

---

## Important Safety & Educational Notice

ArthRaksha is an educational financial safety assistant. It does not provide certified financial advice, guarantee fraud prevention, or promise recovery of stolen money. Always consult your bank and official government authorities (`cybercrime.gov.in` / helpline `1930`) for official dispute resolution.
