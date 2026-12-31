const THEME_STORAGE_KEY = "lifeLedgerTheme:v1";
const INR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const COLORS = ["#176b5b", "#d8913c", "#4774b8", "#bd4b4b", "#7a5aa6", "#578b47", "#c16b3f"];

const defaultData = {
  income: [],
  expenses: [],
  assets: [],
  liabilities: [],
  mutualFunds: [],
  stocks: [],
  fd: [],
  epf: [],
  bonds: [],
  ppf: [],
  gold: [],
  silver: [],
  crypto: [],
  usstocks: [],
  banksaving: [],
  others: [],
  goals: [],
  tasks: [],
  vehicles: [],
  insurance: [],
  people: { me: { dob: "" }, wife: { dob: "" } },
  protectionSeeded: false,
  taxProfile: {},
  taxReturns: [],
  taxFamily: [],
  taxRules: {},
  ruleSettings: {},
  dashboardSettings: {},
  pushDevices: [],
  holdingsCheck: null,
  balanceSync: null,
  lawWatch: null,
  briefRun: null,
  sales: [],
  salesPending: [],
  brokerStatements: [],
  usTrades: [],
  jobSwitch: [],
  brokerTrades: [],
  outgoings: [],
  documents: [],
  docCollectItems: [],
  docCollect: {},
  cardStatements: [],
  cardBills: [],
  cardGaps: [],
  cardPaid: {},
  brokerChoices: [],
  studies: [],
  workouts: [],
  activities: [],
  fitnessGoals: { dailySteps: 10000, activeCalories: 500, activeMinutes: 45, weeklyCyclingKm: 50 },
  habits: [],
  chat: [],
  mfMonthlyTarget: { me: 100000, wife: 100000 },
  interviewTrackerEntries: [],
  spendingImport: { ids: [], file: "", importedAt: null },
  advisor: { profile: {}, review: null },
  goldPrice: { price24k: 14955.27, price22k: 13709.00, prevClose24k: 14955.27, prevClose22k: 13709.00, lastFetched: null, source: "reference" },
  netWorthHistory: [],
};

const EXPENSE_PAGE_SIZE = 80;
const IMPORT_YIELD_EVERY = 400;

const demoData = {
  income: [
    {
      id: "inc-1",
      date: "2024-04-01",
      person: "Me",
      source: "Current company",
      amount: 145000,
      type: "Salary",
    },
    {
      id: "inc-2",
      date: "2024-04-01",
      person: "Wife",
      source: "Company",
      amount: 92000,
      type: "Salary",
    },
    {
      id: "inc-3",
      date: "2025-04-01",
      person: "Me",
      source: "Current company",
      amount: 168000,
      type: "Salary",
    },
    {
      id: "inc-4",
      date: "2025-04-01",
      person: "Wife",
      source: "Company",
      amount: 108000,
      type: "Salary",
    },
    {
      id: "inc-5",
      date: thisMonthDate(1),
      person: "Me",
      source: "Current company",
      amount: 188000,
      type: "Salary",
    },
    {
      id: "inc-6",
      date: thisMonthDate(1),
      person: "Wife",
      source: "Company",
      amount: 122000,
      type: "Salary",
    },
  ],
  expenses: [
    {
      id: "exp-1",
      date: thisMonthDate(2),
      category: "Rent / EMI",
      paidBy: "Me",
      amount: 52000,
      note: "Home",
    },
    {
      id: "exp-2",
      date: thisMonthDate(4),
      category: "Groceries",
      paidBy: "Wife",
      amount: 18500,
      note: "Monthly essentials",
    },
    {
      id: "exp-3",
      date: thisMonthDate(7),
      category: "Travel",
      paidBy: "Me",
      amount: 12500,
      note: "Office and local",
    },
    {
      id: "exp-4",
      date: thisMonthDate(9),
      category: "Dining",
      paidBy: "Both",
      amount: 9600,
      note: "Restaurants",
    },
    {
      id: "exp-5",
      date: thisMonthDate(13),
      category: "Health",
      paidBy: "Wife",
      amount: 7200,
      note: "Medicines and checkup",
    },
    {
      id: "exp-6",
      date: lastMonthDate(16),
      category: "Rent / EMI",
      paidBy: "Me",
      amount: 52000,
      note: "Home",
    },
    {
      id: "exp-7",
      date: lastMonthDate(19),
      category: "Shopping",
      paidBy: "Both",
      amount: 21000,
      note: "Clothes and home items",
    },
  ],
  assets: [
    { id: "asset-1", name: "Bank savings", category: "Cash", value: 420000, owner: "Both" },
    { id: "asset-2", name: "Mutual funds", category: "Investments", value: 960000, owner: "Me" },
    { id: "asset-3", name: "PF / retirement", category: "Retirement", value: 610000, owner: "Both" },
    { id: "asset-4", name: "Gold", category: "Gold", value: 260000, owner: "Wife" },
  ],
  liabilities: [
    { id: "liab-1", name: "Credit card", category: "Card", value: 24000, owner: "Me" },
    { id: "liab-2", name: "Personal loan", category: "Loan", value: 180000, owner: "Both" },
  ],
  goals: [
    {
      id: "goal-1",
      name: "Emergency fund",
      category: "Finance",
      owner: "Both",
      target: 900000,
      saved: 420000,
      dueDate: "2026-12-31",
    },
    {
      id: "goal-2",
      name: "Wife tech certifications",
      category: "Career",
      owner: "Wife",
      target: 50000,
      saved: 15000,
      dueDate: "2026-09-30",
    },
    {
      id: "goal-3",
      name: "Family trip fund",
      category: "Family",
      owner: "Both",
      target: 250000,
      saved: 65000,
      dueDate: "2027-03-31",
    },
  ],
  tasks: [
    { id: "task-1", text: "Review this month's expenses", date: todayISO(), done: false, area: "Finance" },
    { id: "task-2", text: "Solve 2 DSA problems", date: todayISO(), done: false, area: "Career" },
    { id: "task-3", text: "30 minute walk", date: todayISO(), done: true, area: "Health" },
  ],
  studies: [
    { id: "study-1", topic: "Kubernetes (K8s) Orchestration", status: "In progress", confidence: 75, hours: 30, targetHours: 50, owner: "Me" },
    { id: "study-2", topic: "Terraform & Infrastructure as Code", status: "In progress", confidence: 60, hours: 15, targetHours: 30, owner: "Me" },
    { id: "study-3", topic: "MLOps Pipelines (MLflow & DVC)", status: "Planned", confidence: 20, hours: 2, targetHours: 25, owner: "Me" },
    { id: "study-4", topic: "GitHub Actions & CI/CD automation", status: "Completed", confidence: 90, hours: 20, targetHours: 20, owner: "Me" },
    { id: "study-5", topic: "Apache Spark & PySpark Big Data", status: "In progress", confidence: 65, hours: 25, targetHours: 40, owner: "Wife" },
    { id: "study-6", topic: "Airflow Workflow Orchestration", status: "In progress", confidence: 50, hours: 12, targetHours: 24, owner: "Wife" },
    { id: "study-7", topic: "ETL Pipelines & DBT (Data Build Tool)", status: "Planned", confidence: 10, hours: 0, targetHours: 20, owner: "Wife" },
    { id: "study-8", topic: "SQL Optimization & Snowflake / BigQuery", status: "Completed", confidence: 85, hours: 15, targetHours: 15, owner: "Wife" },
  ],
  workouts: [
    { id: "work-1", date: todayISO(), type: "Walk", minutes: 30, intensity: "Easy" },
    { id: "work-2", date: daysAgoISO(1), type: "Strength", minutes: 45, intensity: "Medium" },
    { id: "work-3", date: daysAgoISO(3), type: "Yoga", minutes: 25, intensity: "Easy" },
  ],
  activities: [
    { id: "act-1", date: todayISO(), type: "steps", title: "Daily Steps", steps: 8450, distanceKm: 6.3, durationMin: 55, caloriesBurned: 338, notes: "Morning walk & office commute" },
    { id: "act-2", date: daysAgoISO(1), type: "cycling", title: "Evening Highway Ride", distanceKm: 22.5, durationMin: 55, avgSpeedKmh: 24.5, caloriesBurned: 480, elevationMeters: 95, avgHeartRate: 142, intensity: "Moderate", notes: "Smooth cadence, nice weather" },
    { id: "act-3", date: daysAgoISO(2), type: "workout", title: "Push Day Strength", durationMin: 45, intensity: "High", caloriesBurned: 290, notes: "Chest, Shoulders & Triceps", exercises: [{ name: "Bench Press", sets: [{ weight: 60, reps: 10 }, { weight: 65, reps: 8 }] }, { name: "Overhead Press", sets: [{ weight: 35, reps: 10 }] }] },
    { id: "act-4", date: daysAgoISO(3), type: "running", title: "Morning 5K Jog", distanceKm: 5.0, durationMin: 28, avgPace: "5:36 /km", caloriesBurned: 345, avgHeartRate: 156, intensity: "High", notes: "Lakeside trail" }
  ],
  fitnessGoals: { dailySteps: 10000, activeCalories: 500, activeMinutes: 45, weeklyCyclingKm: 50 },
  habits: [
    { id: "habit-1", name: "Read 10 pages", frequency: "Daily", owner: "Me", streak: 5 },
    { id: "habit-2", name: "Morning 30m Walk", frequency: "Daily", owner: "Wife", streak: 8 },
    { id: "habit-3", name: "Code & Track SRE roadmap", frequency: "Daily", owner: "Me", streak: 12 },
    { id: "habit-4", name: "ETL pipeline review", frequency: "Weekly", owner: "Wife", streak: 3 },
  ],
  chat: [],
};

let state = clone(defaultData);
let activeView = "dashboard";
let activeFinanceTab = "overview";
let nwhShowAllRows = false;
let activeHoldingsOwner = "Me";
let activeMfView = "holdings";
let activeStockView = "holdings";
// ── Sortable Holdings State ──
let mfSortCol = 'currentValue', mfSortDir = 'desc';
let stockSortCol = 'currentValue', stockSortDir = 'desc';
let usStockSortCol = 'currentValue', usStockSortDir = 'desc';
let activeExpenseMonth = "";
let activeExpensePage = 0;
let expenseMonthIndexCache = null;
let activeExpenseOwner = "Both";
let activeDashboardMonth = "";
let quickAddKind = "expense";

const assistantWelcome =
  "Hey Prafful! 👋 I'm your personal Life Ledger AI. I know everything about your finances, investments, career roadmap, habits, goals, and daily tasks — for both you and your wife.\n\nTry asking me things like:\n• How much did we save this month?\n• What's my net worth?\n• How is my gold and crypto doing?\n• How is my DevOps roadmap going?\n• What habits am I tracking?\n• What are my pending tasks?\n• How are our goals looking?";

const fieldsByKind = {
  income: [
    ["date", "Date", "date"],
    ["person", "Person", "select"],
    ["source", "Source / company", "text"],
    ["type", "Type", "text"],
    ["grossEarnings", "Gross salary", "number"],
    ["amount", "Net in-hand", "number"],
    ["taxTds", "Tax / TDS", "number"],
    ["basicSalary", "Basic salary", "number"],
    ["hra", "HRA", "number"],
    ["performancePay", "Performance pay / bonus", "number"],
    ["arrears", "Arrears", "number"],
    ["pf", "PF", "number"],
    ["professionalTax", "Professional tax", "number"],
    ["healthInsurance", "Health insurance", "number"],
    ["otherDeductions", "Other deductions", "number"],
  ],
  expense: [
    ["date", "Date", "date"],
    ["category", "Category", "text"],
    ["paidBy", "Paid by", "select"],
    ["amount", "Amount", "number"],
    ["note", "Note", "textarea"],
  ],
  asset: [
    ["name", "Asset name", "text"],
    ["category", "Category", "text"],
    ["owner", "Owner", "select"],
    ["value", "Current value", "number"],
  ],
  liability: [
    ["name", "Liability name", "text"],
    ["category", "Category", "text"],
    ["owner", "Owner", "select"],
    ["value", "Outstanding value", "number"],
    ["emi", "Monthly EMI (₹, optional)", "number"],
    ["rate", "Interest rate % per year (optional)", "number"],
    ["emiDay", "EMI day of month (optional)", "number"],
  ],
  goal: [
    ["name", "Goal name", "text"],
    ["category", "Category", "text"],
    ["owner", "Owner", "select"], // Me, Wife, Both
    ["target", "Target amount or score", "number"],
    ["saved", "Current progress", "number"],
    ["track", "Progress comes from", "select"],
    ["dueDate", "Due date", "date"],
  ],
  task: [
    ["text", "Task", "text"],
    ["area", "Area", "text"],
    ["date", "Date", "date"],
    ["done", "Done", "checkbox"],
  ],
  study: [
    ["topic", "Topic", "text"],
    ["status", "Status", "select"], // Planned, In progress, Completed
    ["owner", "Engineer", "select"], // Me (SRE/DevOps), Wife (ETL/Data Eng)
    ["confidence", "Confidence %", "number"],
    ["hours", "Hours done", "number"],
    ["targetHours", "Target hours", "number"],
  ],
  workout: [
    ["date", "Date", "date"],
    ["type", "Workout type", "text"],
    ["minutes", "Minutes", "number"],
    ["intensity", "Intensity", "text"],
  ],
  habit: [
    ["name", "Habit name", "text"],
    ["frequency", "Frequency", "select"], // Daily, Weekly
    ["owner", "Person", "select"], // Me, Wife, Both
    ["streak", "Starting streak", "number"],
  ],
  mutualFund: [
    ["owner", "Owner (Me / Wife)", "select"],
    ["fundName", "Fund name", "text"],
    ["transactionType", "Transaction type (PURCHASE / REDEMPTION)", "select"],
    ["units", "Units", "number"],
    ["nav", "Purchase NAV", "number"],
    ["invested", "Amount invested", "number"],
    ["purchaseDate", "Purchase Date", "date"],
    ["folio", "Folio no.", "text"],
    ["isin", "ISIN (optional — exact fund match, e.g. INF966L01986)", "text"],
    ["schemeCode", "AMFI scheme code (optional)", "number"],
    ["platform", "Platform (Groww / Kuvera / etc.)", "text"],
    ["notes", "Notes", "textarea"],
  ],
  stock: [
    ["owner", "Owner (Me / Wife)", "select"],
    ["symbol", "Symbol / Ticker (e.g. RELIANCE)", "text"],
    ["company", "Company Name", "text"],
    ["exchange", "Exchange", "select"],
    ["category", "Category", "select"],
    ["quantity", "Quantity", "number"],
    ["avgPrice", "Avg Buy Price (₹)", "number"],
    ["invested", "Total Invested (₹)", "number"],
    ["purchaseDate", "Purchase Date", "date"],
    ["demat", "Broker / Demat", "text"],
    ["notes", "Notes", "textarea"],
  ],
  fd: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  epf: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  bonds: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  ppf: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  gold: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  silver: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  crypto: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  usstocks: [
    ["owner", "Owner (Me / Wife)", "select"],
    ["symbol", "Symbol / Ticker (e.g. AAPL, VOO)", "text"],
    ["company", "Company Name", "text"],
    ["exchange", "Exchange", "select"],
    ["category", "Category", "select"],
    ["quantity", "Quantity", "number"],
    ["avgPrice", "Avg Buy Price ($)", "number"],
    ["invested", "Total Invested ($)", "number"],
    ["purchaseDate", "Purchase Date", "date"],
    ["demat", "Broker / Platform", "text"],
    ["notes", "Notes", "textarea"],
  ],
  banksaving: [
    ["date", "Date", "date"],
    ["bank", "Bank (e.g. SBI, ICICI)", "text"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
  others: [
    ["date", "Date", "date"],
    ["owner", "Paid by", "select"],
    ["value", "Current value", "number"],
    ["note", "Note", "textarea"],
  ],
};

const resetScopes = {
  income: { label: "salary / income", keys: ["income"] },
  expenses: { label: "expenses", keys: ["expenses"] },
  networth: { label: "assets and liabilities", keys: ["assets", "liabilities"] },
  holdings: { label: "mutual funds, stocks and simple assets", keys: ["mutualFunds", "stocks", "fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "usstocks", "banksaving", "others"] },
  finance: {
    label: "all finance data",
    keys: ["income", "expenses", "assets", "liabilities", "mutualFunds", "stocks", "fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "usstocks", "banksaving", "others"],
  },
  mutualfunds: { label: "mutual funds", keys: ["mutualFunds"] },
  stocks: { label: "stocks and simple assets", keys: ["stocks", "fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "usstocks", "banksaving", "others"] },
  studies: { label: "interview prep", keys: ["studies"] },
  goals: { label: "future goals", keys: ["goals"] },
  tasks: { label: "daily to-do", keys: ["tasks"] },
  workouts: { label: "exercise logs", keys: ["workouts"] },
  habits: { label: "habit tracker", keys: ["habits"] },
  chat: { label: "assistant chat", keys: ["chat"] },
  all: { label: "everything", keys: Object.keys(defaultData) },
};


const salaryComponentFields = [
  ["basicSalary", "Basic", ["basicsalary", "basic"]],
  ["hra", "HRA", ["hra", "houserentallowance"]],
  ["lta", "LTA", ["lta", "leavetravelallowance"]],
  ["specialAllowance", "Special allowance", ["specialallowance"]],
  ["personalAllowance", "Personal allowance", ["personalallowance", "personalallow"]],
  ["miscellaneous", "Miscellaneous", ["miscellaneous"]],
  ["cityAllowance", "City allowance", ["cityallowances", "cityallowance"]],
  ["performancePay", "Performance pay", ["performancepay", "performancebonus", "joiningandperformancebonus", "bonus"]],
  ["conveyanceAllowance", "Conveyance", ["conallowance", "conveyanceallowance", "vehiclefuelr"]],
  ["foodAllowance", "Food", ["foodallowance"]],
  ["medicalAllowance", "Medical", ["medicalallowance", "medicalbillsallowance"]],
  ["shiftAllowance", "Shift allowance", ["shiftallowance"]],
  ["phoneAllowance", "Phone/internet", ["phoneallowanceandinternet"]],
  ["professionalDevelopment", "Professional development", ["professionaldevelopment", "professionaldevelopmentallowance"]],
  ["pda", "PDA", ["pda"]],
];

const deductionFields = [
  ["taxTds", "Tax/TDS", ["incometaxtds", "incometax", "tds", "tax"]],
  ["professionalTax", "Professional tax", ["professionaltax", "professinaltax"]],
  ["pf", "PF", ["pf", "providentfund"]],
  ["healthInsurance", "Health insurance", ["healthinsurancededuction", "healthinsurance"]],
  ["grossDeductions", "Gross deductions", ["grossdeductions", "deduction", "deductions"]],
];

if (typeof document !== "undefined") {
  applyTheme(loadTheme());
}

let isAppInitialized = false;

// ── Gemini key shared across devices ────────────────────────────────────────
// The key lives inside the vault (state.advisor.aiKeys) so it syncs like everything else; each device
// keeps a local copy for the AI client and a timestamp so the newest write wins.
const AI_KEY_AT = "lifeLedger_geminiKeyAt";
function aiKeyLocalAt() { try { return Number(localStorage.getItem(AI_KEY_AT) || 0); } catch { return 0; } }
function setAiKeyLocalAt(at) { try { localStorage.setItem(AI_KEY_AT, String(at)); } catch { /* ignore */ } }

function pushGeminiKeyToVault(key) {
  const k = String(key || "").trim();
  const cur = state.advisor || { profile: {}, review: null };
  if ((cur.aiKeys?.gemini || "") === k) return;
  const at = Date.now();
  setAiKeyLocalAt(at);
  state.advisor = { ...cur, aiKeys: { ...(cur.aiKeys || {}), gemini: k, geminiAt: at } };
  saveData(true);
}

/** Vault → this device (newer wins). On first run, this device's existing key moves into the vault. */
function reconcileGeminiKey() {
  const ai = window.LifeLedgerAI;
  if (!ai?.getGeminiKey) return;
  const v = state.advisor?.aiKeys;
  const local = ai.getGeminiKey();
  if (v && v.geminiAt && v.geminiAt > aiKeyLocalAt()) {
    ai.setGeminiKey(v.gemini || "");
    setAiKeyLocalAt(v.geminiAt);
    updateAiModeBadge?.();
  } else if (local && !(v && v.gemini)) {
    pushGeminiKeyToVault(local);
  }
}

// ── Load heavy files only when they are needed ────────────────────────────────
// The spreadsheet reader (~930 KB) is only needed for imports and the interview question bank (~1 MB) only for
// Career, so neither delays the first screen any more.
// Served from this site (vendor/, pinned by hash in vendor/VERSIONS.md), not from a third-party CDN: code that runs next to your unlocked data.
const XLSX_URL = "vendor/xlsx-0.20.3.full.min.js";
// mfapi.in answers some requests from a cache that leaves out the header browsers need (CORS), so those fail in the page (seen live
// 2026-10-26). A fresh query value makes it answer from its own server, with the header.
const mfapiUrl = (path) => `https://api.mfapi.in/${path}${path.includes("?") ? "&" : "?"}cb=${Date.now()}`;
const INTERVIEW_DB_URL = "interview-db.js?v=1.0.8";
const scriptLoads = {};
function loadScriptOnce(src) {
  if (typeof document === "undefined") return Promise.reject(new Error("no document"));
  if (!scriptLoads[src]) {
    scriptLoads[src] = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = () => resolve();
      el.onerror = () => { delete scriptLoads[src]; el.remove(); reject(new Error(`Could not load ${src}`)); };
      document.head.appendChild(el);
    });
  }
  return scriptLoads[src];
}
async function ensureXlsx() {
  if (typeof window !== "undefined" && window.XLSX) return;
  try { await loadScriptOnce(XLSX_URL); } catch { /* callers show their own offline message */ }
}
function ensureInterviewDb() {
  if (typeof window === "undefined" || window.LifeLedgerInterviewQuestions) return Promise.resolve();
  return loadScriptOnce(INTERVIEW_DB_URL).then(() => { try { renderCareerOnly(); } catch { /* career view not ready */ } }).catch(() => {});
}

function bootstrapApp(initialState) {
  state = normalizeData(initialState || defaultData);
  recalculateGoldHoldingsValues();   // normalizeData priced gold with the PREVIOUS state's rate; redo it with this state's
  reconcileGeminiKey();
  window.LifeLedgerAI?.setConsentGate?.(askAiConsent);
  if (!isAppInitialized) {
    bindTheme();
    bindNavigation();
    bindModals();
    bindFinanceTabs();
    bindDashboards();
    bindPortfolio();
    bindUpkeep();
    bindJobSwitch();
    bindBroker();
    bindOutgo();
    bindDocs();
    bindCards();
    bindBank();
    initStockCSVImport();
    bindCareerTabs();
    bindImports();
    bindReset();
    bindChat();
    bindExport();
    bindAiSettings();
    bindDashboard();
    bindGoals();
    bindTodoAndKeepEvents();
    bindExerciseEvents();
    bindHabitsEvents();
    bindGoldEvents();
    bindNetWorthHistoryEvents();
    bindLiabilityActions();
    isAppInitialized = true;
  }

  renderAll();
  try { performance.mark("ll:first-render"); } catch { /* timing is optional */ }
  try {
    recordDailyNetWorthSnapshot({ source: "fresh-today" });
  } catch (err) {
    console.warn("[Startup] Initial snapshot error:", err);
  }
  Promise.allSettled([
    refreshMutualFundNAVs(false, true),
    refreshStockPrices(false, true),
    refreshUsStockPrices(false, true),
    fetchLiveGoldPrice(false)
  ]).then(() => {
    recalculateGoldHoldingsValues();
    renderAll();
    try {
      recordDailyNetWorthSnapshot({ source: "startup-refresh" });
    } catch (e) {}
    if (typeof renderNetWorthHistory === 'function') renderNetWorthHistory();
    syncWatchlistToProxy().then(() => backfillNetWorthFromLedger()).then(() => finalizeRecentNetWorthDays({ force: true })).catch(e => console.warn('[Ledger] sync error:', e));
  }).catch((err) => {
    console.warn("[Startup] Price refresh error:", err);
  });
  initBrokerAutoRefresh();

  // Load AI insights in background (non-blocking)
  setTimeout(() => loadAiInsights(), 1500);
}

const AUTO_REFRESH_6H_KEY = 'lifeLedger_last6hRefreshTime';
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
let brokerAutoRefreshInterval = null;

function initBrokerAutoRefresh() {
  if (brokerAutoRefreshInterval) return;

  // Run initial auto-check after 5 seconds
  setTimeout(() => checkAndRunAutoRefresh(), 5000);

  // Periodic check every 15 minutes
  brokerAutoRefreshInterval = setInterval(() => {
    checkAndRunAutoRefresh();
  }, 15 * 60 * 1000);

  // Active tab listener: When returning to app after >= 6 hours, auto-refresh portfolio
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const lastRun = parseInt(localStorage.getItem(AUTO_REFRESH_6H_KEY) || '0', 10);
        if (Date.now() - lastRun >= SIX_HOURS_MS) {
          console.log('[Auto-Refresh] Tab active after 6+ hours. Running scheduled 6h portfolio refresh…');
          checkAndRunAutoRefresh(true);
        }
      }
    });
  }
}

async function checkAndRunAutoRefresh(force6h = false) {
  runNetWorthSettlementCheck().catch(e => console.warn('[NetWorth] Settlement check error:', e));
  const now = Date.now();
  const last6hRun = parseInt(localStorage.getItem(AUTO_REFRESH_6H_KEY) || '0', 10);
  const is6hDue = (now - last6hRun >= SIX_HOURS_MS);

  // 1. Guaranteed 6-Hour Auto-Refresh across ALL platforms (MF, Stocks, US Stocks, Gold)
  if (force6h || is6hDue) {
    console.log('[Auto-Refresh] 6-hour periodic cycle triggered: Refreshing all asset prices…');
    localStorage.setItem(AUTO_REFRESH_6H_KEY, String(now));
    if (typeof refreshAllLivePrices === 'function') {
      await refreshAllLivePrices(true).catch(e => console.warn('[Auto-Refresh] 6h cycle error:', e));
    }
    return;
  }

  // 2. Intra-day checks between 6-hour cycles:
  const cache = getStockPriceCache();
  const usStocks = state.usstocks || [];
  const stocks = state.stocks || [];

  // Auto-refresh Indian Stocks every 2 hours if any position is stale (> 2 hours old)
  const needsStockRefresh = stocks.some(s => {
    if (!s.symbol || toNumber(s.quantity) <= 0) return false;
    const sym = s.symbol.toUpperCase().replace(/\s*-EQ$/i, '').trim();
    return !cache[sym] || (now - cache[sym].timestamp > 2 * 60 * 60 * 1000);
  });
  if (needsStockRefresh && typeof refreshStockPrices === 'function') {
    console.log('[Auto-Refresh] Fetching latest Indian stock prices (2h auto-refresh)…');
    await refreshStockPrices(true, true).catch(e => console.warn('[Auto-Refresh] Stock error:', e));
  }

  // Auto-refresh US Stocks every 2 hours if any position is stale (> 2 hours old)
  const needsUsStockRefresh = usStocks.some(s => {
    if (!s.symbol || toNumber(s.quantity) <= 0) return false;
    const sym = s.symbol.toUpperCase().trim();
    return !cache[sym] || (now - cache[sym].timestamp > 2 * 60 * 60 * 1000);
  });
  if (needsUsStockRefresh && typeof refreshUsStockPrices === 'function') {
    console.log('[Auto-Refresh] Fetching latest US stock prices (2h auto-refresh)…');
    await refreshUsStockPrices(true, true).catch(e => console.warn('[Auto-Refresh] US Stock error:', e));
  }

  // Auto-refresh Mutual Fund NAVs daily after 8 PM IST
  const ist = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const currentHourIST = ist.getHours();
  const lastNavAutoFetchKey = 'lifeLedger_lastNavAutoFetchDate';
  const lastNavAutoFetchDate = localStorage.getItem(lastNavAutoFetchKey);
  const todayISTString = ist.toISOString().slice(0, 10);

  if (currentHourIST >= 20 && lastNavAutoFetchDate !== todayISTString) {
    if (typeof refreshMutualFundNAVs === 'function') {
      console.log('[Auto-Refresh] Daily 8 PM IST Mutual Fund NAV trigger running…');
      await refreshMutualFundNAVs(true).catch(e => console.warn('[Auto-Refresh] MF NAV error:', e));
      localStorage.setItem(lastNavAutoFetchKey, todayISTString);
    }
  }
}

if (typeof window !== "undefined") {
  window.LifeLedgerApp = {
    defaultData: () => clone(defaultData),
    bootstrap: bootstrapApp,
    // Lightweight refresh used by multi-device sync: swap state and re-render only
    // (no price refresh, no first-run wiring).
    getNetWorthSnapshot: () => getNetWorthSummary().snapshot,
    getAdvisorInput: () => buildAdvisorInput(),
    getAdvisorExtras: () => buildAdvisorExtras(),
    getAdvisorState: () => state.advisor || { profile: {}, review: null },
    setAdvisorState: (patch) => { state.advisor = { ...(state.advisor || { profile: {}, review: null }), ...patch }; return saveData(true); },
    applyRemoteData(data) {
      state = normalizeData(data || defaultData);
      recalculateGoldHoldingsValues();   // normalizeData priced gold with the PREVIOUS state's rate; redo it with this state's
      reconcileGeminiKey();
      renderAll();
    },
    saveData: saveData,
    flushSave: () => {
      if (saveDataTimer) {
        clearTimeout(saveDataTimer);
        saveDataTimer = null;
        return saveData(true);
      }
      return Promise.resolve();
    },
    getState: () => state,
    renderAll: renderAll,
  };
}

let saveDataTimer;
let isSaving = false;
let currentSavePromise = null;
let failedSaveRetryPending = false;

function persist() {
  if (typeof saveData === 'function') {
    return saveData(true);
  }
  return Promise.resolve();
}

function saveData(immediate = false, kind = null) {
  goalLiveCache.at = 0;
  if (!kind || kind === "expense" || kind === "expenses" || kind === "income") {
    invalidateExpenseCache();
  }
  if (typeof window === 'undefined' || !window.LifeLedgerAuth?.isUnlocked()) return Promise.resolve();
  clearTimeout(saveDataTimer);

  const saveAction = async () => {
    saveDataTimer = null;
    isSaving = true;
    try {
      if (typeof window !== 'undefined' && window.LifeLedgerAuth) {
        await window.LifeLedgerAuth.saveAppData(state);
        try { window.dispatchEvent(new CustomEvent("ll:data-changed")); } catch { /* ignore */ }
      }
      failedSaveRetryPending = false;
    } catch (error) {
      console.warn(error);
      toast(error.message || "Could not save encrypted vault.");
      // Mark for retry on next visibility change or user interaction
      failedSaveRetryPending = true;
    } finally {
      isSaving = false;
      currentSavePromise = null;
    }
  };

  if (immediate) {
    currentSavePromise = saveAction();
    return currentSavePromise;
  } else {
    return new Promise((resolve) => {
      saveDataTimer = setTimeout(() => {
        currentSavePromise = saveAction();
        currentSavePromise.then(resolve);
      }, 400); // 400ms debounce (was 700ms) — faster saves for mobile
    });
  }
}

// ─── Reliable save on page close / app switch ──────────────────────────────
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (event) => {
    if (saveDataTimer || isSaving) {
      if (saveDataTimer) {
        clearTimeout(saveDataTimer);
        saveDataTimer = null;
        currentSavePromise = window.LifeLedgerAuth?.saveAppData(state).catch(console.warn);
      }
      event.preventDefault();
      event.returnValue = "Saving changes, please wait a moment...";
      return event.returnValue;
    }
  });

  window.addEventListener("pagehide", (event) => {
    if (saveDataTimer) {
      clearTimeout(saveDataTimer);
      saveDataTimer = null;
      saveData(true);
    }
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (saveDataTimer) {
        console.log("[app.js] Page hidden — flushing pending save.");
        clearTimeout(saveDataTimer);
        saveDataTimer = null;
        saveData(true);
      }
      if (failedSaveRetryPending && window.LifeLedgerAuth?.isUnlocked()) {
        console.log("[app.js] Retrying failed save on visibility hide...");
        failedSaveRetryPending = false;
        saveData(true);
      }
    } else {
      if (failedSaveRetryPending && window.LifeLedgerAuth?.isUnlocked()) {
        console.log("[app.js] Tab re-focused — retrying failed save...");
        failedSaveRetryPending = false;
        saveData(true);
      }
    }
  });
}

function invalidateExpenseCache() {
  expenseMonthIndexCache = null;
}

function appendArray(target, source) {
  for (let i = 0; i < source.length; i += 1) target.push(source[i]);
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) || "light";
  } catch (error) {
    return "light";
  }
}

function saveTheme(theme) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

function applyTheme(theme) {
  if (typeof document === "undefined" || !document.body) return;
  const normalizedTheme = theme === "dark" ? "dark" : "light";
  document.body.dataset.theme = normalizedTheme;
  const buttons = document.querySelectorAll("#themeToggle, #settingsThemeToggle");
  buttons.forEach(button => {
    button.textContent = normalizedTheme === "dark" ? "Light mode" : "Dark mode";
    button.setAttribute("aria-pressed", String(normalizedTheme === "dark"));
  });
}

const defaultGoldHoldings = [];

function getCaratMultiplier(carat) {
  if (!carat) return 22 / 24;
  const c = String(carat).toUpperCase().trim();
  if (c.includes("24")) return 1.0;
  if (c.includes("22")) return 22 / 24;
  if (c.includes("18")) return 18 / 24;
  return 22 / 24;
}

// Fallback only (when GoodReturns is unreachable): Mumbai 24K ₹15,142/g on 11 Oct 2026 ÷ LBMA spot at USD/INR 96.73 ≈ 1.16
const GOLD_INDIA_PREMIUM = 1.16;

// Parses GoodReturns' Mumbai gold page (the same rate INDmoney shows) into per-gram INR rates.
// prevClose24k is the most recent different rate in the page's history table.
function parseGoodReturnsGold(html) {
  if (!html) return null;
  const m = String(html).match(/currentMetalPrices\s*=\s*\{[^}]*?'24'\s*:\s*(\d+)[^}]*?'22'\s*:\s*(\d+)[^}]*?'18'\s*:\s*(\d+)/);
  if (!m) return null;
  const price24k = Number(m[1]), price22k = Number(m[2]), price18k = Number(m[3]);
  if (!(price24k >= 5000 && price24k <= 35000)) return null;
  let prevClose24k = price24k;
  const rowRe = /<td>[A-Z][a-z]{2} \d{1,2}, \d{4}<\/td>\s*<td>\s*(?:&#x20b9;|₹)\s*([\d,]+)/g;
  let row;
  while ((row = rowRe.exec(html))) {
    const v = Number(row[1].replace(/,/g, ''));
    if (v > 0 && v !== price24k) { prevClose24k = v; break; }
  }
  return { price24k, price22k, price18k, prevClose24k, prevClose22k: Number((prevClose24k * 22 / 24).toFixed(2)) };
}
const GOLD_BENCHMARK_24K = 14955.27;
const GOLD_BENCHMARK_22K = 13709.00;
const GOLD_MANUAL_RATE_22K_KEY = "lifeLedgerGoldRate22k";
const GOLD_API_URL_KEY = "lifeLedgerGoldApiUrl";

function getLatestGoldPrice24k() {
  const p24 = Number(state?.goldPrice?.price24k);
  if (p24 && p24 > 0) return p24;
  const p22 = Number(state?.goldPrice?.price22k);
  if (p22 && p22 > 0) return Number((p22 / (22 / 24)).toFixed(2));
  return GOLD_BENCHMARK_24K;
}

function getCaratGoldRate(carat = "22K") {
  const c = String(carat || "").toUpperCase().trim();
  const p22 = Number(state?.goldPrice?.price22k);
  const p24 = Number(state?.goldPrice?.price24k);
  if (c.includes("24")) {
    if (p24 && p24 > 0) return p24;
    if (p22 && p22 > 0) return Number((p22 / (22 / 24)).toFixed(2));
    return GOLD_BENCHMARK_24K;
  }
  if (c.includes("18")) {
    const base24 = p24 && p24 > 0 ? p24 : (p22 && p22 > 0 ? p22 / (22 / 24) : GOLD_BENCHMARK_24K);
    return Number((base24 * (18 / 24)).toFixed(2));
  }
  // Default 22K:
  if (p22 && p22 > 0) return p22;
  if (p24 && p24 > 0) return Number((p24 * (22 / 24)).toFixed(2));
  return GOLD_BENCHMARK_22K;
}

function getCaratGoldPrevClose(carat = "22K") {
  const c = String(carat || "").toUpperCase().trim();
  const pc22 = Number(state?.goldPrice?.prevClose22k);
  const pc24 = Number(state?.goldPrice?.prevClose24k);
  if (c.includes("24")) {
    if (pc24 && pc24 > 0) return pc24;
    if (pc22 && pc22 > 0) return Number((pc22 / (22 / 24)).toFixed(2));
    return getCaratGoldRate("24K");
  }
  if (c.includes("18")) {
    const base24 = pc24 && pc24 > 0 ? pc24 : (pc22 && pc22 > 0 ? pc22 / (22 / 24) : getCaratGoldRate("24K"));
    return Number((base24 * (18 / 24)).toFixed(2));
  }
  // Default 22K:
  if (pc22 && pc22 > 0) return pc22;
  if (pc24 && pc24 > 0) return Number((pc24 * (22 / 24)).toFixed(2));
  return getCaratGoldRate("22K");
}

function normalizeGoldHolding(item) {
  const carat = item.carat || "22K";
  let weightGrams = toNumber(item.weightGrams || item.weight);
  if (!weightGrams && item.value) weightGrams = Number(((item.value / 13709)).toFixed(3));
  if (!weightGrams) weightGrams = 10;

  let purchasePricePerGram = toNumber(item.purchasePricePerGram);
  if (!purchasePricePerGram) {
    if (item.invested && weightGrams) purchasePricePerGram = Number((item.invested / weightGrams).toFixed(2));
    else purchasePricePerGram = getCaratGoldRate(carat);
  }

  const invested = toNumber(item.invested) || Number((weightGrams * purchasePricePerGram).toFixed(2));

  const name = item.name || item.assetName || item.note || "Gold Asset";
  const category = item.category || "Jewellery";
  const owner = item.owner || item.paidBy || "Wife";
  const date = item.date || item.investmentDate || todayISO();
  const currentRate = getCaratGoldRate(carat);
  const value = Number((weightGrams * currentRate).toFixed(2));
  return {
    ...item,
    name,
    category,
    carat,
    weightGrams,
    purchasePricePerGram,
    invested,
    owner,
    date,
    value,
    note: item.note || "",
  };
}

/** Last good USD→INR rate, kept in the vault so a new browser or phone never has to guess. */
function normalizeFx(fx) {
  const rate = Number(fx && fx.usdInr);
  return rate > 50 && rate < 200 ? { usdInr: rate, at: String(fx.at || "") } : null;
}

function normalizeNetWorthHistoryEntry(entry) {
  return {
    id: entry.id || `nwh-${generateUUID()}`,
    date: entry.date || todayISO(),
    timestamp: entry.timestamp || new Date().toISOString(),
    netWorth: toNumber(entry.netWorth),
    totalAssets: toNumber(entry.totalAssets),
    totalLiabilities: toNumber(entry.totalLiabilities),
    dayChange: toNumber(entry.dayChange),
    dayChangePct: toNumber(entry.dayChangePct),
    changes: entry.changes && typeof entry.changes === "object" ? entry.changes : {},
    settled: entry.settled && typeof entry.settled === "object" ? entry.settled : {},
    asOf: entry.asOf && typeof entry.asOf === "object" ? entry.asOf : {},
    final: !!entry.final,
    mutualFunds: toNumber(entry.mutualFunds),
    stocks: toNumber(entry.stocks),
    usStocks: toNumber(entry.usStocks),
    gold: toNumber(entry.gold),
    silver: toNumber(entry.silver),
    crypto: toNumber(entry.crypto),
    fd: toNumber(entry.fd),
    epf: toNumber(entry.epf),
    ppf: toNumber(entry.ppf),
    bonds: toNumber(entry.bonds),
    bankSaving: toNumber(entry.bankSaving),
    others: toNumber(entry.others),
    liabilities: toNumber(entry.liabilities),
    ...(toNumber(entry.fxRate) > 0 ? { fxRate: toNumber(entry.fxRate) } : {}),
    ...(entry.contributed && typeof entry.contributed === "object" ? { contributed: { mutualFunds: toNumber(entry.contributed.mutualFunds), stocks: toNumber(entry.contributed.stocks), usStocksUsd: toNumber(entry.contributed.usStocksUsd) } } : {}),
    ...(entry.contributedAtPrev && typeof entry.contributedAtPrev === "object" ? { contributedAtPrev: { mutualFunds: toNumber(entry.contributedAtPrev.mutualFunds), stocks: toNumber(entry.contributedAtPrev.stocks), usStocksUsd: toNumber(entry.contributedAtPrev.usStocksUsd) } } : {}),
    ...(entry.holdSig && typeof entry.holdSig === "object" ? { holdSig: entry.holdSig } : {}),
    source: entry.source || "snapshot",
    // audit trail written by the official-close check (must survive every reload and sync)
    ...(entry.audit && typeof entry.audit === "object" ? { audit: entry.audit } : {})
  };
}

/**
 * Rides, runs and strength sessions can't carry steps (the form hides that field), but older versions saved the
 * 8,000-step starter value with them when you switched tabs, inflating every steps total. Drop those phantom steps.
 */
function repairPhantomSteps(list) {
  let fixed = 0;
  const out = (list || []).map((a) => {
    if (a && ["cycling", "running", "workout"].includes(a.type) && Number(a.steps) > 0) {
      fixed++;
      const { steps, ...rest } = a;
      return rest;
    }
    return a;
  });
  return { list: out, fixed };
}

let activityRepairNoticeTimer = null;
function notifyActivityRepair(count) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  clearTimeout(activityRepairNoticeTimer);
  activityRepairNoticeTimer = setTimeout(async () => {
    try {
      toast(`Fixed ${count} ride${count === 1 ? "" : "s"} that had hidden steps counted. Your step totals are now accurate.`, "success");
      await saveData(true, "exercise");
    } catch { /* the next normal save will carry the fix */ }
  }, 2500);
}

/** Every load and every remote merge goes through here: leftover legacy-id copies of imported rows are dropped. */
function normalizeData(data) {
  const normalized = normalizeDataCore(data);
  const HI = typeof window !== "undefined" ? window.LifeLedgerHoldingsIntegrity : null;
  if (!HI) return normalized;
  const c = HI.collapseImportGhosts(normalized);
  if (c.removed) console.warn(`[integrity] removed ${c.removed} leftover duplicate holding row(s) from an older import`);
  return c.removed ? c.data : normalized;
}

function normalizeDataCore(data) {
  return {
    ...clone(defaultData),
    ...data,
    income: ensureIds(data.income || [], "inc"),
    expenses: ensureIds(data.expenses || [], "exp").map(exp => {
      const amt = Math.abs(toNumber(exp.amount));
      if (exp.amount === amt) return exp;
      return { ...exp, amount: amt };
    }),
    assets: ensureIds(data.assets || [], "asset"),
    liabilities: ensureIds(data.liabilities || [], "liab").map((l) =>
      window.LifeLedgerLiability ? window.LifeLedgerLiability.normalizeLiability(l, normalizeOwner) : l
    ),
    mutualFunds: ensureIds(data.mutualFunds || [], "mf").map(t => ({
      ...t,
      transactionType: normalizeTransactionType(t.transactionType)
    })),
    stocks: (() => {
      const rawStocks = Array.isArray(data.stocks) ? data.stocks : [];
      const hasMe = rawStocks.some(s => (s.owner === 'Me' || !s.owner) && (s.symbol || s.company));
      const hasWife = rawStocks.some(s => s.owner === 'Wife' && (s.symbol || s.company));

      const defaultMe = defaultStockHoldings.filter(s => s.owner === 'Me');
      const defaultWife = defaultStockHoldings.filter(s => s.owner === 'Wife');

      const meList = hasMe ? rawStocks.filter(s => s.owner === 'Me' || !s.owner) : defaultMe;
      const wifeList = hasWife ? rawStocks.filter(s => s.owner === 'Wife') : defaultWife;
      const bothList = rawStocks.filter(s => s.owner === 'Both');

      const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;
      const cleanList = [...meList, ...wifeList, ...bothList].map(s => {
        const rawIsin = (isinPattern.test(s.isin || '') && s.isin) ||
                        (isinPattern.test(s.symbol || '') && s.symbol) ||
                        (isinPattern.test(s.company || '') && s.company);
        if (rawIsin) {
          const info = typeof getIsinMapping === 'function' ? getIsinMapping(rawIsin.toUpperCase().trim()) : null;
          if (info && info.symbol) {
            return {
              ...s,
              symbol: info.symbol,
              company: info.company,
              category: info.category || s.category,
              isin: rawIsin.toUpperCase().trim()
            };
          }
        }
        return s;
      });

      return ensureIds(cleanList, "stk");
    })(),
    fd: ensureIds(data.fd || [], "fd"),
    epf: ensureIds(data.epf || [], "epf"),
    bonds: ensureIds(data.bonds || [], "bond"),
    ppf: ensureIds(data.ppf || [], "ppf"),
    gold: (() => {
      const rawGold = Array.isArray(data.gold) ? data.gold : [];
      const cleanGold = rawGold.filter(g => g.id !== "gold-1" && g.id !== "gold-2" && g.id !== "gold-3");
      return ensureIds(cleanGold, "gold").map(normalizeGoldHolding);
    })(),
    fx: normalizeFx(data.fx),
    goldPrice: (() => {
      const gp = data.goldPrice || {};
      let price24k = toNumber(gp.price24k);
      let price22k = toNumber(gp.price22k);

      try {
        const savedManual = typeof localStorage !== "undefined" ? parseFloat(localStorage.getItem(GOLD_MANUAL_RATE_22K_KEY)) : 0;
        if (savedManual > 0) {
          price22k = savedManual;
          price24k = Number((savedManual / (22 / 24)).toFixed(2));
        }
      } catch {}

      if (!price22k || price22k < 3000) {
        price22k = GOLD_BENCHMARK_22K;
      }
      if (!price24k || price24k < 3000) {
        price24k = Number((price22k / (22 / 24)).toFixed(2));
      }

      const prevClose24k = toNumber(gp.prevClose24k) || price24k || GOLD_BENCHMARK_24K;
      const prevClose22k = toNumber(gp.prevClose22k) || price22k || GOLD_BENCHMARK_22K;

      return {
        price24k: price24k || GOLD_BENCHMARK_24K,
        price22k: price22k || GOLD_BENCHMARK_22K,
        prevClose24k,
        prevClose22k,
        lastFetched: gp.lastFetched || null,
        source: gp.source || "reference"
      };
    })(),
    silver: ensureIds(data.silver || [], "slv"),
    crypto: ensureIds(data.crypto || [], "crp"),
    usstocks: (() => {
      const rawStocks = Array.isArray(data.usstocks) ? data.usstocks : [];
      const hasRich = rawStocks.some(s => s.symbol || s.company);
      const list = hasRich ? rawStocks : defaultUsStockHoldings;
      return ensureIds(list, "uss");
    })(),
    banksaving: ensureIds(data.banksaving || [], "sav"),
    others: ensureIds(data.others || [], "oth"),
    goals: ensureIds(data.goals || [], "goal").map(g => {
      if (g.owner === "Both" || g.owner) return g;
      return { ...g, owner: "Both" };
    }),
    tasks: ensureIds(data.tasks || [], "task"),
    // Protection: vehicles, insurance policies and the two birthdays (kept in the vault, synced like everything else)
    vehicles: ensureIds(Array.isArray(data.vehicles) ? data.vehicles : [], "veh"),
    insurance: ensureIds(Array.isArray(data.insurance) ? data.insurance : [], "ins"),
    people: data.people && typeof data.people === "object" ? data.people : { me: { dob: "" }, wife: { dob: "" } },
    protectionSeeded: Boolean(data.protectionSeeded),
    // Tax page: the household's profile, filed returns and family money transfers (private; kept in the vault, synced like everything else)
    taxProfile: data.taxProfile && typeof data.taxProfile === "object" && !Array.isArray(data.taxProfile) ? data.taxProfile : {},
    taxReturns: ensureIds(Array.isArray(data.taxReturns) ? data.taxReturns : [], "taxr"),
    taxFamily: ensureIds(Array.isArray(data.taxFamily) ? data.taxFamily : [], "taxf"),
    // Rates edited in Tax → Rules ({ "2027-28": { source, newRegime, old } }) and the household's rules of thumb (Protection)
    taxRules: data.taxRules && typeof data.taxRules === "object" && !Array.isArray(data.taxRules) ? data.taxRules : {},
    ruleSettings: data.ruleSettings && typeof data.ruleSettings === "object" && !Array.isArray(data.ruleSettings) ? data.ruleSettings : {},
    // The household's choices for the Salary and Spending dashboards: one-off months, price rise, budgets, fixed or flexible
    dashboardSettings: data.dashboardSettings && typeof data.dashboardSettings === "object" && !Array.isArray(data.dashboardSettings) ? data.dashboardSettings : {},
    // Holdings checked against INDmoney by the weekly task on the Mac (it writes only this field)
    // Phones that asked for notifications (the Mac sends to these)
    pushDevices: ensureIds(Array.isArray(data.pushDevices) ? data.pushDevices : [], "push"),
    holdingsCheck: data.holdingsCheck && typeof data.holdingsCheck === "object" && !Array.isArray(data.holdingsCheck) ? data.holdingsCheck : null,
    // The nightly balance sync's own summary (bank savings, crypto, SGB, silver copied from INDmoney); written outside the app
    balanceSync: data.balanceSync && typeof data.balanceSync === "object" && !Array.isArray(data.balanceSync) ? data.balanceSync : null,
    // The monthly tax-law check and the morning brief's receipt (also written by cloud runs, never by the app)
    lawWatch: data.lawWatch && typeof data.lawWatch === "object" && !Array.isArray(data.lawWatch) ? data.lawWatch : null,
    briefRun: data.briefRun && typeof data.briefRun === "object" && !Array.isArray(data.briefRun) ? data.briefRun : null,
    // Shares sold (recorded from a Sync Holdings that found them gone) and the ones still waiting for a price
    sales: ensureIds(Array.isArray(data.sales) ? data.sales : [], "sale"),
    salesPending: ensureIds(Array.isArray(data.salesPending) ? data.salesPending : [], "salecand"),
    // What each broker's own report says for each year (profit, charges, dividends), shown next to the app's figure
    brokerStatements: ensureIds(Array.isArray(data.brokerStatements) ? data.brokerStatements : [], "bst"),
    usTrades: ensureIds(Array.isArray(data.usTrades) ? data.usTrades : [], "ustrade"),
    jobSwitch: ensureIds(Array.isArray(data.jobSwitch) ? data.jobSwitch : [], "jobswitch"),
    // Trades read from broker files (real buy dates) and the partly-explained shares the household agreed to date
    brokerTrades: ensureIds(Array.isArray(data.brokerTrades) ? data.brokerTrades : [], "trade"),
    brokerChoices: ensureIds(Array.isArray(data.brokerChoices) ? data.brokerChoices : [], "choice"),
    // Recurring payments the household added itself (rent, PPF, fees…): they appear in the Outgo calendar
    outgoings: ensureIds(Array.isArray(data.outgoings) ? data.outgoings : [], "out"),
    // The Documents page: an index of the papers kept in Drive (name, kind, person, year, note, Drive link), what is still to collect, and the household's own ticks
    documents: docsCleanList(data.documents),
    docCollectItems: Array.isArray(data.docCollectItems) ? data.docCollectItems.slice(0, 500) : [],
    docCollect: data.docCollect && typeof data.docCollect === "object" && !Array.isArray(data.docCollect) ? data.docCollect : {},
    cardStatements: cardsClean("cleanStatements", data.cardStatements),
    cardBills: cardsClean("cleanBills", data.cardBills),
    cardGaps: cardsClean("cleanGaps", data.cardGaps),
    cardPaid: data.cardPaid && typeof data.cardPaid === "object" && !Array.isArray(data.cardPaid) ? data.cardPaid : {},
    studies: ensureIds(data.studies || [], "study").map(s => {
      if (s.owner === "Me" || s.owner) return s;
      return { ...s, owner: "Me" };
    }),
    workouts: ensureIds(data.workouts || [], "work"),
    activities: (() => {
      const raw = Array.isArray(data.activities) ? data.activities : [];
      const { list, fixed } = repairPhantomSteps(ensureIds(raw, "act"));
      if (fixed) notifyActivityRepair(fixed);
      return list;
    })(),
    fitnessGoals: {
      dailySteps: 10000,
      activeCalories: 500,
      activeMinutes: 45,
      weeklyCyclingKm: 50,
      ...(data.fitnessGoals || {})
    },
    bodyMetrics: (() => {
      const raw = Array.isArray(data.bodyMetrics) ? data.bodyMetrics : [];
      const hasRich = raw.some(b => b.weight || b.bmi);
      const list = hasRich ? raw : defaultBodyMetrics;
      return ensureIds(list, "bm");
    })(),
    habits: ensureIds(data.habits || [], "habit"),
    chat: ensureIds(data.chat || [], "chat"),
    mfMonthlyTarget: data.mfMonthlyTarget || { me: 100000, wife: 100000 },
    interviewPrep: data.interviewPrep || { mastered: [], flagged: [], customProjects: [] },
    interviewTrackerEntries: ensureIds(data.interviewTrackerEntries || [], "itv"),
    advisor: data.advisor && typeof data.advisor === "object" ? data.advisor : { profile: {}, review: null },
    spendingImport: data.spendingImport && Array.isArray(data.spendingImport.ids)
      ? data.spendingImport
      : { ids: [], file: "", importedAt: null },
    netWorthHistory: ensureIds(data.netWorthHistory || [], "nwh").map(normalizeNetWorthHistoryEntry),
  };
}

function ensureIds(items, prefix) {
  let changed = false;
  const result = items.map((item) => {
    if (item.id) return item;
    changed = true;
    return { ...item, id: `${prefix}-${generateUUID()}` };
  });
  return result;
}

function bindTheme() {
  applyTheme(loadTheme());
  document.querySelectorAll("#themeToggle, #settingsThemeToggle").forEach(button => {
    button.addEventListener("click", () => {
      const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      saveTheme(nextTheme);
      renderCashflowChart();
    });
  });
}

function bindNavigation() {
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      activeView = button.dataset.view;
      screens().flush(activeView); // anything still waiting for this screen is drawn before it is shown
      document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      document.querySelectorAll(".view").forEach((view) => {
        view.classList.remove("active");
        view.hidden = true;
      });
      const targetView = document.getElementById(activeView);
      if (targetView) {
        targetView.classList.add("active");
        targetView.hidden = false;
      }
      document.getElementById("todayTitle").textContent = viewTitle(activeView);
      if (activeView === "exercise") renderExerciseView();
    });
  });
}

function bindModals() {
  // (these two used inline onclick handlers, which the Content-Security-Policy does not allow)
  document.getElementById("chatClearBtn")?.addEventListener("click", () => { if (confirm("Clear chat history?")) { state.chat = []; saveData(); renderChat(); } });
  document.getElementById("bodyMetricsModalClose2")?.addEventListener("click", () => { document.getElementById("bodyMetricsModal").hidden = true; });
  document.getElementById("syncLogBody")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-log-filter], [data-log-clear]");
    if (!button) return;
    if (button.hasAttribute("data-log-clear")) { systemLogs = []; openSyncLogModal("all"); } else openSyncLogModal(button.dataset.logFilter);
  });
  document.querySelectorAll("[data-open-modal]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.kind === "gold") {
        openGoldModal();
        return;
      }
      if (button.dataset.kind) {
        quickAddKind = button.dataset.kind;
        buildQuickAddForm(quickAddKind);
      }
      openModal(button.dataset.openModal);
    });
  });

  document.querySelectorAll(".open-sync-log-btn").forEach((button) => {
    button.addEventListener("click", () => {
      openSyncLogModal("all");
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.closest(".modal")));
  });

  document.querySelectorAll(".modal, .modal-overlay").forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });

  // Global Escape key listener: closes any open modal seamlessly across all platforms
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      document.querySelectorAll(".modal:not([hidden]), .modal-overlay:not([hidden])").forEach((modal) => {
        closeModal(modal);
      });
    }
  });
}

function bindFinanceTabs() {
  document.querySelectorAll("[data-finance-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      activeFinanceTab = button.dataset.financeTab;
      document.querySelectorAll("[data-finance-tab]").forEach((tab) => tab.classList.remove("active"));
      button.classList.add("active");
      try {
        button.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      } catch (_) {}
      document.querySelectorAll(".finance-tab").forEach((tab) => tab.classList.remove("active"));
      document.getElementById(`finance-${activeFinanceTab}`)?.classList.add("active");
      if (activeFinanceTab === "expenses") renderExpenseExplorer();
      if (activeFinanceTab === "gold") renderGold();
      if (activeFinanceTab === "networthhistory") renderNetWorthHistory();
      if (activeFinanceTab === "overview") renderDashboards();
    });
  });

  document.getElementById("expenseMonthSelect")?.addEventListener("change", (event) => {
    activeExpenseMonth = event.target.value;
    activeExpensePage = 0;
    renderExpenseExplorer();
  });

  document.getElementById("expenseSearchInput")?.addEventListener("input", debounce(() => {
    activeExpensePage = 0;
    renderExpenseExplorer(false);
  }, 150));

  document.getElementById("expensePagePrev")?.addEventListener("click", () => {
    activeExpensePage = Math.max(0, activeExpensePage - 1);
    renderExpenseExplorer(false);
  });

  document.getElementById("expensePageNext")?.addEventListener("click", () => {
    activeExpensePage += 1;
    renderExpenseExplorer(false);
  });

  document.getElementById("toggleExpenseTableZoom")?.addEventListener("click", () => {
    const btn = document.getElementById("toggleExpenseTableZoom");
    const container = document.querySelector(".expense-split");
    if (container && btn) {
      const isZoomed = container.classList.toggle("table-zoomed");
      btn.textContent = isZoomed ? "🔍 Split view" : "🔍 Expand";
    }
  });

  document.getElementById("expenseTable")?.addEventListener("click", async (event) => {
    const editBtn = event.target.closest(".edit-expense-btn");
    const deleteBtn = event.target.closest(".delete-expense-btn");
    if (editBtn) {
      const id = editBtn.dataset.id;
      buildQuickAddForm("expense", id);
      openModal("quickAddModal");
    } else if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      if (id) await deleteExpense(id);
    }
  });

  document.getElementById("salaryLedgerInput")?.addEventListener("change", async (event) => {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = "";   // so choosing the same file again still fires
    try { await importSalaryLedgerFile(file); } catch (err) { toast("The salary ledger could not be imported: " + (err && err.message ? err.message : "unknown error"), "error"); }
  });
  document.getElementById("salaryLedgerBtn")?.addEventListener("click", () => document.getElementById("salaryLedgerInput")?.click());

  document.getElementById("incomeTable")?.addEventListener("click", async (event) => {
    const editBtn = event.target.closest(".edit-income-btn");
    const deleteBtn = event.target.closest(".delete-income-btn");
    const detailBtn = event.target.closest(".salary-detail-btn");
    if (detailBtn) {
      const id = detailBtn.dataset.id;
      if (openSalaryRows.has(id)) openSalaryRows.delete(id); else openSalaryRows.add(id);
      renderIncomeTable();
    } else if (editBtn) {
      const id = editBtn.dataset.id;
      buildQuickAddForm("income", id);
      openModal("quickAddModal");
    } else if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      if (id && confirm("Are you sure you want to delete this salary entry?")) {
        state.income = state.income.filter(item => item.id !== id);
        renderExpensesOnly();
        toast("Salary entry deleted.");
        saveData(true, "income");
      }
    }
  });

  document.getElementById("mutualFundTable")?.addEventListener("click", async (event) => {
    const editBtn = event.target.closest(".edit-mutualFund-btn");
    const deleteBtn = event.target.closest(".delete-mutualFund-btn");
    if (editBtn) {
      const id = editBtn.dataset.id;
      buildQuickAddForm("mutualFund", id);
      openModal("quickAddModal");
    } else if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      if (id && confirm("Are you sure you want to delete this mutual fund transaction?")) {
        state.mutualFunds = state.mutualFunds.filter(item => item.id !== id);
        renderExpensesOnly();
        toast("Mutual fund transaction deleted.");
        saveData(true, "mutualFund");
      }
    }
  });

  document.addEventListener("click", async (event) => {
    const logBtn = event.target.closest(".open-sync-log-btn") || event.target.closest('[data-open-modal="syncLogModal"]');
    if (logBtn) {
      openSyncLogModal("all");
    }
    const editBtn = event.target.closest(".edit-btn");
    const deleteBtn = event.target.closest(".delete-btn");
    if (editBtn) {
      const id = editBtn.dataset.id;
      const kind = editBtn.dataset.kind;
      if (id && kind) {
        buildQuickAddForm(kind, id);
        openModal("quickAddModal");
      }
    } else if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      const kind = deleteBtn.dataset.kind;
      if (id && kind) {
        const stateKeys = {
          stock: "stocks",
          fd: "fd",
          epf: "epf",
          bonds: "bonds",
          ppf: "ppf",
          gold: "gold",
          silver: "silver",
          crypto: "crypto",
          usstocks: "usstocks",
          banksaving: "banksaving",
          others: "others",
          liability: "liabilities",
          goal: "goals",
          task: "tasks",
          workout: "workouts",
          study: "studies",
          habit: "habits"
        };
        const stateKey = stateKeys[kind];
        if (stateKey && confirm(`Are you sure you want to delete this ${kind} entry?`)) {
          state[stateKey] = (state[stateKey] || []).filter(item => item.id !== id);
          if (kind === "liability") refreshNetWorthRecord("delete");
          if (kind === "expense" || kind === "income" || kind === "asset" || kind === "liability" || kind === "mutualFund" || kind === "stock" || kind === "fd" || kind === "epf" || kind === "bonds" || kind === "ppf" || kind === "gold" || kind === "silver" || kind === "crypto" || kind === "usstocks" || kind === "banksaving" || kind === "others") {
            renderExpensesOnly();
          } else if (kind === "task") {
            renderTodoOnly();
          } else if (kind === "goal") {
            renderGoalsOnly();
          } else if (kind === "workout") {
            renderExerciseOnly();
            renderDashboardOnly();
          } else if (kind === "habit") {
            renderHabitsOnly();
            renderDashboardOnly();
          } else if (kind === "study") {
            renderCareerOnly();
          } else {
            renderAll();
          }
          toast(`${kind.charAt(0).toUpperCase() + kind.slice(1)} entry deleted.`);
          saveData(true, kind);
        }
      }
    }
  });

  document.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-stock-btn');
    if (editBtn) {
      const id = editBtn.dataset.id;
      buildQuickAddForm('stock', id);
      const modal = document.getElementById('quickAddModal');
      if (modal) modal.hidden = false;
    }
    const deleteBtn = e.target.closest('.delete-stock-btn');
    if (deleteBtn) {
      const id = deleteBtn.dataset.id;
      if (confirm('Delete this stock entry?')) {
        state.stocks = state.stocks.filter(s => s.id !== id);
        saveData(true, 'stock');
        renderStockHoldingsPanel();
      }
    }
    const auditStockBtn = e.target.closest('.audit-stock-btn');
    if (auditStockBtn) {
      const { symbol, owner, demat } = auditStockBtn.dataset;
      openHoldingAuditModal(symbol, owner, demat, false);
    }
    const auditUsStockBtn = e.target.closest('.audit-usstock-btn');
    if (auditUsStockBtn) {
      const { symbol, owner, demat } = auditUsStockBtn.dataset;
      openHoldingAuditModal(symbol, owner, demat, true);
    }
    const syncLogBtn = e.target.closest('.open-sync-log-btn');
    if (syncLogBtn) {
      openSyncLogModal('all');
    }
  });

  document.getElementById("refreshMutualFundNAVsBtn")?.addEventListener("click", async () => {
    await refreshMutualFundNAVs(true);
    renderAll();
  });
  document.getElementById("mfReconcileBtn")?.addEventListener("click", openMfReconciliationModal);
  document.getElementById('refreshStockPricesBtn')?.addEventListener('click', async () => {
    await refreshStockPrices(true);
    renderAll();
  });
  document.getElementById('refreshUsStockPricesBtn')?.addEventListener('click', async () => {
    await refreshUsStockPrices(true);
    renderAll();
  });
  document.getElementById('topbarRefreshAllBtn')?.addEventListener('click', () => refreshAllLivePrices(true));

  document.getElementById("redeemFundBtn")?.addEventListener("click", () => {
    buildQuickAddForm("mutualFund");
    const txnTypeSelect = document.querySelector('#quickAddForm [name="transactionType"]');
    if (txnTypeSelect) {
      txnTypeSelect.value = "REDEMPTION";
      txnTypeSelect.dispatchEvent(new Event("change"));
    }
    openModal("quickAddModal");
  });

  document.getElementById('toggleStockViewHoldings')?.addEventListener('click', () => {
    activeStockView = 'holdings';
    document.getElementById('toggleStockViewHoldings')?.classList.add('active');
    document.getElementById('toggleStockViewTxns')?.classList.remove('active');
    renderStockHoldingsPanel();
  });
  document.getElementById('toggleStockViewTxns')?.addEventListener('click', () => {
    activeStockView = 'txns';
    document.getElementById('toggleStockViewTxns')?.classList.add('active');
    document.getElementById('toggleStockViewHoldings')?.classList.remove('active');
    renderStockHoldingsPanel();
  });


  document.querySelectorAll('[data-stock-broker]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-stock-broker]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeStockBroker = btn.dataset.stockBroker;
      renderStockHoldingsPanel();
    });
  });


  document.getElementById('toggleUsStockViewHoldings')?.addEventListener('click', () => {
    activeUsStockView = 'holdings';
    document.getElementById('toggleUsStockViewHoldings')?.classList.add('active');
    document.getElementById('toggleUsStockViewTxns')?.classList.remove('active');
    renderUsStockHoldingsPanel();
  });
  document.getElementById('toggleUsStockViewTxns')?.addEventListener('click', () => {
    activeUsStockView = 'txns';
    document.getElementById('toggleUsStockViewTxns')?.classList.add('active');
    document.getElementById('toggleUsStockViewHoldings')?.classList.remove('active');
    renderUsStockHoldingsPanel();
  });


  document.querySelectorAll('[data-us-broker]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-us-broker]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeUsStockBroker = btn.dataset.usBroker;
      renderUsStockHoldingsPanel();
    });
  });


  document.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-usstock-btn');
    if (editBtn) {
      const id = editBtn.dataset.id;
      buildQuickAddForm('usstocks', id);
      const modal = document.getElementById('quickAddModal');
      if (modal) modal.hidden = false;
      return;
    }
    const delBtn = e.target.closest('.delete-usstock-btn');
    if (delBtn) {
      const id = delBtn.dataset.id;
      if (confirm('Are you sure you want to delete this US stock entry?')) {
        state.usstocks = state.usstocks.filter(s => s.id !== id);
        saveData(true, 'usstocks');
        renderUsStockHoldingsPanel();
        toast('🗑️ US stock entry deleted.');
      }
    }
  });


  document.querySelectorAll(".sync-holdings-btn")?.forEach(btn => {
    btn.addEventListener("click", () => {
      syncHoldingsFromDrive();
    });
  });

  const mfHoldingsBtn = document.getElementById("toggleMfViewHoldings");
  const mfTxnsBtn = document.getElementById("toggleMfViewTxns");
  const mfInsightsBtn = document.getElementById("toggleMfViewInsights");
  
  mfHoldingsBtn?.addEventListener("click", () => {
    activeMfView = "holdings";
    mfHoldingsBtn.classList.add("active");
    mfTxnsBtn?.classList.remove("active");
    mfInsightsBtn?.classList.remove("active");
    const tableWrap = document.querySelector('#finance-mutualfunds .table-wrap');
    const insightsPanel = document.getElementById('mfInsightsPanel');
    if (tableWrap) tableWrap.style.display = '';
    if (insightsPanel) insightsPanel.style.display = 'none';
    renderMutualFundsPanel();
  });
  
  mfTxnsBtn?.addEventListener("click", () => {
    activeMfView = "txns";
    mfTxnsBtn.classList.add("active");
    mfHoldingsBtn?.classList.remove("active");
    mfInsightsBtn?.classList.remove("active");
    const tableWrap = document.querySelector('#finance-mutualfunds .table-wrap');
    const insightsPanel = document.getElementById('mfInsightsPanel');
    if (tableWrap) tableWrap.style.display = '';
    if (insightsPanel) insightsPanel.style.display = 'none';
    renderMutualFundsPanel();
  });

  mfInsightsBtn?.addEventListener("click", () => {
    activeMfView = "insights";
    mfInsightsBtn.classList.add("active");
    mfHoldingsBtn?.classList.remove("active");
    mfTxnsBtn?.classList.remove("active");
    const tableWrap = document.querySelector('#finance-mutualfunds .table-wrap');
    const insightsPanel = document.getElementById('mfInsightsPanel');
    if (tableWrap) tableWrap.style.display = 'none';
    if (insightsPanel) insightsPanel.style.display = '';
    renderMfInsightsPanel();
  });

  document.querySelectorAll("[data-holdings-owner]").forEach((button) => {
    button.addEventListener("click", () => {
      activeHoldingsOwner = button.dataset.holdingsOwner;
      document.querySelectorAll("[data-holdings-owner]").forEach((tab) => {
        if (tab.dataset.holdingsOwner === activeHoldingsOwner) {
          tab.classList.add("active");
        } else {
          tab.classList.remove("active");
        }
      });
      renderHoldingsTabs();
    });
  });

  document.querySelectorAll("[data-expense-owner]").forEach((button) => {
    button.addEventListener("click", () => {
      activeExpenseOwner = button.dataset.expenseOwner;
      document.querySelectorAll("[data-expense-owner]").forEach((tab) => tab.classList.remove("active"));
      button.classList.add("active");
      activeExpensePage = 0;
      renderExpenseExplorer(false);
    });
  });

}

function bindCareerTabs() {
  document.querySelectorAll("[data-career-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCareerTab = button.dataset.careerTab;
      document.querySelectorAll("[data-career-tab]").forEach((tab) => tab.classList.remove("active"));
      button.classList.add("active");
      try {
        button.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      } catch (_) {}
      document.querySelectorAll(".career-tab").forEach((tab) => {
        tab.classList.remove("active");
        tab.hidden = true;
      });
      const activeTabEl = document.getElementById(`career-${activeCareerTab}`);
      if (activeTabEl) {
        activeTabEl.classList.add("active");
        activeTabEl.hidden = false;
      }
      
      const addBtn = document.getElementById("careerAddBtn");
      if (addBtn) {
        addBtn.style.display = (activeCareerTab === "interview" || activeCareerTab === "ittracker") ? "none" : "";
      }

      // Bind & render Interview Tracker on switch
      if (activeCareerTab === "ittracker") {
        bindInterviewTracker();
        renderInterviewTracker();
      }
      
      renderCareer();
    });
  });

  // Initialize prep controls and simulator once
  initInterviewControls();
  initSimulator();

  const careerAddBtn = document.getElementById("careerAddBtn");
  careerAddBtn?.addEventListener("click", () => {
    const kind = careerAddBtn.dataset.kind || "study";
    buildQuickAddForm(kind);
    openModal("quickAddModal");
  });
}

async function importBuiltInMasterSheet() {
  await ensureXlsx();
  if (!window.XLSX) {
    throw new Error("Excel support needs internet once to load the SheetJS parser.");
  }

  let response;
  for (const path of MASTER_SHEET_PATHS) {
    const attempt = await fetch(path);
    if (attempt.ok) {
      response = attempt;
      break;
    }
  }
  if (!response) {
    throw new Error(
      "Master workbook not found. Copy your file to data/salary-and-expenses.xlsx or use Upload sheet."
    );
  }

  const buffer = await response.arrayBuffer();
  const file = new File([buffer], "salary-and-expenses.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  return parseImportFile(file, "auto");
}

function bindImports() {
  document.getElementById("importMasterSheetButton")?.addEventListener("click", async () => {
    const ok = confirm(
      "Import salary and expenses from your master workbook?\n\nThis replaces current salary and expense rows (other data stays)."
    );
    if (!ok) return;

    try {
      await runImport(async () => {
        const imported = await importBuiltInMasterSheet();
        state.income = [];
        state.expenses = [];
        mergeImportedData(imported);
        return imported;
      });
      closeModal(document.getElementById("importModal"));
    } catch (error) {
      document.getElementById("importStatus").textContent = error.message;
      toast(error.message);
    }
  });

  document.getElementById("importFileButton").addEventListener("click", async () => {
    const file = document.getElementById("fileInput").files[0];
    const kind = document.getElementById("importKind").value;
    if (!file) {
      toast("Choose an Excel, CSV, or JSON file first.");
      return;
    }

    try {
      await runImport(async () => {
        const imported = await parseImportFile(file, kind);
        mergeImportedData(imported);
        return imported;
      });
    } catch (error) {
      document.getElementById("importStatus").textContent = error.message;
      toast(error.message);
    }
  });

  document.getElementById("importBackupButton").addEventListener("click", async () => {
    const file = document.getElementById("fileInput").files[0];
    if (!file) {
      toast("Choose a JSON backup file first.");
      return;
    }
    try {
      const text = await file.text();
      state = normalizeData(JSON.parse(text));
      recalculateGoldHoldingsValues();   // normalizeData priced gold with the PREVIOUS state's rate; redo it with this state's
      await saveData(true);
      renderAll();
      toast("Backup restored.");
      closeModal(document.getElementById("importModal"));
    } catch (error) {
      toast("That backup could not be imported.");
    }
  });
}

function bindReset() {
  document.querySelectorAll("[data-reset-scope]").forEach((button) => {
    button.addEventListener("click", () => resetData(button.dataset.resetScope));
  });
}

function bindChat() {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");

  // Helper: create a live streaming bubble
  function createStreamBubble() {
    const log = document.getElementById("chatLog");
    const bubble = document.createElement("div");
    bubble.className = "chat-message assistant streaming";
    bubble.innerHTML = `<span class="stream-cursor">▋</span>`;
    log.append(bubble);
    log.scrollTop = log.scrollHeight;
    return bubble;
  }

  function updateStreamBubble(bubble, text) {
    bubble.innerHTML = formatChatMarkdown(text) + `<span class="stream-cursor">▋</span>`;
    const log = document.getElementById("chatLog");
    log.scrollTop = log.scrollHeight;
  }

  function finalizeStreamBubble(bubble, text) {
    bubble.classList.remove("streaming");
    bubble.innerHTML = formatChatMarkdown(text);
    const log = document.getElementById("chatLog");
    log.scrollTop = log.scrollHeight;
  }

  async function sendMessage(question) {
    if (!question) return;
    addChat("user", question);
    input.value = "";
    input.disabled = true;

    if (window.LifeLedgerAI?.isAiAvailable() && window.LifeLedgerAI?.streamAgent) {
      // ── Streaming path ──
      hideTypingIndicator();
      const streamBubble = createStreamBubble();
      const recentHistory = state.chat.filter(m => m.role === "user" || m.role === "assistant").slice(-10);
      const dataContext = window.LifeLedgerAI.buildDataContext(state);

      let isFinished = false;
      const watchdog = setTimeout(() => {
        if (isFinished) return;
        isFinished = true;
        console.warn("[AI Agent] Stream timed out after 120s");
        window.LifeLedgerAI?.cancelRequest?.();
        streamBubble.remove();
        const fallback = answerQuestion(question);
        addChat("assistant", fallback + "\n\n_⚠️ AI response timed out. Please check your API key or network connection._");
        input.disabled = false;
        input.focus();
      }, 120000);

      window.LifeLedgerAI.streamAgent(
        question,
        dataContext,
        recentHistory,
        // onChunk — called on every token batch
        (accumulatedText) => {
          if (isFinished) return;
          updateStreamBubble(streamBubble, accumulatedText);
        },
        // onDone — called when stream finishes
        (fullText) => {
          if (isFinished) return;
          isFinished = true;
          clearTimeout(watchdog);
          finalizeStreamBubble(streamBubble, fullText);
          state.chat.push({ id: `chat-${generateUUID()}`, role: "assistant", text: fullText, at: new Date().toISOString() });
          saveData();
          input.disabled = false;
          input.focus();
        },
        // onError — fallback to regex answer
        (err) => {
          if (isFinished) return;
          isFinished = true;
          clearTimeout(watchdog);
          console.warn("[AI Agent] Stream error:", err.message);
          streamBubble.remove();
          const fallback = answerQuestion(question);
          addChat("assistant", fallback + "\n\n_⚠️ AI error: " + err.message + "_");
          input.disabled = false;
          input.focus();
        }
      );
    } else if (window.LifeLedgerAI?.isAiAvailable()) {
      // ── Non-streaming fallback ──
      showTypingIndicator();
      try {
        const recentHistory = state.chat.filter(m => m.role === "user" || m.role === "assistant").slice(-10);
        const aiResponse = await window.LifeLedgerAI.askAgent(question, state, recentHistory);
        hideTypingIndicator();
        addChat("assistant", aiResponse);
      } catch (error) {
        hideTypingIndicator();
        addChat("assistant", answerQuestion(question) + "\n\n_⚠️ AI unavailable: " + error.message + "_");
      }
      input.disabled = false;
      input.focus();
    } else {
      // ── Offline regex fallback ──
      addChat("assistant", answerQuestion(question));
      input.disabled = false;
      input.focus();
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    await sendMessage(question);
  });

  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", async () => {
      const question = button.dataset.prompt;
      await sendMessage(question);
    });
  });

  // Daily Briefing button
  document.getElementById("dailyBriefingBtn")?.addEventListener("click", async () => {
    if (!window.LifeLedgerAI?.isAiAvailable()) {
      toast("Set up your Google Gemini or OpenRouter API key in Settings to use AI features.");
      return;
    }
    addChat("user", "📋 Generate my daily briefing");
    showTypingIndicator();
    try {
      const briefing = await window.LifeLedgerAI.generateDailyBriefing(state);
      hideTypingIndicator();
      addChat("assistant", briefing);
    } catch (error) {
      hideTypingIndicator();
      addChat("assistant", "Could not generate briefing: " + error.message);
    }
  });

  ensureAssistantWelcome(true);
  updateAiModeBadge();
}

function showTypingIndicator() {
  const log = document.getElementById("chatLog");
  let indicator = document.getElementById("aiTypingIndicator");
  if (!indicator) {
    indicator = document.createElement("div");
    indicator.id = "aiTypingIndicator";
    indicator.className = "chat-message assistant ai-typing";
    indicator.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div> <span class="typing-text">AI is thinking...</span>';
  }
  log.append(indicator);
  log.scrollTop = log.scrollHeight;
}

function hideTypingIndicator() {
  document.getElementById("aiTypingIndicator")?.remove();
}

function updateAiModeBadge() {
  const label = document.getElementById("aiModeLabel");
  const badge = document.getElementById("aiModeBadge");
  const dot = badge?.querySelector(".chat-online-dot");
  const settingsStatus = document.getElementById("settingsAiStatus");

  const isAvailable = window.LifeLedgerAI?.isAiAvailable();
  const provider = window.LifeLedgerAI?.getProvider() || "gemini";
  const providerName = provider === "gemini" ? "Gemini" : "OpenRouter";
  const model = window.LifeLedgerAI?.getModel() || (provider === "gemini" ? "gemini-2.5-flash" : "google/gemini-2.5-flash");
  const shortModel = model.split("/").pop() || model;

  if (isAvailable) {
    if (label) label.textContent = `🧠 ${providerName} (${shortModel})`;
    if (dot) dot.style.background = "#10b981";
    if (settingsStatus) {
      settingsStatus.textContent = `✅ ${providerName} Active (${shortModel})`;
      settingsStatus.style.color = "#10b981";
    }
  } else {
    if (label) label.textContent = "Offline Mode";
    if (dot) dot.style.background = "#f59e0b";
    if (settingsStatus) {
      settingsStatus.textContent = "❌ No API Key Configured";
      settingsStatus.style.color = "#ef4444";
    }
  }
}

function bindExport() {
  document.querySelectorAll("#exportDataButton, #settingsExportDataButton").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!confirm("This backup file is NOT encrypted: anyone who gets it can read all your finances. Keep it somewhere private and delete it when you no longer need it.\n\nSave the backup?")) return;
      // The AI keys are not part of a backup: they stay in the vault only
      const copy = JSON.parse(JSON.stringify(state));
      if (copy.advisor) delete copy.advisor.aiKeys;
      const blob = new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `life-ledger-backup-${todayISO()}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast("Backup exported.");
    });
  });
}

// ── AI permission ────────────────────────────────────────────────────────────────────────────────────────────────────────
// Questions to the AI assistant and the advisor's review send a summary of your finances to the AI provider you chose. That only
// happens after you have said yes once for that provider; you can take it back in Settings.
const AI_PROVIDER_LABEL = { gemini: "Google (Gemini)", openrouter: "OpenRouter and the AI model you chose there" };
function aiConsentAt(provider) { return (state.advisor && state.advisor.aiConsent && state.advisor.aiConsent[provider]) || ""; }
function setAiConsent(provider, on) {
  state.advisor = { ...(state.advisor || {}), aiConsent: { ...((state.advisor && state.advisor.aiConsent) || {}), [provider]: on ? new Date().toISOString() : "" } };
  saveData(true);
  renderAiConsent();
}
async function askAiConsent(provider) {
  if (aiConsentAt(provider)) return true;
  const who = AI_PROVIDER_LABEL[provider] || provider;
  const yes = confirm(`Send your question and a summary of your finances to ${who}?\n\nThis can include your net worth, holdings, income, expenses, tax and goals. ${who.split(" ")[0]} processes it under its own terms, outside this app.\n\nNothing is sent unless you press OK. You can take this back in Settings → AI Agent.`);
  if (yes) setAiConsent(provider, true);
  return yes;
}
function renderAiConsent() {
  const line = document.getElementById("aiConsentLine"), button = document.getElementById("aiConsentWithdraw");
  if (!line || !button) return;
  const given = Object.keys(AI_PROVIDER_LABEL).filter((p) => aiConsentAt(p));
  line.textContent = given.length
    ? `🔒 You allowed sending a summary of your finances to ${given.map((p) => `${AI_PROVIDER_LABEL[p]} (since ${formatDate(aiConsentAt(p).slice(0, 10))})`).join(" and ")}.`
    : "🔒 Nothing is sent to an AI service until you agree, the first time you ask. Your finances are summarised and sent to the provider you choose below.";
  button.hidden = given.length === 0;
}

function bindAiSettings() {
  document.getElementById("aiConsentWithdraw")?.addEventListener("click", () => { Object.keys(AI_PROVIDER_LABEL).forEach((p) => { if (aiConsentAt(p)) setAiConsent(p, false); }); toast("AI permission withdrawn. Nothing will be sent until you agree again."); });
  renderAiConsent();
  // Provider Tabs & Panels
  const tabGemini = document.getElementById("tabProviderGemini");
  const tabOpenRouter = document.getElementById("tabProviderOpenRouter");
  const geminiPanel = document.getElementById("geminiSettingsPanel");
  const openrouterPanel = document.getElementById("openrouterSettingsPanel");

  // Inputs & Controls
  const geminiKeyInput = document.getElementById("settingsGeminiApiKey");
  const geminiModelSelect = document.getElementById("settingsGeminiModelSelect");
  const toggleGeminiKeyBtn = document.getElementById("toggleGeminiKeyVis");

  const openrouterKeyInput = document.getElementById("settingsOpenRouterApiKey");
  const openrouterModelSelect = document.getElementById("settingsAiModelSelect");
  const toggleOpenRouterKeyBtn = document.getElementById("toggleOpenRouterKeyVis");

  const statusEl = document.getElementById("settingsAiStatus");
  const saveBtn = document.getElementById("settingsSaveApiKey");
  const testBtn = document.getElementById("settingsTestAiBtn");
  const clearBtn = document.getElementById("settingsClearApiKey");

  // Provider Tab Switching
  function switchProvider(provider) {
    const isGemini = provider === "gemini";
    if (tabGemini) {
      tabGemini.classList.toggle("active", isGemini);
      tabGemini.setAttribute("aria-selected", isGemini ? "true" : "false");
    }
    if (tabOpenRouter) {
      tabOpenRouter.classList.toggle("active", !isGemini);
      tabOpenRouter.setAttribute("aria-selected", !isGemini ? "true" : "false");
    }
    if (geminiPanel) geminiPanel.style.display = isGemini ? "block" : "none";
    if (openrouterPanel) openrouterPanel.style.display = !isGemini ? "block" : "none";
    window.LifeLedgerAI?.setProvider(provider);
    updateAiModeBadge();
  }

  tabGemini?.addEventListener("click", () => switchProvider("gemini"));
  tabOpenRouter?.addEventListener("click", () => switchProvider("openrouter"));

  // Prefill existing values
  const currentProvider = window.LifeLedgerAI?.getProvider ? window.LifeLedgerAI.getProvider() : "gemini";
  switchProvider(currentProvider);

  if (geminiKeyInput && window.LifeLedgerAI?.getGeminiKey) {
    geminiKeyInput.value = window.LifeLedgerAI.getGeminiKey();
  }
  if (geminiModelSelect && window.LifeLedgerAI?.getGeminiModel) {
    geminiModelSelect.value = window.LifeLedgerAI.getGeminiModel();
  }

  if (openrouterKeyInput && window.LifeLedgerAI?.getOpenRouterKey) {
    openrouterKeyInput.value = window.LifeLedgerAI.getOpenRouterKey();
  }
  if (openrouterModelSelect && window.LifeLedgerAI?.getOpenRouterModel) {
    openrouterModelSelect.value = window.LifeLedgerAI.getOpenRouterModel();
  }

  // Key Visibility Toggles
  toggleGeminiKeyBtn?.addEventListener("click", () => {
    if (!geminiKeyInput) return;
    const isPass = geminiKeyInput.type === "password";
    geminiKeyInput.type = isPass ? "text" : "password";
    toggleGeminiKeyBtn.textContent = isPass ? "🔒" : "👁️";
  });

  toggleOpenRouterKeyBtn?.addEventListener("click", () => {
    if (!openrouterKeyInput) return;
    const isPass = openrouterKeyInput.type === "password";
    openrouterKeyInput.type = isPass ? "text" : "password";
    toggleOpenRouterKeyBtn.textContent = isPass ? "🔒" : "👁️";
  });

  // Model Select changes
  geminiModelSelect?.addEventListener("change", () => {
    window.LifeLedgerAI?.setGeminiModel(geminiModelSelect.value);
    updateAiModeBadge();
  });

  openrouterModelSelect?.addEventListener("change", () => {
    window.LifeLedgerAI?.setOpenRouterModel(openrouterModelSelect.value);
    updateAiModeBadge();
  });

  // Stock Price Proxy setting
  const stockProxyInput = document.getElementById('settingsStockProxyUrl');
  const stockProxySaveBtn = document.getElementById('settingsSaveStockProxy');
  const stockProxyTestBtn = document.getElementById('settingsTestStockProxy');
  if (stockProxyInput) stockProxyInput.value = localStorage.getItem(STOCK_PROXY_URL_KEY) || '';
  stockProxySaveBtn?.addEventListener('click', () => {
    const rawVal = stockProxyInput?.value?.trim() || '';
    const cleanUrl = rawVal.replace(/^["']|["']$/g, '').trim();
    if (cleanUrl) {
      localStorage.setItem(STOCK_PROXY_URL_KEY, cleanUrl);
      if (stockProxyInput) stockProxyInput.value = cleanUrl;
      toast('✅ Stock price proxy URL saved.');
    } else {
      localStorage.removeItem(STOCK_PROXY_URL_KEY);
      toast('Stock proxy URL cleared.');
    }
  });

  stockProxyTestBtn?.addEventListener('click', async () => {
    const rawVal = stockProxyInput?.value?.trim() || (typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : '') || '';
    const cleanUrl = rawVal.replace(/^["']|["']$/g, '').replace(/\?+$/, '').trim();
    if (!cleanUrl) {
      toast('⚠️ Please enter a Proxy URL first.');
      return;
    }
    toast('🔄 Testing proxy connection…');
    try {
      const sep = cleanUrl.includes('?') ? '&' : '?';
      const testUrl = `${cleanUrl}${sep}symbols=AAPL,VOO,RELIANCE&symbol=AAPL,VOO,RELIANCE&market=US`;
      const resp = await fetch(testUrl, { signal: AbortSignal.timeout(15000) });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const parsedAapl = parseStockProxyPrice(data, 'AAPL');
      const parsedRel = parseStockProxyPrice(data, 'RELIANCE');
      if (parsedAapl || parsedRel || (data && (data.status === 'ok' || data.version))) {
        const aaplStr = parsedAapl ? ` AAPL: $${parsedAapl.price.toFixed(2)}` : '';
        const relStr = parsedRel ? ` RELIANCE: ₹${parsedRel.price.toFixed(2)}` : '';
        toast(`✅ Proxy connected successfully!${aaplStr}${relStr}`);
      } else {
        toast('⚠️ Proxy responded, but did not return prices. Check script deployment.');
      }
    } catch (e) {
      toast(`⚠️ Proxy test failed: ${e.message}`);
    }
  });

  // Gold Market Rate & API setting
  const goldRate22kInput = document.getElementById('settingsGoldRate22k');
  const goldApiUrlInput = document.getElementById('settingsGoldApiUrl');
  const goldSettingsSaveBtn = document.getElementById('settingsSaveGoldSettings');

  if (goldRate22kInput) {
    const cur22k = getCaratGoldRate("22K");
    goldRate22kInput.value = cur22k ? cur22k.toFixed(2) : "13709.00";
  }
  if (goldApiUrlInput) {
    goldApiUrlInput.value = localStorage.getItem(GOLD_API_URL_KEY) || '';
  }
  goldSettingsSaveBtn?.addEventListener('click', () => {
    const rateVal = parseFloat(goldRate22kInput?.value);
    const apiUrlVal = goldApiUrlInput?.value?.trim() || '';

    if (rateVal && rateVal > 0) {
      localStorage.setItem(GOLD_MANUAL_RATE_22K_KEY, String(rateVal));
      const rate24k = Number((rateVal / (22 / 24)).toFixed(2));
      state.goldPrice = {
        price22k: rateVal,
        price24k: rate24k,
        lastFetched: new Date().toISOString(),
        source: "settings"
      };
    } else {
      localStorage.removeItem(GOLD_MANUAL_RATE_22K_KEY);
    }

    if (apiUrlVal) {
      localStorage.setItem(GOLD_API_URL_KEY, apiUrlVal);
    } else {
      localStorage.removeItem(GOLD_API_URL_KEY);
    }

    recalculateGoldHoldingsValues();
    persist();
    renderGold();
    renderMetrics();
    renderNetWorth();
    toast('✅ Gold market rate & settings saved!');
  });

  // Test AI Connection button
  testBtn?.addEventListener("click", async () => {
    const activeProv = window.LifeLedgerAI?.getProvider() || "gemini";
    const activeProvName = activeProv === "gemini" ? "Google Gemini" : "OpenRouter";
    const activeModel = window.LifeLedgerAI?.getModel() || (activeProv === "gemini" ? "gemini-2.5-flash" : "google/gemini-2.5-flash");
    const activeKey = activeProv === "gemini" ? window.LifeLedgerAI?.getGeminiKey() : window.LifeLedgerAI?.getOpenRouterKey();

    if (!activeKey) {
      if (statusEl) {
        statusEl.textContent = `❌ Enter ${activeProvName} key first`;
        statusEl.style.color = "#ef4444";
      }
      toast(`⚠️ Please enter your ${activeProvName} API key first.`);
      return;
    }

    if (statusEl) {
      statusEl.textContent = `⏳ Testing ${activeProvName} (${activeModel})...`;
      statusEl.style.color = "var(--brand, #3b82f6)";
    }
    toast(`⏳ Testing ${activeProvName} connection (${activeModel})...`);

    try {
      const response = await window.LifeLedgerAI.askAgent("Connection test. Reply with 'Connected successfully!'", state, []);
      if (statusEl) {
        statusEl.textContent = `✅ ${activeProvName} Connected & Verified!`;
        statusEl.style.color = "#10b981";
      }
      toast(`✅ ${activeProvName} Verified! Response: "${response.slice(0, 50)}..."`);
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `❌ Test Failed: ${err.message.slice(0, 45)}`;
        statusEl.style.color = "#ef4444";
      }
      toast(`❌ Test Failed: ${err.message}`);
    }
  });

  // Save settings
  saveBtn?.addEventListener("click", () => {
    const gKey = geminiKeyInput?.value?.trim() || "";
    const gModel = geminiModelSelect?.value || "gemini-2.5-flash";
    const oKey = openrouterKeyInput?.value?.trim() || "";
    const oModel = openrouterModelSelect?.value || "google/gemini-2.5-flash";

    window.LifeLedgerAI?.setGeminiKey(gKey);
    pushGeminiKeyToVault(gKey);
    window.LifeLedgerAI?.setGeminiModel(gModel);
    window.LifeLedgerAI?.setOpenRouterKey(oKey);
    window.LifeLedgerAI?.setOpenRouterModel(oModel);

    const activeProv = window.LifeLedgerAI?.getProvider() || "gemini";
    const activeProvName = activeProv === "gemini" ? "Google Gemini" : "OpenRouter";
    const activeModel = activeProv === "gemini" ? gModel : oModel;
    const hasActiveKey = activeProv === "gemini" ? Boolean(gKey) : Boolean(oKey);

    if (!hasActiveKey && !gKey && !oKey) {
      toast("⚠️ Please enter an API key for Google Gemini or OpenRouter.");
    } else {
      toast(`✅ AI settings saved! Active: ${activeProvName} (${activeModel})`);
    }

    updateAiModeBadge();
  });

  // Clear key
  clearBtn?.addEventListener("click", () => {
    const activeProv = window.LifeLedgerAI?.getProvider() || "gemini";
    if (activeProv === "gemini") {
      window.LifeLedgerAI?.setGeminiKey("");
      pushGeminiKeyToVault("");
      if (geminiKeyInput) geminiKeyInput.value = "";
      toast("Google Gemini API key cleared on all your devices.");
    } else {
      window.LifeLedgerAI?.setOpenRouterKey("");
      if (openrouterKeyInput) openrouterKeyInput.value = "";
      toast("OpenRouter API key cleared.");
    }

    updateAiModeBadge();
  });

  // Dismiss insights banner
  document.getElementById("aiInsightsClose")?.addEventListener("click", () => {
    const banner = document.getElementById("aiInsightsBanner");
    if (banner) banner.style.display = "none";
  });

  updateAiModeBadge();
}

// ── AI insights banner ────────────────────────────────────────────────────────────────────────────
// The banner used to ask Gemini on every launch (burning the free-tier quota and sending your data each time).
// Now the last insights are reused for six hours, and an error or quota message pauses new requests.
const AI_INSIGHTS_KEY = "lifeLedgerAiInsights:v1";
const AI_INSIGHTS_BACKOFF_KEY = "lifeLedgerAiInsightsBackoff";
const AI_INSIGHTS_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const AI_INSIGHTS_ERROR_PAUSE_MS = 15 * 60 * 1000;
const AI_INSIGHTS_QUOTA_PAUSE_MS = 60 * 60 * 1000;

/** "cache" = fresh enough, show it; "stale" = paused, show the old text; "skip" = paused and nothing to show; "fetch" = ask. */
function insightsPlan(now, cached, backoffUntil) {
  const hasText = Boolean(cached && cached.text);
  if (hasText && now - Number(cached.at || 0) < AI_INSIGHTS_MAX_AGE_MS) return "cache";
  if (now < Number(backoffUntil || 0)) return hasText ? "stale" : "skip";
  return "fetch";
}

function showAiInsights(banner, content, text) {
  banner.style.display = "";
  content.innerHTML = String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}

// Load AI insights on dashboard (called after bootstrap)
async function loadAiInsights() {
  if (!window.LifeLedgerAI?.isAiAvailable()) return;
  const banner = document.getElementById("aiInsightsBanner");
  const content = document.getElementById("aiInsightsContent");
  if (!banner || !content) return;

  let cached = null;
  let backoffUntil = 0;
  try {
    cached = JSON.parse(localStorage.getItem(AI_INSIGHTS_KEY) || "null");
    backoffUntil = Number(localStorage.getItem(AI_INSIGHTS_BACKOFF_KEY)) || 0;
  } catch { /* storage unavailable: fall through to a normal fetch */ }

  const plan = insightsPlan(Date.now(), cached, backoffUntil);
  if (plan === "cache" || plan === "stale") { showAiInsights(banner, content, cached.text); return; }
  if (plan === "skip") { banner.style.display = "none"; return; }

  banner.style.display = "";
  content.innerHTML = '<span class="ai-insights-loading">Analyzing your data...</span>';
  try {
    const insights = await window.LifeLedgerAI.generateInsights(state);
    showAiInsights(banner, content, insights);
    try { localStorage.setItem(AI_INSIGHTS_KEY, JSON.stringify({ at: Date.now(), text: insights })); } catch { /* ignore */ }
  } catch (error) {
    console.warn("[AI Insights] Failed:", error.message);
    const pause = /429|limit|quota|rate|too many/i.test(String(error.message)) ? AI_INSIGHTS_QUOTA_PAUSE_MS : AI_INSIGHTS_ERROR_PAUSE_MS;
    try { localStorage.setItem(AI_INSIGHTS_BACKOFF_KEY, String(Date.now() + pause)); } catch { /* ignore */ }
    if (cached && cached.text) showAiInsights(banner, content, cached.text);
    else banner.style.display = "none";
  }
}

// ── "How was this calculated?" ──────────────────────────────────────────────────────────────
// Builders live in explain.js (pure, tested: each explanation's lines must add up to the figure on screen).
function explainHtml(e) {
  const money = (v) => (typeof v === "number" ? formatINR(v) : escapeHTML(String(v)));
  const rows = (lines) => lines.map((l) => `<div class="explain-row"><span class="explain-sign">${l.sign || ""}</span><span class="explain-label">${escapeHTML(l.label)}${l.note ? `<small>${escapeHTML(l.note)}</small>` : ""}</span><b>${money(l.value)}</b></div>`).join("");
  const block = (lines, result, check) => `${rows(lines)}<div class="explain-row explain-total"><span class="explain-sign">=</span><span class="explain-label">${escapeHTML(result.label)}</span><b>${money(result.value)}${result.extra ? ` · ${escapeHTML(result.extra)}` : ""}</b></div>${check && !check.ok ? `<p class="explain-warn">These lines do not add up to the figure on screen${check.note ? `: ${escapeHTML(check.note)}` : ""}. Please treat it as unverified.</p>` : ""}`;
  return `${e.formula ? `<p class="explain-formula">${escapeHTML(e.formula)}</p>` : ""}${(e.sections || []).map((s) => `<h3 class="explain-h">${escapeHTML(s.title)}</h3>${block(s.lines, s.result, s.check)}`).join("")}${e.sections ? `<h3 class="explain-h">Tax</h3>` : ""}${block(e.lines, e.result, e.check)}${(e.after || []).length ? `<div class="explain-after">${rows(e.after)}</div>` : ""}`;
}

function openExplain(kind, arg) {
  const X = window.LifeLedgerExplain;
  if (!X) return;
  let e = null;
  try {
    if (kind === "networth") e = X.netWorth(getNetWorthSummary().snapshot, { timeOf: (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) });
    else if (kind === "savings") {
      const m = calculateMetrics(), names = { Me: "Prafful", Wife: "Archana" };
      const key = activeDashboardMonth || monthKey(new Date()), monthLabel = new Date(key + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
      e = X.savings({ salaryRows: (m.incomeRows || []).map((r) => ({ who: names[r.person] || r.person || "Prafful", date: formatDate(r.date), amount: toNumber(r.amount) })),
        spent: m.monthExpenses, count: m.expenseCount, monthLabel, salaryLabel: m.isFallbackIncome ? m.fallbackMonthLabel : "", rate: m.savingsRate });
    } else if (kind === "tax") {
      const person = (window.LifeLedgerTaxUI?.model?.()?.people || []).find((p) => p.who === arg);
      e = person ? X.tax(person) : null;
    } else if (kind === "goal") {
      const g = liveGoals().find((x) => String(x.id) === String(arg));
      e = g ? X.goal(g, goalNeedPerMonth(g)) : null;
    }
  } catch (err) { console.warn("[explain]", err); }
  if (!e) return;
  document.getElementById("explainTitle").textContent = e.title;
  document.getElementById("explainBody").innerHTML = explainHtml(e);
  openModal("explainModal");
}
if (typeof document !== "undefined") document.addEventListener("click", (ev) => {
  const b = ev.target.closest && ev.target.closest("[data-explain]");
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const [kind, arg] = String(b.dataset.explain).split(":");
  openExplain(kind, arg);
});

function openModal(target) {
  const el = typeof target === "string" ? document.getElementById(target) : target;
  if (el) {
    el.hidden = false;
    if (el.id === "syncLogModal" && typeof openSyncLogModal === "function") {
      openSyncLogModal("all");
    }
  }
}

function closeModal(modal) {
  modal.hidden = true;
}

async function deleteExpense(id) {
  if (!id) return;
  if (!confirm("Are you sure you want to delete this expense entry?")) return;

  state.expenses = state.expenses.filter((exp) => exp.id !== id);
  renderExpensesOnly();
  toast("Expense deleted.");

  try {
    saveData(true, "expense");
  } catch (error) {
    console.error("Failed to delete expense:", error);
  }
}

async function resetData(scope) {
  const config = {
    all: { label: "all data", keys: [] },
    income: { label: "income", keys: ["income"] },
    expenses: { label: "expenses", keys: ["expenses"] },
    investments: { label: "investments", keys: ["mutualFunds", "stocks", "usstocks"] },
    goals: { label: "goals", keys: ["goals"] },
    tasks: { label: "tasks", keys: ["tasks"] },
    studies: { label: "studies", keys: ["studies"] },
    workouts: { label: "workouts", keys: ["workouts"] },
    networth: { label: "assets and liabilities", keys: ["assets", "liabilities"] },
    holdings: { label: "mutual funds, stocks and US stocks", keys: ["mutualFunds", "stocks", "usstocks"] },
    mutualfunds: { label: "mutual funds", keys: ["mutualFunds"] },
    stocks: { label: "Indian stocks", keys: ["stocks"] },
    usstocks: { label: "USA stocks", keys: ["usstocks"] },
    simpleassets: { label: "FD, EPF, Gold, Bonds, etc.", keys: ["fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "banksaving", "others"] },
    finance: { label: "all finance data", keys: ["income", "expenses", "assets", "liabilities", "mutualFunds", "stocks", "usstocks", "fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "banksaving", "others"] },
    chat: { label: "assistant chat", keys: ["chat"] },
  }[scope];

  if (!config) return;

  const confirmed = window.confirm(
    `Clear ${config.label}? This removes the saved rows from this browser. Export a backup first if you may need to restore them.`
  );
  if (!confirmed) return;

  if (scope === "all") {
    state = normalizeData(defaultData);
    recalculateGoldHoldingsValues();   // normalizeData priced gold with the PREVIOUS state's rate; redo it with this state's
  } else {
    config.keys.forEach((key) => {
      state[key] = [];
    });
  }

  ensureAssistantWelcome(false);
  await saveData(true);
  renderAll();
  document.querySelectorAll(".modal").forEach((modal) => closeModal(modal));
  toast(`${capitalize(config.label)} cleared.`);
}

function ensureAssistantWelcome(shouldSave) {
  if (state.chat.length > 0) return;
  state.chat.push({ id: `chat-${generateUUID()}`, role: "assistant", text: assistantWelcome, at: new Date().toISOString() });
  if (shouldSave) saveData();
}

function buildQuickAddForm(kind, editId = null) {
  const form = document.getElementById("quickAddForm");
  const title = document.getElementById("quickAddTitle");
  const labels = {
    income: editId ? "Edit income" : "Add income",
    expense: editId ? "Edit expense" : "Add expense",
    asset: editId ? "Edit asset" : "Add asset",
    liability: editId ? "Edit liability" : "Add liability",
    mutualFund: editId ? "Edit mutual fund" : "Add mutual fund",
    stock: editId ? "Edit stock" : "Add stock",
    fd: editId ? "Edit FD" : "Add FD",
    epf: editId ? "Edit EPF" : "Add EPF",
    bonds: editId ? "Edit bond" : "Add bond",
    ppf: editId ? "Edit PPF" : "Add PPF",
    gold: editId ? "Edit gold" : "Add gold",
    silver: editId ? "Edit silver" : "Add silver",
    crypto: editId ? "Edit crypto" : "Add crypto",
    usstocks: editId ? "Edit US Stock" : "Add US Stock",
    banksaving: editId ? "Edit Bank Saving" : "Add Bank Saving",
    others: editId ? "Edit other asset" : "Add other asset",
    goal: editId ? "Edit goal" : "Add goal",
    task: editId ? "Edit task" : "Add task",
    study: editId ? "Edit study topic" : "Add study topic",
    workout: editId ? "Edit workout" : "Log workout",
    habit: editId ? "Edit habit" : "Add habit",
  };

  title.textContent = labels[kind] || (editId ? "Edit entry" : "Add entry");
  const fields = fieldsByKind[kind] || fieldsByKind.expense;
  form.innerHTML = "";

  let existingEntry = null;
  let collection = [];
  if (editId) {
    const simpleAssetKeys = {
      stock: "stocks",
      fd: "fd",
      epf: "epf",
      bonds: "bonds",
      ppf: "ppf",
      gold: "gold",
      silver: "silver",
      crypto: "crypto",
      usstocks: "usstocks",
      banksaving: "banksaving",
      others: "others"
    };

    if (kind === "expense") collection = state.expenses;
    else if (kind === "income") collection = state.income;
    else if (kind === "asset") collection = state.assets;
    else if (kind === "liability") collection = state.liabilities;
    else if (kind === "mutualFund") collection = state.mutualFunds;
    else if (simpleAssetKeys[kind]) collection = state[simpleAssetKeys[kind]];
    else if (kind === "goal") collection = state.goals;
    else if (kind === "task") collection = state.tasks;
    else if (kind === "study") collection = state.studies;
    else if (kind === "workout") collection = state.workouts;
    else if (kind === "habit") collection = state.habits;

    if (collection) {
      existingEntry = collection.find(item => item.id === editId);
    }
  }

  fields.forEach(([name, label, type]) => {
    const wrapper = document.createElement("label");
    if (type === "textarea") wrapper.classList.add("full-span");
    wrapper.textContent = label;

    let input;
    if (type === "select") {
      input = document.createElement("select");
      input.name = name;
      let options = [];
      if (name === "person" || name === "owner" || name === "paidBy") {
        const needsBoth = (kind === "asset" || kind === "liability" || kind === "expense" || kind === "goal" || kind === "habit" || [
          "stock", "fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "usstocks", "banksaving", "others"
        ].includes(kind));
        options = needsBoth ? ["Me", "Wife", "Both"] : ["Me", "Wife"];
      } else if (name === "track") {
        options = GOAL_TRACK_OPTIONS;
      } else if (name === "transactionType") {
        options = ["PURCHASE", "REDEMPTION"];
      } else if (name === "status") {
        options = ["Planned", "In progress", "Completed"];
      } else if (name === "exchange") {
        options = kind === "usstocks" ? ["NASDAQ", "NYSE", "NYSEARCA"] : ["NSE", "BSE"];
      } else if (name === "category") {
        options = ["Stock", "ETF", "Bond"];
      } else {
        options = ["Me", "Wife", "Both"];
      }
      options.forEach(opt => {
        const option = document.createElement("option");
        option.value = opt;
        option.textContent = opt;
        input.append(option);
      });
    } else if (type === "textarea") {
      input = document.createElement("textarea");
      input.name = name;
      input.rows = 2;
    } else {
      input = document.createElement("input");
      input.type = type;
      input.name = name;
      if (type === "number") input.step = "any";
    }

    if (existingEntry && existingEntry[name] !== undefined) {
      if (type === "checkbox") {
        input.checked = existingEntry[name];
      } else {
        input.value = existingEntry[name];
      }
    } else if (type === "date" && !existingEntry) {
      input.value = todayISO();
    }

    wrapper.append(input);
    form.append(wrapper);
  });

  if (kind === "mutualFund") {
    const txnTypeSelect = form.querySelector('[name="transactionType"]');
    const navInput = form.querySelector('[name="nav"]');
    const investedInput = form.querySelector('[name="invested"]');
    const unitsInput = form.querySelector('[name="units"]');
    const dateInput = form.querySelector('[name="purchaseDate"]');
    const fundNameInput = form.querySelector('[name="fundName"]');
    const ownerSelect = form.querySelector('[name="owner"]');

    const infoBanner = document.createElement("div");
    infoBanner.className = "full-span";
    infoBanner.style.cssText = "padding: 10px 14px; border-radius: 8px; font-size: 0.82rem; background: rgba(99, 102, 241, 0.08); border: 1px solid rgba(99, 102, 241, 0.2); margin-top: 4px; display: none;";
    form.append(infoBanner);

    const updateMfFormUI = () => {
      const isRedeem = txnTypeSelect?.value === "REDEMPTION";

      // Dynamic field labels
      if (navInput?.parentElement) {
        navInput.parentElement.childNodes[0].textContent = isRedeem ? "Redemption NAV (₹)" : "Purchase NAV (₹)";
      }
      if (investedInput?.parentElement) {
        investedInput.parentElement.childNodes[0].textContent = isRedeem ? "Redemption Amount (₹)" : "Amount invested (₹)";
      }
      if (dateInput?.parentElement) {
        dateInput.parentElement.childNodes[0].textContent = isRedeem ? "Redemption Date" : "Purchase Date";
      }

      // Check current holding balance for selected owner & fund
      const fundName = (fundNameInput?.value || "").trim();
      const owner = (ownerSelect?.value || "Me").trim();

      if (fundName) {
        const matchingTxns = state.mutualFunds.filter(t =>
          (t.fundName || "").toLowerCase() === fundName.toLowerCase() &&
          matchHoldingsOwner(t.owner, owner)
        );
        const basis = calcMfCostBasis(matchingTxns);
        const heldUnits = basis.netUnits;
        let latestNav = 0;
        matchingTxns.forEach(t => {
          if (t.latestNav || t.nav) latestNav = toNumber(t.latestNav || t.nav);
        });

        if (heldUnits > 0 || isRedeem) {
          const estValue = heldUnits * latestNav;
          infoBanner.style.display = "block";
          const valText = estValue > 0 ? ` (₹${estValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })})` : '';
          const navText = latestNav > 0 ? ` · Latest NAV: ₹${latestNav}` : '';
          const costText = basis.invested > 0 ? ` · Cost basis: ₹${basis.invested.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '';
          infoBanner.innerHTML = `<strong>📊 Holding Info (${owner}):</strong> ${heldUnits.toFixed(3)} units held${valText}${navText}${costText}`;

          if (isRedeem && navInput && !navInput.value && latestNav > 0) {
            navInput.value = latestNav;
          }
        } else {
          infoBanner.style.display = "none";
        }
      } else {
        infoBanner.style.display = "none";
      }
    };

    const autoCalc = (e) => {
      const u = toNumber(unitsInput?.value);
      const n = toNumber(navInput?.value);
      const inv = toNumber(investedInput?.value);

      if (e.target === unitsInput || e.target === navInput) {
        if (u > 0 && n > 0) {
          investedInput.value = (u * n).toFixed(2);
        }
      } else if (e.target === investedInput) {
        if (inv > 0 && n > 0) {
          unitsInput.value = (inv / n).toFixed(3);
        }
      }
      updateMfFormUI();
    };

    txnTypeSelect?.addEventListener("change", updateMfFormUI);
    fundNameInput?.addEventListener("input", updateMfFormUI);
    ownerSelect?.addEventListener("change", updateMfFormUI);
    unitsInput?.addEventListener("input", autoCalc);
    navInput?.addEventListener("input", autoCalc);
    investedInput?.addEventListener("input", autoCalc);

    updateMfFormUI();
  }

  const actions = document.createElement("div");
  actions.className = "modal-actions full-span";
  actions.innerHTML = `
    <button class="secondary-button" type="button" data-close-current>Cancel</button>
    <button class="primary-button" type="submit">Save</button>
  `;
  form.append(actions);

  actions.querySelector("[data-close-current]").addEventListener("click", () => closeModal(form.closest(".modal")));
  form.onsubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const entry = existingEntry ? { ...existingEntry } : { id: `${kind}-${generateUUID()}` };
    fields.forEach(([name, , type]) => {
      if (type === "checkbox") {
        entry[name] = form.querySelector(`[name="${name}"]`).checked;
      } else {
        entry[name] = type === "number" ? toNumber(formData.get(name)) : String(formData.get(name) || "").trim();
      }
    });

    const isSimpleAsset = ["fd", "epf", "bonds", "ppf", "gold", "silver", "crypto", "banksaving", "others"].includes(kind);

    if (kind === "mutualFund") {
      entry.owner = normalizeOwner(entry.owner);
      entry.amc = inferAmc(entry.fundName);
      if (!entry.latestNav) entry.latestNav = entry.nav;
      if (!entry.currentValue) entry.currentValue = entry.invested;
    }
    if (kind === "stock" || kind === "usstocks") {
      entry.owner = normalizeOwner(entry.owner);
      if (!entry.currentPrice) entry.currentPrice = entry.avgPrice;
      if (!entry.invested && entry.quantity && entry.avgPrice) entry.invested = entry.quantity * entry.avgPrice;
      if (!entry.currentValue) entry.currentValue = entry.invested;
    }
    if (isSimpleAsset) {
      entry.owner = normalizeOwner(entry.owner || entry.paidBy);
    }
    if (kind === "expense") {
      entry.paidBy = normalizeOwner(entry.paidBy);
    }
    if (kind === "income") {
      entry.person = normalizeOwner(entry.person);
      entry.netSalary = entry.amount;
      entry.organization = entry.source;
      
      // The itemised earnings and deductions, in the same shape the standard ledger import writes (salary-ledger-core.js)
      entry.components = SLG.earningsOf(entry);
      entry.deductions = SLG.deductionsOf(entry);
      entry.grossDeductions = SLG.totals(entry).deductions;
    }
    if (kind === "asset" || kind === "liability" || kind === "goal" || kind === "study") {
      entry.owner = normalizeOwner(entry.owner);
    }
    if (kind === "habit") {
      entry.owner = normalizeOwner(entry.owner);
      if (!entry.history) entry.history = [];
      if (entry.streak === undefined) entry.streak = 0;
      if (entry.bestStreak === undefined) entry.bestStreak = entry.streak;
    }

    if (kind === "liability" && window.LifeLedgerLiability) {
      Object.assign(entry, window.LifeLedgerLiability.normalizeLiability(entry, normalizeOwner));
    }

    if (existingEntry) {
      const liveCollection = getLiveCollection(kind) || collection;
      const idx = liveCollection.findIndex(item => item.id === editId);
      if (idx !== -1) {
        // keep fields the form doesn't edit (e.g. EMI payment history)
        liveCollection[idx] = { ...liveCollection[idx], ...entry };
      } else {
        // the record vanished (e.g. changed on another device): keep what the user typed
        liveCollection.push(entry);
      }
    } else {
      if (kind === "expense") state.expenses.push(entry);
      else if (kind === "income") state.income.push(entry);
      else if (kind === "asset") state.assets.push(entry);
      else if (kind === "liability") state.liabilities.push(entry);
      else if (kind === "mutualFund") state.mutualFunds.push(entry);
      else if (kind === "goal") state.goals.push(entry);
      else if (kind === "task") state.tasks.push(entry);
      else if (kind === "study") state.studies.push(entry);
      else if (kind === "workout") state.workouts.push(entry);
      else if (kind === "habit") state.habits.push(entry);
      else {
        const simpleAssetKeys = {
          stock: "stocks",
          fd: "fd",
          epf: "epf",
          bonds: "bonds",
          ppf: "ppf",
          gold: "gold",
          silver: "silver",
          crypto: "crypto",
          usstocks: "usstocks",
          banksaving: "banksaving",
          others: "others"
        };
        const stateKey = simpleAssetKeys[kind];
        if (stateKey) {
          if (!state[stateKey]) state[stateKey] = [];
          state[stateKey].push(entry);
        }
      }
    }

    if (kind === "liability" || kind === "asset") refreshNetWorthRecord("edit");
    if (kind === "liability" && !matchHoldingsOwner(entry.owner, activeHoldingsOwner)) {
      // jump to the saved entry's own tab (Joint entries show under every tab, so "All")
      activeHoldingsOwner = entry.owner === "Me" || entry.owner === "Wife" ? entry.owner : "Both";
      syncHoldingsOwnerPills();
    }
    if (kind === "expense" || kind === "income" || kind === "asset" || kind === "liability" || kind === "mutualFund" || kind === "stock" || kind === "fd" || kind === "epf" || kind === "bonds" || kind === "ppf" || kind === "gold" || kind === "silver" || kind === "crypto" || kind === "usstocks" || kind === "banksaving" || kind === "others") {
      renderExpensesOnly();
      if (kind === "stock") renderStockHoldingsPanel();
      if (kind === "usstocks") renderUsStockHoldingsPanel();
      if (kind === "mutualFund") renderMutualFundsPanel();
    } else if (kind === "task") {
      renderTodoOnly();
    } else if (kind === "goal") {
      renderGoalsOnly();
    } else if (kind === "workout") {
      renderExerciseOnly();
      renderDashboardOnly();
    } else if (kind === "habit") {
      renderHabitsOnly();
      renderDashboardOnly();
    } else if (kind === "study") {
      renderCareerOnly();
    } else {
      renderAll();
    }
    closeModal(form.closest(".modal"));
    toast(existingEntry ? "Entry updated." : "Entry saved.");
    saveData(true, kind);
  };
}

async function runImport(importFn) {
  const status = document.getElementById("importStatus");
  if (status) status.textContent = "Importing… this may take a moment for large sheets.";
  toast("Importing…");
  await new Promise((resolve) => setTimeout(resolve, 0));
  const result = await importFn();
  invalidateExpenseCache();
  await saveData(true);
  renderAll();
  refreshMutualFundNAVs(false);
  const summary = result && result.income ? importSummary(result) : importSummary(state);
  if (status) status.textContent = summary;
  toast(`Import complete. ${summary}`);
  return result;
}

// ══════════════════════════════════════════════════════════════════════════════
// 🇮🇳 MASTER ISIN DICTIONARY & DYNAMIC RESOLUTION ENGINE
// Maps Indian ISIN codes (INE/INF/IN00) to standard NSE tickers, company names, and categories.
// ══════════════════════════════════════════════════════════════════════════════

const MASTER_ISIN_MAP = {
  // ── Upstox (Me) ──
  "INF174KA1HJ8": { symbol: "GOLD1", company: "Kotak Gold ETF", category: "ETF" },   // Kotak, NOT Nippon Gold BeES (that one is INF204KB17I5)
  "INF247L01AP3": { symbol: "MON100", company: "Motilal Oswal Nasdaq 100 ETF", category: "ETF" },
  "INF204KB15V2": { symbol: "ITBEES", company: "Nippon India ETF IT BeES", category: "ETF" },
  "INF179KC1FB2": { symbol: "HDFCSML250", company: "HDFC Nifty Smallcap 250 ETF", category: "ETF" },
  "INF179KC1HT0": { symbol: "HDFCMID150", company: "HDFC Nifty Midcap 150 ETF", category: "ETF" },
  "INF204KB14I2": { symbol: "NIFTYBEES", company: "Nippon India ETF Nifty 50 BeES", category: "ETF" },
  "INF204KB1V68": { symbol: "MID150BEES", company: "Nippon India ETF Nifty Midcap 150 BeES", category: "ETF" },
  "INF204KB15I9": { symbol: "BANKBEES", company: "Nippon India ETF Bank BeES", category: "ETF" },

  // ── Zerodha (Me) ──
  "INE472A01039": { symbol: "BLUESTARCO", company: "Blue Star Ltd", category: "Stock" },
  "INE188A01015": { symbol: "FACT", company: "Fertilisers & Chemicals Travancore Ltd", category: "Stock" },
  "INE176B01034": { symbol: "HAVELLS", company: "Havells India Ltd", category: "Stock" },
  "INE749A01030": { symbol: "JINDALSTEL", company: "Jindal Steel & Power Ltd", category: "Stock" },
  "INE101A01026": { symbol: "M&M", company: "Mahindra & Mahindra Ltd", category: "Stock" },
  "INE134E01011": { symbol: "PFC", company: "Power Finance Corporation Ltd", category: "Stock" },
  "INE811K01011": { symbol: "PRESTIGE", company: "Prestige Estates Projects Ltd", category: "Stock" },
  "INE020B01018": { symbol: "RECLTD", company: "REC Ltd", category: "Stock" },
  "IN0020230184": { symbol: "SGBFEB32IV-GB", company: "Sovereign Gold Bond 2032 Series IV", category: "Bond" },
  "IN0020230176": { symbol: "SGBFEB32IV-GB", company: "Sovereign Gold Bond 2032 Series IV", category: "Bond" },
  "INE200M01039": { symbol: "VBL", company: "Varun Beverages Ltd", category: "Stock" },
  "INE075A01022": { symbol: "WIPRO", company: "Wipro Ltd", category: "Stock" },

  // ── Groww (Wife) ──
  "INE208C01025": { symbol: "AEGISLOG", company: "Aegis Logistics Ltd", category: "Stock" },
  "INE933K01021": { symbol: "BAJAJCON", company: "Bajaj Consumer Care Ltd", category: "Stock" },
  "INE200A01026": { symbol: "GEVERNOVA", company: "GE Vernova T&D India Ltd", category: "Stock" },
  "INE038A01020": { symbol: "HINDALCO", company: "Hindalco Industries Ltd", category: "Stock" },
  "INE0J5401028": { symbol: "HONASA", company: "Honasa Consumer Ltd (Mamaearth)", category: "Stock" },
  "INE947Q01028": { symbol: "LAURUSLABS", company: "Laurus Labs Ltd", category: "Stock" },
  "INE745G01043": { symbol: "MCX", company: "Multi Commodity Exchange of India", category: "Stock" },
  "INF204KB17I5": { symbol: "GOLDBEES", company: "Nippon India ETF Gold BeES", category: "ETF" },
  "INF204KC1402": { symbol: "SILVERBEES", company: "Nippon India ETF Silver BeES", category: "ETF" },
  "INE777K01022": { symbol: "RRKABEL", company: "RR Kabel Ltd", category: "Stock" },
  "INE0CLI01024": { symbol: "RATEGAIN", company: "RateGain Travel Technologies Ltd", category: "Stock" },
  "INE101D01020": { symbol: "GRANULES", company: "Granules India Ltd", category: "Stock" },
  "INE034A01011": { symbol: "ARVIND", company: "Arvind Ltd", category: "Stock" },
  "INE763I01026": { symbol: "TARIL", company: "Transformers & Rectifiers India Ltd", category: "Stock" },
  "INE068V01023": { symbol: "GLAND", company: "Gland Pharma Ltd", category: "Stock" },
  "INE386D01027": { symbol: "SBCL", company: "Shivalik Bimetal Controls Ltd", category: "Stock" },

  // ── INDmoney (Wife) ──
  "INF109KB15Y7": { symbol: "BHARAT22", company: "ICICI Prudential Bharat 22 ETF", category: "ETF" },

  // ── Common Bluechips, Nifty 50 & Large Caps ──
  "INE154A01025": { symbol: "ITC", company: "ITC Ltd", category: "Stock" },
  "INE397D01024": { symbol: "BHARTIARTL", company: "Bharti Airtel Ltd", category: "Stock" },
  "INE002A01018": { symbol: "RELIANCE", company: "Reliance Industries Ltd", category: "Stock" },
  "INE467B01029": { symbol: "TCS", company: "Tata Consultancy Services Ltd", category: "Stock" },
  "INE040A01034": { symbol: "HDFCBANK", company: "HDFC Bank Ltd", category: "Stock" },
  "INE009A01021": { symbol: "INFY", company: "Infosys Ltd", category: "Stock" },
  "INE062A01020": { symbol: "SBIN", company: "State Bank of India", category: "Stock" },
  "INE090A01021": { symbol: "ICICIBANK", company: "ICICI Bank Ltd", category: "Stock" },
  "INE238A01034": { symbol: "AXISBANK", company: "Axis Bank Ltd", category: "Stock" },
  "INE237A01028": { symbol: "KOTAKBANK", company: "Kotak Mahindra Bank Ltd", category: "Stock" },
  "INE018A01030": { symbol: "LT", company: "Larsen & Toubro Ltd", category: "Stock" },
  "INE155A01022": { symbol: "TATAMOTORS", company: "Tata Motors Ltd", category: "Stock" },
  "INE081A01020": { symbol: "TATASTEEL", company: "Tata Steel Ltd", category: "Stock" },
  "INE081A01012": { symbol: "TATASTEEL", company: "Tata Steel Ltd", category: "Stock" },
  "INE585B01010": { symbol: "MARUTI", company: "Maruti Suzuki India Ltd", category: "Stock" },
  "INE044A01036": { symbol: "SUNPHARMA", company: "Sun Pharmaceutical Industries Ltd", category: "Stock" },
  "INE280A01028": { symbol: "TITAN", company: "Titan Company Ltd", category: "Stock" },
  "INE296A01024": { symbol: "BAJFINANCE", company: "Bajaj Finance Ltd", category: "Stock" },
  "INE918I01026": { symbol: "BAJAJFINSV", company: "Bajaj Finserv Ltd", category: "Stock" },
  "INE021A01026": { symbol: "ASIANPAINT", company: "Asian Paints Ltd", category: "Stock" },
  "INE030A01027": { symbol: "HINDUNILVR", company: "Hindustan Unilever Ltd", category: "Stock" },
  "INE733E01010": { symbol: "NTPC", company: "NTPC Ltd", category: "Stock" },
  "INE752E01010": { symbol: "POWERGRID", company: "Power Grid Corporation of India Ltd", category: "Stock" },
  "INE213A01029": { symbol: "ONGC", company: "Oil & Natural Gas Corporation Ltd", category: "Stock" },
  "INE522F01014": { symbol: "COALINDIA", company: "Coal India Ltd", category: "Stock" },
  "INE423A01024": { symbol: "ADANIENT", company: "Adani Enterprises Ltd", category: "Stock" },
  "INE742F01042": { symbol: "ADANIPORTS", company: "Adani Ports & SEZ Ltd", category: "Stock" },
  "INE245A01021": { symbol: "TATAPOWER", company: "Tata Power Co Ltd", category: "Stock" },
  "INE758T01015": { symbol: "ZOMATO", company: "Zomato Ltd", category: "Stock" },
  "INE414G01012": { symbol: "JIOFIN", company: "Jio Financial Services Ltd", category: "Stock" },
  "INE066F01020": { symbol: "HAL", company: "Hindustan Aeronautics Ltd", category: "Stock" },
  "INE263A01024": { symbol: "BEL", company: "Bharat Electronics Ltd", category: "Stock" },
  "INE249Z01012": { symbol: "MAZDOCK", company: "Mazagon Dock Shipbuilders Ltd", category: "Stock" },
  "INE849A01020": { symbol: "TRENT", company: "Trent Ltd", category: "Stock" },
  "INE205A01025": { symbol: "VEDL", company: "Vedanta Ltd", category: "Stock" },
  "INE455K01017": { symbol: "POLYCAB", company: "Polycab India Ltd", category: "Stock" },
  "INE040H01021": { symbol: "SUZLON", company: "Suzlon Energy Ltd", category: "Stock" },
  "INE053F01010": { symbol: "IRFC", company: "Indian Railway Finance Corporation Ltd", category: "Stock" },
  "INE415G01027": { symbol: "RVNL", company: "Rail Vikas Nigam Ltd", category: "Stock" },
  "INE736A01011": { symbol: "CDSL", company: "Central Depository Services (India) Ltd", category: "Stock" },
  "INE118H01025": { symbol: "BSE", company: "BSE Ltd", category: "Stock" },
  "INE059A01026": { symbol: "CIPLA", company: "Cipla Ltd", category: "Stock" },
  "INE089A01023": { symbol: "DRREDDY", company: "Dr. Reddy's Laboratories Ltd", category: "Stock" },
  "INE361B01024": { symbol: "DIVISLAB", company: "Divi's Laboratories Ltd", category: "Stock" },
  "INE669C01036": { symbol: "TECHM", company: "Tech Mahindra Ltd", category: "Stock" },
  "INE860A01027": { symbol: "HCLTECH", company: "HCL Technologies Ltd", category: "Stock" },
  "INE481G01011": { symbol: "ULTRACEMCO", company: "UltraTech Cement Ltd", category: "Stock" },
  "INE239A01024": { symbol: "NESTLEIND", company: "Nestle India Ltd", category: "Stock" },
  "INE239A01016": { symbol: "NESTLEIND", company: "Nestle India Ltd", category: "Stock" },
  "INE216A01030": { symbol: "BRITANNIA", company: "Britannia Industries Ltd", category: "Stock" },
  "INE016A01026": { symbol: "DABUR", company: "Dabur India Ltd", category: "Stock" },
  "INE196A01026": { symbol: "MARICO", company: "Marico Ltd", category: "Stock" },
  "INE318A01026": { symbol: "PIDILITIND", company: "Pidilite Industries Ltd", category: "Stock" },
  "INE463A01038": { symbol: "BERGEPAINT", company: "Berger Paints India Ltd", category: "Stock" },
  "INE102D01028": { symbol: "GODREJCP", company: "Godrej Consumer Products Ltd", category: "Stock" },
  "INE192A01025": { symbol: "TATACONSUM", company: "Tata Consumer Products Ltd", category: "Stock" },
  "INE066A01021": { symbol: "EICHERMOT", company: "Eicher Motors Ltd", category: "Stock" },
  "INE158A01026": { symbol: "HEROMOTOCO", company: "Hero MotoCorp Ltd", category: "Stock" },
  "INE494B01023": { symbol: "TVSMOTOR", company: "TVS Motor Company Ltd", category: "Stock" },
  "INE214A01020": { symbol: "ASHOKLEY", company: "Ashok Leyland Ltd", category: "Stock" },
  "INE465A01025": { symbol: "BHARATFORG", company: "Bharat Forge Ltd", category: "Stock" },
  "INE775A01035": { symbol: "MOTHERSON", company: "Samvardhana Motherson International Ltd", category: "Stock" },
  "INE029A01011": { symbol: "BPCL", company: "Bharat Petroleum Corporation Ltd", category: "Stock" },
  "INE242A01010": { symbol: "IOC", company: "Indian Oil Corporation Ltd", category: "Stock" },
  "INE129A01019": { symbol: "GAIL", company: "GAIL (India) Ltd", category: "Stock" },
  "INE271C01023": { symbol: "DLF", company: "DLF Ltd", category: "Stock" },
  "INE053A01032": { symbol: "INDHOTEL", company: "The Indian Hotels Company Ltd", category: "Stock" },
  "INE171A01029": { symbol: "FEDERALBNK", company: "The Federal Bank Ltd", category: "Stock" },
  "INE092T01019": { symbol: "IDFCFIRSTB", company: "IDFC First Bank Ltd", category: "Stock" },
  "INE160A01022": { symbol: "PNB", company: "Punjab National Bank", category: "Stock" },
  "INE077A01010": { symbol: "BANKBARODA", company: "Bank of Baroda", category: "Stock" },
  "INE476A01014": { symbol: "CANBK", company: "Canara Bank", category: "Stock" },
  "INE476A01022": { symbol: "CANBK", company: "Canara Bank", category: "Stock" },
  "INE692A01016": { symbol: "UNIONBANK", company: "Union Bank of India", category: "Stock" },
  "INE414E01012": { symbol: "MUTHOOTFIN", company: "Muthoot Finance Ltd", category: "Stock" },
  "INE121A01024": { symbol: "CHOLAFIN", company: "Cholamandalam Investment & Finance Company Ltd", category: "Stock" },
  "INE721A01013": { symbol: "SHRIRAMFIN", company: "Shriram Finance Ltd", category: "Stock" },
  "INF204KB14H4": { symbol: "JUNIORBEES", company: "Nippon India ETF Nifty Next 50 Junior BeES", category: "ETF" },
  "INF582M01014": { symbol: "CPSEETF", company: "CPSE ETF", category: "ETF" },
  "INE079A01024": { symbol: "AMBUJACEM", company: "Ambuja Cements Ltd", category: "Stock" },
  "INE012A01025": { symbol: "ACC", company: "ACC Ltd", category: "Stock" },
  "INE117A01022": { symbol: "ABB", company: "ABB India Ltd", category: "Stock" },
  "INE013A01015": { symbol: "SIEMENS", company: "Siemens Ltd", category: "Stock" },
  "INE347G01014": { symbol: "CUMMINSIND", company: "Cummins India Ltd", category: "Stock" },
  "INE123W01016": { symbol: "IREDA", company: "Indian Renewable Energy Development Agency Ltd", category: "Stock" },
  "INE376G01013": { symbol: "BIOCON", company: "Biocon Ltd", category: "Stock" },
  "INE854D01024": { symbol: "OBEROIRLTY", company: "Oberoi Realty Ltd", category: "Stock" },
  "INE152A01029": { symbol: "VOLTAS", company: "Voltas Ltd", category: "Stock" },
  "INE470A01017": { symbol: "TATACHEM", company: "Tata Chemicals Ltd", category: "Stock" },
  "INE670A01012": { symbol: "TATAELXSI", company: "Tata Elxsi Ltd", category: "Stock" },
  "INE095A01012": { symbol: "TATAINVEST", company: "Tata Investment Corp Ltd", category: "Stock" },
  "INE009N01054": { symbol: "NYKAA", company: "FSN E-Commerce Ventures Ltd (Nykaa)", category: "Stock" },
  "INE646L01027": { symbol: "POLICYBZR", company: "PB Fintech Ltd (Policybazaar)", category: "Stock" },
  "INE048G01026": { symbol: "DELHIVERY", company: "Delhivery Ltd", category: "Stock" },
  "INE663F01024": { symbol: "NAUKRI", company: "Info Edge (India) Ltd", category: "Stock" },
  "INE437A01024": { symbol: "APOLLOHOSP", company: "Apollo Hospitals Enterprise Ltd", category: "Stock" },
  "INE121J01017": { symbol: "BHARTIHEXA", company: "Bharti Hexacom Ltd", category: "Stock" },
  "INE751F01017": { symbol: "IDEA", company: "Vodafone Idea Ltd", category: "Stock" },
  "INE256A01028": { symbol: "ZEEL", company: "Zee Entertainment Enterprises Ltd", category: "Stock" }
};

// ─── Exchange Ticker Aliasing ───────────────────────────────────────────────
// Bridges differences between broker portfolio display tickers and live exchange symbols.
// Example: ICICI Prudential Bharat 22 ETF is traded as ICICIB22 on NSE / Google Finance / Yahoo Finance.
const STOCK_EXCHANGE_TICKER_MAP = {
  "BHARAT22": "ICICIB22",
  "NETFSILVER": "SILVERBEES",
  "BAJAJCORP": "BAJAJCON",
  "TRIL": "TARIL"   // Transformers & Rectifiers trades as TARIL on NSE; rows imported earlier still say TRIL
};

function getExchangeTicker(symbol) {
  if (!symbol) return symbol;
  const sym = String(symbol).toUpperCase().replace(/\s*-EQ$/i, '').trim();
  return STOCK_EXCHANGE_TICKER_MAP[sym] || sym;
}

/**
 * Saves a resolved ISIN mapping into memory dictionary and localStorage cache.
 */
function saveResolvedIsin(isin, result) {
  if (!isin || !result || !result.symbol) return;
  const cleanIsin = String(isin).trim().toUpperCase();
  MASTER_ISIN_MAP[cleanIsin] = result;
  if (typeof localStorage !== 'undefined') {
    try {
      const cached = JSON.parse(localStorage.getItem('lifeLedgerIsinCache:v1') || '{}');
      cached[cleanIsin] = result;
      localStorage.setItem('lifeLedgerIsinCache:v1', JSON.stringify(cached));
    } catch (e) {}
  }
}

/**
 * Look up stock information from ISIN code using static dictionary or local cache.
 */
function getIsinMapping(isin) {
  if (!isin) return null;
  const clean = String(isin).trim().toUpperCase();
  if (MASTER_ISIN_MAP[clean]) return MASTER_ISIN_MAP[clean];
  if (typeof localStorage !== 'undefined') {
    try {
      const cached = JSON.parse(localStorage.getItem('lifeLedgerIsinCache:v1') || '{}');
      if (cached[clean]) return cached[clean];
    } catch (e) {}
  }
  return null;
}

/**
 * Resolve an unknown ISIN code dynamically:
 * Priority 1: User's Google Apps Script proxy (Server-side on Google Cloud, Zero CORS, instant)
 * Priority 2: Groww Search API (Contains all Indian stocks, ETFs, SGBs)
 * Priority 3: Yahoo Finance Search API (Broad international/Indian coverage)
 */
async function resolveIsinOnline(isin) {
  if (!isin) return null;
  const cleanIsin = String(isin).trim().toUpperCase();
  const existing = getIsinMapping(cleanIsin);
  if (existing) return existing;

  const proxyUrl = typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : null;

  // 1. Primary: Google Apps Script Proxy URL (server-side, zero CORS, instant)
  if (proxyUrl) {
    try {
      const url = `${proxyUrl}?resolveIsin=${encodeURIComponent(cleanIsin)}`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.symbol && !data.error) {
          const result = {
            symbol: String(data.symbol).toUpperCase().replace(/\s*-EQ$/i, '').trim(),
            company: data.company || data.symbol,
            category: data.category || (/BEES|ETF|GOLD|SILVER|NIFTY/i.test(data.symbol) ? 'ETF' : 'Stock')
          };
          saveResolvedIsin(cleanIsin, result);
          return result;
        }
      }
    } catch (e) {
      console.warn(`[ISIN Resolver] Proxy lookup failed for ${cleanIsin}:`, e.message);
    }
  }

  // 2. Secondary: Groww Search API (Master database for Indian securities)
  const growwSearchUrl = `https://groww.in/v1/api/search/v1/entity?app=false&page=0&q=${encodeURIComponent(cleanIsin)}&size=5`;
  // No third-party relay sites: a relay sees every ISIN you look up (your holdings) and could return false data.
  const growwEndpoints = [growwSearchUrl];

  for (const url of growwEndpoints) {
    try {
      const resp = await fetch(url, { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(6000) });
      if (!resp.ok) continue;
      const text = await resp.text();
      const jsonStart = text.indexOf('{');
      if (jsonStart < 0) continue;
      const data = JSON.parse(text.slice(jsonStart));
      const items = data && data.content ? data.content : [];
      let item = items.find(x => x.isin && x.isin.toUpperCase() === cleanIsin) || items[0];
      if (item) {
        const symbol = String(item.nse_scrip_code || item.bse_scrip_code || item.symbol || '').toUpperCase().trim();
        if (symbol) {
          const company = item.title || item.company_short_name || symbol;
          const entityType = String(item.entity_type || '').toUpperCase();
          const category = (entityType === 'ETF' || /ETF|BEES/i.test(symbol + ' ' + company))
            ? 'ETF'
            : (/SGB|GOLD.*BOND/i.test(symbol + ' ' + company) ? 'Bond' : 'Stock');
          const result = { symbol, company, category };
          saveResolvedIsin(cleanIsin, result);
          return result;
        }
      }
    } catch (e) {}
  }

  // 3. Tertiary: Yahoo Finance Search API
  const yahooSearchUrl = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(cleanIsin)}`;
  const yahooEndpoints = [
    yahooSearchUrl,
    `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(cleanIsin)}`
  ];

  for (const url of yahooEndpoints) {
    try {
      const resp = await fetch(url, { headers: { 'Accept': 'application/json' }, signal: AbortSignal.timeout(6000) });
      if (!resp.ok) continue;
      const text = await resp.text();
      const jsonStart = text.indexOf('{');
      if (jsonStart < 0) continue;
      const data = JSON.parse(text.slice(jsonStart));
      const quotes = data?.quotes || [];
      const q = quotes.find(x => x.symbol && (x.symbol.endsWith('.NS') || x.symbol.endsWith('.BO'))) || quotes[0];
      if (q && q.symbol) {
        const symbol = q.symbol.toUpperCase().replace(/\.(NS|BO)$/i, '').trim();
        const company = q.longname || q.shortname || symbol;
        const category = q.quoteType === 'ETF' || /ETF|BEES/i.test(symbol + ' ' + company) ? 'ETF' : 'Stock';
        const result = { symbol, company, category };
        saveResolvedIsin(cleanIsin, result);
        return result;
      }
    } catch (e) {}
  }

  return null;
}

/**
 * Resolves raw symbols, company names, or ISIN codes to a clean, canonical NSE symbol.
 */
function resolveNseSymbol(rawSymbol, cleanName, isinCode) {
  const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;

  // 1. Direct ISIN parameter
  if (isinCode) {
    const cleanIsin = String(isinCode).trim().toUpperCase();
    const info = getIsinMapping(cleanIsin);
    if (info) return info.symbol;
  }

  // 2. cleanName is an ISIN
  const nameUpper = String(cleanName || "").toUpperCase().trim();
  if (isinPattern.test(nameUpper)) {
    const info = getIsinMapping(nameUpper);
    if (info) return info.symbol;
  }

  // 3. rawSymbol is an ISIN
  if (rawSymbol && isinPattern.test(String(rawSymbol).trim().toUpperCase())) {
    const info = getIsinMapping(String(rawSymbol).trim().toUpperCase());
    if (info) return info.symbol;
  }

  // 4. Clean raw symbol aliases
  if (rawSymbol) {
    let sym = String(rawSymbol).trim().toUpperCase()
      .replace(/\s*-EQ$/i, "")
      .replace(/\s*NSE\s*EQ/i, "")
      .replace(/[^A-Z0-9&\-]/g, "")
      .trim();
    if (sym && sym !== "STOCK" && sym !== "UNKNOWN") {
      if (sym === "BHARTI") return "BHARTIARTL";
      if (sym === "NETFSILVER") return "SILVERBEES";
      if (sym === "GE") return "GEVERNOVA";
      if (sym === "R") return "RRKABEL";
      if (sym === "TRANS" || sym === "TRIL") return "TARIL";
      if (sym === "SBI") return "SBIN";
      if (sym === "BAJAJCORP") return "BAJAJCON";
      if (sym === "ICICIB22") return "BHARAT22";
      return sym;
    }
  }

  if (!nameUpper) return "STOCK";

  // Check if name contains any ISIN code
  const isinInName = nameUpper.match(/\b(IN[EF0-9][A-Z0-9]{7,})\b/i);
  if (isinInName) {
    const isinInfo = getIsinMapping(isinInName[1]);
    if (isinInfo) return isinInfo.symbol;
  }

  // Name regex matches
  if (/GLAND/i.test(nameUpper)) return "GLAND";
  if (/SHIVALIK|SBCL/i.test(nameUpper)) return "SBCL";
  if (/AEGIS LOGISTICS/i.test(nameUpper)) return "AEGISLOG";
  if (/BAJAJ CONSUMER/i.test(nameUpper)) return "BAJAJCON";
  if (/GE VERNOVA/i.test(nameUpper)) return "GEVERNOVA";
  if (/HINDALCO/i.test(nameUpper)) return "HINDALCO";
  if (/HONASA|MAMAEARTH/i.test(nameUpper)) return "HONASA";
  if (/LAURUS LABS/i.test(nameUpper)) return "LAURUSLABS";
  if (/MULTI COMMODITY|MCX/i.test(nameUpper)) return "MCX";
  if (/R R KABEL|RR KABEL/i.test(nameUpper)) return "RRKABEL";
  if (/RATEGAIN/i.test(nameUpper)) return "RATEGAIN";
  if (/TRANS & RECTI|TRANSFORMERS & RECTIFIERS/i.test(nameUpper)) return "TARIL";
  if (/BHARAT 22|BHARAT22/i.test(nameUpper)) return "BHARAT22";
  if (/NASDAQ 100|MON100/i.test(nameUpper)) return "MON100";
  if (/SMALLCAP 250|HDFCSML250/i.test(nameUpper)) return "HDFCSML250";
  if (/MIDCAP 150|MID150/i.test(nameUpper)) return "MID150BEES";
  if (/NIFTY BEES|NIFTYBEES/i.test(nameUpper)) return "NIFTYBEES";
  if (/GOLD BEES|GOLDBEES/i.test(nameUpper)) return "GOLDBEES";
  if (/SILVER BEES|SILVERBEES|NETFSILVER/i.test(nameUpper)) return "SILVERBEES";
  if (/BANK BEES|BANKBEES/i.test(nameUpper)) return "BANKBEES";
  if (/IT BEES|ITBEES/i.test(nameUpper)) return "ITBEES";
  if (/BLUE STAR|BLUESTARCO/i.test(nameUpper)) return "BLUESTARCO";
  if (/JINDAL STEEL|JINDALSTEL/i.test(nameUpper)) return "JINDALSTEL";
  if (/MAHINDRA & MAHINDRA|M&M/i.test(nameUpper)) return "M&M";
  if (/POWER FINANCE|PFC/i.test(nameUpper)) return "PFC";
  if (/PRESTIGE ESTATES|PRESTIGE/i.test(nameUpper)) return "PRESTIGE";
  if (/REC LTD|RECLTD/i.test(nameUpper)) return "RECLTD";
  if (/VARUN BEVERAGES|VBL/i.test(nameUpper)) return "VBL";
  if (/WIPRO/i.test(nameUpper)) return "WIPRO";
  if (/ITC LTD|ITC/i.test(nameUpper)) return "ITC";
  if (/BHARTI AIRTEL|AIRTEL/i.test(nameUpper)) return "BHARTIARTL";
  if (/RELIANCE/i.test(nameUpper)) return "RELIANCE";
  if (/TCS|TATA CONSULTANCY/i.test(nameUpper)) return "TCS";
  if (/HDFC BANK/i.test(nameUpper)) return "HDFCBANK";
  if (/INFOSYS|INFY/i.test(nameUpper)) return "INFY";
  if (/GRANULES/i.test(nameUpper)) return "GRANULES";
  if (/ARVIND/i.test(nameUpper)) return "ARVIND";
  if (/FERTILISERS & CHEMICALS|FACT/i.test(nameUpper)) return "FACT";
  if (/HAVELLS/i.test(nameUpper)) return "HAVELLS";
  if (/Sovereign Gold Bond/i.test(nameUpper)) return "SGBFEB32IV-GB";

  const firstWord = nameUpper.split(/[\s,#\-_]+/)[0];
  if (isinPattern.test(firstWord)) {
    const isinInfo = getIsinMapping(firstWord);
    return isinInfo ? isinInfo.symbol : firstWord;
  }
  return firstWord || "STOCK";
}

function deriveStockSymbol(name) {
  return resolveNseSymbol("", name, "");
}

/**
 * Scans state.stocks and automatically repairs any stock entries that currently display
 * raw ISIN codes instead of human-readable company names and proper NSE symbols.
 */
async function autoResolveUnknownIsinStocks(stocksList) {
  const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;
  const list = stocksList || (typeof state !== 'undefined' && state && state.stocks ? state.stocks : []) || [];
  const isinStocks = list.filter(s => 
    isinPattern.test(s.symbol || '') || isinPattern.test(s.company || '') || isinPattern.test(s.isin || '')
  );
  if (isinStocks.length === 0) return false;

  let changed = false;
  for (const s of isinStocks) {
    const rawIsin = (isinPattern.test(s.isin || '') && s.isin) ||
                    (isinPattern.test(s.symbol || '') && s.symbol) ||
                    (isinPattern.test(s.company || '') && s.company);
    if (!rawIsin) continue;
    const cleanIsin = rawIsin.toUpperCase().trim();
    let info = getIsinMapping(cleanIsin);
    if (!info) {
      info = await resolveIsinOnline(cleanIsin);
    }
    if (info && info.symbol) {
      s.symbol = info.symbol;
      s.company = info.company;
      s.category = info.category || s.category;
      s.isin = cleanIsin;
      changed = true;
    }
  }
  if (changed) {
    if (typeof window !== 'undefined' && typeof saveData === 'function') await saveData(true);
    if (typeof window !== 'undefined' && typeof renderStockHoldingsPanel === 'function') renderStockHoldingsPanel();
  }
  return changed;
}

/**
 * parseMasterHoldingsWorkbook
 * Parses "My Stock and MF holdings for Life-Ledger" Google Sheet workbook.
 *
 * Expected tabs (exact or fuzzy-matched):
 *   My_Upstock      → Indian Stocks, Owner=Me, Broker=Upstox
 *   My_Zerodha      → Indian Stocks, Owner=Me, Broker=Zerodha
 *   Wife_Groww      → Indian Stocks, Owner=Wife, Broker=Groww
 *   Wife_Indmoney   → Indian Stocks, Owner=Wife, Broker=INDmoney (skipped if empty)
 *   My_US_Stocks    → US Stocks, Owner=Me, Broker=INDmoney
 *   Mutual_Fund_Me  → Mutual Funds, Owner=Me
 *   Mutual_Fund_Wife→ Mutual Funds, Owner=Wife
 *
 * Stock tab columns (normalised):
 *   Date | Company Name | Qty | NSE code/Symbol | Exchange | Segment | Amount | Buy/Sell (or Transaction Type)
 *
 * MF tab columns (normalised):
 *   Date | Scheme Name / Fund Name | Units | NAV / Price | Amount | Transaction Type (Purchase/Redeem)
 *
 * US Stock tab columns (normalised):
 *   Date | Company / Symbol | Qty | Price / Avg Price | Amount | Buy/Sell
 */
function parseMasterHoldingsWorkbook(buffer) {
  if (typeof XLSX === "undefined") {
    throw new Error("SheetJS (XLSX) library is not loaded.");
  }

  const workbook = XLSX.read(buffer, { type: "array" });
  const parsedMutualFunds = [];
  const parsedStocks = [];
  const parsedUsStocks = [];

  // ── Helpers ──────────────────────────────────────────────────────────────

  function parseDateVal(val) {
    if (!val) return new Date().toISOString().split("T")[0];
    // Excel serial date number
    if (typeof val === "number") {
      try {
        const parsed = XLSX.SSF.parse_date_code(val);
        if (parsed && parsed.y > 1900) {
          const y = parsed.y;
          const m = String(parsed.m).padStart(2, "0");
          const d = String(parsed.d).padStart(2, "0");
          return `${y}-${m}-${d}`;
        }
      } catch(e) {}
    }
    const str = String(val).trim().replace(/,/g, "");
    if (!str) return new Date().toISOString().split("T")[0];

    // YYYY-MM-DD
    const ymdMatch = str.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (ymdMatch) {
      const [, y, m, d] = ymdMatch;
      return `${y}-${m.padStart(2,"0")}-${d.padStart(2,"0")}`;
    }

    // DD-MM-YYYY or DD/MM/YYYY
    const dmyMatch = str.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (dmyMatch) {
      const [, d, m, y] = dmyMatch;
      return `${y}-${m.padStart(2,"0")}-${d.padStart(2,"0")}`;
    }

    // DD MMM YYYY or DD-MMM-YYYY e.g. 28 Aug 2026 or 28-Aug-2026 or 08 Jun 2026
    const dMonY = str.match(/^(\d{1,2})[-\/\s]+([A-Za-z]{3,9})[-\/\s]+(\d{4})$/);
    if (dMonY) {
      const months = { jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12 };
      const m = months[dMonY[2].toLowerCase().slice(0,3)];
      if (m) return `${dMonY[3]}-${String(m).padStart(2,"0")}-${dMonY[1].padStart(2,"0")}`;
    }

    const dt = new Date(str);
    if (!isNaN(dt.getTime())) {
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, "0");
      const d = String(dt.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    return new Date().toISOString().split("T")[0];
  }

  function parseNumVal(val) {
    if (val === null || val === undefined || val === "") return 0;
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    const clean = String(val).replace(/,/g, "").replace(/₹/g, "").replace(/\$/g, "").replace(/−/g, "-").trim();
    const n = parseFloat(clean);
    return isNaN(n) ? 0 : n;
  }

  /** Normalise a column key: lowercase, strip non-alphanumeric */
  function normKey(k) {
    return String(k).toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function pick(normRow, ...keys) {
    for (const k of keys) {
      const v = normRow[normKey(k)];
      if (v !== undefined && v !== null && v !== "") return v;
    }
    return "";
  }

  /** Normalise a row object's keys */
  function normRowKeys(row) {
    const n = {};
    Object.keys(row).forEach(k => { n[normKey(k)] = row[k]; });
    return n;
  }

  /** Detect if a row is a header/summary row (not a real transaction) */
  function isJunkRow(normRow, nameVal) {
    const name = String(nameVal).trim().toLowerCase();
    if (!name) return true;
    if (name.startsWith("total") || name === "grand total" || name === "sub total") return true;
    if (name === "name" || name === "fund name" || name === "scheme name" || name === "company" || name === "company name" || name === "stock symbol" || name === "symbol" || name === "stock name" || name === "instrument" || name === "stock" || name === "ticker" || name === "isin" || name === "isin code" || name === "scrip" || name === "scrip name") return true;
    if (name === "s.no" || name === "sr" || name === "sno" || name === "sl.no") return true;
    return false;
  }

  // ── Per-tab configuration ─────────────────────────────────────────────────

  function getTabConfig(sheetName) {
    const sn = sheetName.toLowerCase().replace(/\s/g, "_").replace(/[^a-z0-9_]/g, "");

    // My_US_Stocks → US Stocks, Me, INDmoney (check US stocks first before generic INDmoney)
    if (sn.includes("us_stock") || sn.includes("usstock") || sn.includes("us_stocks") || sn.includes("usa") || sn.includes("america") || (sn.includes("us") && (sn.includes("stock") || sn.includes("holding") || sn.includes("equity") || sn.includes("portfolio")))) {
      return { asset: "usstock", owner: "Me", broker: "INDmoney" };
    }
    // My_Upstock → Indian Stocks, Me, Upstox
    if (sn.includes("upstock") || sn.includes("upstox")) {
      return { asset: "stock", owner: "Me", broker: "Upstox" };
    }
    // My_Zerodha → Indian Stocks, Me, Zerodha
    if (sn.includes("zerodha") || sn.includes("kite")) {
      return { asset: "stock", owner: "Me", broker: "Zerodha" };
    }
    // Wife_Groww → Indian Stocks, Wife, Groww
    if (sn.includes("wife") && sn.includes("groww")) {
      return { asset: "stock", owner: "Wife", broker: "Groww" };
    }
    // Wife_Indmoney → Indian Stocks, Wife, INDmoney
    if (sn.includes("wife") && (sn.includes("indmoney") || sn.includes("ind"))) {
      return { asset: "stock", owner: "Wife", broker: "INDmoney" };
    }
    // Mutual Fund Wife (e.g. 7. mutual fund of my wife, Mutual_Fund_Wife)
    if (sn.includes("wife") && (sn.includes("mutual") || sn.includes("fund") || sn.includes("mf"))) {
      return { asset: "mutualFund", owner: "Wife", broker: "Groww" };
    }
    // Mutual Fund Me / General (e.g. 6. Mutual fund of my, Mutual_Fund_Me, Mutual Funds)
    if (sn.includes("mutual") || sn.includes("fund") || sn.includes("mf")) {
      return { asset: "mutualFund", owner: "Me", broker: "Groww" };
    }

    // Fallback: heuristic from generic keywords
    const hasMF = sn.includes("mf") || sn.includes("mutual") || sn.includes("fund");
    const hasUS = sn.includes("us") || sn.includes("usa") || sn.includes("america");
    const isWife = sn.includes("wife") || sn.includes("archana");
    const broker = sn.includes("groww") ? "Groww"
                 : sn.includes("upstox") || sn.includes("upstock") ? "Upstox"
                 : sn.includes("zerodha") ? "Zerodha"
                 : sn.includes("indmoney") ? "INDmoney"
                 : "Other";
    return {
      asset: hasMF ? "mutualFund" : hasUS ? "usstock" : "stock",
      owner: isWife ? "Wife" : "Me",
      broker
    };
  }

  // ── Process each sheet ────────────────────────────────────────────────    

  (workbook.SheetNames || []).forEach(sheetName => {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) return;

    // Read with raw: false so XLSX formats dates as strings
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "", raw: false });
    if (!rows || !rows.length) return;

    const cfg = getTabConfig(sheetName);
    console.log(`[holdings] Sheet "${sheetName}" → asset=${cfg.asset}, defaultOwner=${cfg.owner}, broker=${cfg.broker}, rows=${rows.length}`);

    rows.forEach((rawRow, rowIdx) => {
      const normRow = normRowKeys(rawRow);

      // ── Detect the name/identifier field ──────────────────────────────
      const nameVal = pick(normRow,
        "Scheme Name", "schemename",
        "Fund Name", "fundname",
        "Stock Name", "stockname",
        "Company Name", "companyname",
        "Company", "company",
        "Stock Symbol", "stocksymbol",
        "Symbol", "symbol",
        "Ticker", "ticker",
        "Scrip Name", "scripname",
        "Instrument", "instrument",
        "Stock", "stock",
        "Name", "name",
        "Scrip", "scrip",
        "ISIN Code", "isincode",
        "ISIN", "isin",
        "Fund", "fund",
        "Scheme", "scheme"
      );

      if (isJunkRow(normRow, nameVal)) return;
      const cleanName = String(nameVal).trim();

      // ── Determine Owner (check row column first, then tab default) ─────
      const rowOwnerRaw = pick(normRow,
        "Owner (Me / Wife)", "ownermewife",
        "Owner (Me/Wife)", "ownermewife",
        "Owner", "owner",
        "Holder", "holder",
        "Person", "person"
      );

      let ownerVal = cfg.owner;
      if (rowOwnerRaw) {
        const oLower = String(rowOwnerRaw).toLowerCase().trim();
        if (oLower === "wife" || oLower === "archana") {
          ownerVal = "Wife";
        } else if (oLower === "me" || oLower === "prafful" || oLower === "husband" || oLower === "self") {
          ownerVal = "Me";
        } else if (oLower === "both" || oLower === "joint") {
          ownerVal = "Both";
        } else if (!oLower.includes("owner") && !oLower.includes("me / wife") && !oLower.includes("me/wife")) {
          if (oLower.includes("wife") || oLower.includes("archana")) {
            ownerVal = "Wife";
          } else if (oLower.includes("me") || oLower.includes("prafful") || oLower.includes("husband")) {
            ownerVal = "Me";
          }
        }
      }

      // ── Determine Asset Class for row ─────────────────────────────────
      let rowAsset = cfg.asset;

      // Auto-detect US stock row from unique US stock columns (Stock Symbol, Avg. Price ($), Total Value ($))
      if (normRow.stocksymbol || normRow.totalvalue || normRow.holdingsince || normRow.orderamount || /us/i.test(sheetName)) {
        if (normRow.stocksymbol || normRow.totalvalue || normRow.holdingsince || normRow.orderamount) {
          rowAsset = "usstock";
        }
      }

      // If default asset is stock but row explicitly has scheme name / NAV / fund keywords, classify as mutualFund
      if (rowAsset === "stock") {
        if (normRow.schemename || normRow.fundname || normRow.nav || normRow.purchasenav ||
            /fund|growth|direct|index|cap|equity|debt|tax|elss/i.test(cleanName)) {
          if (!normRow.nsecode && !normRow.exchange) {
            rowAsset = "mutualFund";
          }
        }
      }

      // ── Transaction type ───────────────────────────────────────────────
      const txnRaw = String(pick(normRow,
        "Transaction Type", "transactiontype",
        "Buy/Sell", "buysell",
        "Buy/Sell (or Transaction Type)", "buysellortransactiontype",
        "Type", "type",
        "Txn Type", "txntype",
        "Action", "action",
        "Order Type", "ordertype",
        // Upstox trade log: "Side" column (BUY / SELL)
        "Side", "side",
        // Zerodha trade log: "trade_type" column (BUY / SELL)
        "trade_type", "tradetype"
      ) || "").toUpperCase().trim();

      // Map to standard types
      let isSell = false;
      let isRedeem = false;
      if (rowAsset === "mutualFund") {
        isRedeem = txnRaw.includes("REDEEM") || txnRaw.includes("REDEMPT") || txnRaw.includes("SELL") || txnRaw.includes("SWITCH OUT") || txnRaw === "R" || txnRaw === "S";
      } else {
        isSell = txnRaw.includes("SELL") || txnRaw.includes("REDEEM") || txnRaw === "S" || txnRaw === "SOLD";
      }

      // ── Date ──────────────────────────────────────────────────────────
      const dateVal = parseDateVal(pick(normRow,
        "Date", "date",
        "Transaction Date", "transactiondate",
        "Purchase Date", "purchasedate",
        "Txn Date", "txndate",
        "Order Date", "orderdate",
        "Buy Date", "buydate",
        "Trade Date", "tradedate",
        // INDmoney US stocks: "Holding Since" is the purchase date
        "Holding Since", "holdingsince",
        // Wife INDMoney Indian stocks: "Execution Date"
        "Execution Date", "executiondate"
      ));

      // ── STOCK (Indian) ──────────────────────────────────────────────────
      if (rowAsset === "stock") {
        const qty = parseNumVal(pick(normRow,
          "Net Qty", "netqty",
          "Qty.", "qty",
          "Quantity", "quantity",
          "Tot Qty", "totqty",
          "Free Bal", "freebal",
          "Units", "units",
          "Shares", "shares",
          "No of Shares", "noofshares"
        ));

        // Average cost per share
        let price = parseNumVal(pick(normRow,
          "Avg. Price", "avgprice",
          "Avg. cost", "avgcost",
          "Average buy price", "averagebuyprice",
          "Price", "price", "Avg Price", "avgprice",
          "AVG", "avg",
          "Buy Price", "buyprice", "Rate", "rate",
          "Trade Price", "tradeprice"
        ));

        // Invested cost (Do NOT pick "Value" here because "Value" means Current Value in NSDL/CAS sheets!)
        let invested = parseNumVal(pick(normRow,
          "Invested", "invested",
          "Buy value", "buyvalue",
          "Cost Basis", "costbasis",
          "Amount", "amount",
          "Total Amount", "totalamount",
          "Net Amount", "netamount",
          "Amount (INR)", "amountinr"
        ));

        // LTP / Closing price / Current Rate
        let ltp = parseNumVal(pick(normRow,
          "LTP", "ltp",
          "Closing price", "closingprice",
          "Closing Price",
          "Rate", "rate",
          "Market Price", "marketprice",
          "Current Price", "currentprice"
        ));

        // Current Market Value
        let currentValue = parseNumVal(pick(normRow,
          "Current Value", "currentvalue",
          "Cur. val", "curval",
          "Closing value", "closingvalue",
          "Market Value", "marketvalue",
          "Value", "value"
        ));

        let pnl = parseNumVal(pick(normRow,
          "Overall P&L", "overallpnl",
          "Unrealised P&L", "unrealisedpnl",
          "P&L", "pnl",
          "Net chg.", "netchg"
        ));

        // Mathematical consistency check
        if (qty > 0) {
          if (!price && invested > 0) price = invested / qty;
          if (!invested && price > 0) invested = qty * price;
          if (ltp > 0 && (!currentValue || Math.abs(currentValue - (qty * ltp)) > 1)) currentValue = qty * ltp;
          if (!ltp && currentValue > 0) ltp = currentValue / qty;
          if (!ltp && price > 0) ltp = price;
          if (!currentValue && invested > 0) currentValue = pnl !== 0 ? (invested + pnl) : invested;
        }

        const isinCode = pick(normRow,
          "ISIN Code", "isincode",
          "ISIN", "isin"
        );

        // Detect if cleanName itself looks like an ISIN (INE/INF followed by alphanumeric)
        const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;
        const nameIsIsin = isinPattern.test(cleanName);
        // Use whichever ISIN we have: explicit column or detected from name
        const effectiveIsin = String(isinCode || (nameIsIsin ? cleanName : '')).trim().toUpperCase();

        const rawSymbol = String(pick(normRow,
          "Symbol", "symbol",
          "Stock Symbol", "stocksymbol",
          "Ticker", "ticker",
          "NSE code", "nsecode",
          "Scrip Code", "scripcode",
          "Scrip Symbol", "scripsymbol",
          "Scrip", "scrip"
        ) || "").trim().toUpperCase().replace(/\s*-EQ$/i, "").replace(/\s*NSE\s*EQ/i, "").trim();

        const symbol = resolveNseSymbol(rawSymbol, cleanName, effectiveIsin);

        const isinInfo = getIsinMapping(effectiveIsin) || (isinPattern.test(symbol) ? getIsinMapping(symbol) : null);
        let companyName = cleanName;
        // If name is blank, is an ISIN code, or looks like a raw ticker that matches symbol → resolve from ISIN map
        if (!companyName || isinPattern.test(companyName) || companyName.toUpperCase() === effectiveIsin) {
          companyName = isinInfo ? isinInfo.company : (symbol && !isinPattern.test(symbol) ? symbol : cleanName);
        }
        // Final fallback: if companyName still looks like an ISIN, use symbol as display name
        if (isinPattern.test(companyName)) {
          companyName = isinInfo ? isinInfo.company : (symbol && !isinPattern.test(symbol) ? symbol : 'Indian Stock');
        }

        const category = isinInfo ? isinInfo.category : (/BEES|ETF|GOLD|SILVER|NIFTY|LIQUID|INDEX/i.test(symbol + " " + companyName) ? "ETF" : "Stock");

        parsedStocks.push({
          id: `stk-${generateUUID()}`,
          symbol: symbol,
          company: companyName || symbol,
          quantity: qty,
          avgPrice: price,
          invested: invested,
          currentPrice: ltp || price,
          currentValue: currentValue || invested,
          pnl: pnl,
          isin: effectiveIsin,
          purchaseDate: dateVal,
          date: dateVal,
          owner: ownerVal,
          demat: cfg.broker,
          category: category
        });

      // ── MUTUAL FUND ──────────────────────────────────────────────────
      } else if (rowAsset === "mutualFund") {
        const units = parseNumVal(pick(normRow,
          "Units", "units", "Qty", "qty", "Quantity", "quantity",
          "No of Units", "noofunits", "Shares", "shares"
        ));
        const nav = parseNumVal(pick(normRow,
          "NAV", "nav", "Purchase NAV", "purchasenav",
          "Price", "price", "Avg NAV", "avgnav", "Rate", "rate"
        ));
        let amount = Math.abs(parseNumVal(pick(normRow,
          "Amount", "amount",
          "Total Amount", "totalamount",
          "Invested", "invested",
          "Net Amount", "netamount",
          "Value", "value",
          "Investment Amount", "investmentamount"
        )));
        if (!amount && units && nav) amount = units * nav;

        parsedMutualFunds.push({
          id: `mf-${generateUUID()}`,
          fundName: cleanName,
          transactionType: isRedeem ? "REDEMPTION" : "PURCHASE", // the one spelling every calculation (tax, Data health, MCP) expects
          units: Math.abs(units),
          nav: Math.abs(nav),
          invested: amount,
          purchaseDate: dateVal,
          date: dateVal,
          owner: ownerVal,
          demat: cfg.broker
        });

      // ── US STOCKS ──────────────────────────────────────────────────
      } else if (rowAsset === "usstock") {
        // Full precision — never round fractional shares (e.g. 0.154829703)
        const qty = parseNumVal(pick(normRow,
          "Quantity", "quantity",
          "Qty", "qty", "Units", "units", "Shares", "shares"
        ));

        // INDmoney: "Avg. Price ($)" — normKey strips dots/$ → "avgprice"
        const price = parseNumVal(pick(normRow,
          "Avg. Price ($)", "avgprice",
          "Avg Price ($)", "avgprice",
          "Avg. Price", "avgprice",
          "Price ($)", "price",
          "Price", "price",
          "Buy Price", "buyprice",
          "Rate", "rate"
        ));

        // INDmoney: "Total Value ($)" is the current market value
        const currentValue = parseNumVal(pick(normRow,
          "Total Value ($)", "totalvalue",
          "Current Value ($)", "currentvalue",
          "Current Value", "currentvalue",
          "Cur. val", "curval",
          "Market Value ($)", "marketvalue",
          "Value", "value"
        ));

        // Day P&L if available (some broker exports include it)
        const dayPnl = parseNumVal(pick(normRow,
          "Day P&L ($)", "daypnl",
          "Day P&L", "daypnl",
          "Day Change ($)", "daychange",
          "1D Change", "1dchange",
          "Today's Gain", "todaysgain"
        ));

        // Invested = qty × avgPrice (preserve full precision)
        const invested = (qty > 0 && price > 0) ? qty * price : parseNumVal(pick(normRow,
          "Invested", "invested",
          "Order Amount ($)", "orderamount",
          "Cost Basis", "costbasis",
          "Amount", "amount"
        ));

        // Current price derived from total value / qty for maximum accuracy
        const currentPrice = (qty > 0 && currentValue > 0)
          ? currentValue / qty
          : (price || 0);

        // prevClose: if dayPnl known, prevClose = (currentValue - dayPnl) / qty
        const prevClose = (dayPnl !== 0 && qty > 0 && currentValue > 0)
          ? (currentValue - dayPnl) / qty
          : null;

        const tickerSymbol = String(pick(normRow,
          "Stock Symbol", "stocksymbol",
          "Symbol", "symbol", "Ticker", "ticker",
          "Stock", "stock"
        ) || cleanName).trim().toUpperCase();

        parsedUsStocks.push({
          id: `uss-${generateUUID()}`,
          symbol: tickerSymbol,
          company: cleanName || tickerSymbol,
          // Store full precision — never truncate
          quantity: qty,
          avgPrice: price,
          invested: invested,
          currentPrice: currentPrice,
          currentValue: currentValue || invested,
          dayPnl: dayPnl || 0,
          prevClose: prevClose,
          purchaseDate: dateVal,
          date: dateVal,
          owner: cfg.owner,
          demat: cfg.broker,
          category: /QQQM|QQQ|VOO|SPY|IVV|VTI|SCHD|GLD|IAU|ETF/i.test(tickerSymbol) ? "ETF" : "Stock"
        });
      }
    });
  });

  console.log(`[holdings] Parsed: ${parsedMutualFunds.length} MF txns, ${parsedStocks.length} Stock txns, ${parsedUsStocks.length} US Stock txns`);

  // Content-derived ids: importing the same sheet again gives the same ids, so nothing is deleted-and-recreated and an
  // older copy of the app can never bring "deleted" rows back next to their replacements (see holdings-integrity.js).
  const HI = typeof window !== "undefined" ? window.LifeLedgerHoldingsIntegrity : null;
  return HI
    ? { mutualFunds: HI.assignStableIds("mutualFunds", parsedMutualFunds), stocks: HI.assignStableIds("stocks", parsedStocks), usstocks: HI.assignStableIds("usstocks", parsedUsStocks) }
    : { mutualFunds: parsedMutualFunds, stocks: parsedStocks, usstocks: parsedUsStocks };
}

async function syncHoldingsFromDrive() {
  if (!window.LifeLedgerDrive || !window.LifeLedgerDrive.isConnected()) {
    toast("Please connect Google Drive in the settings panel first.");
    return;
  }

  const syncBtns = document.querySelectorAll(".sync-holdings-btn");
  syncBtns.forEach(btn => {
    btn.disabled = true;
    btn.textContent = "☁ Syncing...";
  });

  toast("🔍 Scanning Google Drive for your holdings spreadsheet...");

  try {
    const fileData = await window.LifeLedgerDrive.downloadMasterHoldingsFile({ silent: false });
    if (!fileData || !fileData.buffer) {
      toast("⚠️ Could not find your holdings spreadsheet on Google Drive. Check console (F12) for details.");
      return;
    }

    console.log(`[app.js] Found holdings workbook: "${fileData.filename}" (Modified: ${fileData.modifiedTime})`);
    toast(`📥 Parsing all tabs from "${fileData.filename}"...`);

    await ensureXlsx();
    const holdingsData = parseMasterHoldingsWorkbook(fileData.buffer);

    const mfCount = holdingsData.mutualFunds?.length || 0;
    const stockCount = holdingsData.stocks?.length || 0;
    const usStockCount = holdingsData.usstocks?.length || 0;

    console.log(`[app.js] Holdings parsed → MF: ${mfCount}, Stocks: ${stockCount}, US Stocks: ${usStockCount}`);

    if (mfCount === 0 && stockCount === 0 && usStockCount === 0) {
      toast("⚠️ File downloaded, but 0 holdings extracted. Open F12 console to see which tabs were found.");
      return;
    }

    // Preview: a routine sync (a few new lots) goes straight through; anything bigger asks first, after a snapshot.
    const HI = typeof window !== "undefined" ? window.LifeLedgerHoldingsIntegrity : null;
    let importNote = "";
    if (HI) {
      const summary = HI.importSummary(state, holdingsData);
      const text = HI.describeImport(summary);
      importNote = text.lines.filter((l) => !/no change/.test(l)).join(" · ");
      if (summary.needsConfirm) {
        const msg = `This sync is a bigger change than usual:\n\n${summary.reasons.join("\n")}\n\n${text.lines.join("\n")}\n\n${text.details.join("\n")}\n\nApply it? A snapshot of your current data is saved first, so you can undo it from Settings → History.`;
        if (!confirm(msg)) { toast("Holdings sync cancelled — nothing was changed."); return; }
        try { await window.LifeLedgerSync?.snapshotNow?.(); } catch { /* offline: the confirmation was the safeguard */ }
      }
    }

    // Shares that are in the book now but not in the sheet: notice them before they are forgotten (see Sales on the Dashboard)
    let leftBook = [];
    try { if (window.LifeLedgerSales) leftBook = window.LifeLedgerSales.detect(state.stocks, holdingsData.stocks, todayISO()); } catch (e) { console.warn("[app.js] sale detection failed:", e); }

    // Always fully replace state to keep it in sync with the Drive file
    state.mutualFunds = holdingsData.mutualFunds;
    state.stocks = holdingsData.stocks;
    state.usstocks = holdingsData.usstocks;
    // the sheet has only its import date for every row: give back the real buy dates the kept broker trades explain
    try { reapplyBrokerDates(); } catch (e) { console.warn("[app.js] re-applying broker buy dates failed:", e); }
    if (leftBook.length) state.salesPending = window.LifeLedgerSales.mergePending(state.salesPending, leftBook);

    toast(`🔄 Loaded ${mfCount} MF | ${stockCount} Stocks | ${usStockCount} US Stocks — fetching live prices...`);

    // Live NAV & Price refresh
    try {
      if (mfCount > 0 && typeof refreshMutualFundNAVs === "function") {
        await refreshMutualFundNAVs(true);
      }
      if (stockCount > 0 && typeof refreshStockPrices === "function") {
        await refreshStockPrices(true);
      }
      if (usStockCount > 0 && typeof refreshUsStockPrices === "function") {
        await refreshUsStockPrices(true);
      }
    } catch (e) {
      console.warn("[app.js] Error refreshing live prices after holdings sync:", e);
    }

    // Re-render and persist
    renderAll();
    await saveData(true);

    toast(`✅ Holdings synced! ${mfCount} MF | ${stockCount} Stocks | ${usStockCount} US Stocks. Live prices updated.${importNote ? " Changes: " + importNote + "." : ""}${leftBook.length ? ` ${leftBook.length} holding${leftBook.length === 1 ? "" : "s"} left your book: see “Shares you sold” on the Dashboard.` : ""}`);
  } catch (err) {
    console.error("[app.js] Holdings sync error:", err);
    toast(`❌ Holdings Sync Failed: ${err.message}`);
  } finally {
    syncBtns.forEach(btn => {
      btn.disabled = false;
      btn.textContent = "☁ Sync Holdings";
    });
  }
}

async function parseImportFile(file, selectedKind) {
  const extension = file.name.split(".").pop().toLowerCase();
  if (extension === "json") {
    const parsed = JSON.parse(await file.text());
    return isFullBackup(parsed) ? parsed : rowsToData(Array.isArray(parsed) ? parsed : [parsed], selectedKind);
  }

  if (extension === "csv") {
    const rows = parseCSV(await file.text());
    const output = emptyImportBuckets();
    for (let i = 0; i < rows.length; i += 1) {
      ingestImportRow(output, rows[i], selectedKind);
      if (i > 0 && i % IMPORT_YIELD_EVERY === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    return output;
  }

  if (["xlsx", "xls"].includes(extension)) {
    await ensureXlsx();
    if (!window.XLSX) {
      throw new Error("Excel support needs internet once to load the SheetJS parser. Export CSV from Excel if you are offline.");
    }
    const buffer = await file.arrayBuffer();
    const workbook = window.XLSX.read(buffer, { type: "array", cellDates: true });
    const output = emptyImportBuckets();
    let processed = 0;

    for (const sheetName of workbook.SheetNames) {
      if (selectedKind === "auto" && INCOME_SKIP_SHEETS.test(sheetName)) continue;
      const sheet = workbook.Sheets[sheetName];
      const rows = window.XLSX.utils.sheet_to_json(sheet, { defval: "", raw: true, dateNF: "yyyy-mm-dd" });
      for (let i = 0; i < rows.length; i += 1) {
        ingestImportRow(output, { ...rows[i], __sheet: sheetName }, selectedKind);
        processed += 1;
        if (processed % IMPORT_YIELD_EVERY === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    return output;
  }

  throw new Error("Unsupported file type.");
}

function emptyImportBuckets() {
  return {
    income: [],
    expenses: [],
    assets: [],
    liabilities: [],
    mutualFunds: [],
    stocks: [],
    goals: [],
    tasks: [],
    studies: [],
    workouts: [],
    habits: [],
    chat: [],
  };
}

function ingestImportRow(output, row, selectedKind) {
  const normalized = normalizeRow(row);
  const kind = selectedKind === "auto" ? detectKind(normalized) : selectedKind;
  if (kind === "income" && INCOME_SKIP_SHEETS.test(String(normalized.sheet || ""))) return;
  const item = mapRowToKind(normalized, kind);
  if (!item) return;
  if (kind === "income") output.income.push(item);
  if (kind === "expense") output.expenses.push(item);
  if (kind === "asset") output.assets.push(item);
  if (kind === "liability") output.liabilities.push(item);
  if (kind === "mutualFund") output.mutualFunds.push(item);
  if (kind === "stock") output.stocks.push(item);
  if (kind === "goal") output.goals.push(item);
  if (kind === "task") output.tasks.push(item);
  if (kind === "study") output.studies.push(item);
  if (kind === "workout") output.workouts.push(item);
}

const MASTER_SHEET_PATHS = [
  "data/salary-and-expenses.xlsx",
  "Salary and expensese sheet details  (1).xlsx",
];

const INCOME_SKIP_SHEETS = /breakup|_break|sal_break|our need/i;

function rowsToData(rows, selectedKind) {
  const output = emptyImportBuckets();
  rows.forEach((row) => ingestImportRow(output, row, selectedKind));
  return output;
}

function normalizeRow(row) {
  const normalized = {};
  if (row.__sheet) normalized.sheet = row.__sheet;
  Object.entries(row).forEach(([key, value]) => {
    if (key === "__sheet") return;
    const cleanKey = key
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .trim();
    normalized[cleanKey] = typeof value === "string" ? value.trim() : value;
  });

  if (Object.keys(normalized).some(k => k.startsWith("col"))) {
    const colKeys = Object.keys(normalized)
      .filter(k => k.startsWith("col"))
      .sort((a, b) => {
        const numA = parseInt(a.replace("col", ""), 10);
        const numB = parseInt(b.replace("col", ""), 10);
        return numA - numB;
      });

    const values = colKeys.map(k => normalized[k]);
    if (values.length === 4) {
      normalized.date = values[0];
      normalized.category = values[1];
      normalized.amount = values[2];
      normalized.note = values[3];
    } else {
      let dateFound = false;
      let amountFound = false;
      let noteFound = "";
      let categoryFound = "";

      values.forEach(val => {
        const str = String(val).trim();
        if (!str) return;

        if (!dateFound && (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(str) || /^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(str))) {
          normalized.date = str;
          dateFound = true;
          return;
        }

        if (!amountFound && /^\-?\d+(\.\d+)?$/.test(str)) {
          normalized.amount = str;
          amountFound = true;
          return;
        }

        if (!categoryFound && str.length < 20 && /^[A-Za-z\s]+$/.test(str)) {
          normalized.category = str;
          categoryFound = true;
          return;
        }

        if (!noteFound) {
          noteFound = str;
        } else {
          noteFound += " " + str;
        }
      });

      if (noteFound) normalized.note = noteFound;
    }
  }

  return normalized;
}

function detectKind(row) {
  const keys = Object.keys(row).join(" ");
  const sheet = String(row.sheet || row.__sheet || "").toLowerCase();
  if (/salary|income|ctc|company|source/.test(keys + sheet)) return "income";
  if (/expense|spend|merchant|paidby|category/.test(keys + sheet)) return "expense";
  if (/mutual|mf|sip|folio|amc/.test(keys + sheet) && !/stock|equity share/.test(keys + sheet)) return "mutualFund";
  if (/stock|equity|demat|nse|bse|share|symbol/.test(keys + sheet)) return "stock";
  if (/asset|investment|bank|gold/.test(keys + sheet)) return "asset";
  if (/liability|loan|debt|outstanding/.test(keys + sheet)) return "liability";
  if (/goal|target|saved|duedate/.test(keys + sheet)) return "goal";
  if (/topic|confidence|hours|study|interview/.test(keys + sheet)) return "study";
  if (/workout|exercise|minutes|intensity/.test(keys + sheet)) return "workout";
  if (/task|todo|done/.test(keys + sheet)) return "task";
  return "expense";
}

function mapRowToKind(row, kind) {
  if (kind === "income") {
    const dateValue = pick(row, ["date", "month", "salarydate", "crediteddate"]);
    if (/^total$/i.test(String(dateValue || "").trim())) return null;

    const sheetName = String(row.sheet || row.__sheet || "");
    const grossEarnings = pickNumber(row, ["grossearnings", "grosssalary", "totalearnings", "gross", "ctc"]);
    const explicitNetSalary = pickNumber(row, ["netsalary", "netpay", "netinhand", "inhand", "takehome", "salary", "income", "monthlysalary"]);
    const genericAmount = pickNumber(row, ["amount"]);
    const hasSalarySignals =
      /salary|ctc|payroll/i.test(sheetName) ||
      Boolean(grossEarnings || explicitNetSalary || pick(row, ["basicsalary", "basic", "hra", "pf", "incometaxtds", "incometax"]));
    if (!hasSalarySignals && pick(row, ["category", "expensecategory", "note", "merchant"])) return null;

    const amount = explicitNetSalary || genericAmount || grossEarnings;
    if (!amount) return null;

    const organization = inferOrganization(sheetName, row);
    const person = inferPerson(sheetName, row);
    const components = collectSalaryParts(row, salaryComponentFields);
    const deductions = collectSalaryParts(row, deductionFields);

    return {
      id: `inc-${generateUUID()}`,
      date: pickDate(row, ["date", "month", "salarydate", "crediteddate"]) || todayISO(),
      person,
      source: organization,
      organization,
      amount,
      netSalary: amount,
      grossEarnings,
      type: pick(row, ["type", "incometype"]) || "Salary",
      sheetName,
      ...components,
      ...deductions,
      components,
      deductions,
    };
  }

  if (kind === "expense") {
    const amount = pickNumber(row, ["amount", "transactionamount", "totalamount", "expense", "spend", "cost", "debit", "price", "value", "money", "sum", "total", "payment"]);
    const date = pickDate(row, ["date", "month", "spentdate", "transactiondate", "createddate", "time", "datetime", "timestamp"]);
    if (!amount && !date) return null;
    return {
      id: `exp-${generateUUID()}`,
      date: date || todayISO(),
      category: pick(row, ["category", "expensecategory", "type", "tag", "group", "subcategory", "label"]) || "General",
      paidBy: normalizeOwner(pick(row, ["paidby", "person", "payer", "owner"]) || "Both"),
      amount: Math.abs(amount),
      note: pick(row, ["note", "description", "merchant", "remarks", "title", "name", "memo", "details", "particular", "narration", "payee", "vendor", "store", "shop", "item"]) || "",
    };
  }

  if (kind === "mutualFund") {
    const fundName = pick(row, ["schemename", "fundname", "name", "scheme", "fund"]) || "Mutual fund";
    const rawTxnType = pick(row, ["transactiontype", "transaction_type", "type", "txntype", "action", "ordertype", "order_type"]) || "PURCHASE";
    const transactionType = normalizeTransactionType(rawTxnType);
    const units = pickNumber(row, ["units", "unit"]);
    const nav = pickNumber(row, ["nav", "purchasenav", "latestnav"]);
    const invested = pickNumber(row, ["amount", "invested", "investment", "cost", "principal"]);
    const date = pickDate(row, ["date", "purchasedate", "startdate"]);
    const owner = normalizeOwner(pick(row, ["owner", "ownermewife", "person", "holder"]) || inferPerson(String(row.sheet || ""), row));

    let purchaseNav = nav;
    if (!purchaseNav && units && invested) {
      purchaseNav = invested / units;
    }
    let amountInvested = invested;
    if (!amountInvested && units && purchaseNav) {
      amountInvested = units * purchaseNav;
    }
    let mfUnits = units;
    if (!mfUnits && amountInvested && purchaseNav) {
      mfUnits = amountInvested / purchaseNav;
    }

    if (!amountInvested && !mfUnits) return null;

    return {
      id: `mf-${generateUUID()}`,
      owner,
      fundName,
      transactionType,
      amc: pick(row, ["amc", "fundhouse"]) || inferAmc(fundName),
      category: pick(row, ["category", "assetclass"]) || "Equity",
      folio: pick(row, ["folio", "foliono", "folionumber"]) || "",
      invested: amountInvested,
      currentValue: amountInvested,
      units: mfUnits,
      nav: purchaseNav,
      latestNav: purchaseNav,
      platform: pick(row, ["platform", "app", "broker"]) || "",
      purchaseDate: date || todayISO(),
      notes: pick(row, ["notes", "note", "remarks"]) || "",
    };
  }

  if (kind === "stock") {
    const quantity = pickNumber(row, ["quantity", "qty", "shares", "units"]);
    const avgPrice = pickNumber(row, ["avgprice", "averageprice", "buyprice", "price"]);
    const currentPrice = pickNumber(row, ["currentprice", "cmp", "ltp", "marketprice"]);
    const invested = pickNumber(row, ["invested", "investment", "cost"]) || quantity * avgPrice;
    if (!quantity && !invested && !currentPrice) return null;
    const owner = normalizeOwner(pick(row, ["owner", "person", "holder"]) || inferPerson(String(row.sheet || ""), row));
    return {
      id: `stk-${generateUUID()}`,
      owner,
      symbol: pick(row, ["symbol", "ticker", "code"]) || "",
      company: pick(row, ["company", "name", "stock", "security"]) || "Stock",
      exchange: pick(row, ["exchange", "market"]) || "NSE",
      quantity,
      avgPrice,
      currentPrice: currentPrice || avgPrice,
      invested: invested || quantity * (avgPrice || currentPrice),
      sector: pick(row, ["sector", "industry"]) || "",
      demat: pick(row, ["demat", "broker", "platform"]) || "",
      purchaseDate: pickDate(row, ["purchasedate", "buydate", "date"]),
      notes: pick(row, ["notes", "note", "remarks"]) || "",
    };
  }

  if (kind === "asset") {
    const value = pickNumber(row, ["value", "amount", "currentvalue", "balance"]);
    if (!value) return null;
    return {
      id: `asset-${generateUUID()}`,
      name: pick(row, ["name", "asset", "account", "investment"]) || "Asset",
      category: pick(row, ["category", "type"]) || "Asset",
      owner: pick(row, ["owner", "person"]) || "Both",
      value,
    };
  }

  if (kind === "liability") {
    const value = pickNumber(row, ["value", "amount", "outstanding", "balance", "debt"]);
    if (!value) return null;
    return {
      id: `liab-${generateUUID()}`,
      name: pick(row, ["name", "liability", "loan", "account"]) || "Liability",
      category: pick(row, ["category", "type"]) || "Liability",
      owner: pick(row, ["owner", "person"]) || "Both",
      value,
    };
  }

  if (kind === "goal") {
    const target = pickNumber(row, ["target", "targetamount", "goalamount"]) || 100;
    return {
      id: `goal-${generateUUID()}`,
      name: pick(row, ["name", "goal", "title"]) || "Goal",
      category: pick(row, ["category", "area"]) || "Personal",
      target,
      saved: pickNumber(row, ["saved", "current", "progress", "done"]) || 0,
      dueDate: pickDate(row, ["duedate", "date", "deadline"]),
    };
  }

  if (kind === "study") {
    return {
      id: `study-${generateUUID()}`,
      topic: pick(row, ["topic", "subject", "name"]) || "Study topic",
      status: pick(row, ["status", "stage"]) || "Planned",
      confidence: clamp(pickNumber(row, ["confidence", "confidencepercent", "progress"]) || 0, 0, 100),
      hours: pickNumber(row, ["hours", "hoursdone", "time"]) || 0,
      targetHours: pickNumber(row, ["targethours", "target", "plannedhours"]) || 20,
    };
  }

  if (kind === "task") {
    return {
      id: `task-${generateUUID()}`,
      text: pick(row, ["task", "todo", "text", "name"]) || "Task",
      area: pick(row, ["area", "category"]) || "Personal",
      date: pickDate(row, ["date", "day"]),
      done: /true|yes|done|complete/i.test(String(pick(row, ["done", "status"]) || "")),
    };
  }

  if (kind === "workout") {
    return {
      id: `work-${generateUUID()}`,
      date: pickDate(row, ["date", "day"]),
      type: pick(row, ["type", "workout", "exercise"]) || "Workout",
      minutes: pickNumber(row, ["minutes", "duration", "time"]) || 0,
      intensity: pick(row, ["intensity", "level"]) || "Medium",
    };
  }

  return null;
}

function mergeImportedData(imported) {
  const normalized = normalizeData(imported);
  appendArray(state.income, normalized.income);
  
  // Create a pool of existing expenses map for O(1) matching.
  // Each key can map to an array of existing expenses to handle duplicate entries in the existing data.
  // When a match is found and consumed, we remove it from the array.
  const existingExpenses = state.expenses || [];
  const poolMap = new Map();
  
  existingExpenses.forEach(existing => {
    const key = `${existing.date}|${Math.round(toNumber(existing.amount) * 100)}|${(existing.note || "").trim().toLowerCase()}|${normalizeOwner(existing.paidBy)}`;
    if (!poolMap.has(key)) {
      poolMap.set(key, []);
    }
    poolMap.get(key).push(existing);
  });

  normalized.expenses.forEach(incoming => {
    const key = `${incoming.date}|${Math.round(toNumber(incoming.amount) * 100)}|${(incoming.note || "").trim().toLowerCase()}|${normalizeOwner(incoming.paidBy)}`;
    const matchArray = poolMap.get(key);
    if (matchArray && matchArray.length > 0) {
      // Consume one matched existing item
      matchArray.shift();
    } else {
      // No match left in the pool, this is a new transaction (even if it's identical to another)
      existingExpenses.push(incoming);
    }
  });

  appendArray(state.assets, normalized.assets);
  appendArray(state.liabilities, normalized.liabilities);
  appendArray(state.mutualFunds, normalized.mutualFunds);
  appendArray(state.stocks, normalized.stocks);
  appendArray(state.goals, normalized.goals);
  appendArray(state.tasks, normalized.tasks);
  appendArray(state.studies, normalized.studies);
  appendArray(state.workouts, normalized.workouts);
  appendArray(state.activities, normalized.activities);
  if (normalized.fitnessGoals) {
    state.fitnessGoals = { ...state.fitnessGoals, ...normalized.fitnessGoals };
  }
  appendArray(state.habits, normalized.habits);
  
  // Merge simple asset types
  appendArray(state.fd, normalized.fd);
  appendArray(state.epf, normalized.epf);
  appendArray(state.bonds, normalized.bonds);
  appendArray(state.ppf, normalized.ppf);
  appendArray(state.gold, normalized.gold);
  appendArray(state.silver, normalized.silver);
  appendArray(state.crypto, normalized.crypto);
  appendArray(state.usstocks, normalized.usstocks);
  appendArray(state.banksaving, normalized.banksaving);
  appendArray(state.others, normalized.others);
}

function normalizeOwner(value) {
  const text = String(value || "").trim().toLowerCase();
  if (text === "wife" || text === "archana" || text === "spouse") return "Wife";
  if (text === "me" || text === "prafful" || text === "self" || text === "husband") return "Me";
  if (text === "both" || text === "joint") return "Both";
  // Avoid matching "owner (me / wife)" header text as "Wife"
  if (text.includes("owner") || text.includes("me / wife") || text.includes("me/wife")) return "Me";
  if (text.includes("wife") || text.includes("archana")) return "Wife";
  if (text.includes("me") || text.includes("prafful") || text.includes("self")) return "Me";
  return "Me";
}

function matchHoldingsOwner(owner, filter) {
  const normalized = normalizeOwner(owner || "Me");
  if (!filter || filter === "Both") return true;
  return normalized === filter || normalized === "Both";
}

function inferOrganization(sheetName, row) {
  const explicit = pick(row, ["source", "company", "employer", "organization", "org"]);
  return SAL.employerFor(state.income, explicit, sheetName);
}

function inferPerson(sheetName, row) {
  const explicit = pick(row, ["person", "name", "owner", "employee"]);
  if (explicit) return explicit;
  return /wife|archana/i.test(sheetName) || SAL.personFor(state.income, sheetName) === "Wife" ? "Wife" : "Me";
}

function collectSalaryParts(row, fieldConfig) {
  return fieldConfig.reduce((parts, [key, , aliases]) => {
    parts[key] = pickNumber(row, aliases);
    return parts;
  }, {});
}

// The rules of the Salary tab (which rows are salary, totals, growth, progression) live in salary-core.js; this file only draws them.
const SAL = (typeof window !== "undefined" && window.LifeLedgerSalary) || (typeof require === "function" ? require("./salary-core.js") : null);
const SLG = (typeof window !== "undefined" && window.LifeLedgerSalaryLedger) || (typeof require === "function" ? require("./salary-ledger-core.js") : null);
const isSalary = SAL.isSalary;
// A table cell holding plain text. renderRows writes plain strings with textContent, which is already safe, so escaping them first
// showed names like "Mahindra &amp; Mahindra" on screen; an element is always taken as it is.
function textCell(value) {
  const span = document.createElement("span");
  span.textContent = value == null ? "" : String(value);
  return span;
}
// The weekly view's rules (which weeks, market vs money put in vs your edits) live in networth-weekly.js; this file only draws them.
const NWW = (typeof window !== "undefined" && window.LifeLedgerNetWorthWeekly) || (typeof require === "function" ? require("./networth-weekly.js") : null);

// Week by week: how much of each week's change is the market, money you put in, and your own edits.
function renderNetWorthWeekly(history) {
  const body = document.getElementById("nwhWeeklyBody");
  if (!body) return;
  const whole = (v) => `₹${Math.round(Math.abs(v)).toLocaleString("en-IN")}`;      // whole rupees: a week's figures do not need paise
  const money = (v) => (Math.abs(v) < 0.5 ? whole(0) : `${v > 0 ? "+" : "−"}${whole(v)}`);
  const tone = (v) => `<span style="color:${v >= 0 ? "var(--positive, #22c55e)" : "var(--negative, #ef4444)"};font-weight:600">${money(v)}</span>`;
  const short = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  const weeks = NWW.weeks(history, { count: 8 });
  const sunday = (monday) => new Date(Date.parse(monday + "T00:00:00Z") + 6 * 86400000).toISOString().slice(0, 10);
  renderRows(body, weeks, (w) => [
    `${short(w.weekStart)} – ${short(sunday(w.weekStart))}`,
    whole(w.netWorth),
    tone(w.change),
    w.split ? tone(w.market) : `<span style="opacity:0.8" title="Money put in was not recorded before 24 Oct 2026, so market and money in cannot be told apart yet">${money(w.marketAndMoney)}<br><small>incl. money in</small></span>`,
    w.split ? tone(w.newMoney) : '<span style="opacity:0.4">—</span>',
    tone(w.edits),
  ], "The weekly view builds up from your daily records (two or more days).", 6);
  const note = document.getElementById("nwhWeeklyNote");
  if (note) note.textContent = weeks.some((w) => !w.split)
    ? "New money (purchases minus sales) is recorded from 24 Oct 2026 on, so earlier weeks show market and money in together; from the first full week after that every week is split exactly."
    : "";
}

// The rules of the Indian and US stocks panels (rows, one line per holding, totals) live in stocks-panel-core.js.
const STP = (typeof window !== "undefined" && window.LifeLedgerStocksPanel) || (typeof require === "function" ? require("./stocks-panel-core.js") : null);
// The rules of the Mutual funds panel (rows, portfolio figures, SIP budget, per-fund lines, invest signal) live in mf-panel-core.js.
const MFP = (typeof window !== "undefined" && window.LifeLedgerMfPanel) || (typeof require === "function" ? require("./mf-panel-core.js") : null);
const mfPanelDeps = () => { let all; const mfHistories = () => (all = all || getMfHistoryCache()); return {
  costBasis: calcMfCostBasis, isRedemption, num: toNumber, xirr: calculateXIRR, now: Date.now(), matchOwner: matchHoldingsOwner,
  history: (fundName, schemeCode) => { const code = parseInt(schemeCode || getFundCodesCache()[fundName]?.schemeCode, 10); return code ? mfHistories()[code]?.data : null; },
  navVs30d: computeNavVs30dAvg,
}; };

function isFullBackup(data) {
  return (
    data &&
    ["income", "expenses", "assets", "liabilities", "mutualFunds", "stocks", "goals", "tasks", "studies", "workouts"].some(
      (key) => Array.isArray(data[key])
    )
  );
}

function importSummary(imported) {
  const parts = [
    ["income", imported.income?.length || 0],
    ["expenses", imported.expenses?.length || 0],
    ["mutual funds", imported.mutualFunds?.length || 0],
    ["stocks", imported.stocks?.length || 0],
    ["assets", imported.assets?.length || 0],
    ["liabilities", imported.liabilities?.length || 0],
    ["goals", imported.goals?.length || 0],
    ["topics", imported.studies?.length || 0],
    ["tasks", imported.tasks?.length || 0],
    ["workouts", imported.workouts?.length || 0],
  ].filter(([, count]) => count > 0);
  return parts.length ? `Imported ${parts.map(([name, count]) => `${count} ${name}`).join(", ")}.` : "No rows matched the expected columns.";
}

function debounce(func, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function renderExpensesOnly() {
  renderMetrics();
  renderFinance();
  renderDashboardAnalysis();
  renderCashflowChart();
  renderExpenseMix();
  renderNetWorth();
}

function renderTodoOnly() {
  renderTodoView();
  renderTodayFocus();
}

function renderGoalsOnly() {
  renderGoals();
}

function renderCareerOnly() {
  renderCareer();
}

function renderExerciseOnly() {
  renderExerciseView();
}

function renderHabitsOnly() {
  renderHabitsView();
}

function renderDashboardOnly() {
  renderTodayFocus();
  renderDashboardAnalysis();
}

// The open screen is drawn at once; hidden screens follow one by one (render-queue.js), so a change shows without waiting for all of them.
const RQ = (typeof window !== "undefined" && window.LifeLedgerRenderQueue) || (typeof require === "function" ? require("./render-queue.js") : null);
let renderQueue = null;
function screens() {
  if (!renderQueue) renderQueue = RQ.create({
    defer: (f) => setTimeout(f, 0), // a turn of its own each, so the open screen paints first; idle time can be seconds away
    onError: (e, view) => console.error(`[app.js] drawing ${view}:`, e),
  });
  return renderQueue;
}

function renderAll() {
  updateMutualFundsFromCache();
  updateStocksFromCache();
  updateUsStocksFromCache();
  renderDashboardPeriodSelector();
  const jobs = [];
  const on = (view, draw) => jobs.push({ view, draw });
  on("dashboard", renderMetrics);
  on("dashboard", renderCashflowChart);
  on("dashboard", renderExpenseMix);
  on("dashboard", renderNetWorth);
  on("dashboard", renderTodayFocus);
  on("dashboard", renderPortfolio);
  on("dashboard", renderUpkeep);
  on("career", renderJobSwitch);
  on("dashboard", renderDayMeter);
  on("dashboard", renderTodayBrief);
  on("dashboard", renderTodayActions);
  on("finance", renderBroker);
  on("finance", renderOutgo);
  on("documents", renderDocs);
  on("cards", renderCards);
  on("bank", renderBank);
  on("finance", renderFinance);
  on("career", renderCareer);
  on("goals", renderGoals);
  on("goals", renderWhatIf);
  on("todo", renderTodoView);
  // The Exercise screen is heavy (charts) and invisible unless its tab is open; navigation draws it.
  if (activeView === 'exercise') on("exercise", renderExerciseView);
  on("habits", renderHabitsView);
  on("dashboard", renderDashboardAnalysis);
  on("assistant", renderChat);
  on("dashboard", renderGlance); // last on the dashboard: it reads the tax and advisor summaries drawn above
  screens().render(jobs, activeView);
  scheduleHealthBadge();
}

// Net holdings per symbol|owner|broker (FIFO-aware) with live price, previous close and fetch time.
// Sold lots are excluded, so the 1-day change only reflects shares actually held.
function collectNetStockHoldings(stockList, isUS) {
  const cache = typeof getStockPriceCache === 'function' ? getStockPriceCache() : {};
  const groups = {};
  (stockList || []).forEach((s) => {
    if (!s.symbol && !s.company) return;
    const key = `${String(s.symbol || s.company).toUpperCase().replace(/\s*-EQ$/i, '').trim()}|${s.owner || 'Me'}|${s.demat || ''}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(s);
  });
  const holdings = [];
  Object.values(groups).forEach((txns) => {
    const netQty = calcStockCostBasis(txns).netQty;
    if (!(netQty > 0)) return;
    const sym = String(txns[0].symbol || txns[0].company).toUpperCase().replace(/\s*-EQ$/i, '').trim();
    const cached = isUS
      ? (cache[sym] || cache[`NASDAQ:${sym}`] || cache[`NYSE:${sym}`] || cache[`NYSEARCA:${sym}`] || cache[`${sym}.US`] || cache[sym.toLowerCase()])
      : (cache[sym] || cache[getExchangeTicker(sym)]);
    const priced = txns.find(t => toNumber(t.currentPrice) > 0);
    const price = toNumber(priced ? priced.currentPrice : (cached ? cached.price : txns[0].avgPrice));
    const prevClose = toNumber(priced ? priced.prevClose : 0) || toNumber(cached?.prevClose);
    holdings.push({ sym, qty: netQty, price, prevClose: (priced || cached) ? prevClose : 0, fetchedAt: toNumber(cached?.timestamp) });
  });
  return holdings;
}

function navDateToISO(navDate) {
  const m = String(navDate || '').match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : (/^\d{4}-\d{2}-\d{2}$/.test(String(navDate || '')) ? String(navDate) : '');
}

// Returns the total 1-day market gain/loss (price moves only, never cash flows) plus a
// per-asset-class breakdown with the freshness of each class's prices.
function calculatePortfolio1DayChange() {
  const classes = {
    mutualFunds: { value: 0, change: 0, hasChange: false, held: false, fetchedAt: 0, asOf: '' },
    stocks:      { value: 0, change: 0, hasChange: false, held: false, fetchedAt: 0, asOf: '' },
    usStocks:    { value: 0, change: 0, hasChange: false, held: false, fetchedAt: 0, asOf: '' },
    gold:        { value: 0, change: 0, hasChange: false, held: false, fetchedAt: 0, asOf: '' },
  };
  const minPositive = (cur, v) => (v > 0 ? (cur > 0 ? Math.min(cur, v) : v) : cur);

  // 1. Mutual Funds
  const mfByFund = {};
  (state.mutualFunds || []).forEach((t) => {
    const key = `${t.fundName || "Unknown"}|${t.owner || 'Me'}`;
    if (!mfByFund[key]) mfByFund[key] = { txns: [], latestNav: t.latestNav || t.nav || 0, prevNav: t.prevNav || 0, navDate: t.navDate || '', fetchedAt: toNumber(t.navFetchedAt) };
    mfByFund[key].txns.push(t);
    if (t.latestNav) mfByFund[key].latestNav = toNumber(t.latestNav);
    if (t.prevNav) mfByFund[key].prevNav = toNumber(t.prevNav);
    if (t.navDate) mfByFund[key].navDate = t.navDate;
    if (t.navFetchedAt) mfByFund[key].fetchedAt = toNumber(t.navFetchedAt);
  });
  let oldestNavISO = '', mfKnown = 0;
  Object.values(mfByFund).forEach(fund => {
    const netUnits = calcMfCostBasis(fund.txns).netUnits;
    if (netUnits > 0 && fund.latestNav > 0) {
      const c = classes.mutualFunds;
      c.held = true;
      c.value += netUnits * fund.latestNav;
      c.fetchedAt = minPositive(c.fetchedAt, fund.fetchedAt);
      const iso = navDateToISO(fund.navDate);
      if (iso && (!oldestNavISO || iso < oldestNavISO)) oldestNavISO = iso;
      if (fund.prevNav > 0) {
        c.change += netUnits * (fund.latestNav - fund.prevNav);
        mfKnown += netUnits * fund.latestNav;
      }
    }
  });
  classes.mutualFunds.hasChange = MFP.dayChangeKnown(mfKnown, classes.mutualFunds.value - mfKnown);
  classes.mutualFunds.asOf = oldestNavISO;
  if (classes.mutualFunds.held && !classes.mutualFunds.fetchedAt) classes.mutualFunds.fetchedAt = 0;

  // 2. Indian Stocks (net holdings across all brokers)
  collectNetStockHoldings(state.stocks, false).forEach(h => {
    const c = classes.stocks;
    c.held = true;
    c.value += h.qty * h.price;
    c.fetchedAt = h.fetchedAt > 0 ? minPositive(c.fetchedAt, h.fetchedAt) : c.fetchedAt;
    if (h.prevClose > 0 && h.price > 0) {
      c.change += h.qty * (h.price - h.prevClose);
      c.hasChange = true;
    }
  });

  // 3. US Stocks (USD → INR at the live rate)
  const usdInrRate = getUsdInrRate();
  collectNetStockHoldings(state.usstocks, true).forEach(h => {
    const c = classes.usStocks;
    c.held = true;
    c.value += h.qty * h.price * usdInrRate;
    c.fetchedAt = h.fetchedAt > 0 ? minPositive(c.fetchedAt, h.fetchedAt) : c.fetchedAt;
    if (h.prevClose > 0 && h.price > 0) {
      c.change += h.qty * (h.price - h.prevClose) * usdInrRate;
      c.hasChange = true;
    }
  });

  // 4. Physical / Sovereign Gold Assets (24K, 22K, 18K)
  (state.gold || []).forEach(item => {
    const weight = toNumber(item.weightGrams || item.weight);
    if (weight > 0) {
      const carat = item.carat || "22K";
      const curRate = getCaratGoldRate(carat);
      const prevRate = getCaratGoldPrevClose(carat);
      const c = classes.gold;
      c.held = true;
      c.value += weight * curRate;
      if (prevRate > 0) c.change += weight * (curRate - prevRate);
    }
  });
  if (classes.gold.held) {
    const gp = state.goldPrice || {};
    classes.gold.hasChange = !!(gp.price24k > 0 && (gp.prevClose24k > 0 || gp.lastFetched));
    classes.gold.fetchedAt = gp.lastFetched ? new Date(gp.lastFetched).getTime() || 0 : 0;
  }

  let total1DayChangeINR = 0;
  let totalPortfolioValueINR = 0;
  let hasData = false;
  Object.values(classes).forEach(c => {
    totalPortfolioValueINR += c.value;
    if (c.held && c.hasChange) {
      total1DayChangeINR += c.change;
      hasData = true;
    }
  });

  const prevValINR = totalPortfolioValueINR - total1DayChangeINR;
  const changePct = hasData && prevValINR > 0 ? (total1DayChangeINR / prevValINR) * 100 : 0;

  return {
    total1DayChangeINR,
    totalPortfolioValueINR,
    changePct,
    hasData,
    classes
  };
}

/* ══════════════════════════════════════════════════════════════════════
   ADVISOR BRIDGE — turns the app's data into the advisor engine's input
   ══════════════════════════════════════════════════════════════════════ */

function advisorYahooTicker(sym) {
  const t = getExchangeTicker(sym);
  return /\.[A-Z]{1,3}$/.test(t) ? t : `${t}.NS`;
}

/** "Sample savings account · Name" for a card, from the first words of the entry's own note. Stays on this device: the AI gets the plain name. */
function advisorCardName(cls, item) {
  const label = { fd: "Fixed deposit", epf: "EPF", ppf: "PPF", bonds: "Bond", silver: "Silver", crypto: "Crypto", bank: "Bank savings", others: "Other asset" }[cls] || cls;
  const first = String(item.note || "").split(/[(:,;]/)[0].trim(), who = { Me: "Prafful", Wife: "Archana" }[normalizeOwner(item.owner)] || "Both";
  return `${["fd", "bank", "bonds", "others"].includes(cls) && first.length > 3 && first.length <= 40 ? first : label} · ${who}`;
}

/** Tax-saver (ELSS) units bought in the last 3 years cannot be sold. Oldest units leave first, so what is still held is the newest. */
function elssLock(name, txns, netUnits, nav, today, dateOf) {
  if (!/elss|tax saver/i.test(name)) return null;
  const opens = (d) => { const x = new Date(d + "T00:00:00Z"); x.setUTCFullYear(x.getUTCFullYear() + 3); return x.toISOString().slice(0, 10); };
  const lots = txns.filter((t) => !isRedemption(t) && dateOf(t) && opens(dateOf(t)) > today).map((t) => ({ units: toNumber(t.units), opens: opens(dateOf(t)) })).sort((a, b) => (a.opens < b.opens ? -1 : 1));
  const units = Math.min(netUnits, lots.reduce((t, l) => t + l.units, 0));
  return units > 0 ? { units, value: units * nav, next: lots[0].opens, last: lots[lots.length - 1].opens } : null;
}

function buildAdvisorInput() {
  const now = istTodayISO();
  const holdings = [];
  const usdInr = getUsdInrRate();
  const dateOf = (t) => String(t.purchaseDate || t.date || "").slice(0, 10);

  // Mutual funds (grouped per scheme across owners; dated cash flows enable XIRR)
  const mf = {};
  (state.mutualFunds || []).forEach((t) => {
    const k = t.fundName || "Unknown";
    (mf[k] = mf[k] || []).push(t);
  });
  Object.entries(mf).forEach(([name, txns]) => {
    const basis = calcMfCostBasis(txns);
    if (!(basis.netUnits > 0)) return;
    const nav = toNumber([...txns].reverse().find((t) => t.latestNav)?.latestNav || txns[txns.length - 1].nav);
    if (!(nav > 0)) return;
    const code = String(parseInt(txns.find((t) => t.schemeCode || t.amfiCode)?.schemeCode || txns.find((t) => t.amfiCode)?.amfiCode, 10) || "");
    const owners = [...new Set(txns.map((t) => normalizeOwner(t.owner)))];
    holdings.push({
      key: `mf:${name}`, cls: "mf", name, owner: owners.length > 1 ? "Both" : owners[0],
      value: basis.netUnits * nav, invested: basis.invested,
      histKey: code ? `mf:${code}` : null,
      latest: { date: navDateToISO(txns.find((t) => t.navDate)?.navDate || ""), price: nav },
      locked: elssLock(name, txns, basis.netUnits, nav, now, dateOf),
      flows: txns.filter((t) => dateOf(t) && toNumber(t.invested) > 0)
        .map((t) => ({ date: dateOf(t), amount: isRedemption(t) ? toNumber(t.invested) : -toNumber(t.invested) })),
    });
  });

  // Direct stocks, ETFs (India and US)
  const addStocks = (list, isUS) => {
    const byPrice = {};
    collectNetStockHoldings(list, isUS).forEach((h) => { if (!byPrice[h.sym]) byPrice[h.sym] = h; });
    const groups = {};
    (list || []).forEach((s) => {
      const sym = String(s.symbol || s.company || "").toUpperCase().replace(/\s*-EQ$/i, "").trim();
      if (sym) (groups[sym] = groups[sym] || []).push(s);
    });
    Object.entries(groups).forEach(([sym, txns]) => {
      const basis = calcStockCostBasis(txns);
      const priced = byPrice[sym];
      if (!(basis.netQty > 0) || !priced || !(priced.price > 0)) return;
      const fx = isUS ? usdInr : 1;
      const owners = [...new Set(txns.map((t) => normalizeOwner(t.owner)))];
      holdings.push({
        key: `${isUS ? "us" : "in"}:${sym}`, cls: isUS ? "us" : "stock", name: txns[0].company || sym, symbol: sym,
        owner: owners.length > 1 ? "Both" : owners[0],
        value: basis.netQty * priced.price * fx, invested: basis.invested * fx,
        histKey: isUS ? sym : (window.LifeLedgerAdvisor?.historyKey || ((_, t) => t))(sym, advisorYahooTicker(sym)),
        latest: { date: now, price: priced.price },
      });
    });
  };
  addStocks(state.stocks, false);
  addStocks(state.usstocks, true);

  // Gold
  const goldValue = calcGoldTotalValue();
  if (goldValue > 0) {
    const goldCost = (state.gold || []).reduce((t, g) => t + toNumber(g.invested), 0);
    holdings.push({ key: "gold:all", cls: "gold", name: "Gold (physical / SGB)", owner: "Both", value: goldValue, invested: goldCost || goldValue });
  }

  // Everything else (FD, EPF, PPF, bonds, silver, crypto, bank savings, other)
  const simple = { fd: "fd", epf: "epf", ppf: "ppf", bonds: "bonds", silver: "silver", crypto: "crypto", banksaving: "bank", others: "others", vehicles: "others" };
  Object.entries(simple).forEach(([stateKey, cls]) => {
    (state[stateKey] || []).forEach((item) => {
      const value = toNumber(item.value);
      if (value > 0) holdings.push({ key: `${stateKey}:${item.id}`, cls, name: item.name || cls.toUpperCase(), display: item.name ? null : advisorCardName(cls, item), isGold: cls === "bonds" && /gold|sgb/i.test(`${item.name || ""} ${item.note || ""}`), owner: normalizeOwner(item.owner), value, invested: value });
    });
  });

  // Market classes are valued the way Finance shows them: a class locked at its official close keeps that value
  // (not a pre-market quote or a newer exchange rate), so the Advisor's total and shares match the net worth.
  try {
    const snap = getNetWorthSummary().snapshot;
    [["mf", "mutualFunds"], ["stock", "stocks"], ["us", "usStocks"], ["gold", "gold"]].forEach(([cls, key]) => {
      const rows = holdings.filter((h) => h.cls === cls), live = rows.reduce((t, h) => t + h.value, 0), target = toNumber(snap && snap[key]);
      // Only a small drift is a pricing difference; anything larger means the holdings themselves differ, so leave it.
      if (!(live > 0 && target > 0) || Math.abs(target / live - 1) > 0.05) return;
      rows.forEach((h) => { h.value *= target / live; });
    });
  } catch (e) { console.warn("[advisor] net worth snapshot unavailable:", e); }

  // Cash flow: average of the last 6 complete months
  const [cy, cm] = now.split("-").map(Number);
  const months = [];
  for (let i = 1; i <= 6; i++) {
    const d = new Date(Date.UTC(cy, cm - 1 - i, 1));
    months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  const inMonths = (arr) => (arr || []).filter((x) => months.includes(toMonthKey(x.date)));
  const income = sum(inMonths(state.income), "amount") / 6;
  const expenseRows = inMonths(state.expenses);
  const expenses = sum(expenseRows, "amount") / 6;
  const byCat = {};
  expenseRows.forEach((e) => { byCat[catOf(e)] = (byCat[catOf(e)] || 0) + toNumber(e.amount) / 6; });
  const cash = {
    monthlyIncome: Math.round(income), monthlyExpenses: Math.round(expenses),
    savingsRate: income > 0 ? ((income - expenses) / income) * 100 : null,
    topCategories: Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v)]),
  };

  const thisMonth = now.slice(0, 7);
  const mfThisMonth = (state.mutualFunds || []).filter((t) => !isRedemption(t) && toMonthKey(t.purchaseDate || t.date) === thisMonth)
    .reduce((t, x) => t + toNumber(x.invested), 0);

  const profile = { ...(state.advisor?.profile || {}) };
  if (!profile.sipTarget) profile.sipTarget = toNumber(state.mfMonthlyTarget?.me) + toNumber(state.mfMonthlyTarget?.wife);

  // Tax figures come from the Tax page's model (tax-core), so the Advisor and the Tax page never disagree.
  let tax = null;
  try {
    const tm = window.LifeLedgerTaxUI?.model?.();
    if (tm) {
      const fy = tm.fy, endOfYear = `${+fy.slice(0, 4) + 1}-03-31`;
      tax = {
        taxIfSold: Object.fromEntries((tm.taxIfSold || []).map((r) => [r.key, r])),
        harvest: now >= `${+fy.slice(0, 4) + 1}-01-15` && now <= endOfYear
          ? tm.people.filter((p) => p.harvest && p.harvest.planned > 5000).map((p) => ({ who: p.name, amount: p.harvest.planned, by: endOfYear })) : [],
        brief: window.LifeLedgerTaxUI.briefing(true),
      };
    }
  } catch (e) { console.warn("[advisor] tax model unavailable:", e); }

  return {
    now, holdings, cash, profile, mfThisMonth, tax,
    profileSet: Boolean(state.advisor?.profile?.target),
    liabilities: (state.liabilities || []).map((l) => ({ name: l.name, owner: l.owner, value: toNumber(l.value), emi: toNumber(l.emi), rate: toNumber(l.rate) })),
    goals: liveGoals().map((g) => ({ name: g.name, target: toNumber(g.target), saved: toNumber(g.saved), dueDate: g.dueDate })),
    series: {}, benchmarks: {},
  };
}

// Extra facts for the AI agent: trends, history, SIP discipline (computed here so the model never does arithmetic).
function buildAdvisorExtras() {
  const now = istTodayISO();
  const [cy, cm] = now.split("-").map(Number);
  const keyOf = (offset) => { const d = new Date(Date.UTC(cy, cm - 1 - offset, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };
  const monthly = [];
  for (let i = 12; i >= 0; i--) {
    const k = keyOf(i);
    const inc = (state.income || []).filter((x) => toMonthKey(x.date) === k);
    const exp = (state.expenses || []).filter((x) => toMonthKey(x.date) === k);
    const income = sum(inc, "amount");
    const expenses = sum(exp, "amount");
    const byOwner = {};
    exp.forEach((e) => { const o = normalizeOwner(e.paidBy); byOwner[o] = (byOwner[o] || 0) + toNumber(e.amount); });
    monthly.push({ month: k, income: Math.round(income), expenses: Math.round(expenses), saved: Math.round(income - expenses), expensesByOwner: byOwner, partial: i === 0 });
  }
  const mtdKey = keyOf(0);
  const catThis = {};
  (state.expenses || []).filter((x) => toMonthKey(x.date) === mtdKey).forEach((e) => { catThis[catOf(e)] = (catThis[catOf(e)] || 0) + toNumber(e.amount); });

  const nwHistory = (state.netWorthHistory || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30)
    .map((h) => ({ date: h.date, netWorth: Math.round(h.netWorth), assets: Math.round(h.totalAssets), liabilities: Math.round(h.totalLiabilities) }));

  const sipByOwner = {};
  (state.mutualFunds || []).filter((t) => !isRedemption(t) && toMonthKey(t.purchaseDate || t.date) === mtdKey)
    .forEach((t) => { const o = normalizeOwner(t.owner); sipByOwner[o] = (sipByOwner[o] || 0) + toNumber(t.invested); });

  return {
    now, monthly,
    thisMonthCategories: Object.entries(catThis).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, Math.round(v)]),
    nwHistory,
    sipThisMonth: sipByOwner,
    sipTargets: { Me: toNumber(state.mfMonthlyTarget?.me), Wife: toNumber(state.mfMonthlyTarget?.wife) },
  };
}

// ── Dashboard hero: net worth, today's change, trend chart ──────────────────────────────────────
let heroRange = (() => { try { return localStorage.getItem("lifeLedgerHeroRange") || "1M"; } catch { return "1M"; } })();
let heroBound = false;
let heroPoints = [];

function renderHeroCard(nw, day) {
  const card = document.getElementById("heroCard");
  const HS = typeof window !== "undefined" ? window.LifeLedgerHeroSeries : null;
  if (!card || !HS) return;
  const valueEl = document.getElementById("heroValue");
  const deltaEl = document.getElementById("heroDelta");
  const foot = document.getElementById("heroFoot");
  valueEl.textContent = formatINR(nw.netWorth);

  deltaEl.innerHTML = "";
  if (day.has) {
    const up = day.change >= 0;
    const pill = document.createElement("span");
    pill.className = "hero-pill " + (up ? "up" : "down");
    pill.textContent = `${up ? "▲" : "▼"} ${formatINR(Math.abs(day.change))} · ${Math.abs(day.pct).toFixed(2)}%`;
    const note = document.createElement("span");
    note.className = "hero-note";
    note.textContent = day.prevDate ? `vs ${formatDate(day.prevDate)}` : "market move today";
    deltaEl.append(pill, note);
    const splitText = dayChangeSplitText(nw.delta);
    if (splitText) {
      const split = document.createElement("div");
      split.className = "hero-split";
      split.textContent = splitText.charAt(0).toUpperCase() + splitText.slice(1);
      deltaEl.append(split);
    }
  } else {
    const note = document.createElement("span");
    note.className = "hero-note";
    note.textContent = "Refresh prices to see today's change";
    deltaEl.append(note);
  }

  // How fresh are the prices behind this number? (the oldest price time among the market asset classes)
  const asOfEl = document.getElementById("heroAsOf");
  if (asOfEl) {
    const times = Object.values((nw.snapshot && nw.snapshot.asOf) || {}).map((v) => Date.parse(v)).filter((t) => Number.isFinite(t) && t > 0);
    if (times.length) {
      const oldest = Math.min(...times);
      const fmt = new Date(oldest).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
      asOfEl.textContent = `Prices as of ${fmt.replace(/\b(am|pm)\b/i, (m) => m.toLowerCase())}`;
    } else asOfEl.textContent = "";
  }

  document.querySelectorAll("#heroRanges button").forEach((b) => {
    const on = b.dataset.range === heroRange;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });

  const today = istTodayISO();
  heroPoints = HS.buildSeries(state.netWorthHistory || [], nw.netWorth, today, heroRange);
  drawHeroChart(heroPoints);

  const sum = HS.summarize(heroPoints);
  const stat = (label, value, cls) => `<div class="hero-stat"><span class="hero-stat-label">${label}</span><span class="hero-stat-value ${cls || ""}">${value}</span></div>`;
  const rangeLabel = heroRange === "All" ? "All time" : `Last ${heroRange}`;
  foot.innerHTML =
    stat(rangeLabel, sum ? `${sum.change >= 0 ? "+" : "−"}${formatINR(Math.abs(sum.change))}${sum.pct == null ? "" : ` (${sum.pct >= 0 ? "+" : "−"}${Math.abs(sum.pct).toFixed(1)}%)`}` : "—", sum ? (sum.change >= 0 ? "up" : "down") : "") +
    stat("Assets", formatINR(nw.totalAssets)) +
    stat("Liabilities", formatINR(nw.liabilities));

  if (!heroBound) {
    heroBound = true;
    document.getElementById("heroRanges").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-range]");
      if (!b) return;
      heroRange = b.dataset.range;
      try { localStorage.setItem("lifeLedgerHeroRange", heroRange); } catch { /* ignore */ }
      renderHeroCard(getNetWorthSummary(), heroDayInfo(getNetWorthSummary()));
    });
    const wrap = document.getElementById("heroChartWrap");
    wrap.addEventListener("pointermove", (e) => showHeroTip(e, wrap));
    wrap.addEventListener("pointerleave", hideHeroTip);
    wrap.addEventListener("pointerdown", (e) => showHeroTip(e, wrap));
  }
}

/**
 * "Market −₹27,677 · new money +₹9,912 · your edits +₹5,000": what a day's change is made of, so buying more
 * never looks like a market gain. Empty when the whole change is market movement.
 */
function dayChangeSplitText(delta) {
  const s = delta && delta.split;
  if (!s) return "";
  const money = (v) => (Math.abs(v) < 1 ? formatINR(0) : `${v >= 0 ? "+" : "−"}${formatINR(Math.abs(v))}`);
  const bits = [];
  if (Math.abs(s.newMoney) >= 1) bits.push(`${s.newMoney >= 0 ? "new money" : "money taken out"} ${s.exact ? "" : "about "}${money(s.newMoney)}`);
  if (Math.abs(s.edits) >= 1) bits.push(`your edits ${money(s.edits)}`);
  if (!bits.length) return "";
  return [`market ${money(s.market)}`, ...bits].join(" · ");
}

function heroDayInfo(nw) {
  const has = Boolean(nw.delta);
  const change = has ? nw.delta.change : nw.marketMove;
  const pct = has ? nw.delta.pct : nw.marketMovePct;
  const hasData = has || Boolean(nw.snapshot && (nw.marketMove || nw.marketMovePct));
  return { has: hasData, change: change || 0, pct: pct || 0, prevDate: has ? nw.prevDate : null };
}

function heroGeometry(points) {
  const W = 640, H = 200, padT = 14, padB = 22;
  const vals = points.map((p) => p.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  min -= span * 0.08; max += span * 0.08;
  const x = (i) => (points.length === 1 ? W / 2 : (i / (points.length - 1)) * W);
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
  return { W, H, padT, padB, min, max, x, y };
}

function drawHeroChart(points) {
  const svg = document.getElementById("heroChart");
  if (!svg) return;
  hideHeroTip();
  if (points.length < 2) {
    svg.innerHTML = `<text x="320" y="104" text-anchor="middle" style="fill:var(--muted);font-size:14px">Net worth history builds up day by day</text>`;
    return;
  }
  const g = heroGeometry(points);
  const line = points.map((p, i) => `${i ? "L" : "M"}${g.x(i).toFixed(1)} ${g.y(p.value).toFixed(1)}`).join(" ");
  const area = `${line} L${g.x(points.length - 1).toFixed(1)} ${g.H} L0 ${g.H} Z`;
  const grid = [0.25, 0.5, 0.75].map((f) => { const yy = (g.padT + f * (g.H - g.padT - g.padB)).toFixed(1); return `<line x1="0" x2="${g.W}" y1="${yy}" y2="${yy}" style="stroke:var(--line)" stroke-width="1" vector-effect="non-scaling-stroke"></line>`; }).join("");
  svg.innerHTML = `
    <defs><linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--brand);stop-opacity:0.26"></stop>
      <stop offset="1" style="stop-color:var(--brand);stop-opacity:0"></stop>
    </linearGradient></defs>
    ${grid}
    <path d="${area}" fill="url(#heroFill)"></path>
    <path d="${line}" fill="none" style="stroke:var(--brand)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>`;
}

function showHeroTip(e, wrap) {
  if (heroPoints.length < 2) return;
  const r = wrap.getBoundingClientRect();
  const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const i = Math.round(frac * (heroPoints.length - 1));
  const p = heroPoints[i];
  const g = heroGeometry(heroPoints);
  const leftPct = (g.x(i) / g.W) * 100;
  const topPct = (g.y(p.value) / g.H) * 100;
  const cross = document.getElementById("heroCross");
  const dot = document.getElementById("heroDot");
  const tip = document.getElementById("heroTip");
  cross.style.left = leftPct + "%";
  dot.style.left = leftPct + "%";
  dot.style.top = topPct + "%";
  tip.textContent = `${formatDate(p.date)} · ${formatINR(p.value)}`;
  // what moved that day, from the records; today is compared using the live figures
  const record = p.date === todayISO() ? getNetWorthSummary().snapshot : (state.netWorthHistory || []).find((h) => h.date === p.date);
  const why = window.LifeLedgerHeroSeries.movers(state.netWorthHistory, p.date, record);
  if (why) {
    const line = document.createElement("span");
    line.className = "hero-why";
    line.textContent = `Since ${formatDate(why.since)}: ` + why.moves.map((m) => `${m.label} ${m.change >= 0 ? "+" : "−"}${formatINR(Math.abs(m.change))}`).join(", ");
    tip.appendChild(line);
  }
  tip.style.left = Math.min(82, Math.max(18, leftPct)) + "%";
  cross.hidden = dot.hidden = tip.hidden = false;
}

function hideHeroTip() {
  ["heroCross", "heroDot", "heroTip"].forEach((id) => { const el = document.getElementById(id); if (el) el.hidden = true; });
}

function renderMetrics() {
  const metrics = calculateMetrics();
  const nw = getNetWorthSummary();
  const metricGrid = document.getElementById("metricGrid");
  metricGrid.innerHTML = "";

  // Headline change = net worth now − net worth at the previous day's record (same number the
  // Finance tab shows). Before there is a previous record, fall back to the market move.
  const hasDelta = Boolean(nw.delta);
  const dayChange = hasDelta ? nw.delta.change : nw.marketMove;
  const dayPct = hasDelta ? nw.delta.pct : nw.marketMovePct;
  const dayColor = dayChange >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
  const dayArrow = dayChange >= 0 ? '▲' : '▼';
  const hasDayData = hasDelta || Boolean(nw.snapshot && (nw.marketMove || nw.marketMovePct));
  const splitHint = dayChangeSplitText(nw.delta);
  const marketHint = splitHint ? ` · ${splitHint}` : (nw.marketMove ? ` · market move ${nw.marketMove >= 0 ? '+' : '−'}${formatINR(Math.abs(nw.marketMove))}` : '');

  renderHeroCard(nw, { has: hasDayData, change: dayChange || 0, pct: dayPct || 0, prevDate: hasDelta ? nw.prevDate : null });

  // Net worth and its day change live in the hero card; the grid keeps the monthly numbers.
  [
    {
      label: "Net worth",
      value: formatINR(nw.netWorth),
      hint: `Investment holdings − liabilities`,
    },
    {
      label: "📉 1-Day Net Worth",
      value: hasDayData
        ? `<span style="color:${dayColor}">${dayArrow} ${formatINR(Math.abs(dayChange))}</span>`
        : '—',
      hint: hasDayData
        ? `<span style="color:${dayColor}">${dayChange >= 0 ? '+' : ''}${dayPct.toFixed(2)}% ${hasDelta ? `vs ${formatDate(nw.prevDate)}` : 'market move today'}${hasDelta ? marketHint : ''}</span>`
        : 'Refresh prices to calculate',
      isHTML: true,
      customBorder: `3px solid ${dayColor}`
    },
    {
      label: metrics.isFallbackIncome ? `Latest salary (${metrics.fallbackMonthLabel})` : "This month income",
      value: formatINR(metrics.monthIncome),
      hint: `${metrics.incomePeople} income owner${metrics.incomePeople === 1 ? "" : "s"} tracked`,
    },
    {
      label: "This month expenses",
      value: formatINR(metrics.monthExpenses),
      hint: `${metrics.topExpenseCategory || "No"} is the biggest category`,
    },
    {
      label: "Savings rate",
      explain: "savings",
      value: `${metrics.savingsRate}%`,
      hint: metrics.isFallbackIncome
        ? `${formatINR(metrics.monthIncome - metrics.monthExpenses)} of the ${metrics.fallbackMonthLabel} salary left after this month's spending`
        : `${formatINR(metrics.monthIncome - metrics.monthExpenses)} left this month`,
    },
  ].slice(2).forEach((metric) => {
    const card = document.createElement("article");
    card.className = "metric-card";
    if (metric.customBorder) {
      card.style.borderLeft = metric.customBorder;
    }
    card.innerHTML = `
      <div class="label">${escapeHTML(metric.label)}${metric.explain ? ` <button type="button" class="explain-btn" data-explain="${metric.explain}" aria-label="How ${escapeHTML(metric.label.toLowerCase())} is calculated">How?</button>` : ""}</div>
      <div class="value">${metric.isHTML ? metric.value : escapeHTML(metric.value)}</div>
      <div class="hint">${metric.isHTML ? metric.hint : escapeHTML(metric.hint)}</div>
    `;
    metricGrid.append(card);
  });

  const signal = document.getElementById("savingsSignal");
  signal.className = "status-dot";
  if (metrics.savingsRate >= 30) {
    signal.classList.add("good");
    signal.textContent = "Healthy";
  } else if (metrics.savingsRate >= 10) {
    signal.classList.add("warn");
    signal.textContent = "Watch";
  } else {
    signal.classList.add("danger");
    signal.textContent = "Tight";
  }
}

function renderCashflowChart() {
  const svg = document.getElementById("cashflowChart");
  const months = monthlyCashflow();
  const panelColor = cssVar("--panel");
  const lineColor = cssVar("--line");
  const mutedColor = cssVar("--muted");
  const inkColor = cssVar("--ink");
  const incomeColor = cssVar("--chart-income") || cssVar("--brand");
  const expenseColor = cssVar("--chart-expense") || cssVar("--accent");
  const width = 760;
  const height = 280;
  const padding = { top: 18, right: 18, bottom: 36, left: 64 };
  const maxValue = Math.max(1, ...months.flatMap((month) => [month.income, month.expenses]));
  const xStep = (width - padding.left - padding.right) / Math.max(1, months.length - 1);
  const y = (value) => height - padding.bottom - (value / maxValue) * (height - padding.top - padding.bottom);
  const x = (index) => padding.left + index * xStep;
  const incomePoints = months.map((month, index) => `${x(index)},${y(month.income)}`).join(" ");
  const expensePoints = months.map((month, index) => `${x(index)},${y(month.expenses)}`).join(" ");

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = `
    <rect width="${width}" height="${height}" rx="8" fill="${panelColor}"></rect>
    ${[0, 0.25, 0.5, 0.75, 1]
      .map((tick) => {
        const yy = padding.top + tick * (height - padding.top - padding.bottom);
        const value = maxValue * (1 - tick);
        return `<line x1="${padding.left}" y1="${yy}" x2="${width - padding.right}" y2="${yy}" stroke="${lineColor}" />
          <text x="10" y="${yy + 4}" fill="${mutedColor}" font-size="12">${compactINR(value)}</text>`;
      })
      .join("")}
    <polyline points="${expensePoints}" fill="none" stroke="${expenseColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></polyline>
    <polyline points="${incomePoints}" fill="none" stroke="${incomeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></polyline>
    ${months
      .map(
        (month, index) => `
          <circle cx="${x(index)}" cy="${y(month.income)}" r="4" fill="${incomeColor}"></circle>
          <circle cx="${x(index)}" cy="${y(month.expenses)}" r="4" fill="${expenseColor}"></circle>
          <text x="${x(index)}" y="${height - 12}" text-anchor="middle" fill="${mutedColor}" font-size="12">${month.label}</text>
        `
      )
      .join("")}
    <g transform="translate(${width - 208}, 18)">
      <circle cx="0" cy="0" r="5" fill="${incomeColor}"></circle>
      <text x="10" y="4" fill="${inkColor}" font-size="13" font-weight="700">Income</text>
      <circle cx="90" cy="0" r="5" fill="${expenseColor}"></circle>
      <text x="100" y="4" fill="${inkColor}" font-size="13" font-weight="700">Expenses</text>
    </g>
  `;
}

function renderExpenseMix() {
  const currentExpenses = state.expenses.filter((expense) => isTargetDashboardMonth(expense.date));
  const byCategory = groupSum(currentExpenses, (expense) => catOf(expense), "amount");
  const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  const donut = document.getElementById("expenseDonut");
  const legend = document.getElementById("expenseLegend");

  if (total === 0) {
    donut.style.background = `conic-gradient(${cssVar("--line")} 0deg 360deg)`;
    legend.innerHTML = `<div class="empty-state">Upload expenses or add rows to see your category mix.</div>`;
    return;
  }

  let start = 0;
  const segments = entries.map(([category, value], index) => {
    const degrees = (value / total) * 360;
    const color = COLORS[index % COLORS.length];
    const segment = `${color} ${start}deg ${start + degrees}deg`;
    start += degrees;
    return segment;
  });
  donut.style.background = `conic-gradient(${segments.join(", ")})`;
  legend.innerHTML = "";
  entries.slice(0, 6).forEach(([category, value], index) => {
    const row = document.createElement("div");
    row.className = "legend-row";
    row.innerHTML = `
      <span class="legend-name"><span style="background:${COLORS[index % COLORS.length]}"></span>${escapeHTML(category)}</span>
      <span class="amount">${formatINR(value)}</span>
    `;
    legend.append(row);
  });
}

function renderNetWorth() {
  const container = document.getElementById("networthStack");
  const holdings = investmentHoldingsTotal();
  const liabilities = sum(state.liabilities, "value");
  const netWorth = holdings - liabilities;
  const maxValue = Math.max(holdings, liabilities, Math.abs(netWorth), 1);
  container.innerHTML = "";
  [
    ["Investments", holdings, "bar-fill blue"],
    ["Liabilities", liabilities, "bar-fill red"],
    ["Net worth", netWorth, "bar-fill purple"],
  ].forEach(([label, value, klass]) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <div class="bar-row-top"><span>${escapeHTML(label)}</span><span>${formatINR(value)}</span></div>
      <div class="bar-track"><div class="${klass}" style="width:${Math.max(4, (Math.abs(value) / maxValue) * 100)}%"></div></div>
    `;
    container.append(row);
  });
}

function renderDashboardAnalysis() {
  // 1. Goal progression
  const goalContainer = document.getElementById("dashboardGoalAnalysis");
  if (goalContainer) {
    goalContainer.innerHTML = "";
    if (state.goals.length === 0) {
      goalContainer.innerHTML = `<div class="empty-state">No goals set yet.</div>`;
    } else {
      // Calculate overall progress stats
      let totalTarget = 0;
      let totalSaved = 0;
      liveGoals().forEach(g => {
        if (goalsPlanCore().kindOf(g) === "save") {
          totalTarget += (g.target || 0);
          totalSaved += (g.saved || 0);
        }
      });
      const overallPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

      // Stats banner inside the progression card
      const statsBanner = document.createElement("div");
      statsBanner.style.display = "flex";
      statsBanner.style.justifyContent = "space-between";
      statsBanner.style.background = "var(--input-bg)";
      statsBanner.style.padding = "8px 12px";
      statsBanner.style.borderRadius = "var(--radius)";
      statsBanner.style.marginBottom = "12px";
      statsBanner.style.fontSize = "12px";
      statsBanner.style.fontWeight = "700";
      statsBanner.style.border = "1px solid var(--line)";
      statsBanner.innerHTML = `
        <span style="color:var(--muted)">Saved: <strong style="color:var(--ink)">${formatINR(totalSaved)}</strong></span>
        <span style="color:var(--brand)">${overallPct}% complete</span>
      `;
      goalContainer.append(statsBanner);
      const gpDash = goalsPlan();
      if (gpDash && gpDash.savePerDay > 0) {
        const line = document.createElement("div");
        line.className = "goals-plan-dash";
        line.innerHTML = `Goals ask <b>${inrPerDay(gpDash.savePerDay)}</b> a day${gpDash.earn ? ` · take home about <b>${inrPerDay(gpDash.earn.needPerDay)}</b> a day (now ${inrPerDay(gpDash.earn.havePerDay)})` : ""}`;
        goalContainer.append(line);
      }

      // List top 3 upcoming, active goals
      const activeGoals = liveGoals()
        .filter(g => goalsPlanCore().isMoney(g))
        .filter(g => (g.saved || 0) < (g.target || 1) || (g.target || 0) === 0)
        .sort((a, b) => new Date(a.dueDate || "2999-12-31") - new Date(b.dueDate || "2999-12-31"))
        .slice(0, 3);

      if (activeGoals.length === 0) {
        goalContainer.innerHTML += `<div class="empty-state">🎉 All goals completed!</div>`;
      } else {
        activeGoals.forEach((goal) => {
          const progress = clamp(((goal.saved || 0) / Math.max(1, goal.target || 1)) * 100, 0, 100);
          const timeInfo = calculateTimeRemaining(goal.dueDate);
          const catConfig = getGoalCategoryConfig(goal.category);
          
          const row = document.createElement("div");
          row.style.marginBottom = "12px";
          row.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; margin-bottom:4px; font-weight:700;">
              <span style="color:var(--ink);">${catConfig.emoji} ${escapeHTML(goal.name)}</span>
              <span style="color:var(--muted); font-size:11px;">${Math.round(progress)}%</span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; margin-bottom:6px; color:var(--muted);">
              <span>${formatINR(goal.saved)} / ${formatINR(goal.target)}</span>
              <span class="${timeInfo.class}" style="font-weight:600; padding:2px 6px; border-radius:4px; background:var(--bg); border:1px solid var(--line);">${timeInfo.text}</span>
            </div>
            <div class="goal-progress-bar-track" style="margin-bottom:0; height:6px;">
              <div class="goal-progress-bar-fill" style="width:${progress}%;"></div>
            </div>
          `;
          goalContainer.append(row);
        });
      }
    }
  }

  // 2. Habit streaks
  const habitContainer = document.getElementById("dashboardHabitAnalysis");
  if (habitContainer) {
    habitContainer.innerHTML = "";
    if (state.habits.length === 0) {
      habitContainer.innerHTML = `<div class="empty-state">No habits tracked yet.</div>`;
    } else {
      state.habits.slice(0, 3).forEach((habit) => {
        recalculateHabitStreaks(habit);   // show the streak the dates give, not a stored number that may be a day old
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.justifyContent = "space-between";
        row.style.alignItems = "center";
        row.style.marginBottom = "8px";
        row.innerHTML = `
          <div style="font-size:12px;">
            <strong>${escapeHTML(habit.name)}</strong>
            <div class="stack-meta">${escapeHTML(habit.frequency)} · ${escapeHTML(habit.owner)}</div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:12px; font-weight:700; color:#f59e0b;">🔥 ${habit.streak || 0}</span>
            <button class="log-habit-btn" type="button" style="padding:2px 8px; font-size:11px;" data-id="${habit.id}" ${(habit.history || []).includes(todayISO()) ? "disabled" : ""}>${(habit.history || []).includes(todayISO()) ? "✓ Today" : "+1"}</button>
          </div>
        `;
        row.querySelector(".log-habit-btn").addEventListener("click", async () => {
          // Log today the same way the Habits page does (a dated entry); the streak is worked out from those dates, so a
          // bare +1 on the number was thrown away at the next redraw and a second tap could not double-count a day.
          if (!habit.history) habit.history = [];
          const todayStr = todayISO();
          if (habit.history.includes(todayStr)) return;
          habit.history.push(todayStr);
          recalculateHabitStreaks(habit);
          renderHabitsOnly();
          renderDashboardOnly();
          toast(`Logged today. ${habit.name} streak is now ${habit.streak}. 🔥`);
          saveData(true, "habit");
        });
        habitContainer.append(row);
      });
    }
  }

  // 3. Exercise consistency & activity summary
  const workoutContainer = document.getElementById("dashboardWorkoutAnalysis");
  if (workoutContainer) {
    workoutContainer.innerHTML = "";
    const allActs = typeof getAllUnifiedActivities === "function" ? getAllUnifiedActivities() : (state.workouts || []);
    const thisMonthActs = allActs.filter((w) => isTargetDashboardMonth(w.date));
    const totalMinutes = thisMonthActs.reduce((sum, w) => sum + (toNumber(w.durationMin || w.minutes) || 0), 0);
    const totalCalories = thisMonthActs.reduce((sum, w) => sum + (toNumber(w.caloriesBurned) || 0), 0);
    const totalSessions = thisMonthActs.length;

    const summary = document.createElement("div");
    summary.style.marginBottom = "12px";
    summary.innerHTML = `
      <div style="font-size:13px; margin-bottom:4px;"><strong>This Month:</strong> ${totalMinutes} mins • 🔥 ${totalCalories.toLocaleString()} kcal (${totalSessions} sessions)</div>
    `;
    workoutContainer.append(summary);

    if (allActs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No exercise or activities logged yet.";
      workoutContainer.append(empty);
    } else {
      allActs.slice(0, 3).forEach((w) => {
        const row = document.createElement("div");
        row.className = "stack-row";
        row.style.padding = "6px 8px";
        row.style.fontSize = "12px";
        row.style.marginBottom = "4px";

        let details = [];
        if (w.steps) details.push(`🚶 ${w.steps.toLocaleString()}`);
        if (w.distanceKm) details.push(`📍 ${w.distanceKm}km`);
        if (w.durationMin || w.minutes) details.push(`⏱️ ${w.durationMin || w.minutes}m`);
        if (w.caloriesBurned) details.push(`🔥 ${w.caloriesBurned} kcal`);

        row.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span><strong>${escapeHTML(w.title || w.type)}</strong></span>
            <span style="font-weight:600; color:var(--primary); font-size:11px;">${details.join(" • ") || (w.minutes + " mins")}</span>
          </div>
          <div class="stack-meta" style="font-size:10px;">${formatDate(w.date)}</div>
        `;
        workoutContainer.append(row);
      });
    }
  }
}

function renderTodayFocus() {
  const container = document.getElementById("todayFocus");
  container.innerHTML = "";
  const TD = (typeof window !== "undefined" && window.LifeLedgerTaskDue) || (typeof require === "function" ? require("./task-due-core.js") : null);
  // today's tasks, and any open task whose date has passed (those used to be invisible here)
  const pendingTasks = TD ? TD.focusTasks(state.tasks, todayISO(), 3) : state.tasks.filter((task) => sameDay(task.date, todayISO()) && !task.done).slice(0, 3).map((task) => ({ task, state: "today", days: 0 }));
  const lowConfidence = [...state.studies].sort((a, b) => (a.confidence || 0) - (b.confidence || 0))[0];
  const workoutToday = state.workouts.some((workout) => sameDay(workout.date, todayISO()));
  const items = [
    ...pendingTasks.map((x) => ({ title: x.task.text, meta: [x.task.area || "Task", x.state === "overdue" ? `overdue ${-x.days} day${x.days === -1 ? "" : "s"}` : ""].filter(Boolean).join(" · ") })),
    lowConfidence
      ? { title: `Study ${lowConfidence.topic}`, meta: `${lowConfidence.confidence || 0}% confidence` }
      : null,
    { title: workoutToday ? "Workout logged today" : "Log one workout or walk", meta: "Health" },
  ].filter(Boolean);

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-state">Add tasks, study topics, and workouts to build today's focus list.</div>`;
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "focus-row";
    row.innerHTML = `
      <div>
        <div class="stack-title">${escapeHTML(item.title)}</div>
        <div class="stack-meta">${escapeHTML(item.meta)}</div>
      </div>
    `;
    container.append(row);
  });
}

function renderFinanceSummary() {
  const el = document.getElementById("financeSummary");
  if (!el) return;
  const nw = getNetWorthSummary();
  const m = calculateMetrics();
  const saved = m.monthIncome - m.monthExpenses;
  const cards = [
    { label: "Net worth", value: formatINR(nw.netWorth), hint: "Assets − liabilities" },
    { label: "Total assets", value: formatINR(nw.totalAssets), hint: "Investments, savings, gold and more" },
    { label: "Liabilities", value: formatINR(nw.liabilities), hint: nw.liabilities > 0 ? "Outstanding loans and dues" : "Debt free" },
    { label: m.isFallbackIncome ? `Left from ${m.fallbackMonthLabel} salary` : "Saved this month", value: formatINR(saved), hint: `${m.savingsRate}% of income`, tone: saved >= 0 ? "up" : "down" },
  ];
  el.innerHTML = "";
  cards.forEach((c) => {
    const card = document.createElement("article");
    card.className = "metric-card";
    card.innerHTML = `<div class="label"></div><div class="value ${c.tone || ""}"></div><div class="hint"></div>`;
    card.querySelector(".label").textContent = c.label;
    card.querySelector(".value").textContent = c.value;
    card.querySelector(".hint").textContent = c.hint;
    el.append(card);
  });
}

// ── Salary and Spending dashboards (Finance → Overview) ──────────────────────────────────────────────────────────────────
// The rules live in salary-insights-core.js, spending-insights-core.js and dashboard-settings.js, the drawing in
// dashboard-charts.js and dashboard-views.js; this only gathers the data, puts the markup in place and saves the household's choices.
const SIC = (typeof window !== "undefined" && window.LifeLedgerSalaryInsights) || (typeof require === "function" ? require("./salary-insights-core.js") : null);
const SPC = (typeof window !== "undefined" && window.LifeLedgerSpendingInsights) || (typeof require === "function" ? require("./spending-insights-core.js") : null);
const DSET = (typeof window !== "undefined" && window.LifeLedgerDashboardSettings) || (typeof require === "function" ? require("./dashboard-settings.js") : null);
const DCH = (typeof window !== "undefined" && window.LifeLedgerDashboardCharts) || (typeof require === "function" ? require("./dashboard-charts.js") : null);
const DVW = (typeof window !== "undefined" && window.LifeLedgerDashboardViews) || (typeof require === "function" ? require("./dashboard-views.js") : null);
const DASH_NAMES = { Me: "Prafful", Wife: "Archana" };
const INR0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const dashFmt = {
  inr: (n) => INR0.format(Math.round(Number.isFinite(n) ? n : 0)),
  pct: (n, digits = 0) => `${Number(n).toFixed(digits)}%`,
  month: (ym) => DCH.monthLabel(ym),
};
const dashUi = { salaryTab: "timeline", salaryPerson: "", salaryYm: "", showReal: false, range: "all", spendTab: "savings", spendYm: "" };
try { Object.assign(dashUi, JSON.parse(localStorage.getItem("ll-dash-ui") || "{}"), { salaryYm: "", spendYm: "" }); } catch (_) { /* private mode: the defaults are fine */ }
function rememberDashUi() { try { localStorage.setItem("ll-dash-ui", JSON.stringify({ salaryTab: dashUi.salaryTab, salaryPerson: dashUi.salaryPerson, showReal: dashUi.showReal, range: dashUi.range, spendTab: dashUi.spendTab })); } catch (_) { /* not stored */ } }

// Settings → Phone notifications (push.js) keeps its list of subscribed devices here
if (typeof window !== "undefined") window.LifeLedgerPushStore = {
  has: (id) => (state.pushDevices || []).some((d) => d.id === id),
  add: (rec) => { state.pushDevices = [...(state.pushDevices || []).filter((d) => d.id !== rec.id), rec]; saveData(true); },
  remove: (id) => { state.pushDevices = (state.pushDevices || []).filter((d) => d.id !== id); saveData(true); },
};
function dashboardSettings() { return DSET.clean(state.dashboardSettings); }
function saveDashboardSettings(next) {
  state.dashboardSettings = next;
  saveData(true);
  renderDashboards(true);
}

function renderDashboards(force = false) {
  const salaryEl = document.getElementById("salaryDash"), spendEl = document.getElementById("spendingDash");
  if (!salaryEl || !spendEl || activeFinanceTab !== "overview") return;
  // Do not redraw under a field someone is typing in (a price refresh or a sync can call render at any moment)
  const typing = document.activeElement;
  if (!force && typing && typing.matches && typing.matches("input") && (salaryEl.contains(typing) || spendEl.contains(typing))) return;
  const settings = dashboardSettings();
  const model = SIC.analyze(state.income, toNumber, isSalary, { marks: settings.salary.marks, inflationPct: settings.salary.inflationPct });
  // A phone shows the chart wider than the screen: keep where it was scrolled, and start at the latest month
  const scrolls = [salaryEl, spendEl].map((el) => [...el.querySelectorAll(".dc-chart")].map((c) => (c.dataset.placed ? c.scrollLeft : null)));
  salaryEl.innerHTML = DVW.salary(model, { tab: dashUi.salaryTab, person: dashUi.salaryPerson, ym: dashUi.salaryYm, showReal: dashUi.showReal, range: dashUi.range }, { fmt: dashFmt, names: DASH_NAMES });
  const incomeByMonth = {};
  if (model.household) model.household.rows.forEach((row) => { incomeByMonth[row.ym] = row.net; });
  const today = todayISO();
  const spending = SPC.analyze(state.expenses, { num: toNumber, catOf, incomeByMonth, today, budgets: settings.spending.budgets, fixed: settings.spending.fixed });
  spendEl.innerHTML = DVW.spending(spending, { tab: dashUi.spendTab, ym: dashUi.spendYm }, { fmt: dashFmt, names: DASH_NAMES, day: Number(today.slice(8, 10)) });
  [salaryEl, spendEl].forEach((el, i) => el.querySelectorAll(".dc-chart").forEach((c, n) => placeChart(c, scrolls[i][n])));
}

// A chart of months opens at the latest one. A chart drawn while its page is hidden has no width yet, so it is placed when it gets one.
function placeChart(chart, kept) {
  const place = () => {
    if (!chart.clientWidth) return false;
    chart.scrollLeft = kept ?? (chart.querySelector(".dc-hit[data-ym]") ? chart.scrollWidth : 0);
    chart.dataset.placed = "1";
    return true;
  };
  if (!place() && typeof ResizeObserver === "function") new ResizeObserver((_, watch) => { if (place()) watch.disconnect(); }).observe(chart);
}

function bindDashboards() {
  const salaryEl = document.getElementById("salaryDash"), spendEl = document.getElementById("spendingDash");
  const onClick = (event) => {
    const target = event.target.closest("[data-act], .dc-hit");
    if (!target) return;
    const inSalary = salaryEl.contains(target);
    if (target.classList.contains("dc-hit")) {
      if (inSalary) dashUi.salaryYm = target.dataset.ym; else dashUi.spendYm = target.dataset.ym;
      return renderDashboards(true);
    }
    const { act, id, ym, person, cat } = target.dataset;
    if (act === "salary-tab") { dashUi.salaryTab = id; dashUi.salaryYm = ""; }
    else if (act === "person") { dashUi.salaryPerson = id; dashUi.salaryYm = ""; }
    else if (act === "spend-tab") { dashUi.spendTab = id; dashUi.spendYm = ""; }
    else if (act === "real") dashUi.showReal = !dashUi.showReal;
    else if (act === "range") dashUi.range = id;
    else if (act === "pick") dashUi.salaryYm = ym;
    else if (act === "mark") { dashUi.salaryYm = ym; return saveDashboardSettings(DSET.setMark(state.dashboardSettings, person, ym, target.dataset.mark === "auto" ? null : target.dataset.mark)); }
    else if (act === "fixed") return saveDashboardSettings(DSET.setFixed(state.dashboardSettings, cat, target.dataset.fixed === "yes"));
    else if (act === "budget-use") return saveDashboardSettings(DSET.setBudget(state.dashboardSettings, cat, target.dataset.amount));
    else if (act === "budget-clear") return saveDashboardSettings(DSET.setBudget(state.dashboardSettings, cat, ""));
    else return;
    rememberDashUi();
    renderDashboards(true);
  };
  // A typed value is kept when the field is left or Enter is pressed (not on every keystroke, which would redraw under the cursor)
  const onChange = (event) => {
    const input = event.target.closest("input[data-act]");
    if (!input) return;
    if (input.dataset.act === "inflation") {
      if (DSET.parseInflation(input.value) === null) { toast("Enter a yearly price rise between 0 and 30."); return renderDashboards(true); }
      return saveDashboardSettings(DSET.setInflation(state.dashboardSettings, input.value));
    }
    if (input.dataset.act === "budget") {
      if (input.value.trim() !== "" && DSET.parseBudget(input.value) === null) { toast("Enter the monthly budget as a number of rupees."); return renderDashboards(true); }
      return saveDashboardSettings(DSET.setBudget(state.dashboardSettings, input.dataset.cat, input.value));
    }
  };
  // Hovering (or touching) a month shows its figures and a guide line
  const onMove = (event) => {
    const wrap = event.target.closest && event.target.closest(".dc-chart");
    if (!wrap) return;
    const hit = event.target.closest(".dc-hit");
    const old = wrap.querySelector(".dv-tip");
    wrap.querySelectorAll(".dc-cross").forEach((c) => c.setAttribute("visibility", "hidden"));
    if (!hit || !hit.dataset.tip) { if (old) old.remove(); return; }
    const svg = wrap.querySelector("svg"), cross = svg.querySelector(".dc-cross");
    if (cross) { const cx = Number(hit.getAttribute("x")) + Number(hit.getAttribute("width")) / 2; cross.setAttribute("x1", cx); cross.setAttribute("x2", cx); cross.setAttribute("visibility", "visible"); }
    const tip = old || Object.assign(document.createElement("div"), { className: "dv-tip" });
    tip.textContent = hit.dataset.tip;
    if (!old) wrap.append(tip);
    const box = wrap.getBoundingClientRect(), r = hit.getBoundingClientRect(), half = Math.min(140, tip.offsetWidth / 2);
    tip.style.left = Math.max(half, Math.min(box.width - half, r.left - box.left + r.width / 2)) - tip.offsetWidth / 2 + "px";
    tip.style.top = "4px";
  };
  const onLeave = (event) => { const wrap = event.target.closest && event.target.closest(".dc-chart"); if (wrap) { wrap.querySelector(".dv-tip")?.remove(); wrap.querySelectorAll(".dc-cross").forEach((c) => c.setAttribute("visibility", "hidden")); } };
  for (const el of [salaryEl, spendEl]) {
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("click", onClick);
    el.addEventListener("change", onChange);
    el.addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.matches("input[data-act]")) event.target.blur(); });
  }
}

// ── Portfolio mix (Dashboard) ─────────────────────────────────────────────────────────────────────────────────────────────
// portfolio-core.js works out the shares, portfolio-views.js draws them; the values come from the same helpers as net worth, so the
// total here is the total everywhere else.
const PFC = (typeof window !== "undefined" && window.LifeLedgerPortfolio) || (typeof require === "function" ? require("./portfolio-core.js") : null);
const PFV = (typeof window !== "undefined" && window.LifeLedgerPortfolioViews) || (typeof require === "function" ? require("./portfolio-views.js") : null);
const portfolioUi = { view: "kind", open: new Set() };
function portfolioHelpers() {
  return {
    mfValue: (txns) => {
      let latest = toNumber(txns[0].latestNav || txns[0].nav || 0);
      txns.forEach((t) => { if (t.latestNav) latest = toNumber(t.latestNav); });
      return Math.max(0, calcMfCostBasis(txns).netUnits) * latest;
    },
    stockValue: (txns) => calcStockTotalValue(txns),
    usStockValue: (txns) => calcStockTotalValue(txns) * getUsdInrRate(),
    goldValue: goldItemValue,
  };
}
function portfolioModel() {
  const settings = dashboardSettings().portfolio;
  const alloc = PFC.allocate(PFC.positionsOf(state, portfolioHelpers()), { groupOf: window.LifeLedgerAdvisor.groupOf, includeOther: settings.includeOther });
  const today = todayISO();
  const ages = [state.people?.me?.dob, state.people?.wife?.dob].map((dob) => (dob ? PFC.ageOn(dob, today) : null)).filter((a) => a !== null);
  const ownTarget = state.advisor?.profile?.target;
  let ref = PFC.referenceFor(settings.reference, { target: ownTarget || window.LifeLedgerAdvisor.DEFAULT_PROFILE?.target, ages });
  // Until a target is set in the Advisor profile, "My target" is the advisor's default mix, and says so
  if (ref && settings.reference === "target" && !ownTarget) ref = { ...ref, label: "Default target", note: "The advisor's default mix, because no target is set yet. Set your own in the Advisor profile." };
  return { alloc, ref, rows: PFC.compare(alloc.groups, ref, alloc.total), ui: { view: portfolioUi.view, reference: settings.reference, open: [...portfolioUi.open], includeOther: settings.includeOther } };
}
function renderPortfolio() {
  const el = document.getElementById("portfolioMix");
  if (!el || !PFV || !window.LifeLedgerAdvisor) return;
  el.innerHTML = PFV.portfolio(portfolioModel(), { fmt: dashFmt, names: DASH_NAMES });
}
function bindPortfolio() {
  document.getElementById("portfolioMix")?.addEventListener("click", (event) => {
    const target = event.target.closest("[data-act]");
    if (!target) return;
    const { act, id } = target.dataset;
    if (act === "pf-view") portfolioUi.view = id === "group" ? "group" : "kind";
    else if (act === "pf-open") { if (portfolioUi.open.has(id)) portfolioUi.open.delete(id); else portfolioUi.open.add(id); }
    else if (act === "pf-ref") { state.dashboardSettings = DSET.setPortfolio(state.dashboardSettings, { reference: id }); saveData(true); }
    else if (act === "pf-other") { state.dashboardSettings = DSET.setPortfolio(state.dashboardSettings, { includeOther: !dashboardSettings().portfolio.includeOther }); saveData(true); }
    else return;
    renderPortfolio();
  });
}

// ── Values to update · Portfolio breakdown · Shares you sold (Dashboard) ───────────────────────────────────────────────────
// stale-values-core / breakdown-core / sales-core work the numbers out, upkeep-views.js draws them; this wires them to the data.
const STV = (typeof window !== "undefined" && window.LifeLedgerStaleValues) || (typeof require === "function" ? require("./stale-values-core.js") : null);
const BKD = (typeof window !== "undefined" && window.LifeLedgerBreakdown) || (typeof require === "function" ? require("./breakdown-core.js") : null);
const SLS = (typeof window !== "undefined" && window.LifeLedgerSales) || (typeof require === "function" ? require("./sales-core.js") : null);
const UPV = (typeof window !== "undefined" && window.LifeLedgerUpkeepViews) || (typeof require === "function" ? require("./upkeep-views.js") : null);
const upkeepUi = { saleForm: false, open: new Set(), allSales: false, pnlOpen: new Set() };
const JSW = (typeof window !== "undefined" && window.LifeLedgerJobSwitch) || (typeof require === "function" ? require("./job-switch-core.js") : null);
const JSV = (typeof window !== "undefined" && window.LifeLedgerJobSwitchViews) || (typeof require === "function" ? require("./job-switch-views.js") : null);
const DMT = (typeof window !== "undefined" && window.LifeLedgerDayMeter) || (typeof require === "function" ? require("./day-meter-core.js") : null);

/** The Day meter at the top of the Dashboard: what must be taken home per day, against what is taken home. */
function renderDayMeter() {
  const panel = document.getElementById("dayMeterPanel"), box = document.getElementById("dayMeter");
  if (!panel || !box || !DMT) return;
  const plan = goalsPlan();
  const m = plan ? DMT.meter(plan, { growthPct: toNumber((state.ruleSettings || {}).goalGrowthPct) }) : null;
  panel.hidden = !m;
  box.innerHTML = m ? DMT.html(m, { fmt: dashFmt, dateText: (iso) => formatDate(iso) }) : "";
}

const TDV = (typeof window !== "undefined" && window.LifeLedgerToday) || (typeof require === "function" ? require("./today-views.js") : null);
const GLV = (typeof window !== "undefined" && window.LifeLedgerGlance) || (typeof require === "function" ? require("./glance-views.js") : null);
const homeOpen = new Set(); // cards unfolded from their line, this visit only

/** Today at the top of Home: the day model the morning email was built from (state.briefRun.day). */
function renderTodayBrief() {
  const panel = document.getElementById("todayPanel"), box = document.getElementById("todayBox");
  if (!panel || !box || !TDV) return;
  const w = latestWeighIn(), GM = goalsMeasureCore(), band = w && GM ? GM.bmiBand(w.bmi) : null;
  const health = w ? { kg: toNumber(w.weight), daysAgo: Math.round((Date.parse(todayISO() + "T00:00:00Z") - Date.parse(String(w.date).slice(0, 10) + "T00:00:00Z")) / 864e5), tone: band && band.tone === "bad" ? "bad" : "" } : null;
  const markup = TDV.html(state.briefRun, { today: todayISO(), dateText: (iso) => formatDate(iso), health });
  panel.hidden = !markup;
  box.innerHTML = markup;
  if (!box.dataset.bound) {
    box.dataset.bound = "1";
    const open = (event) => { const el = event.target.closest("[data-go]"); if (el) { event.preventDefault(); goTo(el.dataset.go); } };
    box.addEventListener("click", open);
    box.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") open(event); });
  }
}

// "Do it now": what can be finished right here. Live from the records, so it changes the moment something is done.
const TAC = (typeof window !== "undefined" && window.LifeLedgerTodayActions) || (typeof require === "function" ? require("./today-actions-core.js") : null);
const TAV = (typeof window !== "undefined" && window.LifeLedgerTodayActionsViews) || (typeof require === "function" ? require("./today-actions-views.js") : null);
const todayActionsUi = { all: false, done: [], error: null, n: 0 };

function todayActionItems() {
  const today = todayISO();
  const safely = (f) => { try { return f() || []; } catch (e) { console.warn("[app.js] do it now:", e); return []; } };
  return TAC.list({
    today, money: (n) => formatINR(n),
    bills: safely(() => cardsCoreFn().summary(state, today).unpaid),
    outgoings: state.outgoings,
    tasks: safely(() => window.LifeLedgerTaskDue.focusTasks(state.tasks, today, 20)),
    habits: state.habits,
    goals: safely(() => (state.goals || []).filter((g) => goalIsMeasured(g)).map((g) => ({ goal: g, view: goalView(g) })).filter((x) => x.view.type === "periodic" && x.view.period === "week").map((x) => ({ goal: x.goal, headline: x.view.headline, done: x.view.done, atMost: x.goal.direction === "atMost" }))),
    weights: state.bodyMetrics,
    exercise: safely(() => getAllUnifiedActivities()),
  });
}

// The figures behind the "Ask" bar on Home, read fresh for each question; ask-core turns them into an answer. Nothing leaves the device.
function askData() {
  const safely = (f, none) => { try { return f(); } catch (e) { console.warn("[app.js] ask:", e); return none; } };
  const s = safely(() => getNetWorthSummary().snapshot, {}) || {};
  const names = [["mutualFunds", "Mutual funds"], ["stocks", "Indian shares and ETFs"], ["usStocks", "US shares"], ["gold", "Gold"], ["silver", "Silver"], ["fd", "Fixed deposits"], ["epf", "EPF"], ["ppf", "PPF"], ["bonds", "Bonds"], ["bankSaving", "Bank"], ["crypto", "Crypto"], ["others", "Others"]];
  return {
    today: todayISO(), money: (n) => formatINR(n),
    due: safely(() => todayActionItems().filter((i) => ["bill", "outgoing", "task"].includes(i.kind)), []),
    expenses: (state.expenses || []).map((e) => ({ date: e.date, amount: toNumber(e.amount), category: catOf(e) })),
    netWorth: toNumber(s.netWorth), history: state.netWorthHistory,
    mix: names.map(([key, label]) => ({ label, value: toNumber(s[key]) })),
    goals: safely(() => liveGoals().map((g) => ({ name: g.name, due: g.dueDate, done: goalDone(g), pct: goalIsMeasured(g) ? goalView(g).pct : toNumber(g.target) > 0 ? (toNumber(g.saved) / toNumber(g.target)) * 100 : 0 })), []),
    weights: state.bodyMetrics, exercise: safely(() => getAllUnifiedActivities(), []),
  };
}
if (typeof window !== "undefined") window.LifeLedgerAskData = askData;

function renderTodayActions() {
  const panel = document.getElementById("nowPanel"), box = document.getElementById("nowBox");
  if (!panel || !box || !TAC || !TAV) return;
  const markup = TAV.html(todayActionItems(), { ...todayActionsUi, names: DASH_NAMES });
  panel.hidden = !markup;
  box.innerHTML = markup;
  if (box.dataset.bound) return;
  box.dataset.bound = "1";
  box.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-tn]");
    if (btn) onTodayAction(btn);
  });
  box.addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.classList.contains("tn-value")) { event.preventDefault(); onTodayAction(event.target.closest(".tn-row").querySelector('[data-tn="do"]')); } });
}

function onTodayAction(btn) {
  const ui = todayActionsUi, what = btn.dataset.tn;
  if (what === "more") { ui.all = !ui.all; renderTodayActions(); return; }
  if (what === "undo") {
    const entry = ui.done.find((d) => String(d.n) === btn.dataset.n);
    if (!entry) return;
    state[entry.key] = entry.undo(state);
    ui.done = ui.done.filter((d) => d !== entry);
    renderAll(); saveData(true, entry.key); toast("Undone.");
    return;
  }
  const row = btn.closest(".tn-row"), kind = row.dataset.kind, id = row.dataset.id;
  const now = new Date(), pad = (n) => String(n).padStart(2, "0");
  const ids = { workout: "work-", weight: "bm-" };
  const r = TAC.apply(state, { kind, id, value: row.querySelector(".tn-value")?.value, choice: row.querySelector(".tn-choice")?.value },
    { today: todayISO(), time: `${pad(now.getHours())}:${pad(now.getMinutes())}`, id: (ids[kind] || "") + generateUUID() }, OGC.markPaid);
  if (r.error) { ui.error = { key: `${kind}:${id}`, text: r.error }; const typed = row.querySelector(".tn-value")?.value; renderTodayActions(); const again = document.querySelector(`#nowBox .tn-row[data-kind="${kind}"][data-id="${CSS.escape(id)}"] .tn-value`); if (again) again.value = typed; return; }
  ui.error = null;
  state[r.key] = r.value;
  if (kind === "habit") state.habits.forEach(recalculateHabitStreaks);
  ui.done = [{ n: ++ui.n, key: r.key, undo: r.undo, text: `${row.querySelector("b").textContent}: ${r.message}` }, ...ui.done].slice(0, 3);
  renderAll(); saveData(true, r.key); toast(r.message);
}

/** Opens "screen" or "finance:tab", the way tapping the menu would. */
function goTo(to) {
  const [view, tab] = String(to || "").split(":");
  const nav = document.querySelector(`.nav-item[data-view="${view}"]`);
  if (!nav) return;
  nav.click();
  if (tab) document.querySelector(`[data-finance-tab="${tab}"]`)?.click();
  window.scrollTo(0, 0);
}

/** What "Everything" adds up, gathered from what the app already holds. A part that fails is left blank, not guessed. */
function glanceData() {
  const safely = (f) => { try { return f(); } catch (e) { console.warn("[app.js] home line:", e); return null; } };
  const metrics = safely(() => calculateMetrics()) || {};
  const plan = safely(() => goalsPlan());
  const meter = plan && DMT ? safely(() => DMT.meter(plan, { growthPct: toNumber((state.ruleSettings || {}).goalGrowthPct) })) : null;
  const score = parseInt((document.getElementById("advCardScore") || {}).textContent, 10);
  return {
    snapshot: safely(() => getNetWorthSummary().snapshot),
    month: { expenses: metrics.monthExpenses, income: metrics.monthIncome, savingsRate: metrics.savingsRate, incomeLabel: metrics.isFallbackIncome ? `latest, ${metrics.fallbackMonthLabel}` : "this month" },
    cards: safely(() => { const C = cardsCoreFn(); const c = C && C.summary(state, todayISO()); return c && c.total ? c : null; }),
    dayMeter: meter,
    taxText: (document.getElementById("taxCardSummary") || {}).textContent,
    advisorScore: Number.isFinite(score) ? score : null,
    sales: (state.sales || []).length, salesPending: (state.salesPending || []).length,
    stale: safely(() => (STV ? STV.find(state, todayISO()).rows.length : 0)),
    bodyBand: (() => { const m = goalsMeasureCore(), w = latestWeighIn(); return m && w ? m.bmiBand(w.bmi) : null; })(),
    goals: state.goals, activities: state.activities, workouts: state.workouts, body: state.bodyMetrics, tasks: state.tasks, habits: state.habits,
    policies: (state.insurance || []).length, documents: (state.documents || []).length,
  };
}

const homeCard = (key) => document.getElementById(key) || document.querySelector(`#dashboard > .${key}`);

function renderGlance() {
  const box = document.getElementById("glanceBox"), dash = document.getElementById("dashboard");
  if (!box || !dash || !GLV) return;
  dash.classList.add("dash-home");
  box.innerHTML = GLV.html(GLV.build(glanceData(), todayISO()), homeOpen);
  if (box.dataset.bound) return;
  box.dataset.bound = "1";
  box.addEventListener("click", (event) => {
    const line = event.target.closest(".gl-row");
    if (!line) return;
    if (line.dataset.go) {
      const [view, tab] = line.dataset.go.split(":");
      document.querySelector(`.nav-item[data-view="${view}"]`)?.click();
      if (tab) document.querySelector(`[data-finance-tab="${tab}"]`)?.click();
      window.scrollTo(0, 0);
      return;
    }
    const key = line.dataset.open, card = homeCard(key);
    if (!card) return;
    const opening = !homeOpen.has(key);
    if (opening) homeOpen.add(key); else homeOpen.delete(key);
    card.classList.toggle("dash-open", opening);
    if (opening) { renderAll(); card.scrollIntoView({ behavior: "smooth", block: "start" }); } // charts drawn while hidden have no size: draw them again
    else renderGlance();
  });
}

const BTC = (typeof window !== "undefined" && window.LifeLedgerBrokerTrades) || (typeof require === "function" ? require("./broker-trades-core.js") : null);
const BTV = (typeof window !== "undefined" && window.LifeLedgerBrokerTradesViews) || (typeof require === "function" ? require("./broker-trades-views.js") : null);
const brokerUi = { files: [] };

/** What the kept trades say about the holdings, for the Broker trades panel. */
function brokerModel() {
  const trades = state.brokerTrades || [];
  const recon = BTC.reconcile(trades, state.stocks || []);
  const dates = trades.map((t) => t.date).sort();
  const byOwner = {};
  trades.forEach((t) => { byOwner[t.owner] = (byOwner[t.owner] || 0) + 1; });
  return { tradeCount: trades.length, range: dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null, byOwner, recon, choices: new Set((state.brokerChoices || []).map((c) => c.id)), files: brokerUi.files };
}

function renderBroker() {
  const box = document.getElementById("brokerBox");
  if (!box || !BTC || !BTV) return;
  box.innerHTML = BTV.panel(brokerModel(), { fmt: dashFmt, names: DASH_NAMES, dateText: (iso) => formatDate(iso), today: todayISO() });
  const note = document.getElementById("brokerSummaryNote");
  if (note) { const n = (state.brokerTrades || []).length; note.textContent = n ? ` ${n} trade${n === 1 ? "" : "s"} kept` : " Real buy dates from your broker's trade history"; }
}

/** Gives every holding the trades explain exactly (and the partly explained ones the household chose) its real buy dates. Used by Apply and after every Sync Holdings. */
function reapplyBrokerDates() {
  const trades = state.brokerTrades || [];
  if (!trades.length || !BTC) return null;
  const recon = BTC.reconcile(trades, state.stocks || []);
  const keys = recon.items.filter((i) => i.status === "exact").map((i) => i.key).concat((state.brokerChoices || []).map((c) => c.id));
  const r = BTC.apply(state.stocks || [], recon, keys, todayISO());
  if (r.applied.length || r.flagged) state.stocks = r.stocks;
  return r;
}

/** The first sheet of a spreadsheet as CSV text, dates written as ISO, so the same readers handle .xlsx and .csv. */
async function workbookAsCsv(file) {
  await ensureXlsx();
  if (!window.XLSX) throw new Error("The spreadsheet reader could not be loaded.");
  const book = window.XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
  return window.XLSX.utils.sheet_to_csv(book.Sheets[book.SheetNames[0]], { dateNF: "yyyy-mm-dd\"T\"hh:mm:ss" });
}

const TH = (typeof window !== "undefined" && window.LifeLedgerTradeHistory) || (typeof require === "function" ? require("./trade-history-core.js") : null);
const tradeSearch = { in: "", us: "" };

/** Holdings the trade files do not explain, for "stocks" (Indian, rupees) or "usstocks". An account with no trade file at all is listed too. */
function tradeGaps(kind) {
  if (!TH || !BTC) return [];
  if (kind === "usstocks") return TH.gaps(state.usTrades || [], state.usstocks || []);
  const trades = state.brokerTrades || [];
  return TH.gaps(trades, state.stocks || [], BTC.replay(trades));
}

/** Above the table: which trade file to add. Below the filters: the search box of the trade list. */
function renderTradeExtras(kind, table, showSearch) {
  const wrap = table.closest(".table-wrap");
  if (!wrap || !TH) return;
  let box = wrap.previousElementSibling;
  if (!box || !box.classList.contains("trade-extras")) {
    box = document.createElement("div");
    box.className = "trade-extras";
    box.innerHTML = `<div class="trade-need"></div><input type="search" class="trade-search" placeholder="Search a symbol, a date (2026-11), buy or sell" autocomplete="off">`;
    wrap.parentNode.insertBefore(box, wrap);
    box.querySelector(".trade-search").addEventListener("input", (e) => {
      tradeSearch[kind === "usstocks" ? "us" : "in"] = e.target.value;
      if (kind === "usstocks") renderUsStockHoldingsPanel(); else renderStockHoldingsPanel();
    });
  }
  const need = TH.reminders(tradeGaps(kind).filter((g) => activeHoldingsOwner === "Both" || g.owner === activeHoldingsOwner), DASH_NAMES, (d) => formatDate(d));
  box.querySelector(".trade-need").innerHTML = need.length ? `<div class="up-card"><h4>Trade file needed</h4><ul>${need.map((n) => `<li>${escapeHTML(n)}</li>`).join("")}</ul></div>` : "";
  box.querySelector(".trade-search").hidden = !showSearch;
}

/** The Transactions view of the Stocks and US Stocks pages: every trade from the broker files. */
function renderTradeList(kind, table, thead, summary) {
  const us = kind === "usstocks", money = us ? formatUSD : formatINR;
  const r = TH.list(us ? state.usTrades : state.brokerTrades, { owner: activeHoldingsOwner, broker: us ? activeUsStockBroker : activeStockBroker, q: tradeSearch[us ? "us" : "in"] });
  if (summary) summary.innerHTML = [["Trades", String(r.count), r.count ? `${formatDate(r.from)} to ${formatDate(r.to)}` : ""], ["Bought", money(r.bought), ""], ["Sold", money(r.sold), ""]]
    .map(([label, value, hint]) => `<article class="metric-card compact-metric"><div class="label">${label}</div><div class="value">${escapeHTML(value)}</div><div class="hint">${escapeHTML(hint)}</div></article>`).join("");
  if (thead) thead.innerHTML = `<tr>${["Date", "Symbol", "Buy / Sell", "Qty", "Price", "Amount", "Broker", "Person"].map((h) => `<th>${h}</th>`).join("")}</tr>`;
  renderRows(table, r.rows.slice(0, 500), (t) => [
    formatDate(t.date),
    `<span style="font-weight:600">${escapeHTML(t.symbol)}</span>`,
    `<span style="font-weight:700;color:${t.side === "buy" ? "var(--positive, #16a34a)" : "var(--negative, #dc2626)"}">${t.side === "buy" ? "Buy" : "Sell"}</span>`,
    String(Math.round(t.qty * 1000000) / 1000000),
    money(t.price),
    money(t.amount),
    textCell(t.demat || t.broker),
    textCell(DASH_NAMES[t.owner] || t.owner),
  ], "No trades here yet. Add your broker's trade file under Stocks → Broker trades.", 8);
  if (r.rows.length > 500) table.insertAdjacentHTML("beforeend", `<tr><td colspan="8">Showing the newest 500 of ${r.rows.length}. Search to narrow it down.</td></tr>`);
}

function bindBroker() {
  const box = document.getElementById("brokerBox");
  if (!box || !BTC) return;
  const fail = (m) => { const e = box.querySelector(".bt-add .up-error"); if (e) { e.textContent = m; e.hidden = false; } };
  box.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn || btn.dataset.act === "bt-choice") return;
    if (btn.dataset.act === "bt-read") {
      const input = box.querySelector('[data-field="files"]'), owner = box.querySelector('[data-field="owner"]').value;
      const files = input && input.files ? [...input.files] : [];
      if (!files.length) { fail("Choose one or more CSV files first."); return; }
      const results = [];
      let kept = state.brokerTrades || [];
      for (const f of files) {
        if (f.size > 5 * 1024 * 1024) { results.push({ name: f.name, format: null, added: 0, duplicates: 0, skipped: 0, errors: ["The file is larger than 5 MB."] }); continue; }
        let text;
        try { text = /\.xlsx?$/i.test(f.name) ? await workbookAsCsv(f) : await f.text(); }
        catch (e) { results.push({ name: f.name, format: null, added: 0, duplicates: 0, skipped: 0, errors: ["The file could not be opened."] }); continue; }
        const r = BTC.parseFile(text, { owner, source: f.name });
        const us = r.format === "indmoney-us-trades";
        const merged = BTC.mergeTrades(us ? state.usTrades : kept, r.trades);
        if (us) state.usTrades = merged.trades; else kept = merged.trades;
        results.push({ name: f.name, format: r.format, added: merged.added, duplicates: merged.duplicates, skipped: r.skipped, errors: r.errors });
      }
      brokerUi.files = results;
      state.brokerTrades = kept;
      renderAll();
      await saveData(true, "brokerTrades");
      const added = results.reduce((t, x) => t + x.added, 0);
      toast(added ? `Read ${files.length} file${files.length === 1 ? "" : "s"}: ${added} new trade${added === 1 ? "" : "s"} kept.` : "Nothing new in those files.", added ? undefined : "warn");
      return;
    }
    if (btn.dataset.act === "bt-apply") {
      const model = brokerModel(), recon = model.recon;
      const keys = recon.items.filter((i) => !i.alreadyDated && (i.status === "exact" || (i.status === "short" && model.choices.has(i.key)))).map((i) => i.key);
      if (!keys.length) return;
      if (!confirm(`Give ${keys.length} holding${keys.length === 1 ? "" : "s"} their real buy dates? Each is split into one row per buy date. The shares and the money invested stay exactly as they are.`)) return;
      const r = reapplyBrokerDates();
      renderAll();
      await saveData(true, "stocks");
      toast(r && r.applied.length ? `Buy dates applied to ${r.applied.length} holding${r.applied.length === 1 ? "" : "s"}.` : "Nothing could be applied.", r && r.applied.length ? undefined : "warn");
      return;
    }
    if (btn.dataset.act === "bt-clear") {
      if (!confirm("Remove the kept trades? Buy dates already applied to your holdings stay; only the stored trade history is removed.")) return;
      state.brokerTrades = []; state.brokerChoices = []; brokerUi.files = [];
      renderAll(); await saveData(true, "brokerTrades"); toast("Kept trades removed.");
    }
  });
  box.addEventListener("change", async (event) => {
    const c = event.target.closest('[data-act="bt-choice"]');
    if (!c) return;
    const key = c.dataset.key, list = state.brokerChoices || [];
    state.brokerChoices = c.checked ? (list.some((x) => x.id === key) ? list : [...list, { id: key }]) : list.filter((x) => x.id !== key);
    renderAll(); await saveData(true, "brokerChoices");
  });
}


const OGC = (typeof window !== "undefined" && window.LifeLedgerOutgo) || (typeof require === "function" ? require("./outgo-calendar-core.js") : null);
const OGV = (typeof window !== "undefined" && window.LifeLedgerOutgoViews) || (typeof require === "function" ? require("./outgo-calendar-views.js") : null);
const outgoUi = { errors: [] };

/** Everything recorded that will be paid: premiums (not the employer's group cover), loan EMIs and the household's own recurring outgoings. */
function outgoItems(today) {
  return [
    ...OGC.fromInsurance((state.insurance || []).filter((p) => p.employer !== "Yes")),
    ...OGC.fromLiabilities(state.liabilities || [], today),
    ...OGC.fromOutgoings(state.outgoings || []),
  ];
}

function renderOutgo() {
  const box = document.getElementById("outgoBox");
  if (!box || !OGC || !OGV) return;
  const today = todayISO();
  const cal = OGC.build(outgoItems(today), today);
  box.innerHTML = OGV.panel(cal, state.outgoings || [], { fmt: dashFmt, names: DASH_NAMES, dateText: (iso) => formatDate(iso), errors: outgoUi.errors });
}

function bindOutgo() {
  const box = document.getElementById("outgoBox");
  if (!box || !OGC) return;
  box.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn) return;
    if (btn.dataset.act === "oc-del") {
      if (!confirm("Remove this recurring outgoing? It leaves the calendar.")) return;
      state.outgoings = (state.outgoings || []).filter((x) => x.id !== btn.dataset.id);
      outgoUi.errors = [];
      renderAll(); await saveData(true, "outgoings"); toast("Outgoing removed.");
      return;
    }
    if (btn.dataset.act === "oc-paid") {
      const list = state.outgoings || [], it = list.find((x) => x.id === btn.dataset.id);
      if (!it) return;
      const r = OGC.markPaid(it, todayISO());
      state.outgoings = r.done ? list.filter((x) => x.id !== it.id) : list.map((x) => (x.id === it.id ? { ...x, nextDate: r.nextDate } : x));
      renderAll(); await saveData(true, "outgoings"); toast(r.done ? "Marked paid. Nothing more is due, so it left the calendar." : "Marked paid. Next due " + formatDate(r.nextDate) + ".");
      return;
    }
    if (btn.dataset.act === "oc-add") {
      const f = (n) => { const e = box.querySelector(`.oc-add [data-field="${n}"]`); return e ? e.value.trim() : ""; };
      const rec = { name: f("name"), amount: f("amount") === "" ? "" : Number(f("amount")), frequency: f("frequency"), nextDate: f("nextDate"), endDate: f("endDate"), kind: f("kind"), owner: f("owner") };
      const errs = OGC.validateOutgoing(rec);
      if (errs.length) { const e = box.querySelector(".oc-add .up-error"); if (e) { e.textContent = errs.join(" "); e.hidden = false; } return; }   // keep what was typed: no redraw
      outgoUi.errors = [];
      state.outgoings = [...(state.outgoings || []), { id: "out-" + Date.now().toString(36) + Math.random().toString(16).slice(2, 6), ...rec }];
      renderAll(); await saveData(true, "outgoings"); toast("Outgoing added to the calendar.");
    }
  });
}

// ── Credit cards: statements and bills, kept apart from expenses ─────────────
function cardsCoreFn() { return (typeof window !== "undefined" && window.LifeLedgerCards) || (typeof require === "function" ? require("./cards-core.js") : null); }
function cardsViewsFn() { return (typeof window !== "undefined" && window.LifeLedgerCardsViews) || (typeof require === "function" ? require("./cards-views.js") : null); }
function cardsClean(fn, rows) { const C = cardsCoreFn(); return C ? C[fn](rows) : (Array.isArray(rows) ? rows : []); }

function renderCards() {
  const box = document.getElementById("cardsBody");
  const C = cardsCoreFn(), V = cardsViewsFn();
  if (!box || !C || !V) return;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  box.innerHTML = V.panel(C.summary(state, today)) + `<div id="cardLinesBox"></div>`;
  renderCardLines();
}

// Card line items: one encrypted file in Drive, opened on request and kept in memory only (never saved into the vault)
const cardLinesUi = { status: "idle", error: "", lines: [], ui: { q: "", card: "", category: "" } };
function renderCardLines() {
  const box = document.getElementById("cardLinesBox"), V = typeof window !== "undefined" && window.LifeLedgerCardLinesViews;
  if (box && V) box.innerHTML = V.panel(cardLinesUi);
}
async function openCardLines() {
  const CL = window.LifeLedgerCardLines;
  cardLinesUi.status = "loading"; renderCardLines();
  try {
    if (!window.LifeLedgerDrive || !window.LifeLedgerDrive.isConnected()) throw new Error("Connect Google Drive in the settings panel first.");
    const file = await window.LifeLedgerDrive.downloadRemoteFileByName("card-lines.enc.json");
    if (!file) throw new Error("The line items file is not in your Drive yet. Run the card line loader on your Mac.");
    const inner = await window.LifeLedgerAuth.openSideFile(JSON.parse(new TextDecoder().decode(file.buffer)));
    if (!inner || inner.kind !== "card-lines") throw new Error("This file does not hold card line items.");
    cardLinesUi.lines = CL.cleanLines(inner.lines);
    if (!cardLinesUi.lines.length) throw new Error("The file has no lines.");
    cardLinesUi.status = "ready"; cardLinesUi.error = "";
  } catch (e) { cardLinesUi.status = "error"; cardLinesUi.error = e.message || "Could not open the line items."; cardLinesUi.lines = []; }
  renderCardLines();
}

// Bank accounts: one encrypted file in Drive, opened on request and kept in memory only (never saved into the vault)
const bankUi = { status: "idle", error: "", accounts: [], lines: [], ui: { q: "", account: "", category: "", direction: "" } };
function renderBank() {
  const box = document.getElementById("bankBody"), V = typeof window !== "undefined" && window.LifeLedgerBankViews;
  if (box && V) box.innerHTML = V.panel({ ...bankUi, balances: bankBalances() });
}
// What each bank holds now, from the Bank Saving entries (the bank is its own field, else the first words of the note)
function bankBalances() {
  return (state.banksaving || []).filter((b) => toNumber(b.value) > 0).map((b) => ({
    bank: String(b.bank || "").trim() || String(b.note || "").split(/ savings| account|\(|,/i)[0].trim() || "Bank",
    owner: b.owner || "Me", value: toNumber(b.value),
  }));
}
async function openBank() {
  const B = window.LifeLedgerBank;
  bankUi.status = "loading"; renderBank();
  try {
    if (!window.LifeLedgerDrive || !window.LifeLedgerDrive.isConnected()) throw new Error("Connect Google Drive in the settings panel first.");
    const file = await window.LifeLedgerDrive.downloadRemoteFileByName("bank-lines.enc.json");
    if (!file) throw new Error("The bank accounts file is not in your Drive yet. Run the bank loader on your Mac.");
    const inner = await window.LifeLedgerAuth.openSideFile(JSON.parse(new TextDecoder().decode(file.buffer)));
    if (!inner || inner.kind !== "bank-lines") throw new Error("This file does not hold bank accounts.");
    bankUi.accounts = B.cleanAccounts(inner.accounts, { employers: [...new Set((state.income || []).map((i) => i && i.organization).filter(Boolean))] });
    bankUi.lines = B.allLines(bankUi.accounts);
    if (!bankUi.lines.length) throw new Error("The file has no lines.");
    bankUi.status = "ready"; bankUi.error = "";
  } catch (e) { bankUi.status = "error"; bankUi.error = e.message || "Could not open the bank accounts."; bankUi.accounts = []; bankUi.lines = []; }
  renderBank();
}
function bindBank() {
  const box = document.getElementById("bankBody");
  if (!box) return;
  const refresh = () => { const r = document.getElementById("bkResults"), V = window.LifeLedgerBankViews; if (r && V) r.innerHTML = V.results(bankUi); };
  box.addEventListener("input", (e) => { if (e.target.id === "bkQ") { bankUi.ui.q = e.target.value; refresh(); } });
  box.addEventListener("change", (e) => {
    const k = { bkAcct: "account", bkCat: "category", bkDir: "direction" }[e.target.id];
    if (k) { bankUi.ui[k] = e.target.value; refresh(); }
  });
  box.addEventListener("click", (e) => { if (e.target.closest('[data-act="bk-open"]')) openBank(); });
}

function bindCards() {
  const box = document.getElementById("cardsBody");
  if (!box) return;
  const refresh = () => { const r = document.getElementById("clResults"), V = window.LifeLedgerCardLinesViews; if (r && V) r.innerHTML = V.results(cardLinesUi); };
  box.addEventListener("input", (event) => { if (event.target.id === "clQ") { cardLinesUi.ui.q = event.target.value; refresh(); } });
  box.addEventListener("change", (event) => {
    if (event.target.id === "clCard") { cardLinesUi.ui.card = event.target.value; refresh(); }
    if (event.target.id === "clCat") { cardLinesUi.ui.category = event.target.value; refresh(); }
  });
  box.addEventListener("click", (event) => {
    if (event.target.closest('[data-act="cl-open"]')) { openCardLines(); return; }
    const btn = event.target.closest('[data-act="card-paid"]');
    if (!btn) return;
    state.cardPaid = { ...(state.cardPaid || {}), [btn.dataset.id]: { done: btn.dataset.v === "1" } };
    renderCards(); saveData(true, "cardPaid");
  });
}

// ── Documents: the household's papers in Drive ────────────────────────────────
function docsCoreFn() { return (typeof window !== "undefined" && window.LifeLedgerDocs) || (typeof require === "function" ? require("./docs-vault-core.js") : null); }
function docsViewsFn() { return (typeof window !== "undefined" && window.LifeLedgerDocsViews) || (typeof require === "function" ? require("./docs-vault-views.js") : null); }
function docsCleanList(rows) { const C = docsCoreFn(); return C ? C.clean(rows) : (Array.isArray(rows) ? rows : []); }
const docsUi = { q: "", type: "", person: "", fy: "", showSetAside: false, limit: 60, tab: "folders", path: [], flat: false };

function renderDocs() {
  const box = document.getElementById("docsBody");
  const C = docsCoreFn(), V = docsViewsFn();
  if (!box || !C || !V) return;
  const filters = { type: docsUi.type, person: docsUi.person, fy: docsUi.fy, showSetAside: docsUi.showSetAside };
  const docs = state.documents || [];
  const searching = Boolean(docsUi.q.trim() || docsUi.type || docsUi.person || docsUi.fy);
  const b = C.browse(docs, docsUi.path, { showSetAside: docsUi.showSetAside });
  box.innerHTML = V.panel({
    facets: C.facets(docs), tab: docsUi.tab, query: docsUi.q, filters, searching, results: searching ? C.search(docs, docsUi.q, filters) : [],
    browse: b, flat: docsUi.flat, flatFiles: docsUi.flat ? C.search(docs, "", { under: docsUi.path, showSetAside: docsUi.showSetAside }) : [],
    limit: docsUi.limit, collect: C.collectList(state.docCollectItems, state.docCollect),
  }, { names: DASH_NAMES });
}

function bindDocs() {
  const box = document.getElementById("docsBody");
  if (!box) return;
  const redraw = (keepSearchFocus) => {
    renderDocs();
    if (keepSearchFocus) { const el = box.querySelector('[data-field="q"]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
  };
  const goTo = (parts) => { docsUi.path = parts; docsUi.flat = false; docsUi.limit = 60; docsUi.tab = "folders"; docsUi.q = ""; docsUi.type = ""; docsUi.person = ""; docsUi.fy = ""; redraw(false); };
  box.addEventListener("input", (event) => {
    const t = event.target;
    if (t.matches('[data-field="q"]')) { docsUi.q = t.value; docsUi.limit = 60; docsUi.tab = "folders"; redraw(true); return; }
    if (t.matches('[data-act="docs-note"]')) {
      const key = t.dataset.key, prev = (state.docCollect || {})[key] || {};
      state.docCollect = { ...(state.docCollect || {}), [key]: { ...prev, note: t.value.slice(0, 300) } };
      saveData(false, "docCollect");
    }
  });
  box.addEventListener("change", (event) => {
    const t = event.target;
    if (t.matches('[data-field="type"]')) { docsUi.type = t.value; docsUi.limit = 60; docsUi.tab = "folders"; redraw(false); return; }
    if (t.matches('[data-field="person"]')) { docsUi.person = t.value; docsUi.limit = 60; docsUi.tab = "folders"; redraw(false); return; }
    if (t.matches('[data-field="fy"]')) { docsUi.fy = t.value; docsUi.limit = 60; docsUi.tab = "folders"; redraw(false); return; }
    if (t.matches('[data-field="showSetAside"]')) { docsUi.showSetAside = t.checked; docsUi.limit = 60; redraw(false); return; }
    if (t.matches('[data-act="docs-done"]')) {
      const key = t.dataset.key, prev = (state.docCollect || {})[key] || {};
      state.docCollect = { ...(state.docCollect || {}), [key]: { ...prev, done: t.checked } };
      renderDocs(); saveData(true, "docCollect");
    }
  });
  box.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "docs-go") goTo((btn.dataset.path || "").split("/").filter(Boolean));
    else if (act === "docs-flat") { docsUi.flat = !docsUi.flat; docsUi.limit = 60; redraw(false); }
    else if (act === "docs-more") { docsUi.limit += 60; redraw(false); }
    else if (act === "docs-tab") { docsUi.tab = btn.dataset.v === "collect" ? "collect" : "folders"; redraw(false); }
    else if (act === "docs-clear") { docsUi.q = ""; docsUi.type = ""; docsUi.person = ""; docsUi.fy = ""; docsUi.limit = 60; redraw(false); }
  });
}

const jobSwitchUi = { errors: [] };
const jobRecord = () => (state.jobSwitch || [])[0] || null;
const JOB_PAY = ["gross", "employeePf", "employerNps", "basic", "ptax"];

/** The Job switch tab: the plan for the saved record, and the form that edits it. */
function renderJobSwitch() {
  const el = document.getElementById("jobSwitchBox");
  if (!el || !JSW || !JSV || !window.LifeLedgerTax) return;
  const rec = jobRecord() || { id: "jobswitch-1", offers: [], current: {} };
  const cover = (state.insurance || []).filter((p) => p.employer === "Yes").map((p) => ({ person: DASH_NAMES[p.person] || p.person, type: p.type, cover: toNumber(p.cover) }));
  const health = (state.insurance || []).filter((p) => p.type === "Health");
  const P = typeof protectionCore === "function" ? protectionCore() : null;
  const plan = JSW.plan(rec, { today: todayISO(), computeTax: window.LifeLedgerTax.engine.computeTax, coverEndsWithJob: cover,
    groupCover: health.filter((p) => p.employer === "Yes").reduce((t, p) => t + toNumber(p.cover), 0), ownHealth: health.filter((p) => p.employer !== "Yes").reduce((t, p) => t + toNumber(p.cover), 0),
    baseline: P ? P.guides(state).healthBaseline : 0 });
  el.innerHTML = JSV.jobSwitch(rec, plan, { fmt: dashFmt, today: todayISO(), errors: jobSwitchUi.errors });
}

/** What is typed in the form, as a record (offers keep their ids). */
function readJobForm(box) {
  const rec = { ...(jobRecord() || { id: "jobswitch-1" }) };
  const f = (n) => { const e = box.querySelector(`[data-field="${n}"]`); return e ? e.value.trim() : ""; };
  const nums = (prefix) => Object.fromEntries(JOB_PAY.map((k) => [k, f(prefix + k) === "" ? "" : Number(f(prefix + k))]));
  rec.resignedOn = f("resignedOn"); rec.noticeDays = f("noticeDays") === "" ? "" : Number(f("noticeDays")); rec.joinedOn = f("joinedOn");
  rec.leaveDays = f("leaveDays") === "" ? "" : Number(f("leaveDays")); rec.leavePerDay = f("leavePerDay") === "" ? "" : Number(f("leavePerDay"));
  rec.current = nums("c");
  rec.offers = (rec.offers || []).map((o, i) => ({ ...o, name: f("o" + i + "name"), joinOn: f("o" + i + "joinOn"), ...nums("o" + i), healthStarts: f("o" + i + "healthStarts"), healthAfterDays: f("o" + i + "healthAfterDays") === "" ? "" : Number(f("o" + i + "healthAfterDays")), healthCover: f("o" + i + "healthCover") === "" ? "" : Number(f("o" + i + "healthCover")), healthSpouse: f("o" + i + "healthSpouse"), healthParents: f("o" + i + "healthParents") }));
  return rec;
}

function bindJobSwitch() {
  const box = document.getElementById("jobSwitchBox");
  if (!box || !JSW) return;
  const commit = async (rec, tag) => { state.jobSwitch = [rec]; renderAll(); await saveData(true, tag || "jobSwitch"); };
  box.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn || btn.dataset.act === "js-tick") return;
    const rec = readJobForm(box);
    if (btn.dataset.act === "js-add") { rec.offers = [...(rec.offers || []), { id: "offer-" + Date.now().toString(36) + Math.random().toString(16).slice(2, 6), name: "", joinOn: "" }]; jobSwitchUi.errors = []; await commit(rec); return; }
    if (btn.dataset.act === "js-remove") { rec.offers = (rec.offers || []).filter((o) => o.id !== btn.dataset.id); jobSwitchUi.errors = []; await commit(rec); return; }
    if (btn.dataset.act === "js-save") {
      jobSwitchUi.errors = JSW.validate(rec);
      if (jobSwitchUi.errors.length) { const e = box.querySelector(".up-error"); if (e) { e.textContent = jobSwitchUi.errors.join(" "); e.hidden = false; } return; } // keep what was typed: no redraw
      await commit(rec); toast("Job switch saved.");
    }
  });
  box.addEventListener("change", async (event) => {
    const t = event.target.closest('[data-act="js-tick"]');
    if (!t) return;
    await commit(JSW.toggle({ ...(jobRecord() || { id: "jobswitch-1", offers: [], current: {} }), ...{} }, t.dataset.key), "jobSwitch");
  });
}

/** "long", "short", "mixed" or "unknown" for a recorded sale, by the tax engine's own holding-period rule. */
function saleTerm(sale) {
  const G = window.LifeLedgerTax.gains;
  const hs = (sale.lots || []).map((l) => G.holding({ date: l.buyDate, cat: G.taxCategory(sale.name || sale.symbol, "stock"), dateKnown: l.buyDateKnown !== false && Boolean(l.buyDate) }, sale.soldOn, sale.soldOn));
  if (!hs.length || hs.some((x) => x.unknown)) return "unknown";
  const longs = hs.filter((x) => x.long).length;
  return longs === hs.length ? "long" : longs === 0 ? "short" : "mixed";
}

function breakdownModel() {
  const T = window.LifeLedgerTax, today = todayISO();
  const positions = PFC.positionsOf(state, portfolioHelpers());
  const bd = BKD.breakdown(positions, window.LifeLedgerAdvisor.groupOf);
  const lots = T.gains.buildLots(state, getUsdInrRate());
  const exemption = T.engine.RULES.equity.exemptionFromFY2425;
  return { bd, gains: BKD.gainsView(T.gains.unrealised(lots.lots, today).perLot, T.gains.realisedThisFY(lots.realised, today), { exemption }), exemption, open: [...upkeepUi.open] };
}

function pnlModel() {
  let fundRealised = [];
  try { fundRealised = window.LifeLedgerTax.gains.buildLots(state, getUsdInrRate()).realised; } catch (e) { console.warn("[app.js] mutual fund sales for the profit screen:", e); }
  const all = window.LifeLedgerPnl.buildAll({ sales: state.sales || [], fundRealised, statements: state.brokerStatements || [] });
  return { ...all.shares, all };
}

function renderUpkeep() {
  if (!UPV || !STV || !BKD || !SLS || !window.LifeLedgerAdvisor || !window.LifeLedgerTax) return;
  const o = { fmt: dashFmt, names: DASH_NAMES, today: todayISO() };
  const found = STV.find(state, o.today);
  const stalePanel = document.getElementById("stalePanel");
  if (stalePanel) { stalePanel.hidden = found.rows.length === 0; document.getElementById("staleValues").innerHTML = UPV.stale(found, o); }
  const salesEl = document.getElementById("salesBox");
  if (salesEl) {
    const list = [...(state.sales || [])].sort((a, b) => (a.soldOn < b.soldOn ? 1 : a.soldOn > b.soldOn ? -1 : 0)).map((s) => ({ ...s, term: saleTerm(s) }));
    salesEl.innerHTML = UPV.sales({ pending: state.salesPending || [], sales: list, showForm: upkeepUi.saleForm, showAll: upkeepUi.allSales }, o);
  }
  const pnlEl = document.getElementById("pnlBox");
  if (pnlEl && window.LifeLedgerPnl && window.LifeLedgerPnlViews) pnlEl.innerHTML = window.LifeLedgerPnlViews.panel({ ...pnlModel(), open: [...upkeepUi.pnlOpen] }, o);
  const bdEl = document.getElementById("portfolioBreakdown");
  if (bdEl) bdEl.innerHTML = UPV.breakdown(breakdownModel(), o);
}

function bindUpkeep() {
  document.getElementById("pnlBox")?.addEventListener("click", (event) => {
    const btn = event.target.closest('[data-act="pnl-open"]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (upkeepUi.pnlOpen.has(id)) upkeepUi.pnlOpen.delete(id); else upkeepUi.pnlOpen.add(id);
    renderUpkeep();
  });
  const field = (root, name) => root.querySelector(`[data-field="${name}"]`);
  const fail = (card, message) => { const e = card.querySelector(".up-error"); if (e) { e.textContent = message; e.hidden = false; } };
  document.getElementById("staleValues")?.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    const row = btn && btn.closest("tr[data-id]");
    if (!row) return;
    const { coll, id } = row.dataset;
    if (!Array.isArray(state[coll])) return;
    const change = btn.dataset.act === "stale-save" ? { value: field(row, "value").value } : {};
    if (btn.dataset.act === "stale-save" && String(change.value).trim() === "") { toast("Type the new value first, or press “Still correct”.", "warn"); return; }
    const r = STV.refresh(state[coll], id, change, todayISO());
    if (!r.ok) { toast(r.error, "warn"); return; }
    state[coll] = r.list;
    renderAll();
    await saveData(true, coll);
    toast(btn.dataset.act === "stale-save" ? "Value updated." : "Marked as still correct.");
  });
  document.getElementById("portfolioBreakdown")?.addEventListener("click", (event) => {
    const btn = event.target.closest('[data-act="bd-open"]');
    if (!btn) return;
    if (upkeepUi.open.has(btn.dataset.id)) upkeepUi.open.delete(btn.dataset.id); else upkeepUi.open.add(btn.dataset.id);
    renderUpkeep();
  });
  document.getElementById("salesBox")?.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "sale-form") { upkeepUi.saleForm = !upkeepUi.saleForm; renderUpkeep(); return; }
    if (act === "sale-all") { upkeepUi.allSales = !upkeepUi.allSales; renderUpkeep(); return; }
    if (act === "sale-del") {
      if (!confirm("Remove this sale? The gain or loss stops counting. Money you added to a bank balance stays there.")) return;
      state.sales = (state.sales || []).filter((s) => s.id !== btn.dataset.id);
      renderAll(); await saveData(true, "sales"); toast("Sale removed."); return;
    }
    const card = btn.closest("[data-cand]");
    if (!card) return;
    const candId = card.dataset.cand;
    if (act === "sale-dismiss") {
      state.salesPending = (state.salesPending || []).filter((c) => c.id !== candId);
      renderAll(); await saveData(true, "sales"); toast("Left as it is: not recorded as a sale."); return;
    }
    if (act !== "sale-record") return;
    const today = todayISO(), v = (n) => { const el = field(card, n); return el ? el.value : ""; };
    let cand;
    if (candId === "manual") {
      const m = SLS.manualCandidate({ symbol: v("symbol"), name: v("name"), owner: v("owner"), demat: v("demat"), qty: v("qty"), avgCost: v("avgCost"), buyDate: v("buyDate") }, today);
      if (!m.ok) { fail(card, m.error); return; }
      cand = m.cand;
    } else {
      cand = (state.salesPending || []).find((c) => c.id === candId);
      if (!cand) { fail(card, "That item is no longer waiting."); return; }
    }
    const built = SLS.buildSale(cand, { price: v("price"), date: v("date"), charges: v("charges"), buyDate: candId === "manual" ? "" : v("buyDate") }, { today });
    if (!built.ok) { fail(card, built.error); return; }
    const sale = built.sale;
    if ((state.sales || []).some((s) => s.id === sale.id)) { fail(card, "This sale is already recorded."); return; }
    const credit = Boolean(field(card, "credit")?.checked);
    if (credit) {
      const c = SLS.creditBank(state.banksaving, sale, today);
      if (!c.ok) { fail(card, c.error); return; }
      state.banksaving = c.list;
      sale.bankCredited = true;
    }
    state.sales = [...(state.sales || []), sale];
    state.salesPending = (state.salesPending || []).filter((c) => c.id !== candId);
    if (candId === "manual") upkeepUi.saleForm = false;
    renderAll();
    await saveData(true, "sales");
    toast(`Sale recorded: ${sale.gain < 0 ? "loss" : "gain"} of ${formatINR(Math.abs(sale.gain))}${credit ? "; bank balance updated" : ""}.`);
  });
}

function renderFinance() {
  renderFinanceSummary();
  renderDashboards();
  renderIncomeTable();
  renderExpenseExplorer();
  renderHoldingsTabs();
  renderLiabilities();
  // Heavy (one row per day of history) and invisible unless its tab is open; the tab switch draws it.
  if (activeFinanceTab === "networthhistory") renderNetWorthHistory();
}

// Rows of the Salary table whose "details" are open (earnings and deductions listed line by line). Kept for the session only.
const openSalaryRows = new Set();

/** The earnings and deductions of one salary row as two lists: what was earned, what was deducted (statutory lines marked). */
function salaryDetailHTML(item) {
  const money = (n) => escapeHTML(formatINR(n));
  const earn = SLG.EARNINGS.filter(([key]) => toNumber(item[key]) !== 0).map(([key, label]) => `<li><span>${escapeHTML(label)}</span><b>${money(toNumber(item[key]))}</b></li>`).join("");
  const ded = SLG.DEDUCTIONS.filter(([key]) => toNumber(item[key]) !== 0).map(([key, label, statutory]) => `<li><span>${escapeHTML(label)}${statutory ? ' <em class="sl-tag">statutory</em>' : ""}</span><b>${money(toNumber(item[key]))}</b></li>`).join("");
  const t = SLG.totals(item);
  const gap = t.itemised ? "" : `<p class="sl-warn">Earning lines explain ${money(t.earnings)} of the ${money(t.gross)} gross (${money(t.gap)} not itemised).</p>`;
  const bal = t.balanced ? "" : `<p class="sl-warn">Gross − deductions is ${money(t.gross - t.deductions)}, but net in-hand is ${money(t.net)}: some deductions are missing.</p>`;
  return `<div class="sl-cols"><div><h5>Earnings <small>${money(t.earnings)}</small></h5><ul class="sl-list">${earn || "<li><span>Not itemised</span></li>"}</ul></div>
    <div><h5>Deductions <small>${money(t.deductions)}</small></h5><ul class="sl-list">${ded || "<li><span>Not itemised</span></li>"}</ul></div></div>${gap}${bal}${item.note ? `<p class="dv-note">${escapeHTML(item.note)}</p>` : ""}`;
}

/** PF, professional tax, income tax … per employer and financial year, from the same rows as the table. */
const rupees0 = (n) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(toNumber(n)));
function renderSalaryStatutory(rows) {
  const box = document.getElementById("salaryStatutory");
  if (!box) return;
  const list = SLG.statutoryByYear(rows);
  if (!list.length) { box.innerHTML = `<div class="empty-state">No salary rows yet.</div>`; return; }
  const m = (n) => (n ? escapeHTML(rupees0(n)) : "—");
  box.innerHTML = `<div class="table-wrap"><table class="dv-table"><thead><tr><th>Person</th><th>Employer</th><th>Year</th><th>Months</th><th>Gross</th><th>PF</th><th>Prof. tax</th><th>Income tax (TDS)</th><th>Labour welfare</th><th>Net in-hand</th></tr></thead><tbody>${
    list.map((r) => `<tr><td data-label="Person">${escapeHTML(r.person)}</td><td data-label="Employer">${escapeHTML(r.source)}</td><td data-label="Year">${escapeHTML(r.fy)}</td><td data-label="Months">${r.months}</td><td data-label="Gross">${m(r.gross)}</td><td data-label="PF">${m(r.pf)}</td><td data-label="Prof. tax">${m(r.professionalTax)}</td><td data-label="Income tax (TDS)">${m(r.taxTds)}</td><td data-label="Labour welfare">${m(r.labourWelfare)}</td><td data-label="Net in-hand">${m(r.net)}</td></tr>`).join("")}</tbody></table></div>`;
}

function renderIncomeTable() {
  const table = document.getElementById("incomeTable");
  const salaryRows = [...state.income].filter(isSalary);
  const { totalNet, totalTds, months: monthsCount, avgNet } = SAL.summary(salaryRows, toNumber);
  const grand = SLG.summary(salaryRows);

  // Set values in DOM
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set("salaryTotalEarned", formatINR(totalNet));
  set("salaryTotalTDS", formatINR(totalTds));
  set("salaryMonthsTracked", String(monthsCount));
  set("salaryAvgInHand", formatINR(avgNet));
  set("salaryTotalGross", formatINR(grand.gross));
  set("salaryTotalDeductions", formatINR(grand.deductions));
  set("salaryTotalPF", formatINR(grand.pf));
  set("salaryTotalPT", formatINR(grand.professionalTax));

  const rows = SAL.tableRows(salaryRows, (item) => parseCalendarDate(item.date || item.dueDate)?.getTime() || 0);
  if (!rows.length) {
    table.innerHTML = `<tr><td colspan="12">No salary data yet. Upload your salary workbook or add an income entry.</td></tr>`;
  } else {
    const cell = (n) => escapeHTML(rupees0(n || 0));
    table.innerHTML = rows.map((item) => {
      const t = SLG.totals(item);
      const ok = t.itemised && t.balanced;
      const badge = ok
        ? `<span class="sl-ok" title="Earning lines add up to gross, and gross minus deductions equals net">✓ adds up</span>`
        : `<span class="sl-part" title="Earning lines explain ${Math.floor(t.coverage * 100)}% of gross${t.balanced ? "" : "; deductions do not explain the net pay"}">⚠ ${Math.floor(t.coverage * 100)}%${t.balanced ? "" : " · net?"}</span>`;
      const open = openSalaryRows.has(item.id);
      const id = escapeHTML(String(item.id));
      return `<tr>
        <td data-label="Month">${escapeHTML(formatMonth(item.date))}</td><td data-label="Person">${escapeHTML(item.person || "")}</td><td data-label="Organization">${escapeHTML(item.source || item.organization || "")}</td>
        <td data-label="Gross">${cell(t.gross)}</td><td data-label="Deductions">${cell(t.deductions || item.grossDeductions)}</td><td data-label="Net in-hand">${cell(t.net)}</td>
        <td data-label="PF">${cell(item.pf)}</td><td data-label="Prof. tax">${cell(item.professionalTax)}</td><td data-label="Tax / TDS">${cell(item.taxTds)}</td>
        <td data-label="Itemised">${badge}</td>
        <td data-label="Details"><button class="pf-link salary-detail-btn" type="button" data-id="${id}" aria-expanded="${open}">${open ? "Hide ▾" : "Show ▸"}</button></td>
        <td data-label="Action"><div class="actions-wrapper">
          <button class="action-btn edit-btn edit-income-btn" data-id="${id}" title="Edit entry">✏️</button>
          <button class="action-btn delete-btn delete-income-btn" data-id="${id}" title="Delete entry">🗑️</button></div></td></tr>${open ? `<tr class="sl-detail"><td colspan="12">${salaryDetailHTML(item)}</td></tr>` : ""}`;
    }).join("");
  }
  renderSalaryStatutory(salaryRows);
}

/**
 * Import the standard salary ledger workbook (sheet "Ledger"): rows are matched on person + employer + month, so importing twice
 * changes nothing the second time. Shows what would be added and changed and asks before touching anything.
 */
async function importSalaryLedgerFile(file) {
  if (!file) return;
  await ensureXlsx();
  if (!window.XLSX) { toast("The spreadsheet reader could not load. Check your connection and try again.", "error"); return; }
  let rows;
  try {
    const wb = window.XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    const sheet = wb.Sheets[wb.SheetNames.find((n) => /^ledger$/i.test(n.trim()))];
    if (!sheet) { toast('This file has no sheet called "Ledger". Use the standard salary ledger workbook.', "error"); return; }
    rows = window.XLSX.utils.sheet_to_json(sheet, { defval: "" });
  } catch (err) { toast("That file could not be read as a spreadsheet.", "error"); return; }
  const parsed = SLG.fromLedgerRows(rows);
  if (!parsed.records.length) { toast(parsed.rejected.length ? `No rows imported: ${parsed.rejected.length} did not add up (first: ${parsed.rejected[0].reasons[0]}).` : "No payslip rows found in this file.", "error"); return; }
  const plan = SLG.planImport(state.income, parsed.records);
  if (!plan.adds.length && !plan.updates.length) { toast(`Nothing to change: all ${plan.same} matching rows already agree with the ledger.`); return; }
  const sample = plan.updates.slice(0, 6).map((u) => `${u.key.split("|").slice(1).join(" ")}: ${Object.entries(u.changes).filter(([f]) => ["grossEarnings", "netSalary", "taxTds", "pf", "professionalTax"].includes(f)).map(([f, [a, b]]) => `${f} ${a} → ${b}`).join(", ") || "itemised lines added"}`).join("\n");
  const msg = `Import salary ledger?\n\n• ${plan.adds.length} month(s) to add\n• ${plan.updates.length} month(s) to update\n• ${plan.same} already agree\n• ${plan.untouched.length} existing row(s) not in the ledger stay as they are\n• ${parsed.skipped.length} ledger row(s) skipped (no payslip), ${parsed.rejected.length} rejected (did not add up)${plan.conflicts.length ? `\n• ${plan.conflicts.length} month(s) skipped: more than one row exists` : ""}\n\nFirst changes:\n${sample}`;
  if (!confirm(msg)) return;
  state.income = SLG.applyPlan(state.income, plan, () => `inc-${generateUUID()}`);
  renderExpensesOnly();
  toast(`Salary ledger imported: ${plan.adds.length} added, ${plan.updates.length} updated.`);
  saveData(true, "income");
}

// The rules of the Expenses tab (grouping, filtering, sorting, paging) live in expenses-core.js; this file only draws them.
const expenseDeps = () => ({ monthKey: toMonthKey, num: toNumber, category: catOf });

function getExpenseMonthIndex() {
  // Tied to the list it was made from: data that arrives by sync or import is a new list, so the old index is never shown for it.
  const list = state.expenses, size = (list || []).length, c = expenseMonthIndexCache;
  if (c && c.list === list && c.size === size) return c.index;
  expenseMonthIndexCache = { list, size, index: window.LifeLedgerExpenses.monthIndex(list, expenseDeps()) };
  return expenseMonthIndexCache.index;
}

function listExpenseMonths() {
  return window.LifeLedgerExpenses.listMonths(getExpenseMonthIndex());
}

function renderExpenseExplorer(refreshMonthList = true) {
  const monthSelect = document.getElementById("expenseMonthSelect");
  const summary = document.getElementById("expenseMonthSummary");
  const categoryList = document.getElementById("expenseCategoryBreakdown");
  const table = document.getElementById("expenseTable");
  const pageInfo = document.getElementById("expensePageInfo");
  const months = listExpenseMonths();

  if (!monthSelect || !table) return;

  if (refreshMonthList) {
    monthSelect.innerHTML = "";
    if (months.length === 0) {
      monthSelect.innerHTML = `<option value="">No expenses yet</option>`;
      activeExpenseMonth = "";
    } else {
      months.forEach((key) => {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = formatMonthKeyLabel(key);
        monthSelect.append(option);
      });
      activeExpenseMonth = window.LifeLedgerExpenses.pickMonth(months, activeExpenseMonth);
      monthSelect.value = activeExpenseMonth;
    }
  }

  if (!activeExpenseMonth) {
    if (summary) summary.innerHTML = `<div class="empty-state">Upload your expense sheet or add entries.</div>`;
    if (categoryList) categoryList.innerHTML = "";
    renderRows(table, [], () => [], "No expenses for this month.", 5);
    if (pageInfo) pageInfo.textContent = "";
    return;
  }

  const bucket = getExpenseMonthIndex().get(activeExpenseMonth);
  const allRows = bucket?.rows || [];

  const searchInput = document.getElementById("expenseSearchInput");
  const view = window.LifeLedgerExpenses.monthView(allRows, {
    owner: activeExpenseOwner, search: searchInput ? searchInput.value : "", page: activeExpensePage, pageSize: EXPENSE_PAGE_SIZE,
    normalizeOwner, category: catOf, num: toNumber, time: (item) => parseCalendarDate(item.date || item.dueDate)?.getTime() || 0,
  });
  const { total, categories, pageRows, totalPages } = view;
  activeExpensePage = view.page;

  if (summary) {
    const txnCount = view.count, avg = view.average, topCatName = view.top.name, topCatVal = view.top.value;
    summary.innerHTML = `
      <article class="metric-card compact-metric">
        <div class="label">Month total (${activeExpenseOwner})</div>
        <div class="value">${formatINR(total)}</div>
        <div class="hint">${txnCount} transactions</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">Avg per entry</div>
        <div class="value">${formatINR(avg)}</div>
        <div class="hint">${formatMonthKeyLabel(activeExpenseMonth)}</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">Top category</div>
        <div class="value">${escapeHTML(topCatName)}</div>
        <div class="hint">${formatINR(topCatVal)}</div>
      </article>
    `;
  }

  if (categoryList) {
    categoryList.innerHTML = "";
    const topCategories = categories.slice(0, 8);
    if (topCategories.length === 0) {
      categoryList.innerHTML = `<div class="empty-state">No categories this month.</div>`;
    } else {
      topCategories.forEach(([category, value]) => {
        const row = document.createElement("div");
        row.className = "stack-row";
        row.innerHTML = `
          <div>
            <div class="stack-title">${escapeHTML(category)}</div>
            <div class="stack-meta">${Math.round((value / Math.max(1, total)) * 100)}% of month</div>
          </div>
          <div class="stack-value">${formatINR(value)}</div>
        `;
        categoryList.append(row);
      });
    }
  }

  renderRows(
    table,
    pageRows,
    (item) => [
      formatDate(item.date),
      item.category,
      item.paidBy,
      formatINR(item.amount),
      item.note,
      `<div class="actions-wrapper">
        <button class="action-btn edit-btn edit-expense-btn" data-id="${item.id}" title="Edit entry">✏️</button>
        <button class="action-btn delete-btn delete-expense-btn" data-id="${item.id}" title="Delete entry">🗑️</button>
      </div>`
    ],
    "No expenses for this month.",
    6
  );

  if (pageInfo) {
    pageInfo.textContent = view.count
      ? `Page ${activeExpensePage + 1} of ${totalPages} • showing ${pageRows.length} of ${view.count}`
      : "";
  }
}

function topCategoryName(categories = {}) {
  const entry = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  return entry?.[0] || "-";
}

function topCategoryAmount(categories = {}) {
  const entry = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  return entry?.[1] || 0;
}

function formatMonthKeyLabel(key) {
  const [year, month] = String(key).split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return key;
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function syncHoldingsOwnerPills() {
  document.querySelectorAll("[data-holdings-owner]").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.holdingsOwner === activeHoldingsOwner);
  });
}

function renderHoldingsTabs() {
  syncHoldingsOwnerPills();
  renderLiabilities(); // the owner tabs on the Liabilities screen filter this list too
  renderMutualFundsPanel();
  renderStockHoldingsPanel();
  renderUsStockHoldingsPanel();
  renderSimpleAssets();
  renderGold();
  if (activeMfView === "insights") {
    renderMfInsightsPanel();
  }
}

function renderMutualFundsPanel() {
  const summary = document.getElementById("mfOwnerSummary");
  const table = document.getElementById("mutualFundTable");
  if (!table) return;
  const tableEl = table.closest("table");
  const targetThead = tableEl ? tableEl.querySelector("thead") : null;

  // Update the "NAV as of …" label in the panel header
  const navDateEl = document.getElementById("navDateLabel");
  if (navDateEl) {
    const sampleWithDate = state.mutualFunds.find(t => t.navDate);
    navDateEl.textContent = sampleWithDate?.navDate ? `NAV: ${sampleWithDate.navDate}` : '';
  }

  const deps = mfPanelDeps();
  const rows = MFP.panelRows(state.mutualFunds, activeHoldingsOwner, matchHoldingsOwner);
  const { invested, current, gain, roi, xirr: portfolioXirr, oneDayChange, oneDayHasPrev, oneDayPct } = MFP.portfolio(rows, deps);

  // ── Monthly SIP Budget ──────────────────────────────────────
  const now = new Date(deps.now);
  const monthName = now.toLocaleString('en-IN', { month: 'long' });
  const { invested: sipInvestedThisMonth, target: sipTarget, remaining: sipRemaining, pct: sipPct, isBehind, daysRemaining, targetKey: sipTargetKey } =
    MFP.sipBudget(state.mutualFunds, activeHoldingsOwner, state.mfMonthlyTarget, deps);

  if (summary) {
    const navDateLabel = (() => {
      const sampleNav = state.mutualFunds.find(t => t.navDate);
      return sampleNav?.navDate ? `NAV as of ${sampleNav.navDate}` : 'Live NAV';
    })();

    const dayChangeColor = oneDayChange >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
    const dayChangeArrow = oneDayChange >= 0 ? '▲' : '▼';

    summary.innerHTML = `
      <article class="metric-card compact-metric">
        <div class="label">Invested (${activeHoldingsOwner})</div>
        <div class="value">${formatINR(invested)}</div>
        <div class="hint">${rows.length} transactions</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">Current value</div>
        <div class="value">${formatINR(current)}</div>
        <div class="hint">${formatINR(gain)} ${gain >= 0 ? 'gain 📈' : 'loss 📉'} &nbsp;·&nbsp; <span style="font-size:0.75em;opacity:0.7">${navDateLabel}</span></div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">Portfolio XIRR</div>
        <div class="value" style="color: ${portfolioXirr >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)'}">${portfolioXirr.toFixed(2)}%</div>
        <div class="hint">Overall ROI: ${formatPercent(roi)}</div>
      </article>
      <article class="metric-card compact-metric" style="border-left: 3px solid ${dayChangeColor}">
        <div class="label">1-Day Change</div>
        <div class="value" style="color: ${dayChangeColor}">${oneDayHasPrev ? `${dayChangeArrow} ${formatINR(Math.abs(oneDayChange))}` : '—'}</div>
        <div class="hint">${oneDayHasPrev ? `${oneDayChange >= 0 ? '+' : ''}${oneDayPct.toFixed(2)}% today` : 'Refresh NAVs to see'}</div>
      </article>
      <article class="metric-card compact-metric" style="border-left: 3px solid var(--brand)">
        <div class="label">${monthName} Budget</div>
        <div class="value">${formatINR(sipInvestedThisMonth)} <span style="font-size:0.65em;opacity:0.6">/ ${formatINR(sipTarget)}</span></div>
        <div class="sip-budget-bar"><div class="sip-budget-bar-fill ${isBehind ? 'behind' : ''}" style="width:${sipPct.toFixed(1)}%"></div></div>
        <div class="hint">
          ${sipRemaining > 0 ? `${formatINR(sipRemaining)} remaining · ${daysRemaining}d left` : '✅ Target reached!'}
          ${isBehind ? ' · ⚠ Behind pace' : ''}
          ${activeHoldingsOwner === 'Both' ? ` · <span class="sip-edit-target" data-owner="me" style="cursor:pointer;text-decoration:underline;opacity:0.7">Edit Me</span> · <span class="sip-edit-target" data-owner="wife" style="cursor:pointer;text-decoration:underline;opacity:0.7">Edit Wife</span>` : ` · <span class="sip-edit-target" data-owner="${sipTargetKey}" style="cursor:pointer;text-decoration:underline;opacity:0.7" title="Click to edit target">Edit target</span>`}
        </div>
      </article>
    `;

    // SIP target edit handler
    summary.querySelectorAll('.sip-edit-target').forEach(el => {
      el.addEventListener('click', (e) => {
        const ownerKey = e.target.dataset.owner;
        const currentTarget = state.mfMonthlyTarget?.[ownerKey] || 100000;
        const newVal = prompt(`Set monthly MF investment target for ${ownerKey === 'wife' ? 'Wife' : 'Me'}:`, currentTarget);
        if (newVal !== null && !isNaN(Number(newVal)) && Number(newVal) > 0) {
          if (!state.mfMonthlyTarget) state.mfMonthlyTarget = { me: 100000, wife: 100000 };
          state.mfMonthlyTarget[ownerKey] = Number(newVal);
          saveData(true);
          renderMutualFundsPanel();
          toast(`✓ ${ownerKey === 'wife' ? 'Wife' : 'Me'} monthly target set to ${formatINR(Number(newVal))}`);
        }
      });
    });
  }

  if (activeMfView === "holdings") {
    const holdings = MFP.holdings(rows, deps);

    // Apply user-selected sort (default: currentValue desc)
    const sortedHoldings = sortHoldings(holdings, mfSortCol, mfSortDir);

    const mfColumns = [
      ['fundName', 'Fund'], ['totalUnits', 'Units'], ['avgNav', 'Avg. NAV'],
      ['totalInvested', 'Invested'], ['latestNav', 'Latest NAV'], ['lowestNav30d', '30D Lowest'],
      ['', 'Invest Signal'], ['currentValue', 'Current Value'], ['dayChange', '1-Day Change'],
      ['gain', 'Gain / Loss'], ['xirr', 'XIRR']
    ];

    if (targetThead) {
      targetThead.innerHTML = buildSortableThead(mfColumns, mfSortCol, mfSortDir);
      bindSortableHeaders(targetThead, (col) => {
        if (mfSortCol === col) { mfSortDir = mfSortDir === 'asc' ? 'desc' : 'asc'; }
        else { mfSortCol = col; mfSortDir = 'desc'; }
        renderMutualFundsPanel();
      });
    }

    renderRows(
      table,
      sortedHoldings,
      (item) => [
        `<span>${escapeHTML(item.fundName)}${getNavTimingBadgeHtml(item.navVs30d)}</span>`,
        item.totalUnits.toFixed(3),
        formatINR(item.avgNav),
        formatINR(item.totalInvested),
        formatINR(item.latestNav),
        item.lowestNav30d !== null ? formatINR(item.lowestNav30d) : '<span style="opacity:0.4">—</span>',
        (() => {
          const signal = MFP.investSignal(item.latestNav, item.lowestNav30d);
          const badge = { low: ["badge-low", "🔥 Invest Today (30D Low)"], near: ["badge-below", "▼ Buy (Near Low)"], fair: ["badge-fair", "● Hold (Fair)"], high: ["badge-high", "▲ Wait (High NAV)"] }[signal];
          return badge ? `<span class="nav-timing-badge ${badge[0]}" style="margin:0;font-size:0.7rem;padding:2px 6px;">${badge[1]}</span>` : '<span style="opacity:0.4">—</span>';
        })(),
        formatINR(item.currentValue),
        (() => {
          if (item.dayChange === null) return '<span style="opacity:0.4">—</span>';
          const color = item.dayChange >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
          const arrow = item.dayChange >= 0 ? '▲' : '▼';
          return `<span style="color:${color};font-weight:600">${arrow} ${formatINR(Math.abs(item.dayChange))} <small>(${item.dayChange >= 0 ? '+' : ''}${item.dayChangePct.toFixed(2)}%)</small></span>`;
        })(),
        (() => {
          const color = item.gain >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
          return `<span style="color: ${color}; font-weight: 600;">${formatINR(item.gain)} (${formatPercent(item.roi)})</span>`;
        })(),
        (() => {
          const color = item.xirr >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
          return `<span style="color: ${color}; font-weight: 600;">${item.xirr.toFixed(2)}%</span>`;
        })()
      ],
      `No mutual funds for ${activeHoldingsOwner}.`,
      11
    );
  } else {
    if (targetThead) {
      targetThead.innerHTML = `
        <tr>
          <th>Date</th>
          <th>Fund</th>
          <th>Type</th>
          <th>Units</th>
          <th>Purchase NAV</th>
          <th>Invested</th>
          <th>Latest NAV</th>
          <th>Current Value</th>
          <th>Gain / Loss</th>
          <th>Owner</th>
          <th>Action</th>
        </tr>
      `;
    }

    renderRows(
      table,
      rows,
      (item) => {
        const isRedeem = isRedemption(item);
        const badgeCls = isRedeem ? "txn-type-badge txn-type-redemption" : "txn-type-badge txn-type-purchase";
        return [
          formatDate(item.purchaseDate || item.date),
          item.fundName,
          `<span class="${badgeCls}">${isRedeem ? "REDEMPTION" : "PURCHASE"}</span>`,
          item.units ? (isRedeem ? `<span style="color:var(--negative,#ef4444);font-weight:600">-${Number(item.units).toFixed(3)}</span>` : Number(item.units).toFixed(3)) : "-",
          item.nav ? formatINR(item.nav) : "-",
          isRedeem ? `<span style="color:var(--negative,#ef4444);font-weight:600">-${formatINR(item.invested)}</span>` : formatINR(item.invested),
          item.latestNav ? formatINR(item.latestNav) : (item.nav ? formatINR(item.nav) : "-"),
          formatINR(item.currentValue || item.invested),
          (() => {
            const inv = toNumber(item.invested);
            const cur = toNumber(item.currentValue || item.invested);
            const g = isRedeem ? -inv : cur - inv;
            const pct = inv ? (g / inv) * 100 : 0;
            const color = g >= 0 ? "var(--good)" : "var(--danger)";
            return `<span style="color: ${color}; font-weight: 600;">${formatINR(g)} (${formatPercent(pct)})</span>`;
          })(),
          item.owner || "Me",
          `<div class="actions-wrapper">
            <button class="action-btn edit-btn edit-mutualFund-btn" data-id="${item.id}" title="Edit entry">✏️</button>
            <button class="action-btn delete-btn delete-mutualFund-btn" data-id="${item.id}" title="Delete entry">🗑️</button>
          </div>`
        ];
      },
      `No mutual funds for ${activeHoldingsOwner}. Add a transaction or import a sheet.`,
      11
    );
  }
}

// ═══════════════════════════════════════════════════════════════
//  STOCK HOLDINGS — CSV Parser, Price Refresh, Render Panel
// ═══════════════════════════════════════════════════════════════

const STOCK_PRICE_CACHE_KEY = 'lifeLedgerStockPriceCache:v1';
const STOCK_PROXY_URL_KEY = 'lifeLedgerStockProxyUrl';
const USD_INR_CACHE_KEY = 'lifeLedgerUsdInrRate:v1';
const USD_INR_FALLBACK = 96.7;
let activeStockBroker = "All";

// Last known USD→INR rate (sync). Refreshed by refreshUsdInrRate() on every price refresh.
function getUsdInrRate() {
  let best = null;
  try {
    const cached = JSON.parse(localStorage.getItem(USD_INR_CACHE_KEY) || 'null');
    if (cached && cached.rate > 50 && cached.rate < 200) best = { rate: cached.rate, at: Number(cached.timestamp) || 0 };
  } catch {}
  try {
    const v = typeof state === 'object' && state && state.fx;
    if (v && v.usdInr > 50 && v.usdInr < 200) {
      const at = Date.parse(v.at) || 0;
      if (!best || at > best.at) best = { rate: v.usdInr, at };
    }
  } catch {}
  return best ? best.rate : USD_INR_FALLBACK;
}

// Live USD→INR: Apps Script proxy (?fx=1) first, then public CORS-friendly FX APIs.
async function refreshUsdInrRate() {
  const rawProxy = typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : null;
  const proxyUrl = rawProxy ? rawProxy.trim().replace(/^["']|["']$/g, '').replace(/\?+$/, '') : '';
  const sources = [];
  if (proxyUrl) {
    sources.push({ url: `${proxyUrl}${proxyUrl.includes('?') ? '&' : '?'}fx=1`, pick: d => d?.usdInr ?? d?.rate });
  }
  sources.push(
    { url: 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR', pick: d => d?.rates?.INR },
    { url: 'https://open.er-api.com/v6/latest/USD', pick: d => d?.rates?.INR }
  );
  for (const src of sources) {
    try {
      const res = await fetch(src.url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const rate = Number(src.pick(await res.json()));
      if (rate > 50 && rate < 200) {
        try { localStorage.setItem(USD_INR_CACHE_KEY, JSON.stringify({ rate, timestamp: Date.now() })); } catch {}
        try {
          if (typeof state === 'object' && state) {
            const prev = state.fx;
            if (!prev || Math.abs(prev.usdInr - rate) > 0.01 || Date.now() - (Date.parse(prev.at) || 0) > 6 * 3600000) {
              state.fx = { usdInr: rate, at: new Date().toISOString() };
              saveData(false);
            }
          }
        } catch {}
        return rate;
      }
    } catch {}
  }
  return getUsdInrRate();
}

// US stock holdings are stored in USD; net worth and totals are in INR.
function calcUsStockTotalValueINR() {
  return calcStockTotalValue(state.usstocks) * getUsdInrRate();
}

// No built-in holdings: this code is public, and a built-in list would be put back as if still owned whenever a person had no shares. Holdings come only from the household's own data.
const defaultStockHoldings = [];

let activeUsStockView = "holdings";
let activeUsStockBroker = "All";

// No built-in US holdings, for the same reason.
const defaultUsStockHoldings = [];

let activeExerciseYear = new Date().getFullYear();
let activeExerciseMonth = new Date().getMonth();
let activeActivityFilter = "all";
let selectedChartMetric = "calories";
let editActivityId = null;

// No built-in body measurements: they are private, and come only from the household's own data.
const defaultBodyMetrics = [];

function normalizeHeaderKey(str) {
  if (!str) return '';
  return String(str)
    .replace(/^\uFEFF/, '') // Strip UTF-8 BOM
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ') // Convert all punctuation, slashes, currency symbols to space
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim();
}

const STOCK_HEADER_ALIASES = {
  symbol: [
    "symbol ticker",
    "symbol/ticker",
    "trading symbol ticker",
    "trading symbol",
    "stock symbol",
    "symbol",
    "ticker",
    "instrument",
    "code",
    "scrip",
    "security"
  ],
  company: [
    "company name",
    "company",
    "security name",
    "stock name",
    "name",
    "description"
  ],
  quantity: [
    "quantity",
    "qty.",
    "qty",
    "net qty",
    "shares",
    "units",
    "no of shares",
    "number of shares"
  ],
  avgPrice: [
    "avg buy price",
    "average buy price",
    "avg price",
    "average price",
    "avg cost",
    "avg. cost",
    "average cost",
    "buy price",
    "purchase price",
    "cost price"
  ],
  currentPrice: [
    "current price",
    "cmp",
    "ltp",
    "last price",
    "market price",
    "closing price",
    "nav",
    "rate"
  ],
  invested: [
    "total invested",
    "investment amount",
    "buy value",
    "total cost",
    "purchase value",
    "invested"
  ],
  currentValue: [
    "current value",
    "cur val",
    "cur. val",
    "closing value",
    "market value"
  ],
  purchaseDate: [
    "purchase date",
    "buy date",
    "date",
    "trade date",
    "transaction date"
  ],
  exchange: [
    "exchange name",
    "exchange",
    "market name",
    "market type"
  ],
  category: [
    "category",
    "asset type",
    "type"
  ],
  demat: [
    "broker demat",
    "broker/demat",
    "broker",
    "demat",
    "platform",
    "source"
  ],
  owner: [
    "owner",
    "person",
    "paid by",
    "portfolio",
    "holder"
  ],
  notes: [
    "notes",
    "note",
    "remarks",
    "isin"
  ]
};

function pickFieldValue(row, headers, aliasList) {
  if (!row || !headers || !aliasList) return '';
  
  // 1. Exact match on normalized header
  for (const alias of aliasList) {
    const normAlias = normalizeHeaderKey(alias);
    for (const h of headers) {
      if (normalizeHeaderKey(h) === normAlias) {
        const val = row[h];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }
  
  // 2. Word boundary / Substring match for multi-word aliases
  for (const alias of aliasList) {
    const normAlias = normalizeHeaderKey(alias);
    if (!normAlias || normAlias.length <= 4 || !normAlias.includes(' ')) continue;
    for (const h of headers) {
      const normH = normalizeHeaderKey(h);
      if (normH.includes(normAlias)) {
        const val = row[h];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }
  
  return '';
}

function pickFieldNum(row, headers, aliasList) {
  const valStr = pickFieldValue(row, headers, aliasList);
  if (!valStr) return 0;
  return toNumber(valStr);
}

function parseCSVDate(dateStr) {
  if (!dateStr) return todayISO();
  const str = String(dateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  
  const match = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (match) {
    let [, p1, p2, year] = match;
    p1 = p1.padStart(2, '0');
    p2 = p2.padStart(2, '0');
    if (year.length === 2) {
      year = (Number(year) > 50 ? '19' : '20') + year;
    }
    const day = Number(p1) > 12 || (Number(p1) <= 31 && Number(p2) <= 12) ? p1 : p2;
    const month = day === p1 ? p2 : p1;
    return `${year}-${month}-${day}`;
  }
  
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }
  return todayISO();
}

function detectBrokerFromHeaders(headers) {
  const norm = headers.map(normalizeHeaderKey);
  
  if (norm.some(x => x.includes('net qty')) || (norm.some(x => x.includes('avg price')) && norm.some(x => x.includes('ltp')))) return 'Upstox';
  if (norm.some(x => x === 'instrument') && norm.some(x => x.includes('avg cost'))) return 'Zerodha';
  if (norm.some(x => x === 'isin') && norm.some(x => x.includes('average buy price'))) return 'Groww';
  if (norm.some(x => x.includes('market price')) && norm.some(x => x.includes('stock name'))) return 'INDmoney';
  if (norm.some(x => x.includes('symbol ticker')) || (norm.some(x => x.includes('company name')) && norm.some(x => x.includes('broker demat')))) return 'LifeLedger';
  return 'Generic';
}

function parseBrokerStockCSV(csvText, ownerOverride) {
  const parsed = parseCSV(csvText);
  if (!parsed || parsed.length === 0) return { broker: 'Unknown', entries: [], warnings: ['CSV file is empty or could not be parsed.'] };
  
  const headers = Object.keys(parsed[0]);
  const broker = detectBrokerFromHeaders(headers);
  
  console.log("[Stock Importer] Detected Broker Format:", broker);
  console.log("[Stock Importer] CSV Headers:", headers);
  
  const entries = [];
  const warnings = [];
  
  for (let i = 0; i < parsed.length; i++) {
    const row = parsed[i];
    console.log("[Stock Importer] CSV Row:", row);
    
    let rawOwner = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.owner);
    let symbol = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.symbol);
    let company = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.company);
    let qty = pickFieldNum(row, headers, STOCK_HEADER_ALIASES.quantity);
    let avgPrice = pickFieldNum(row, headers, STOCK_HEADER_ALIASES.avgPrice);
    let currentPrice = pickFieldNum(row, headers, STOCK_HEADER_ALIASES.currentPrice);
    let currentValue = pickFieldNum(row, headers, STOCK_HEADER_ALIASES.currentValue);
    let purchaseDateRaw = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.purchaseDate);
    let exchange = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.exchange) || 'NSE';
    let catRaw = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.category) || 'Stock';
    let demat = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.demat) || (broker !== 'Generic' && broker !== 'LifeLedger' ? broker : '');
    let notes = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.notes);
    let invested = 0;

    // Special check for INDmoney / formatted invested string like "10 × 170"
    const investedRaw = pickFieldValue(row, headers, STOCK_HEADER_ALIASES.invested);
    if (investedRaw && /[×x\*]/.test(investedRaw)) {
      const parts = investedRaw.split(/[×x\*]/).map(s => toNumber(s.trim()));
      if (parts[0] && parts[1]) {
        if (!qty) qty = parts[0];
        if (!avgPrice) avgPrice = parts[1];
        invested = parts[0] * parts[1];
      }
    } else if (investedRaw) {
      invested = toNumber(investedRaw);
    }
    
    // Check if any field contains an ISIN code (Groww places ISIN in notes)
    const isinCand = [notes, symbol, company].find(c => c && /^IN[EF0-9][A-Z0-9]{7,}$/i.test(String(c).trim()));
    const effectiveIsin = isinCand ? String(isinCand).trim().toUpperCase() : '';
    if (effectiveIsin) {
      const isinInfo = getIsinMapping(effectiveIsin);
      if (isinInfo) {
        symbol = isinInfo.symbol;
        if (!company || /^IN[EF0-9][A-Z0-9]{7,}$/i.test(company) || company === symbol) {
          company = isinInfo.company;
        }
        if (isinInfo.category) catRaw = isinInfo.category;
      }
    }

    // Resolve symbol using standard NSE resolver
    if (symbol || company || effectiveIsin) {
      symbol = resolveNseSymbol(symbol, company, effectiveIsin);
    }

    // Fallbacks and derived values
    if (!symbol && company) {
      symbol = company.split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    }
    if (!company && symbol) {
      company = symbol;
    }
    
    // Clean symbol suffix like -EQ, -BE
    if (symbol) {
      symbol = symbol.toUpperCase().replace(/\s*-EQ$/i, '').replace(/\s*-BE$/i, '').replace(/[^A-Z0-9\&\.\-]/gi, '').trim();
    }
    
    // Validate minimum data requirement
    if (!symbol && !company && !qty && !invested) {
      console.warn(`[Stock Importer] Row ${i + 1} skipped: missing symbol, company, and quantity`, row);
      warnings.push(`Row ${i + 1}: Skipped due to missing stock name or quantity.`);
      continue;
    }

    if (!invested && qty && avgPrice) {
      invested = qty * avgPrice;
    }
    if (!avgPrice && qty && invested) {
      avgPrice = invested / qty;
    }
    if (!currentPrice) {
      currentPrice = avgPrice;
    }
    if (!currentValue) {
      currentValue = qty ? (qty * currentPrice) : invested;
    }

    const category = catRaw.toUpperCase().includes('ETF') ? 'ETF' : 'Stock';
    const owner = (rawOwner && ['Me', 'Wife', 'Both'].includes(normalizeOwner(rawOwner))) 
      ? normalizeOwner(rawOwner) 
      : (ownerOverride || 'Me');
    const purchaseDate = parseCSVDate(purchaseDateRaw);

    const entry = {
      id: `stk-${generateUUID()}`,
      owner,
      symbol: symbol || 'UNKNOWN',
      company: company || 'Stock',
      exchange: exchange.toUpperCase(),
      category,
      quantity: qty,
      avgPrice,
      currentPrice,
      invested,
      currentValue,
      demat: demat || (broker !== 'Generic' && broker !== 'LifeLedger' ? broker : 'Demat'),
      transactionType: 'BUY',
      purchaseDate,
      notes,
    };

    console.log("[Stock Importer] Mapped Holding:", entry);
    entries.push(entry);
  }

  return { broker, entries, warnings };
}

function initStockCSVImport() {
  const importBtn = document.getElementById('importStockCSVBtn');
  const modal = document.getElementById('stockImportModal');
  const fileInput = document.getElementById('stockCSVFileInput');
  const ownerSelect = document.getElementById('stockCSVOwner');
  const brokerBadge = document.getElementById('stockCSVBrokerBadge');
  const preview = document.getElementById('stockCSVPreview');
  const importAllBtn = document.getElementById('stockCSVImportBtn');
  
  if (!importBtn || !modal) return;
  
  let pendingEntries = [];
  
  importBtn.addEventListener('click', () => {
    modal.hidden = false;
    fileInput.value = '';
    preview.innerHTML = '';
    brokerBadge.innerHTML = '';
    pendingEntries = [];
  });
  
  modal.querySelector('[data-close-modal]')?.addEventListener('click', () => {
    modal.hidden = true;
  });
  
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    const owner = ownerSelect.value;
    const result = parseBrokerStockCSV(text, owner);
    pendingEntries = result.entries;
    
    const brokerColors = { Upstox: '#6b21a8', Zerodha: '#2563eb', Groww: '#16a34a', INDmoney: '#0d9488', Generic: '#6b7280' };
    brokerBadge.innerHTML = `<span style="display:inline-block;padding:4px 12px;border-radius:20px;background:${brokerColors[result.broker] || '#6b7280'};color:white;font-size:0.8rem;font-weight:600;">📊 Detected: ${result.broker}</span> <span style="opacity:0.6;font-size:0.8rem;margin-left:8px;">${result.entries.length} entries found</span>`;
    
    if (result.entries.length > 0) {
      let html = '<table style="width:100%;font-size:0.78rem;"><thead><tr><th>Symbol</th><th>Company</th><th>Qty</th><th>Avg Price</th><th>Invested</th><th>CMP</th><th>Current Value</th><th>P&L</th></tr></thead><tbody>';
      result.entries.forEach(e => {
        const pl = (e.currentValue || 0) - (e.invested || 0);
        const plColor = pl >= 0 ? '#22c55e' : '#ef4444';
        html += `<tr><td style="font-weight:600">${escapeHTML(e.symbol)}</td><td>${escapeHTML(e.company)}</td><td>${e.quantity}</td><td>${formatINR(e.avgPrice)}</td><td>${formatINR(e.invested)}</td><td>${formatINR(e.currentPrice)}</td><td>${formatINR(e.currentValue)}</td><td style="color:${plColor};font-weight:600">${formatINR(pl)}</td></tr>`;
      });
      html += '</tbody></table>';
      preview.innerHTML = html;
    } else {
      preview.innerHTML = '<p style="opacity:0.5;text-align:center;padding:20px;">No stock entries parsed. Check the file format.</p>';
    }
  });
  
  ownerSelect.addEventListener('change', () => {
    pendingEntries.forEach(e => e.owner = ownerSelect.value);
  });
  
  importAllBtn.addEventListener('click', async () => {
    if (pendingEntries.length === 0) { toast('No entries to import.'); return; }
    let addedCount = 0, updatedCount = 0;
    pendingEntries.forEach(newEntry => {
      const existingIdx = state.stocks.findIndex(s => 
        s.symbol && newEntry.symbol && 
        s.symbol.toUpperCase() === newEntry.symbol.toUpperCase() && 
        s.owner === newEntry.owner && s.demat === newEntry.demat
      );
      if (existingIdx !== -1) {
        const existing = state.stocks[existingIdx];
        existing.quantity = newEntry.quantity;
        existing.avgPrice = newEntry.avgPrice;
        existing.currentPrice = newEntry.currentPrice;
        existing.invested = newEntry.invested;
        existing.currentValue = newEntry.currentValue;
        existing.company = newEntry.company || existing.company;
        existing.category = newEntry.category || existing.category;
        updatedCount++;
      } else {
        state.stocks.push(newEntry);
        addedCount++;
      }
    });
    await saveData(true, 'stock');
    renderStockHoldingsPanel();
    renderAll();
    modal.hidden = true;
    toast(`✅ Stock import: ${addedCount} added, ${updatedCount} updated`);
  });
}

function getStockPriceCache() {
  try { return JSON.parse(localStorage.getItem(STOCK_PRICE_CACHE_KEY)) || {}; } catch { return {}; }
}
// Merge-on-write: the Indian, US and gold refreshes run in parallel, so a plain overwrite let
// whichever finished last erase the others' prices. Newest timestamp wins per symbol.
function saveStockPriceCache(cache) {
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(STOCK_PRICE_CACHE_KEY)) || {}; } catch {}
  const merged = { ...stored };
  Object.entries(cache || {}).forEach(([key, entry]) => {
    const current = stored[key];
    if (!current || toNumber(entry?.timestamp) >= toNumber(current?.timestamp)) merged[key] = entry;
  });
  localStorage.setItem(STOCK_PRICE_CACHE_KEY, JSON.stringify(merged));
}
function isStockPriceStale(cached) {
  if (!cached || !cached.timestamp) return true;
  const age = Date.now() - cached.timestamp;
  if (age > 4 * 60 * 60 * 1000) return true;
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  if (ist.getHours() >= 16 && ist.getHours() < 23) {
    const cacheDate = new Date(cached.timestamp);
    const cacheIST = new Date(cacheDate.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    if (cacheIST.getHours() < 16) return true;
  }
  return false;
}

// Helper to robustly extract price details from any Google Apps Script or Proxy response structure
function parseStockProxyPrice(data, symbol) {
  if (!data || !symbol) return null;
  const sym = String(symbol).toUpperCase().replace(/\s*-EQ$/i, '').trim();
  const lowerSym = sym.toLowerCase();

  let entry = null;

  // 1. Unwrap data if nested inside data/result/quotes/items
  const container = (data && typeof data === 'object') ? (data.data || data.result || data.quotes || data.items || data) : data;

  // 2. Direct object key match
  if (container && typeof container === 'object' && !Array.isArray(container)) {
    const candidates = [
      sym,
      lowerSym,
      symbol,
      `NASDAQ:${sym}`,
      `NYSE:${sym}`,
      `NYSEARCA:${sym}`,
      `NSE:${sym}`,
      `BOM:${sym}`,
      `${sym}.NS`,
      `${sym}.BO`
    ];
    for (const key of candidates) {
      if (container[key] !== undefined && container[key] !== null) {
        entry = container[key];
        break;
      }
    }
    // Case-insensitive key search if candidate not found directly
    if (entry === null || entry === undefined) {
      for (const [k, v] of Object.entries(container)) {
        const cleanK = String(k).toUpperCase().replace(/^(NASDAQ|NYSE|NYSEARCA|NSE|BOM):/, '').replace(/\.(NS|BO)$/i, '').trim();
        if (cleanK === sym) {
          entry = v;
          break;
        }
      }
    }
  } else if (Array.isArray(container)) {
    // 3. Array of objects match
    entry = container.find(item => {
      const itemSym = String(item?.symbol || item?.ticker || item?.scrip || item?.name || '').toUpperCase().replace(/^(NASDAQ|NYSE|NYSEARCA|NSE|BOM):/, '').replace(/\.(NS|BO)$/i, '').trim();
      return itemSym === sym;
    });
  }

  if (entry === null || entry === undefined) return null;

  // 4. Extract price value and associated metadata
  let price = 0;
  let prevClose = 0;
  let change = 0;
  let changePct = 0;
  let source = 'proxy';
  let dateStr = new Date().toLocaleDateString('en-US');

  if (typeof entry === 'number') {
    price = entry;
    prevClose = entry;
  } else if (typeof entry === 'string') {
    price = toNumber(entry);
    prevClose = price;
  } else if (typeof entry === 'object') {
    if (entry.error && (!entry.price || toNumber(entry.price) <= 0)) {
      return null;
    }
    const rawPrice = entry.price ?? entry.regularMarketPrice ?? entry.currentPrice ?? entry.lastSalePrice ?? entry.lastPrice ?? entry.close ?? entry.l ?? entry.c ?? entry.value;
    price = toNumber(rawPrice);
    if (price <= 0) return null;

    change = toNumber(entry.change ?? entry.netChange ?? entry.d);

    const rawPrev = entry.prevClose ?? entry.previousClose ?? entry.closeyest ?? entry.chartPreviousClose ?? entry.pc;
    if (rawPrev !== undefined && rawPrev !== null && toNumber(rawPrev) > 0) {
      prevClose = toNumber(rawPrev);
      if (!change) change = price - prevClose;
    } else if (change) {
      prevClose = Number((price - change).toFixed(4));
    } else {
      prevClose = price;
    }

    changePct = toNumber(entry.changePct ?? entry.percentageChange ?? entry.changepct ?? entry.dp) || (prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(4)) : 0);
    source = entry.source || 'proxy';
    dateStr = entry.date || entry.lastTradeTimestamp || dateStr;
  }

  if (price <= 0) return null;

  return {
    price,
    prevClose,
    change,
    changePct,
    source,
    date: dateStr,
    company: entry?.company || null,
    isin: entry?.isin || null,
    category: entry?.category || null
  };
}

async function fetchStockPriceSingleSymbolFast(symbol, isUS = false) {
  const cleanSym = String(symbol).toUpperCase().replace(/\s*-EQ$/i, '').trim();
  const exchangeSym = isUS ? cleanSym : getExchangeTicker(cleanSym);
  const yahooSymbol = isUS ? cleanSym : (exchangeSym.endsWith('.NS') || exchangeSym.endsWith('.BO') ? exchangeSym : `${exchangeSym}.NS`);

  // 1. If proxy URL is configured in settings, query proxy for single symbol first
  const rawProxy = typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : null;
  const proxyUrl = rawProxy ? rawProxy.trim().replace(/^["']|["']$/g, '').replace(/\?+$/, '') : null;
  if (proxyUrl) {
    try {
      const sep = proxyUrl.includes('?') ? '&' : '?';
      const mkt = isUS ? '&market=US' : '';
      const url = `${proxyUrl}${sep}symbols=${encodeURIComponent(cleanSym)}&symbol=${encodeURIComponent(cleanSym)}${mkt}`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (resp.ok) {
        const data = await resp.json();
        const parsed = parseStockProxyPrice(data, cleanSym);
        if (parsed && parsed.price > 0) {
          return {
            currentPrice: parsed.price,
            prevClose: parsed.prevClose,
            source: parsed.source || 'proxy',
            exchangeSymbol: exchangeSym
          };
        }
      }
    } catch {}
  }

  // 2. Yahoo Chart straight from the browser (no third-party relay sites: they would see which securities you hold)
  const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1d`;
  const yahooUrl2 = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1d`;
  const gateways = [yahooUrl, yahooUrl2];

  for (const url of gateways) {
    try {
      const resp = await fetch(url, {
        headers: { 'Accept': 'application/json, text/plain, */*' },
        signal: AbortSignal.timeout(6000)
      });
      if (!resp.ok) continue;
      const text = await resp.text();
      let data = null;
      try {
        data = JSON.parse(text);
        if (data && typeof data.contents === 'string') {
          data = JSON.parse(data.contents);
        }
      } catch {
        const jsonStart = text.indexOf('{');
        if (jsonStart >= 0) {
          try {
            data = JSON.parse(text.slice(jsonStart));
            if (data && typeof data.contents === 'string') data = JSON.parse(data.contents);
          } catch {}
        }
      }
      const meta = data?.chart?.result?.[0]?.meta;
      if (meta && Number(meta.regularMarketPrice) > 0) {
        return {
          currentPrice: Number(meta.regularMarketPrice),
          prevClose: Number(meta.previousClose || meta.chartPreviousClose || meta.regularMarketPrice),
          source: 'yahoo-chart',
          exchangeSymbol: exchangeSym
        };
      }
    } catch {}
  }

  // 3. Fallback: check cached prices if available
  const cache = getStockPriceCache();
  const cached = cache[cleanSym] || cache[exchangeSym];
  if (cached && cached.price > 0) {
    return {
      currentPrice: cached.price,
      prevClose: cached.prevClose || cached.price,
      source: 'cache-fallback',
      exchangeSymbol: exchangeSym
    };
  }

  return null;
}

async function fetchIndianStockPriceFallback(symbol) {
  return fetchStockPriceSingleSymbolFast(symbol, false);
}

async function refreshStockPrices(force = false, silent = false) {
  // First ensure all stocks with raw ISIN codes are resolved to proper symbols and company names
  await autoResolveUnknownIsinStocks().catch(e => console.warn('[Stock Prices] Auto-resolve error:', e));

  const rawProxy = typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : null;
  const proxyUrl = rawProxy ? rawProxy.trim().replace(/^["']|["']$/g, '').replace(/\?+$/, '') : null;
  const symbolGroups = {};
  (state.stocks || []).forEach(s => {
    if (!s.symbol && !s.company) return;
    let sym = String(s.symbol || s.company).toUpperCase().replace(/\s*-EQ$/i, '').trim();
    // Extra safety: if symbol still looks like an ISIN, resolve from master map
    if (/^IN[EF0-9][A-Z0-9]{7,}$/i.test(sym)) {
      const info = getIsinMapping(sym);
      if (info && info.symbol) {
        s.symbol = info.symbol;
        if (!s.company || /^IN[EF0-9][A-Z0-9]{7,}$/i.test(s.company)) s.company = info.company;
        sym = info.symbol;
      }
    }
    if (!symbolGroups[sym]) symbolGroups[sym] = [];
    symbolGroups[sym].push(s);
  });
  const uniqueSymbols = Object.entries(symbolGroups)
    .filter(([, items]) => items.some(s => toNumber(s.quantity) > 0))
    .map(([sym]) => sym);
  if (uniqueSymbols.length === 0) {
    if (!silent) toast('No stock symbols to refresh.');
    return 0;
  }

  const cache = getStockPriceCache();
  const now = Date.now();
  const needsFetch = force || uniqueSymbols.some(s => isStockPriceStale(cache[s]) || isStockPriceStale(cache[getExchangeTicker(s)]));
  if (!needsFetch) {
    updateStocksFromCache();
    renderStockHoldingsPanel();
    if (!silent) toast('Stock prices are up to date.');
    return 0;
  }

  // Build query symbols mapping exchange tickers and aliases
  const querySet = new Set();
  const aliasMap = {}; // exchangeTicker -> Set of original symbols
  uniqueSymbols.forEach(sym => {
    const exSym = getExchangeTicker(sym);
    querySet.add(exSym);
    if (!aliasMap[exSym]) aliasMap[exSym] = new Set();
    aliasMap[exSym].add(sym);
    if (!aliasMap[sym]) aliasMap[sym] = new Set();
    aliasMap[sym].add(exSym);
  });
  const symbolsToQuery = Array.from(querySet);

  if (force) {
    symbolsToQuery.forEach(sym => {
      if (cache[sym]) cache[sym].timestamp = 0;
    });
    saveStockPriceCache(cache);
  }

  if (!silent) toast('🔄 Refreshing stock prices via Google Proxy…');
  let updatedCount = 0;
  let failedSymbols = [...uniqueSymbols];

  // Helper to store price data in cache under all aliases
  function setCacheItem(symKey, priceData, source) {
    const cleanKey = symKey.toUpperCase().replace(/\s*-EQ$/i, '').trim();
    const exKey = getExchangeTicker(cleanKey);
    const targetKeys = new Set([cleanKey, exKey, ...(aliasMap[cleanKey] || []), ...(aliasMap[exKey] || [])]);
    const cacheEntry = {
      price: toNumber(priceData.price || priceData.currentPrice),
      prevClose: toNumber(priceData.prevClose) || toNumber(priceData.price || priceData.currentPrice),
      change: toNumber(priceData.change),
      changePct: toNumber(priceData.changePct),
      timestamp: now,
      date: priceData.date || new Date().toLocaleDateString('en-IN'),
      source: source || priceData.source || 'proxy',
    };
    targetKeys.forEach(k => {
      cache[k] = cacheEntry;
    });
  }

  // Strategy 1: Google Apps Script Proxy URL (with generous 30s timeout)
  if (proxyUrl) {
    try {
      const sep = proxyUrl.includes('?') ? '&' : '?';
      const symList = encodeURIComponent(symbolsToQuery.join(','));
      const url = `${proxyUrl}${sep}symbols=${symList}&symbol=${symList}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (response.ok) {
        const data = await response.json();
        for (const symQuery of symbolsToQuery) {
          const sym = symQuery.toUpperCase().replace(/\s*-EQ$/i, '').trim();
          const parsed = parseStockProxyPrice(data, sym);
          if (!parsed || parsed.price <= 0) continue;

          setCacheItem(sym, parsed, parsed.source || 'proxy');
          updatedCount++;

          // Dynamic ISIN metadata caching from proxy response
          const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;
          const cleanIsin = parsed.isin || (isinPattern.test(sym) ? sym : null);
          if (cleanIsin && parsed.symbol && parsed.company) {
            const res = {
              symbol: parsed.symbol.toUpperCase().replace(/\s*-EQ$/i, '').trim(),
              company: parsed.company,
              category: parsed.category || (/BEES|ETF|GOLD|SILVER|NIFTY/i.test(parsed.symbol) ? 'ETF' : 'Stock')
            };
            saveResolvedIsin(cleanIsin, res);
            if (res.symbol !== sym) {
              setCacheItem(res.symbol, parsed, parsed.source || 'proxy');
            }
          }
        }
        failedSymbols = uniqueSymbols.filter(s => {
          const ex = getExchangeTicker(s);
          return (!cache[s] || !cache[s].price) && (!cache[ex] || !cache[ex].price);
        });
      } else {
        console.warn(`[Stock Prices] Custom proxy returned ${response.status}. Falling back...`);
      }
    } catch (err) {
      console.warn('[Stock Prices] Custom proxy fetch failed:', err.message);
    }
  }

  // Strategy 2: Fast Cache Fallback for failed / un-fetched symbols
  if (failedSymbols.length > 0) {
    failedSymbols.forEach(sym => {
      const exSym = getExchangeTicker(sym);
      const cached = cache[sym] || cache[exSym];
      if (cached && cached.price > 0) {
        setCacheItem(sym, cached, cached.source || 'cache');
      }
    });
  }

  if (updatedCount > 0) {
    saveStockPriceCache(cache);
    const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;
    state.stocks.forEach(s => {
      const rawSym = String(s.symbol || '').toUpperCase().trim();
      const rawComp = String(s.company || '').toUpperCase().trim();
      const rawIsin = String(s.isin || '').toUpperCase().trim();

      // Check if stock has raw ISIN as symbol or company
      if (isinPattern.test(rawSym) || isinPattern.test(rawComp) || isinPattern.test(rawIsin)) {
        const isinCode = (isinPattern.test(rawIsin) && rawIsin) ||
                         (isinPattern.test(rawSym) && rawSym) ||
                         (isinPattern.test(rawComp) && rawComp);
        const info = getIsinMapping(isinCode);
        if (info && info.symbol) {
          s.symbol = info.symbol;
          if (!s.company || isinPattern.test(s.company)) {
            s.company = info.company;
          }
          s.category = info.category || s.category;
          s.isin = isinCode;
        }
      }

      if (!s.symbol) return;
      const sym = s.symbol.toUpperCase().replace(/\s*-EQ$/i, '').trim();
      const exSym = getExchangeTicker(sym);
      const cached = cache[sym] || cache[exSym] || (s.isin ? cache[s.isin] : null);
      if (cached && cached.price) {
        s.currentPrice = cached.price;
        s.prevClose = cached.prevClose;
        s.priceDate = cached.date;
        const qty = toNumber(s.quantity);
        s.currentValue = qty > 0 ? (qty * cached.price) : 0;
      }
    });
    await saveData(true);
    renderStockHoldingsPanel();
    if (!silent) toast(`✅ Updated prices for ${updatedCount} stocks`);
    return updatedCount;
  } else {
    updateStocksFromCache();
    renderStockHoldingsPanel();
    const hasCached = uniqueSymbols.some(s => cache[s]?.price > 0 || cache[getExchangeTicker(s)]?.price > 0);
    if (!silent) {
      if (hasCached) {
        toast('ℹ️ Using latest cached stock prices (live feed unreachable).');
      } else {
        toast('⚠️ Price refresh could not reach stock API. Check network connection.');
      }
    }
    return 0;
  }
}

function updateStocksFromCache() {
  const cache = getStockPriceCache();
  if (Object.keys(cache).length === 0) return;
  const isinPattern = /^IN[EF0-9][A-Z0-9]{7,}$/i;
  (state.stocks || []).forEach(s => {
    if (!s.symbol && !s.company) return;
    let sym = String(s.symbol || s.company).toUpperCase().replace(/\s*-EQ$/i, '').trim();
    // If symbol or company still looks like an ISIN code, resolve it
    if (isinPattern.test(sym) || isinPattern.test(s.company || '') || isinPattern.test(s.isin || '')) {
      const isinToResolve = (isinPattern.test(s.isin || '') && s.isin) ||
                            (isinPattern.test(sym) && sym) ||
                            (isinPattern.test(s.company || '') && s.company);
      const info = getIsinMapping(isinToResolve);
      if (info && info.symbol) {
        s.symbol = info.symbol;
        if (!s.company || isinPattern.test(s.company)) {
          s.company = info.company;
        }
        s.category = info.category || s.category;
        s.isin = isinToResolve;
        sym = info.symbol;
      }
    }
    const exSym = getExchangeTicker(sym);
    const cached = cache[sym] || cache[exSym] || cache[s.symbol] || (s.isin ? cache[s.isin] : null);
    if (cached && cached.price) {
      s.currentPrice = cached.price;
      s.prevClose = cached.prevClose;
      s.priceDate = cached.date;
      const isSell = ['SELL', 'S', 'SOLD'].includes(String(s.transactionType || '').toUpperCase());
      s.currentValue = isSell ? 0 : (toNumber(s.quantity) * cached.price);
    }
  });
}

function renderStockHoldingsPanel() {
  const summary = document.getElementById("stocksOwnerSummary");
  const table = document.getElementById("stocksTable");
  if (!table) return;
  const tableEl = table.closest("table");
  const targetThead = tableEl ? tableEl.querySelector("thead") : null;

  const priceDateEl = document.getElementById("stockPriceDateLabel");
  if (priceDateEl) {
    const sampleWithDate = state.stocks.find(s => s.priceDate);
    priceDateEl.textContent = sampleWithDate?.priceDate ? `Prices: ${sampleWithDate.priceDate}` : '';
  }

  renderTradeExtras("stocks", table, activeStockView === "txns");
  if (activeStockView === "txns" && TH) { renderTradeList("stocks", table, targetThead, summary); return; }

  const rows = STP.panelRows(state.stocks, activeHoldingsOwner, activeStockBroker, matchHoldingsOwner);

  const hasRichData = rows.some(s => s.symbol || s.company);

  const holdings = STP.indianHoldings(rows, { num: toNumber, isinInfo: getIsinMapping, exchangeTicker: getExchangeTicker, cache: getStockPriceCache() });
  const sm = STP.summary(holdings);
  const shares = STP.groupHoldings(holdings);
  const { invested: totalInvested, current: totalCurrentValue, count: buyCount, oneDayChange, hasOneDay: hasOneDayData, gain: totalUnrealizedGain, gainPct: totalUnrealizedPct } = sm;

  // Render Summary Cards
  if (summary) {
    const gainColor = totalUnrealizedGain >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
    const dayChangeColor = oneDayChange >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
    const dayChangeArrow = oneDayChange >= 0 ? '▲' : '▼';
    const oneDayPct = sm.oneDayPct;

    summary.innerHTML = `
      <article class="metric-card compact-metric">
        <div class="label">💰 Invested (${activeHoldingsOwner})</div>
        <div class="value">${formatINR(totalInvested)}</div>
        <div class="hint">${shares.filter((s) => s.totalQty > 0).length} shares · ${buyCount} buys</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">📈 Current Value</div>
        <div class="value">${formatINR(totalCurrentValue)}</div>
        <div class="hint">Live &amp; Sheet Values</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">📊 Overall P&L</div>
        <div class="value" style="color: ${gainColor}">${formatINR(totalUnrealizedGain)}</div>
        <div class="hint" style="color: ${gainColor}">${totalUnrealizedGain >= 0 ? '+' : ''}${totalUnrealizedPct.toFixed(2)}% total return</div>
      </article>
      <article class="metric-card compact-metric" style="border-left: 3px solid ${dayChangeColor}">
        <div class="label">📉 1-Day Change</div>
        <div class="value" style="color: ${dayChangeColor}">${hasOneDayData ? `${dayChangeArrow} ${formatINR(Math.abs(oneDayChange))}` : '—'}</div>
        <div class="hint">${hasOneDayData ? `${oneDayChange >= 0 ? '+' : ''}${oneDayPct.toFixed(2)}% today` : 'Refresh prices to see'}</div>
      </article>
    `;
  }

  // Render Table Rows
  const sortedStockHoldings = sortHoldings(shares, stockSortCol, stockSortDir);

  const stockColumns = [
    ['symbol', 'Symbol'], ['company', 'Company'], ['totalQty', 'Qty'],
    ['avgPrice', 'Avg Price'], ['totalInv', 'Invested'], ['currentPrice', 'CMP / LTP'],
    ['currentValue', 'Current Value'], ['dayChange', '1-Day Chg'], ['gain', 'Overall P&L'], ['demat', 'Broker']
  ];

  if (targetThead) {
    targetThead.innerHTML = buildSortableThead(stockColumns, stockSortCol, stockSortDir);
    bindSortableHeaders(targetThead, (col) => {
      if (stockSortCol === col) { stockSortDir = stockSortDir === 'asc' ? 'desc' : 'asc'; }
      else { stockSortCol = col; stockSortDir = 'desc'; }
      renderStockHoldingsPanel();
    });
  }

  renderRows(table, sortedStockHoldings, (item) => [
    `<span style="font-weight:600">${escapeHTML(item.symbol)}</span>${item.category === 'ETF' ? ' <span style="background:var(--brand);color:white;padding:1px 5px;border-radius:4px;font-size:0.65rem;vertical-align:middle">ETF</span>' : ''}`,
    textCell(item.company),
    item.totalQty.toFixed(item.totalQty % 1 === 0 ? 0 : 2),
    formatINR(item.avgPrice),
    formatINR(item.totalInv),
    formatINR(item.currentPrice),
    formatINR(item.currentValue),
    (() => {
      if (item.dayChange === null) return '<span style="opacity:0.4">—</span>';
      const color = item.dayChange >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
      const arrow = item.dayChange >= 0 ? '▲' : '▼';
      const pctStr = item.dayChangePct !== null ? ` (${item.dayChange >= 0 ? '+' : ''}${item.dayChangePct.toFixed(2)}%)` : '';
      return `<span style="color:${color};font-weight:600">${arrow} ${formatINR(Math.abs(item.dayChange))}<small>${pctStr}</small></span>`;
    })(),
    (() => {
      const color = item.gain >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
      return `<span style="color:${color};font-weight:600">${formatINR(item.gain)} (${item.gain >= 0 ? '+' : ''}${item.gainPct.toFixed(2)}%)</span>`;
    })(),
    textCell(item.demat)
  ], `No stock holdings for ${activeHoldingsOwner}. Import a sheet or add entries manually.`, 10);
  addBuyDateRows(table, sortedStockHoldings);
}

// Which shares are showing their buy dates: kept so a price refresh does not close them.
const openShares = new Set();

function buyDatesHTML(share) {
  const several = new Set(share.lots.map((l) => l.owner)).size > 1;
  const day = (l) => (l.buyDateKnown ? new Date(l.buyDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "Date not known");
  const lines = share.lots.map((l) => {
    const tone = l.gain >= 0 ? "var(--positive, #22c55e)" : "var(--negative, #ef4444)";
    const who = [several ? (matchHoldingsOwner(l.owner, "Wife") ? "Archana" : "Prafful") : "", l.demat].filter(Boolean).join(" · ");
    return `<li><span><strong>${escapeHTML(day(l))}</strong><small>${escapeHTML(who)}</small></span>` +
      `<span>${l.totalQty.toFixed(l.totalQty % 1 === 0 ? 0 : 2)} × ${formatINR(l.avgPrice)}<small>${formatINR(l.totalInv)}</small></span>` +
      `<span style="color:${tone}">${l.gain >= 0 ? "+" : ""}${formatINR(l.gain)}<small>${l.gain >= 0 ? "+" : ""}${l.gainPct.toFixed(2)}%</small></span></li>`;
  });
  return `<ul class="buy-dates">${lines.join("")}</ul>`;
}

// Tapping a share's line opens its buys underneath it.
function addBuyDateRows(table, shares) {
  if (!shares.length) return;
  [...table.rows].forEach((tr, i) => {
    const share = shares[i];
    const symbol = tr.cells[0];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "share-toggle";
    button.append(...symbol.childNodes);
    const count = document.createElement("small");
    count.textContent = `${share.lots.length} buy${share.lots.length === 1 ? "" : "s"}`;
    button.append(" ", count);
    symbol.append(button);
    tr.classList.add("share-row");

    const detail = document.createElement("tr");
    detail.className = "share-buys";
    const cell = document.createElement("td");
    cell.colSpan = 10;
    detail.append(cell);
    tr.after(detail);

    const show = (open) => {
      if (open && !cell.firstChild) cell.innerHTML = buyDatesHTML(share);
      detail.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
    };
    show(openShares.has(share.key));
    tr.addEventListener("click", () => {
      const open = detail.hidden;
      if (open) openShares.add(share.key); else openShares.delete(share.key);
      show(open);
    });
  });
}

function formatUSD(num) {
  const n = toNumber(num);
  const text = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (n < 0 && text !== '0.00' ? '-$' : '$') + text;   // the minus goes before the dollar sign
}

async function refreshUsStockPrices(force = false, silent = false) {
  const rawProxy = typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : null;
  const proxyUrl = rawProxy ? rawProxy.trim().replace(/^["']|["']$/g, '').replace(/\?+$/, '') : null;
  const allStocks = state.usstocks || [];
  // Group by symbol and apply FIFO to only refresh prices for positions we still hold
  const usSymbolGroups = {};
  allStocks.forEach(s => {
    if (!s.symbol) return;
    const sym = s.symbol.toUpperCase().trim();
    if (!usSymbolGroups[sym]) usSymbolGroups[sym] = [];
    usSymbolGroups[sym].push(s);
  });
  const uniqueSymbols = Object.entries(usSymbolGroups)
    .filter(([, items]) => items.some(s => toNumber(s.quantity) > 0))
    .map(([sym]) => sym);
  if (uniqueSymbols.length === 0) {
    if (!silent) toast('No US stocks found to refresh.');
    return 0;
  }
  const cache = getStockPriceCache();
  const now = Date.now();

  // Skip if cache is fresh (< 1 hour) and not forced
  if (!force && uniqueSymbols.every(sym => cache[sym] && (now - cache[sym].timestamp < 3600000))) {
    updateUsStocksFromCache();
    renderUsStockHoldingsPanel();
    return 0;
  }

  // If force refresh, clear stale timestamps so we actually refetch
  if (force) {
    uniqueSymbols.forEach(sym => {
      if (cache[sym]) cache[sym].timestamp = 0;
    });
    saveStockPriceCache(cache);
  }

  if (!silent) toast('🔄 Refreshing US stock prices…');
  let updatedCount = 0;
  let failedSymbols = [...uniqueSymbols];

  // ─── Strategy 1: Google Apps Script proxy with market=US hint ───────────
  if (proxyUrl) {
    try {
      const sep = proxyUrl.includes('?') ? '&' : '?';
      const symList = encodeURIComponent(uniqueSymbols.join(','));
      const url = `${proxyUrl}${sep}symbols=${symList}&symbol=${symList}&market=US`;
      console.log('[US Stocks] Fetching from proxy:', url);
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (response.ok) {
        const data = await response.json();
        console.log('[US Stocks] Proxy response:', JSON.stringify(data).slice(0, 1000));

        failedSymbols = [];
        for (const sym of uniqueSymbols) {
          const parsed = parseStockProxyPrice(data, sym);
          if (!parsed || parsed.price <= 0) {
            failedSymbols.push(sym);
            continue;
          }
          cache[sym] = {
            price: parsed.price,
            prevClose: parsed.prevClose,
            change: parsed.change,
            changePct: parsed.changePct,
            timestamp: now,
            date: parsed.date,
            source: parsed.source || 'proxy',
          };
          updatedCount++;
        }
      } else {
        console.warn(`[US Stocks] Proxy returned status ${response.status}`);
      }
    } catch (err) {
      console.warn('[US Stocks] Proxy failed:', err.message);
      // All symbols remain in failedSymbols for fallback
    }
  }

  // ─── Strategy 2: Resilient Live Fallback for any symbols not resolved by proxy ─────────
  if (failedSymbols.length > 0) {
    const remainingFailed = [];
    for (const sym of failedSymbols) {
      try {
        const fallback = await fetchUsStockPriceFallback(sym);
        if (fallback && fallback.currentPrice > 0) {
          const entry = {
            price: fallback.currentPrice,
            prevClose: fallback.prevClose || fallback.currentPrice,
            change: fallback.currentPrice - (fallback.prevClose || fallback.currentPrice),
            changePct: (fallback.prevClose && fallback.prevClose > 0)
              ? Number((((fallback.currentPrice - fallback.prevClose) / fallback.prevClose) * 100).toFixed(4)) : 0,
            timestamp: now,
            date: new Date().toLocaleDateString('en-US'),
            source: fallback.source || 'fallback',
          };
          cache[sym] = entry;
          cache[sym.toLowerCase()] = entry;
          cache[`NASDAQ:${sym}`] = entry;
          cache[`NYSE:${sym}`] = entry;
          cache[`NYSEARCA:${sym}`] = entry;
          cache[`${sym}.US`] = entry;
          updatedCount++;
        } else {
          remainingFailed.push(sym);
        }
      } catch (e) {
        remainingFailed.push(sym);
      }
    }
    failedSymbols = remainingFailed;
  }

  // ─── Apply to state ────────────────────────────────────────────────────
  if (updatedCount > 0) {
    saveStockPriceCache(cache);
    state.usstocks.forEach(s => {
      if (!s.symbol) return;
      const sym = s.symbol.toUpperCase().trim();
      const cached = cache[sym] || cache[`NASDAQ:${sym}`] || cache[`NYSE:${sym}`] || cache[`NYSEARCA:${sym}`] || cache[`${sym}.US`] || cache[sym.toLowerCase()];
      if (cached && cached.price) {
        s.currentPrice = cached.price;
        s.prevClose = cached.prevClose || cached.price;
        s.priceDate = cached.date;
        const isSell = ['SELL', 'S', 'SOLD'].includes(String(s.transactionType || '').toUpperCase());
        s.currentValue = isSell ? 0 : Number((toNumber(s.quantity) * cached.price).toFixed(2));
      }
    });
    await saveData(true);
    renderUsStockHoldingsPanel();
    const priceDate = cache[uniqueSymbols[0]]?.date || 'now';
    const source = cache[uniqueSymbols[0]]?.source || 'proxy';
    const failMsg = failedSymbols.length > 0 ? ` (${failedSymbols.join(', ')} failed)` : '';
    if (!silent) toast(`✅ Updated ${updatedCount}/${uniqueSymbols.length} US stocks (${priceDate}, via ${source})${failMsg}`);
    return updatedCount;
  } else {
    updateUsStocksFromCache();
    await saveData(true);
    renderUsStockHoldingsPanel();
    const hasCached = uniqueSymbols.some(sym => (cache[sym]?.price > 0 || cache[`NASDAQ:${sym}`]?.price > 0));
    if (!silent) {
      if (hasCached) {
        toast('ℹ️ Using latest cached US stock prices.');
      } else {
        toast('⚠️ Could not fetch US stock prices. Check proxy URL in Settings or try again later.');
      }
    }
    return 0;
  }
}

async function fetchUsStockPriceFallback(symbol) {
  return fetchStockPriceSingleSymbolFast(symbol, true);
}

function updateUsStocksFromCache() {
  const cache = getStockPriceCache();
  if (Object.keys(cache).length === 0) return;
  (state.usstocks || []).forEach(s => {
    if (!s.symbol) return;
    const sym = s.symbol.toUpperCase().trim();
    const cached = cache[sym] || cache[`NASDAQ:${sym}`] || cache[`NYSE:${sym}`] || cache[`NYSEARCA:${sym}`] || cache[`${sym}.US`] || cache[sym.toLowerCase()];
    if (cached && cached.price) {
      s.currentPrice = cached.price;
      s.prevClose = cached.prevClose || cached.price;
      s.priceDate = cached.date;
      const isSell = ['SELL', 'S', 'SOLD'].includes(String(s.transactionType || '').toUpperCase());
      s.currentValue = isSell ? 0 : Number((toNumber(s.quantity) * cached.price).toFixed(2));
    }
  });
}

function renderUsStockHoldingsPanel() {
  const summary = document.getElementById("usstocksOwnerSummary");
  const table = document.getElementById("usstocksTable");
  if (!table) return;
  const tableEl = table.closest("table");
  const targetThead = tableEl ? tableEl.querySelector("thead") : null;

  renderTradeExtras("usstocks", table, activeUsStockView === "txns");
  if (activeUsStockView === "txns" && TH) { renderTradeList("usstocks", table, targetThead, summary); return; }

  const rows = STP.panelRows(state.usstocks, activeHoldingsOwner, activeUsStockBroker, matchHoldingsOwner);

  const hasRichData = rows.some(s => s.symbol || s.company);

  const holdings = STP.usHoldings(rows, { num: toNumber, cache: typeof getStockPriceCache === 'function' ? getStockPriceCache() : {} });
  const sm = STP.summary(holdings);
  const { invested: totalInvestedUSD, current: totalCurrentValueUSD, count: heldSymbolCount, oneDayChange: oneDayChangeUSD, hasOneDay: hasOneDayDataUSD, gain: totalUnrealizedGainUSD, gainPct: totalUnrealizedPct } = sm;

  if (summary) {
    const gainColor = totalUnrealizedGainUSD >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
    const dayChangeColor = oneDayChangeUSD >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
    const dayChangeArrow = oneDayChangeUSD >= 0 ? '▲' : '▼';
    const oneDayPct = sm.oneDayPct;

    summary.innerHTML = `
      <article class="metric-card compact-metric">
        <div class="label">💰 Invested (${activeHoldingsOwner})</div>
        <div class="value">${formatUSD(totalInvestedUSD)}</div>
        <div class="hint">${heldSymbolCount} US holdings</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">📈 Current Value</div>
        <div class="value">${formatUSD(totalCurrentValueUSD)}</div>
        <div class="hint">Live USD prices</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">📊 Overall P&L</div>
        <div class="value" style="color: ${gainColor}">${formatUSD(totalUnrealizedGainUSD)}</div>
        <div class="hint" style="color: ${gainColor}">${totalUnrealizedGainUSD >= 0 ? '+' : ''}${totalUnrealizedPct.toFixed(2)}% total return</div>
      </article>
      <article class="metric-card compact-metric" style="border-left: 3px solid ${dayChangeColor}">
        <div class="label">📉 1-Day Change</div>
        <div class="value" style="color: ${dayChangeColor}">${hasOneDayDataUSD ? `${dayChangeArrow} ${formatUSD(Math.abs(oneDayChangeUSD))}` : '—'}</div>
        <div class="hint">${hasOneDayDataUSD ? `${oneDayChangeUSD >= 0 ? '+' : ''}${oneDayPct.toFixed(2)}% today` : 'Refresh prices to see'}</div>
      </article>
    `;
  }

  const sortedUsHoldings = sortHoldings(holdings, usStockSortCol, usStockSortDir);

  const usStockColumns = [
    ['symbol', 'Symbol'], ['company', 'Company'], ['totalQty', 'Qty'],
    ['avgPrice', 'Avg Price ($)'], ['totalInv', 'Invested ($)'], ['currentPrice', 'Price ($)'],
    ['currentValue', 'Current Value ($)'], ['dayChange', '1-Day Chg ($)'], ['gain', 'Overall P&L ($)'], ['demat', 'Broker']
  ];

  if (targetThead) {
    targetThead.innerHTML = buildSortableThead(usStockColumns, usStockSortCol, usStockSortDir);
    bindSortableHeaders(targetThead, (col) => {
      if (usStockSortCol === col) { usStockSortDir = usStockSortDir === 'asc' ? 'desc' : 'asc'; }
      else { usStockSortCol = col; usStockSortDir = 'desc'; }
      renderUsStockHoldingsPanel();
    });
  }

  renderRows(table, sortedUsHoldings, (item) => [
    `<span style="font-weight:600">${escapeHTML(item.symbol)}</span>${item.category === 'ETF' ? ' <span style="background:var(--brand);color:white;padding:1px 5px;border-radius:4px;font-size:0.65rem;vertical-align:middle">ETF</span>' : ''}`,
    textCell(item.company),
    item.totalQty < 1 ? item.totalQty.toFixed(6) : item.totalQty.toFixed(2),
    formatUSD(item.avgPrice),
    formatUSD(item.totalInv),
    formatUSD(item.currentPrice),
    formatUSD(item.currentValue),
    (() => {
      if (item.dayChange === null) return '<span style="opacity:0.4">—</span>';
      const color = item.dayChange >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
      const arrow = item.dayChange >= 0 ? '▲' : '▼';
      const pctStr = item.dayChangePct !== null ? ` (${item.dayChange >= 0 ? '+' : ''}${item.dayChangePct.toFixed(2)}%)` : '';
      return `<span style="color:${color};font-weight:600">${arrow} ${formatUSD(Math.abs(item.dayChange))}<small>${pctStr}</small></span>`;
    })(),
    (() => {
      const color = item.gain >= 0 ? 'var(--positive, #22c55e)' : 'var(--negative, #ef4444)';
      return `<span style="color:${color};font-weight:600">${formatUSD(item.gain)} (${item.gain >= 0 ? '+' : ''}${item.gainPct.toFixed(2)}%)</span>`;
    })(),
    textCell(item.demat),
  ], `No US stock holdings for ${activeHoldingsOwner}. Import a sheet or add entries manually.`, 10);
}

// Lists held assets that still have no live price, so a new purchase never fails silently.
// Judged on what the holding actually shows (a fetched price / NAV), not on cache internals.
function reportUnpricedHoldings() {
  const problems = [];
  const nowMs = Date.now();

  const mfByFund = {};
  (state.mutualFunds || []).forEach(t => {
    const key = `${t.fundName || 'Unknown'}|${t.owner || 'Me'}`;
    (mfByFund[key] = mfByFund[key] || []).push(t);
  });
  Object.entries(mfByFund).forEach(([key, txns]) => {
    if (!(calcMfCostBasis(txns).netUnits > 0)) return;
    const name = key.split('|')[0];
    const navISO = navDateToISO(txns.find(t => t.navDate)?.navDate);
    if (!navISO) {
      problems.push({ type: 'Mutual fund', name, hint: 'no NAV fetched — add its ISIN or AMFI scheme code (edit the fund)' });
    } else if (nowMs - new Date(`${navISO}T00:00:00Z`).getTime() > 10 * 24 * 3600 * 1000) {
      problems.push({ type: 'Mutual fund', name, hint: `NAV is stale (${navISO})` });
    }
  });

  const check = (list, isUS, label) => {
    const groups = {};
    (list || []).forEach(s => {
      const sym = String(s.symbol || s.company || '').toUpperCase().replace(/\s*-EQ$/i, '').trim();
      if (sym) (groups[sym] = groups[sym] || []).push(s);
    });
    Object.entries(groups).forEach(([sym, txns]) => {
      if (!(calcStockCostBasis(txns).netQty > 0)) return;
      if (!txns.some(t => t.priceDate)) {
        problems.push({ type: label, name: sym, hint: isUS ? 'no price fetched — check the ticker (renamed/delisted?)' : 'no price fetched — check the symbol or add the ISIN' });
      }
    });
  };
  check(state.stocks, false, 'Stock');
  check(state.usstocks, true, 'US stock');
  return problems;
}

async function refreshAllLivePrices(force = true) {
  toast('🔄 Refreshing all live prices (Mutual Funds, Indian Stocks, US Stocks & Gold)…');
  const results = { mf: 0, stocks: 0, usstocks: 0, gold: 0 };
  document.body.classList.add("prices-refreshing");   // drives the shimmer on the headline numbers
  try {
    await refreshUsdInrRate();
  
    const promises = [
      (async () => {
        if (typeof refreshMutualFundNAVs === 'function') {
          results.mf = await refreshMutualFundNAVs(force, true).catch(e => { console.warn('[Refresh All] MF NAV error:', e); return 0; });
        }
      })(),
      (async () => {
        if (typeof refreshStockPrices === 'function') {
          results.stocks = await refreshStockPrices(force, true).catch(e => { console.warn('[Refresh All] Indian Stock price error:', e); return 0; });
        }
      })(),
      (async () => {
        if (typeof refreshUsStockPrices === 'function') {
          results.usstocks = await refreshUsStockPrices(force, true).catch(e => { console.warn('[Refresh All] US Stock price error:', e); return 0; });
        }
      })(),
      (async () => {
        if (typeof fetchLiveGoldPrice === 'function') {
          results.gold = await fetchLiveGoldPrice(force).catch(e => { console.warn('[Refresh All] Gold price error:', e); return 0; });
        }
      })()
    ];

    await Promise.allSettled(promises);
  } finally {
    document.body.classList.remove("prices-refreshing");
  }
  recalculateGoldHoldingsValues();
  renderAll();
  try {
    if (typeof recordDailyNetWorthSnapshot === 'function') {
      recordDailyNetWorthSnapshot({ source: "refresh-all" });
    }
  } catch (e) {
    console.warn('[Refresh All] Snapshot error:', e);
  }
  if (typeof renderNetWorthHistory === 'function') {
    renderNetWorthHistory();
  }
  syncWatchlistToProxy().then(() => backfillNetWorthFromLedger()).then(() => finalizeRecentNetWorthDays({ toast: false })).catch(e => console.warn('[Ledger] sync error:', e));

  const unpriced = reportUnpricedHoldings();
  if (unpriced.length > 0) {
    const names = unpriced.slice(0, 5).map(p => `${p.name} (${p.type})`).join(', ');
    toast(`⚠️ ${unpriced.length} holding${unpriced.length > 1 ? 's' : ''} could not be priced: ${names}${unpriced.length > 5 ? '…' : ''}. Check Log for details.`);
    unpriced.forEach(p => addSystemLog(`Unpriced ${p.type}: ${p.name} — ${p.hint}`, "warn", "Prices"));
  }

  const cur22k = getCaratGoldRate("22K");
  if (unpriced.length === 0) toast(`✅ All prices refreshed! Portfolio updated across Mutual Funds, Stocks, US Stocks & Gold (22K: ₹${cur22k ? cur22k.toFixed(2) : '13709'}/g)`);
  return results;
}

const SIMPLE_ASSET_TABS = [
  { kind: "fd", stateKey: "fd", summaryId: "fdOwnerSummary", tableId: "fdTable", label: "FD" },
  { kind: "epf", stateKey: "epf", summaryId: "epfOwnerSummary", tableId: "epfTable", label: "EPF" },
  { kind: "bonds", stateKey: "bonds", summaryId: "bondsOwnerSummary", tableId: "bondsTable", label: "Bond" },
  { kind: "ppf", stateKey: "ppf", summaryId: "ppfOwnerSummary", tableId: "ppfTable", label: "PPF" },
  { kind: "silver", stateKey: "silver", summaryId: "silverOwnerSummary", tableId: "silverTable", label: "Silver" },
  { kind: "crypto", stateKey: "crypto", summaryId: "cryptoOwnerSummary", tableId: "cryptoTable", label: "Crypto" },
  { kind: "banksaving", stateKey: "banksaving", summaryId: "banksavingOwnerSummary", tableId: "banksavingTable", label: "Bank Saving" },
  { kind: "others", stateKey: "others", summaryId: "othersOwnerSummary", tableId: "othersTable", label: "Other Asset" },
];

function renderSimpleAssets() {
  SIMPLE_ASSET_TABS.forEach(({ kind, stateKey, summaryId, tableId, label }) => {
    const summary = document.getElementById(summaryId);
    const table = document.getElementById(tableId);
    if (!table) return;

    const rows = (state[stateKey] || [])
      .filter((item) => matchHoldingsOwner(item.owner || item.paidBy, activeHoldingsOwner))
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalValue = rows.reduce((total, row) => total + toNumber(row.value), 0);

    if (summary) {
      summary.innerHTML = `
        <article class="metric-card compact-metric">
          <div class="label">Current value (${activeHoldingsOwner})</div>
          <div class="value">${formatINR(totalValue)}</div>
          <div class="hint">${rows.length} ${rows.length === 1 ? "entry" : "entries"}</div>
        </article>
      `;
    }

    renderRows(
      table,
      rows,
      (item) => [
        item.date ? formatDate(item.date) : "-",
        item.owner || item.paidBy || "Me",
        formatINR(item.value),
        item.note || "-",
        `<div class="actions-wrapper">
          <button class="action-btn edit-btn edit-simple-asset-btn" data-kind="${kind}" data-id="${item.id}" title="Edit entry">✏️</button>
          <button class="action-btn delete-btn delete-simple-asset-btn" data-kind="${kind}" data-id="${item.id}" title="Delete entry">🗑️</button>
        </div>`
      ],
      `No entries found for ${label}.`,
      5
    );
  });
}

function calcMfTotalValue(mfList) {
  const mfByFund = {};
  (mfList || []).forEach((t) => {
    const key = `${t.fundName || "Unknown"}|${t.owner || 'Me'}`;
    if (!mfByFund[key]) mfByFund[key] = { txns: [], latestNav: t.latestNav || t.nav || 0 };
    mfByFund[key].txns.push(t);
    if (t.latestNav) mfByFund[key].latestNav = toNumber(t.latestNav);
  });
  return Object.entries(mfByFund).reduce((total, [, fund]) => {
    const netUnits = calcMfCostBasis(fund.txns).netUnits;
    return total + Math.max(0, netUnits) * fund.latestNav;
  }, 0);
}

function calcStockTotalValue(stockList) {
  const cache = typeof getStockPriceCache === 'function' ? getStockPriceCache() : {};
  const groups = {};
  (stockList || []).forEach((s) => {
    if (!s.symbol && !s.company) return;
    const key = `${(s.symbol || s.company || 'Unknown').toUpperCase()}|${s.owner || 'Me'}|${s.demat || ''}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(s);
  });
  return Object.entries(groups).reduce((total, [, txns]) => {
    const basis = calcStockCostBasis(txns);
    if (basis.netQty <= 0) return total;
    const itemWithPrice = txns.find(t => toNumber(t.currentPrice) > 0);
    const rawSym = (txns[0].symbol || txns[0].company || '').toUpperCase().trim();
    const cached = cache[rawSym] || cache[`NASDAQ:${rawSym}`] || cache[`NYSE:${rawSym}`] || cache[`NYSEARCA:${rawSym}`] || cache[`${rawSym}.US`] || cache[rawSym.toLowerCase()];
    const price = toNumber(itemWithPrice ? itemWithPrice.currentPrice : (cached ? cached.price : (txns[0].avgPrice || 0)));
    return total + (basis.netQty * price);
  }, 0);
}

// One gold item's value: what was typed, else its weight at today's rate for its carat
function goldItemValue(item) {
  const val = toNumber(item.value);
  if (val > 0) return val;
  const weight = toNumber(item.weightGrams || item.weight);
  if (weight > 0) return Number((weight * getCaratGoldRate(item.carat)).toFixed(2));
  return 0;
}

function calcGoldTotalValue() {
  return (state.gold || []).reduce((total, item) => total + goldItemValue(item), 0);
}

function investmentHoldingsTotal() {
  return getNetWorthSummary().totalAssets;
}


// Resolve a collection from the CURRENT state (state can be swapped by a sync refresh while a
// form is open, so arrays captured earlier may be stale).
function getLiveCollection(kind) {
  const keys = {
    expense: "expenses", income: "income", asset: "assets", liability: "liabilities",
    mutualFund: "mutualFunds", stock: "stocks", fd: "fd", epf: "epf", bonds: "bonds", ppf: "ppf",
    gold: "gold", silver: "silver", crypto: "crypto", usstocks: "usstocks", banksaving: "banksaving",
    others: "others", goal: "goals", task: "tasks", study: "studies", workout: "workouts", habit: "habits",
  };
  const key = keys[kind];
  if (!key) return null;
  if (!Array.isArray(state[key])) state[key] = [];
  return state[key];
}

// Liabilities/assets feed net worth: keep today's history record in step immediately
// instead of waiting for the next price refresh.
function refreshNetWorthRecord(source) {
  try {
    recordDailyNetWorthSnapshot({ source: "edit-" + source });
  } catch (err) {
    console.warn("[NetWorth] could not refresh today's record:", err);
  }
}

function bindLiabilityActions() {
  document.addEventListener("click", async (event) => {
    const pay = event.target.closest(".pay-emi-btn");
    const undo = event.target.closest(".undo-emi-btn");
    const clearAll = event.target.closest("#clearLiabilitiesBtn");
    const L = window.LifeLedgerLiability;
    if (!L) return;

    if (pay || undo) {
      const id = (pay || undo).dataset.id;
      const idx = state.liabilities.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const cur = state.liabilities[idx];
      try {
        if (pay) {
          const today = istTodayISO();
          if (L.paidThisMonth(cur, today) && !confirm(`An EMI is already recorded for this month on "${cur.name}". Record another?`)) return;
          const input = prompt(`EMI paid for "${cur.name}" (₹)`, cur.emi || "");
          if (input === null) return;
          const next = L.applyEmiPayment(cur, { amount: input, date: today, id: `pay-${generateUUID()}` });
          state.liabilities[idx] = next;
          const last = next.payments[next.payments.length - 1];
          toast(`EMI recorded: outstanding ${formatINR(last.before)} → ${formatINR(last.after)}` + (last.interest ? ` (interest ${formatINR(last.interest)})` : ""));
        } else {
          const r = L.undoLastPayment(cur);
          if (!r.ok) { toast(r.reason); return; }
          if (!confirm(`Undo the last EMI on "${cur.name}"? Outstanding returns to ${formatINR(r.liability.value)}.`)) return;
          state.liabilities[idx] = r.liability;
          toast("Last EMI undone.");
        }
      } catch (err) {
        toast(err.message);
        return;
      }
      refreshNetWorthRecord("emi");
      renderExpensesOnly();
      await saveData(true, "liability");
    } else if (clearAll) {
      const n = state.liabilities.length;
      if (!n) { toast("No liabilities to clear."); return; }
      if (!confirm(`Remove all ${n} liabilities? Past net worth records are not changed.`)) return;
      state.liabilities = [];
      refreshNetWorthRecord("clear");
      renderExpensesOnly();
      await saveData(true, "liability");
      toast("All liabilities removed.");
    }
  });
}

function renderLiabilities() {
  const summary = document.getElementById("liabilitiesOwnerSummary");
  const table = document.getElementById("liabilityTable");
  if (!table) return;

  const rows = state.liabilities
    .filter((item) => matchHoldingsOwner(item.owner || "Both", activeHoldingsOwner))
    .sort((a, b) => b.value - a.value);

  const totalValue = rows.reduce((total, row) => total + toNumber(row.value), 0);
  const ownerTotal = (who) => state.liabilities.filter((l) => normalizeOwner(l.owner || "Both") === who).reduce((t, l) => t + toNumber(l.value), 0);
  const allTotal = state.liabilities.reduce((t, l) => t + toNumber(l.value), 0);
  syncHoldingsOwnerPills();

  if (summary) {
    const shownLabel = activeHoldingsOwner === "Both" ? "All" : activeHoldingsOwner;
    summary.innerHTML = `
      <article class="metric-card compact-metric">
        <div class="label">Total Outstanding (${shownLabel})</div>
        <div class="value">${formatINR(totalValue)}</div>
        <div class="hint">${rows.length} of ${state.liabilities.length} liabilities shown</div>
      </article>
      <article class="metric-card compact-metric">
        <div class="label">All liabilities</div>
        <div class="value">${formatINR(allTotal)}</div>
        <div class="hint">Me ${formatINR(ownerTotal("Me"))} · Wife ${formatINR(ownerTotal("Wife"))} · Joint ${formatINR(ownerTotal("Both"))}</div>
      </article>
    `;
  }

  renderRows(
    table,
    rows,
    (item) => [
      item.name || "-",
      item.category || "-",
      item.owner || "Both",
      formatINR(item.value),
      item.emi > 0
        ? `<span>${formatINR(item.emi)}${item.emiDay ? ` <small>on the ${item.emiDay}${["th","st","nd","rd"][(item.emiDay % 10 > 3 || [11,12,13].includes(item.emiDay % 100)) ? 0 : item.emiDay % 10]}</small>` : ""}${item.rate ? ` <small>· ${item.rate}%</small>` : ""}</span>`
        : "—",
      `<div class="actions-wrapper">
        ${item.value > 0 ? `<button class="action-btn pay-emi-btn" data-id="${item.id}" title="Record this month's EMI" style="white-space:nowrap;display:inline-flex;gap:4px;align-items:center;width:auto;padding:0 8px;">💳 <span>Pay EMI</span></button>` : ""}
        ${(item.payments || []).length ? `<button class="action-btn undo-emi-btn" data-id="${item.id}" title="Undo last EMI">↩</button>` : ""}
        <button class="action-btn edit-btn edit-simple-asset-btn" data-kind="liability" data-id="${item.id}" title="Edit entry">✏️</button>
        <button class="action-btn delete-btn delete-simple-asset-btn" data-kind="liability" data-id="${item.id}" title="Delete entry">🗑️</button>
      </div>`
    ],
    `No liabilities found for ${activeHoldingsOwner}.`,
    6
  );
}

/* ══════════════════════════════════════════════════════════════════════
   GOLD TRACKER LOGIC (Cross-Platform, Live Price Fetch, Net Worth Sync)
   ══════════════════════════════════════════════════════════════════════ */

let activeGoldOwner = "All";

const HISTORICAL_24K_GOLD_RATES_INR = {
  2026: 7850,
  2025: 7550,
  2024: 6850,
  2023: 5950,
  2022: 5200,
  2021: 4800,
  2020: 4850,
  2019: 3500,
  2018: 3150,
  2017: 2950,
  2016: 2850,
  2015: 2600,
  2014: 2800,
  2013: 2950,
  2012: 3100,
  2011: 2600,
  2010: 1850,
  2005: 700,
  2000: 440,
};

function formatRelativeTime(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function estimateHistoricalGoldRate(dateStr, carat = "24K") {
  if (!dateStr) return Math.round(7850 * getCaratMultiplier(carat));
  const year = parseInt(String(dateStr).slice(0, 4), 10);
  if (isNaN(year)) return Math.round(7850 * getCaratMultiplier(carat));

  let rate24k = 7850;
  if (HISTORICAL_24K_GOLD_RATES_INR[year]) {
    rate24k = HISTORICAL_24K_GOLD_RATES_INR[year];
  } else {
    const years = Object.keys(HISTORICAL_24K_GOLD_RATES_INR).map(Number).sort((a, b) => a - b);
    if (year <= years[0]) rate24k = HISTORICAL_24K_GOLD_RATES_INR[years[0]];
    else if (year >= years[years.length - 1]) rate24k = HISTORICAL_24K_GOLD_RATES_INR[years[years.length - 1]];
    else {
      for (let i = 0; i < years.length - 1; i++) {
        if (year >= years[i] && year <= years[i + 1]) {
          const ratio = (year - years[i]) / (years[i + 1] - years[i]);
          rate24k = Math.round(HISTORICAL_24K_GOLD_RATES_INR[years[i]] + ratio * (HISTORICAL_24K_GOLD_RATES_INR[years[i + 1]] - HISTORICAL_24K_GOLD_RATES_INR[years[i]]));
          break;
        }
      }
    }
  }
  return Math.round(rate24k * getCaratMultiplier(carat));
}

function recalculateGoldHoldingsValues() {
  (state.gold || []).forEach(item => {
    const rate = getCaratGoldRate(item.carat);
    const weight = toNumber(item.weightGrams) || 0;
    item.value = Number((weight * rate).toFixed(2));
    if (item.purchasePricePerGram) {
      item.invested = Number((weight * toNumber(item.purchasePricePerGram)).toFixed(2));
    } else if (!item.invested) {
      const histRate = estimateHistoricalGoldRate(item.date, item.carat);
      item.invested = Number((weight * histRate).toFixed(2));
    }
  });
}

async function fetchLiveGoldPrice(force = false) {
  // 0. Check manual override in localStorage
  try {
    const manualRate = parseFloat(localStorage.getItem(GOLD_MANUAL_RATE_22K_KEY));
    if (manualRate > 0) {
      const p24 = Number((manualRate / (22 / 24)).toFixed(2));
      state.goldPrice = {
        price22k: manualRate,
        price24k: p24,
        prevClose22k: state.goldPrice?.prevClose22k || manualRate,
        prevClose24k: state.goldPrice?.prevClose24k || p24,
        lastFetched: new Date().toISOString(),
        source: "manual"
      };
      recalculateGoldHoldingsValues();
      renderGold();
      return state.goldPrice.price24k;
    }
  } catch {}

  // If fetched within 10 minutes and not forced, reuse cached price
  if (!force && state.goldPrice?.lastFetched) {
    const elapsed = Date.now() - new Date(state.goldPrice.lastFetched).getTime();
    if (elapsed < 10 * 60 * 1000 && state.goldPrice.price24k > 0 && state.goldPrice.price22k > 0) {
      return state.goldPrice.price24k;
    }
  }

  // 1. Configured custom Gold API or Stock Proxy URL
  const customGoldUrl = typeof localStorage !== "undefined" ? localStorage.getItem(GOLD_API_URL_KEY)?.trim() : "";
  const stockProxyUrl = typeof localStorage !== "undefined" ? localStorage.getItem(STOCK_PROXY_URL_KEY)?.trim()?.replace(/^["']|["']$/g, '').replace(/\?+$/, '') : "";
  
  const proxyEndpointsToTry = [];
  if (customGoldUrl) proxyEndpointsToTry.push(customGoldUrl);
  if (stockProxyUrl) {
    const sep = stockProxyUrl.includes('?') ? '&' : '?';
    proxyEndpointsToTry.push(`${stockProxyUrl}${sep}gold=1`);
  }

  for (const pUrl of proxyEndpointsToTry) {
    try {
      const res = await fetch(pUrl, {
        headers: { "Accept": "application/json" },
        signal: AbortSignal.timeout(6000)
      });
      if (res.ok) {
        const data = await res.json();
        const gData = data?.gold || data;
        // Proxy v5.2 estimated gold from spot × a flat 1.10 (≈1.3% low). v5.3+ reports goodreturns-mumbai.
        if (gData?.source === 'proxy-live-gold') continue;
        const p22 = Number(gData?.price22k || gData?.rate22k || gData?.gold22k || gData?.gold_22k);
        const p24 = Number(gData?.price24k || gData?.rate24k || gData?.gold24k || gData?.gold_24k || gData?.price || gData?.rate);
        const pc24 = Number(gData?.prevClose24k || gData?.prev_close_24k || gData?.prevClose || gData?.prev_close);
        const pc22 = Number(gData?.prevClose22k || gData?.prev_close_22k);

        if (p24 >= 5000 && p24 <= 35000) {
          const final22k = p22 && p22 > 0 ? p22 : Number((p24 * (22 / 24)).toFixed(2));
          const finalPc24 = pc24 && pc24 > 0 ? pc24 : (pc22 && pc22 > 0 ? Number((pc22 / (22 / 24)).toFixed(2)) : (state.goldPrice?.prevClose24k || p24));
          const finalPc22 = pc22 && pc22 > 0 ? pc22 : Number((finalPc24 * (22 / 24)).toFixed(2));
          state.goldPrice = {
            price24k: p24,
            price22k: final22k,
            prevClose24k: finalPc24,
            prevClose22k: finalPc22,
            lastFetched: new Date().toISOString(),
            source: gData?.source || "proxy"
          };
          recalculateGoldHoldingsValues();
          persist();
          renderGold();
          return state.goldPrice.price24k;
        } else if (p22 >= 4500 && p22 <= 32000) {
          const calc24k = Number((p22 / (22 / 24)).toFixed(2));
          const finalPc22 = pc22 && pc22 > 0 ? pc22 : (pc24 && pc24 > 0 ? Number((pc24 * (22 / 24)).toFixed(2)) : (state.goldPrice?.prevClose22k || p22));
          const finalPc24 = pc24 && pc24 > 0 ? pc24 : Number((finalPc22 / (22 / 24)).toFixed(2));
          state.goldPrice = {
            price22k: p22,
            price24k: calc24k,
            prevClose24k: finalPc24,
            prevClose22k: finalPc22,
            lastFetched: new Date().toISOString(),
            source: gData?.source || "proxy"
          };
          recalculateGoldHoldingsValues();
          persist();
          renderGold();
          return state.goldPrice.price24k;
        }
      }
    } catch (e) {
      console.warn("[Gold API] Proxy fetch failed for " + pUrl + ":", e.message);
    }
  }

  // (No fallback through public relay sites: a relay could return a false gold rate, which would change your net worth.)

  // 2. Direct real-time endpoint: api.gold-api.com (LBMA spot converted using live USD/INR FX)
  try {
    const res = await fetch("https://api.gold-api.com/price/XAU", {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const data = await res.json();
      const usdPrice = Number(data?.price);
      if (usdPrice && usdPrice > 0) {
        // Fetch live USD/INR exchange rate with fallback
        const usdInr = await refreshUsdInrRate();

        const spotInrPerGram24k = (usdPrice * usdInr) / 31.1034768;
        // Indian base rate (excl. GST) = LBMA spot × GOLD_INDIA_PREMIUM (duty + domestic premium)
        const pricePerGram24k = Number((spotInrPerGram24k * GOLD_INDIA_PREMIUM).toFixed(2));
        const pricePerGram22k = Number((pricePerGram24k * (22 / 24)).toFixed(2));

        let prevPricePerGram24k = pricePerGram24k;
        let prevPricePerGram22k = pricePerGram22k;
        const rawCh = Number(data?.ch || data?.change || 0);
        if (data?.prev_close_price && Number(data.prev_close_price) > 0) {
          const prevSpot = (Number(data.prev_close_price) * usdInr) / 31.1034768;
          prevPricePerGram24k = Number((prevSpot * GOLD_INDIA_PREMIUM).toFixed(2));
          prevPricePerGram22k = Number((prevPricePerGram24k * (22 / 24)).toFixed(2));
        } else if (rawCh !== 0) {
          const prevSpot = ((usdPrice - rawCh) * usdInr) / 31.1034768;
          prevPricePerGram24k = Number((prevSpot * GOLD_INDIA_PREMIUM).toFixed(2));
          prevPricePerGram22k = Number((prevPricePerGram24k * (22 / 24)).toFixed(2));
        } else if (state.goldPrice?.prevClose24k && state.goldPrice.prevClose24k > 0) {
          prevPricePerGram24k = state.goldPrice.prevClose24k;
          prevPricePerGram22k = state.goldPrice.prevClose22k || Number((prevPricePerGram24k * (22 / 24)).toFixed(2));
        }

        if (pricePerGram24k >= 5000 && pricePerGram24k <= 35000) {
          state.goldPrice = {
            price24k: pricePerGram24k,
            price22k: pricePerGram22k,
            prevClose24k: prevPricePerGram24k,
            prevClose22k: prevPricePerGram22k,
            lastFetched: new Date().toISOString(),
            source: "gold-api.com"
          };
          recalculateGoldHoldingsValues();
          persist();
          renderGold();
          return pricePerGram24k;
        }
      }
    }
  } catch (e) {
    console.warn("[Gold API] gold-api.com attempt failed:", e);
  }

  // 3. Fallback / Default Indian Benchmark Reference
  if (!state.goldPrice || !state.goldPrice.price22k || state.goldPrice.price22k < 3000) {
    state.goldPrice = {
      price24k: GOLD_BENCHMARK_24K,
      price22k: GOLD_BENCHMARK_22K,
      prevClose24k: GOLD_BENCHMARK_24K,
      prevClose22k: GOLD_BENCHMARK_22K,
      lastFetched: new Date().toISOString(),
      source: "reference"
    };
  }
  recalculateGoldHoldingsValues();
  renderGold();
  return state.goldPrice.price24k;
}

function getGoldCategoryEmoji(category) {
  const cat = String(category || "").toLowerCase();
  if (cat.includes("jewel")) return "💍";
  if (cat.includes("bar") || cat.includes("ingot")) return "🪙";
  if (cat.includes("digital")) return "📱";
  if (cat.includes("coin")) return "🟡";
  return "📦";
}

function renderGold() {
  const table = document.getElementById("goldHoldingsTable");
  if (!table) return;

  const currentPrice24k = getLatestGoldPrice24k();
  const currentPrice22k = getCaratGoldRate("22K");
  const currentPrice18k = getCaratGoldRate("18K");

  // 1. Live Price Banner
  const livePriceDisplay = document.getElementById("goldLivePriceDisplay");
  if (livePriceDisplay) {
    // each price stays on one line with its carat: a narrow screen wraps between pairs, never inside one
    livePriceDisplay.innerHTML = [[currentPrice24k, "24K"], [currentPrice22k, "22K"], [currentPrice18k, "18K"]]
      .map(([price, carat]) => `<span style="white-space:nowrap">${formatINR(price)} <span style="font-size:0.85rem; font-weight:500; color:var(--muted);">(${carat})</span></span>`)
      .join(" &nbsp;• ");
  }
  const timestampEl = document.getElementById("goldPriceTimestamp");
  if (timestampEl) {
    const fetched = state.goldPrice?.lastFetched;
    const src = state.goldPrice?.source || "reference";
    timestampEl.textContent = fetched ? `Live Rate (${src}) • Updated ${formatRelativeTime(fetched)}` : "Live Market Rate • Indian Benchmark";
  }

  // 2. Filter rows by active owner
  const allGold = state.gold || [];
  const filteredRows = allGold
    .filter((item) => {
      if (activeGoldOwner === "All") return true;
      if (activeGoldOwner === "Me") return item.owner === "Me" || item.owner === "Both";
      if (activeGoldOwner === "Wife") return item.owner === "Wife" || item.owner === "Both";
      return true;
    })
    .sort((a, b) => new Date(b.date || "1970-01-01") - new Date(a.date || "1970-01-01"));

  // 3. Stats Grid
  const statsGrid = document.getElementById("goldStatsGrid");
  if (statsGrid) {
    let totalInvested = 0;
    let totalCurrentVal = 0;
    let totalWeight = 0;
    let weight24k = 0;
    let weight22k = 0;
    let weight18k = 0;
    let meVal = 0;
    let wifeVal = 0;

    filteredRows.forEach((item) => {
      const weight = toNumber(item.weightGrams) || 0;
      const rate = getCaratGoldRate(item.carat);
      const curVal = Number((weight * rate).toFixed(2));
      item.value = curVal;
      const buyPrice = toNumber(item.purchasePricePerGram);
      const inv = buyPrice > 0 ? Number((weight * buyPrice).toFixed(2)) : (toNumber(item.invested) || curVal);
      item.invested = inv;

      totalWeight += weight;
      totalCurrentVal += curVal;
      totalInvested += inv;

      const c = String(item.carat || "").toUpperCase();
      if (c.includes("24")) weight24k += weight;
      else if (c.includes("18")) weight18k += weight;
      else weight22k += weight;

      if (item.owner === "Me") meVal += curVal;
      else if (item.owner === "Wife") wifeVal += curVal;
      else { meVal += curVal / 2; wifeVal += curVal / 2; }
    });

    const totalPL = Number((totalCurrentVal - totalInvested).toFixed(2));
    const totalPLPct = totalInvested > 0 ? ((totalPL / totalInvested) * 100).toFixed(2) : "0.00";
    const plColor = totalPL >= 0 ? "var(--positive, #16a34a)" : "var(--negative, #dc2626)";
    const plSign = totalPL >= 0 ? "+" : "";

    statsGrid.innerHTML = `
      <article class="metric-card">
        <div class="label">Current Gold Value (${activeGoldOwner})</div>
        <div class="value" style="color:var(--brand);">${formatINR(totalCurrentVal)}</div>
        <div class="hint">Me: ${formatINR(meVal)} • Wife: ${formatINR(wifeVal)}</div>
      </article>
      <article class="metric-card">
        <div class="label">Total Invested Cost</div>
        <div class="value">${formatINR(totalInvested)}</div>
        <div class="hint">Across ${filteredRows.length} asset${filteredRows.length === 1 ? "" : "s"}</div>
      </article>
      <article class="metric-card">
        <div class="label">Total Returns / P&amp;L</div>
        <div class="value" style="color:${plColor};">${plSign}${formatINR(totalPL)}</div>
        <div class="hint" style="color:${plColor}; font-weight:600;">${plSign}${totalPLPct}% overall gain</div>
      </article>
      <article class="metric-card">
        <div class="label">Total Gold Weight</div>
        <div class="value">${totalWeight.toFixed(2)} g</div>
        <div class="hint">24K: ${weight24k.toFixed(1)}g • 22K: ${weight22k.toFixed(1)}g • 18K: ${weight18k.toFixed(1)}g</div>
      </article>
    `;
  }

  // 4. Owner toggle pills active state
  document.querySelectorAll("#goldOwnerToggle .owner-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.goldOwner === activeGoldOwner);
  });

  // 5. Empty State
  const emptyEl = document.getElementById("goldHoldingsEmpty");
  if (emptyEl) {
    emptyEl.hidden = filteredRows.length > 0;
  }

  // 6. Render Table Rows
  renderRows(
    table,
    filteredRows,
    (item) => {
      const weight = toNumber(item.weightGrams) || 0;
      const ratePerGram = getCaratGoldRate(item.carat);
      const curVal = Number((weight * ratePerGram).toFixed(2));
      item.value = curVal;
      const buyPrice = toNumber(item.purchasePricePerGram);
      const inv = buyPrice > 0 ? Number((weight * buyPrice).toFixed(2)) : (toNumber(item.invested) || curVal);
      item.invested = inv;
      const pl = Number((curVal - inv).toFixed(2));
      const plPct = inv > 0 ? ((pl / inv) * 100).toFixed(2) : "0.00";
      const plClass = pl >= 0 ? "gold-pl-positive" : "gold-pl-negative";
      const plSign = pl >= 0 ? "+" : "";

      const caratBadgeClass = String(item.carat || "").includes("24")
        ? "gold-carat-24k"
        : String(item.carat || "").includes("18")
        ? "gold-carat-18k"
        : "gold-carat-22k";

      const emoji = getGoldCategoryEmoji(item.category);

      return [
        `<div>
          <span class="gold-cat-badge">${emoji} <strong>${escapeHTML(item.name || "Gold Item")}</strong></span>
          ${item.note ? `<div style="font-size:0.75rem; color:var(--muted); margin-top:2px;">${escapeHTML(item.note)}</div>` : ""}
        </div>`,
        `<span class="badge">${escapeHTML(item.category || "Jewellery")}</span>`,
        `<span class="gold-carat-badge ${caratBadgeClass}">${escapeHTML(item.carat || "22K")}</span>`,
        `<strong>${weight.toFixed(3).replace(/\\.?0+$/, "")} g</strong>`,
        `<span class="owner-pill ${item.owner === "Me" ? "me" : item.owner === "Wife" ? "wife" : "both"}">${escapeHTML(item.owner || "Wife")}</span>`,
        `${item.date ? formatDate(item.date) : "—"}`,
        `${formatINR(buyPrice || 0)}`,
        `<strong>${formatINR(inv)}</strong>`,
        `${formatINR(ratePerGram)}`,
        `<strong style="color:var(--brand);">${formatINR(curVal)}</strong>`,
        `<span class="${plClass}">${plSign}${formatINR(pl)}<br><small>(${plSign}${plPct}%)</small></span>`,
        `<div class="actions-wrapper">
          <button class="action-btn edit-btn edit-gold-btn" data-id="${item.id}" title="Edit gold asset">✏️</button>
          <button class="action-btn delete-btn delete-gold-btn" data-id="${item.id}" title="Delete gold asset">🗑️</button>
        </div>`
      ];
    },
    `No gold holdings found for ${activeGoldOwner}.`,
    12
  );
}

function updateGoldModalCalcPreview() {
  const weight = parseFloat(document.getElementById("goldFieldWeight")?.value) || 0;
  const carat = document.getElementById("goldFieldCarat")?.value || "22K";
  const buyPrice = parseFloat(document.getElementById("goldFieldBuyPrice")?.value) || 0;
  const curRate = getCaratGoldRate(carat);

  const invested = Number((weight * buyPrice).toFixed(2));
  const currentVal = Number((weight * curRate).toFixed(2));
  const pl = Number((currentVal - invested).toFixed(2));
  const plPct = invested > 0 ? ((pl / invested) * 100).toFixed(2) : "0.00";
  const plSign = pl >= 0 ? "+" : "";

  const previewInvested = document.getElementById("previewInvested");
  const previewCurrent = document.getElementById("previewCurrent");
  const previewPL = document.getElementById("previewPL");

  if (previewInvested) previewInvested.textContent = formatINR(invested);
  if (previewCurrent) previewCurrent.textContent = formatINR(currentVal);
  if (previewPL) {
    previewPL.textContent = `${plSign}${formatINR(pl)} (${plSign}${plPct}%)`;
    previewPL.style.color = pl >= 0 ? "var(--positive, #16a34a)" : "var(--negative, #dc2626)";
  }
}

function openGoldModal(editId = null) {
  const form = document.getElementById("goldForm");
  if (!form) return;
  form.reset();

  const titleEl = document.getElementById("goldModalTitle");
  const editIdEl = document.getElementById("goldFieldEditId");

  if (editId) {
    const item = (state.gold || []).find((g) => g.id === editId);
    if (!item) return;
    if (titleEl) titleEl.textContent = "Edit Gold Asset";
    if (editIdEl) editIdEl.value = editId;

    document.getElementById("goldFieldName").value = item.name || "";
    document.getElementById("goldFieldCategory").value = item.category || "Jewellery";
    document.getElementById("goldFieldCarat").value = item.carat || "22K";
    document.getElementById("goldFieldWeight").value = item.weightGrams || "";
    document.getElementById("goldFieldDate").value = item.date || "";
    document.getElementById("goldFieldOwner").value = item.owner || "Wife";
    document.getElementById("goldFieldBuyPrice").value = item.purchasePricePerGram || "";
    document.getElementById("goldFieldNotes").value = item.note || "";
  } else {
    if (titleEl) titleEl.textContent = "Add Gold Asset";
    if (editIdEl) editIdEl.value = "";
    document.getElementById("goldFieldDate").value = todayISO();
    document.getElementById("goldFieldOwner").value = "Wife";
    document.getElementById("goldFieldCarat").value = "22K";
    document.getElementById("goldFieldCategory").value = "Jewellery";
  }

  updateGoldModalCalcPreview();
  openModal("goldModal");
}

function closeGoldModal() {
  const modal = document.getElementById("goldModal");
  if (modal) closeModal(modal);
}

function saveGoldHolding() {
  const name = document.getElementById("goldFieldName")?.value?.trim();
  const category = document.getElementById("goldFieldCategory")?.value || "Jewellery";
  const carat = document.getElementById("goldFieldCarat")?.value || "22K";
  const weight = parseFloat(document.getElementById("goldFieldWeight")?.value);
  const date = document.getElementById("goldFieldDate")?.value || todayISO();
  const owner = document.getElementById("goldFieldOwner")?.value || "Wife";
  let buyPrice = parseFloat(document.getElementById("goldFieldBuyPrice")?.value) || 0;
  const notes = document.getElementById("goldFieldNotes")?.value?.trim() || "";
  const editId = document.getElementById("goldFieldEditId")?.value;

  if (!name) {
    toast("⚠️ Please enter an asset name (e.g. Bridal Necklace).");
    document.getElementById("goldFieldName")?.focus();
    return;
  }
  if (!weight || weight <= 0) {
    toast("⚠️ Please enter a valid weight in grams (> 0).");
    document.getElementById("goldFieldWeight")?.focus();
    return;
  }

  // If buyPrice not entered, estimate based on date
  if (buyPrice <= 0) {
    buyPrice = estimateHistoricalGoldRate(date, carat);
  }

  const curRate = getCaratGoldRate(carat);
  const invested = Number((weight * buyPrice).toFixed(2));
  const value = Number((weight * curRate).toFixed(2));

  if (editId) {
    const idx = (state.gold || []).findIndex((g) => g.id === editId);
    if (idx >= 0) {
      state.gold[idx] = {
        ...state.gold[idx],
        name,
        category,
        carat,
        weightGrams: weight,
        date,
        owner,
        purchasePricePerGram: buyPrice,
        invested,
        value,
        note: notes,
      };
      toast("✅ Gold asset updated successfully!");
    }
  } else {
    const newHolding = {
      id: `gold-${generateUUID()}`,
      name,
      category,
      carat,
      weightGrams: weight,
      date,
      owner,
      purchasePricePerGram: buyPrice,
      invested,
      value,
      note: notes,
    };
    if (!state.gold) state.gold = [];
    state.gold.unshift(newHolding);
    toast("✅ Gold asset added to portfolio!");
  }

  persist();
  closeGoldModal();
  renderGold();
  renderMetrics();
  renderNetWorth();
  renderDashboardAnalysis();
}

function deleteGoldHolding(id) {
  const item = (state.gold || []).find((g) => g.id === id);
  if (!item) return;
  if (!confirm(`Are you sure you want to delete "${item.name}" (${item.weightGrams}g ${item.carat})?`)) {
    return;
  }
  state.gold = (state.gold || []).filter((g) => g.id !== id);
  persist();
  renderGold();
  renderMetrics();
  renderNetWorth();
  renderDashboardAnalysis();
  toast("🗑️ Gold asset deleted.");
}

function bindGoldEvents() {
  // Add gold buttons
  document.getElementById("addGoldBtn")?.addEventListener("click", () => openGoldModal());
  document.getElementById("addGoldBtnEmpty")?.addEventListener("click", () => openGoldModal());

  // Refresh price buttons
  const handleRefresh = async () => {
    const btn = document.getElementById("goldRefreshPriceBtn");
    const btn2 = document.getElementById("goldRefreshPriceBtn2");
    if (btn) btn.textContent = "🔄 Fetching…";
    if (btn2) btn2.textContent = "🔄 Fetching…";
    toast("🔄 Fetching latest 24K gold rates…");
    await fetchLiveGoldPrice(true);
    if (btn) btn.textContent = "🔄 Refresh Price";
    if (btn2) btn2.textContent = "🔄 Prices";
    toast("✅ Live gold prices updated!");
    renderGold();
    renderMetrics();
    renderNetWorth();
  };
  document.getElementById("goldRefreshPriceBtn")?.addEventListener("click", handleRefresh);
  document.getElementById("goldRefreshPriceBtn2")?.addEventListener("click", handleRefresh);

  // Set rate button in banner
  document.getElementById("goldEditRateBtn")?.addEventListener("click", () => {
    const current22k = getCaratGoldRate("22K");
    const current24k = getLatestGoldPrice24k();
    const val = prompt("Enter current 22K Gold Rate per gram (₹):", current22k ? current22k.toFixed(2) : "13709.00");
    if (val !== null) {
      const parsed = parseFloat(val);
      if (parsed && parsed > 0) {
        const rate24k = Number((parsed / (22 / 24)).toFixed(2));
        state.goldPrice = {
          price22k: parsed,
          price24k: rate24k,
          prevClose22k: current22k && current22k > 0 ? current22k : parsed,
          prevClose24k: current24k && current24k > 0 ? current24k : rate24k,
          lastFetched: new Date().toISOString(),
          source: "manual"
        };
        try {
          localStorage.setItem(GOLD_MANUAL_RATE_22K_KEY, String(parsed));
        } catch {}
        recalculateGoldHoldingsValues();
        persist();
        renderGold();
        renderMetrics();
        renderNetWorth();
        toast(`✅ Updated 22K gold rate: ₹${parsed.toLocaleString('en-IN')}/g`);
      } else {
        toast("⚠️ Please enter a valid rate number greater than 0.");
      }
    }
  });

  // Owner filter toggle
  document.getElementById("goldOwnerToggle")?.addEventListener("click", (e) => {
    const pill = e.target.closest(".owner-pill");
    if (pill && pill.dataset.goldOwner) {
      activeGoldOwner = pill.dataset.goldOwner;
      renderGold();
    }
  });

  // Table edit & delete delegation
  document.getElementById("goldHoldingsTable")?.addEventListener("click", (e) => {
    const editBtn = e.target.closest(".edit-gold-btn");
    const delBtn = e.target.closest(".delete-gold-btn");
    if (editBtn) {
      const id = editBtn.dataset.id;
      openGoldModal(id);
    } else if (delBtn) {
      const id = delBtn.dataset.id;
      deleteGoldHolding(id);
    }
  });

  // Modal close / cancel
  document.getElementById("goldModalClose")?.addEventListener("click", closeGoldModal);
  document.getElementById("goldModalCancel")?.addEventListener("click", closeGoldModal);

  // Modal live preview calculation
  ["goldFieldWeight", "goldFieldCarat", "goldFieldBuyPrice"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", updateGoldModalCalcPreview);
    document.getElementById(id)?.addEventListener("change", updateGoldModalCalcPreview);
  });

  // Auto-fill historical rate button
  document.getElementById("goldAutoFillHistRateBtn")?.addEventListener("click", () => {
    const date = document.getElementById("goldFieldDate")?.value || todayISO();
    const carat = document.getElementById("goldFieldCarat")?.value || "22K";
    const estRate = estimateHistoricalGoldRate(date, carat);
    const buyPriceInput = document.getElementById("goldFieldBuyPrice");
    if (buyPriceInput) {
      buyPriceInput.value = estRate;
      updateGoldModalCalcPreview();
      toast(`⚡ Auto-filled estimated ${carat} gold rate for ${date.slice(0, 4)}: ₹${estRate}/g`);
    }
  });

  // Modal Save button
  document.getElementById("goldModalSave")?.addEventListener("click", saveGoldHolding);
  document.getElementById("goldForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    saveGoldHolding();
  });
}

/* ══════════════════════════════════════════════════════════════════════
   NET WORTH HISTORY & DAILY TRACKER (Cross-Platform, CSV Export, Day Change)
   ══════════════════════════════════════════════════════════════════════ */


/**
 * The ONE place the app gets "current net worth" and "change since yesterday".
 * Dashboard, Finance header, history table, charts and the AI assistant all read this,
 * so they cannot disagree. Change = net worth now − net worth at the previous day's record;
 * `marketMove` is the separate price-movement figure (qty × price change on holdings).
 */
function getNetWorthSummary() {
  const snapshot = buildTodaySnapshot({ source: "live" });
  const prev = (state.netWorthHistory || [])
    .filter((h) => h.date < snapshot.date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
  const NW = window.LifeLedgerNetWorth;
  const delta = prev && NW ? NW.compare(prev, snapshot) : null;
  return {
    snapshot,
    netWorth: snapshot.netWorth,
    totalAssets: snapshot.totalAssets,
    liabilities: snapshot.totalLiabilities,
    delta,
    prevDate: prev ? prev.date : null,
    marketMove: snapshot.dayChange,
    marketMovePct: snapshot.dayChangePct,
  };
}

function captureCurrentNetWorthBreakdown() {
  const mfByFund = {};
  (state.mutualFunds || []).forEach((t) => {
    const key = `${t.fundName || "Unknown"}|${t.owner || 'Me'}`;
    if (!mfByFund[key]) mfByFund[key] = { txns: [], latestNav: t.latestNav || t.nav || 0 };
    mfByFund[key].txns.push(t);
    if (t.latestNav) mfByFund[key].latestNav = toNumber(t.latestNav);
  });
  const mutualFunds = Number(Object.entries(mfByFund).reduce((total, [, fund]) => {
    const netUnits = calcMfCostBasis(fund.txns).netUnits;
    return total + Math.max(0, netUnits) * fund.latestNav;
  }, 0).toFixed(2));

  const stocks = Number(calcStockTotalValue(state.stocks).toFixed(2));
  const usStocks = Number(calcUsStockTotalValueINR().toFixed(2));
  const gold = Number(calcGoldTotalValue().toFixed(2));
  const silver = Number(sum(state.silver || [], "value").toFixed(2));
  const crypto = Number(sum(state.crypto || [], "value").toFixed(2));
  const fd = Number(sum(state.fd || [], "value").toFixed(2));
  const epf = Number(sum(state.epf || [], "value").toFixed(2));
  const ppf = Number(sum(state.ppf || [], "value").toFixed(2));
  const bonds = Number(sum(state.bonds || [], "value").toFixed(2));
  const bankSaving = Number(sum(state.banksaving || [], "value").toFixed(2));
  const others = Number((sum(state.others || [], "value") + sum(state.vehicles || [], "value")).toFixed(2));   // vehicles count with "others"
  const liabilities = Number(sum(state.liabilities || [], "value").toFixed(2));

  const totalAssets = Number((mutualFunds + stocks + usStocks + gold + silver + crypto + fd + epf + ppf + bonds + bankSaving + others).toFixed(2));
  const netWorth = Number((totalAssets - liabilities).toFixed(2));

  return {
    mutualFunds,
    stocks,
    usStocks,
    gold,
    silver,
    crypto,
    fd,
    epf,
    ppf,
    bonds,
    bankSaving,
    others,
    liabilities,
    totalAssets,
    netWorth,
  };
}

/* ── Settlement rules ─────────────────────────────────────────────────────
   The rules for when each market has closed, when a value is locked at its close and how the day's record is assembled live in
   networth-snapshot.js (with their own tests). These are the names the rest of this file uses. */
const NWS = (typeof window !== "undefined" && window.LifeLedgerNetWorthSnapshot) || (typeof require === "function" ? require("./networth-snapshot.js") : null);
const NWH_MARKET_CLASSES = NWS.MARKET_CLASSES;
const NWH_CLASS_LABELS = NWS.CLASS_LABELS;
const NWH_STOCKS_SETTLE_MIN_IST = NWS.STOCKS_SETTLE_MIN_IST;
const NWH_GOLD_SETTLE_MIN_IST = NWS.GOLD_SETTLE_MIN_IST;
const zonedClock = NWS.zonedClock;
const istClock = NWS.istClock;
const istTodayISO = NWS.istTodayISO;
const isUsMarketClosedAt = NWS.isUsMarketClosedAt;
const prevBusinessDayISO = NWS.prevBusinessDayISO;
const isNetWorthClassSettled = NWS.isClassSettled;

const holdingsSignature = () => NWS.holdingsSignature(state);

// What today's net worth record looks like RIGHT NOW (pure: does not touch saved history).
// Classes already locked at their close keep their locked value; the rest are live. The rules are in networth-snapshot.js.
function buildTodaySnapshot(options = {}) {
  const today = istTodayISO();
  const NWC = typeof window !== "undefined" ? window.LifeLedgerNetWorthClose : undefined;
  const prevRecord = (state.netWorthHistory || []).filter((e) => e.date < today).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return NWS.assembleSnapshot({
    today,
    breakdown: captureCurrentNetWorthBreakdown(),
    live: calculatePortfolio1DayChange().classes,
    existing: (state.netWorthHistory || []).find((entry) => entry.date === today) || null,
    prevRecord,
    fxNow: getUsdInrRate(),
    sigNow: holdingsSignature(),
    keepLock: NWC && NWC.keepLock ? NWC.keepLock : null,
    id: `nwh-${generateUUID()}`,
    nowIso: new Date().toISOString(),
    // Money put in so far per class: tomorrow's change minus the change in this is the market's part
    contributed: typeof window !== "undefined" && window.LifeLedgerNetWorth ? window.LifeLedgerNetWorth.contributions(state) : null,
    // The previous record predates the running total: work out what had been put in by its day from the purchase dates
    contributedAtPrev: prevRecord && !prevRecord.contributed && typeof window !== "undefined" && window.LifeLedgerNetWorth ? window.LifeLedgerNetWorth.contributions(state, prevRecord.date) : null,
    source: options.source || "daily",
  });
}

function recordDailyNetWorthSnapshot(options = {}) {
  if (!state.netWorthHistory) state.netWorthHistory = [];
  const snapshot = buildTodaySnapshot(options);
  const existingIndex = state.netWorthHistory.findIndex(entry => entry.date === snapshot.date);

  if (existingIndex >= 0) {
    state.netWorthHistory[existingIndex] = snapshot;
  } else {
    state.netWorthHistory.unshift(snapshot);
  }

  // Ensure descending sort by date
  state.netWorthHistory.sort((a, b) => new Date(b.date) - new Date(a.date));

  persist();
  if (activeFinanceTab === "networthhistory") {
    renderNetWorthHistory();
  }
  try { window.dispatchEvent(new CustomEvent("ll:prices-updated", { detail: { source: options.source || "daily" } })); } catch { /* ignore */ }
  return snapshot;
}

/* ── Backend price ledger (Apps Script) ────────────────────────────────────
   The proxy's time triggers (every 6h + ~23:45 IST) save price records even when the app
   is closed. The app tells the proxy only WHICH tickers / fund codes to track (no
   quantities or amounts) and, when opened, rebuilds missed days of history locally from
   those records combined with the holdings in the encrypted vault. */
const NWH_WATCH_HASH_KEY = 'lifeLedger_watchlistHash';
const NWH_BACKFILL_KEY = 'lifeLedger_ledgerBackfillAt';

function getProxyBaseUrl() {
  const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STOCK_PROXY_URL_KEY) : null;
  return raw ? raw.trim().replace(/^["']|["']$/g, '').replace(/\?+$/, '') : '';
}

function ledgerStockKey(sym) {
  return getExchangeTicker(String(sym || '').toUpperCase().replace(/\s*-EQ$/i, '').trim()).replace(/\.(NS|BO)$/i, '').toUpperCase();
}

function getMfSchemeCodes() {
  const codes = new Set();
  (state.mutualFunds || []).forEach(t => {
    const c = parseInt(t.schemeCode || t.amfiCode, 10);
    if (c) codes.add(String(c));
  });
  return [...codes];
}

// Registers every ticker / fund code ever held so the backend can track their prices.
async function syncWatchlistToProxy(force = false) {
  const proxyUrl = getProxyBaseUrl();
  if (!proxyUrl) return false;
  const stocks = [...new Set((state.stocks || []).map(s => s.symbol || s.company).filter(Boolean).map(ledgerStockKey))];
  const us = [...new Set((state.usstocks || []).map(s => s.symbol).filter(Boolean).map(x => String(x).toUpperCase().trim()))];
  const mf = getMfSchemeCodes();
  const hash = JSON.stringify([stocks, us, mf]);
  try {
    if (!force && localStorage.getItem(NWH_WATCH_HASH_KEY) === hash) return true;
  } catch {}
  try {
    const sep = proxyUrl.includes('?') ? '&' : '?';
    const url = `${proxyUrl}${sep}registerWatch=1&stocks=${encodeURIComponent(stocks.join(','))}&us=${encodeURIComponent(us.join(','))}&mf=${encodeURIComponent(mf.join(','))}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    const data = res.ok ? await res.json() : null;
    if (data && data.status === 'ok') {
      try { localStorage.setItem(NWH_WATCH_HASH_KEY, hash); } catch {}
      return true;
    }
  } catch (e) {
    console.warn('[Ledger] Watchlist sync failed:', e.message);
  }
  return false;
}

function dateOfTxn(t) {
  return String(t.purchaseDate || t.date || '').slice(0, 10);
}

// Builds one past day's snapshot from backend price records + holdings owned on that date.
function buildNetWorthEntryFromLedger({ date, records, st, baseEntry }) {
  const dayRecords = (records || []).filter(r => r.date === date).sort((a, b) => new Date(a.ts) - new Date(b.ts));
  if (dayRecords.length === 0) return null;
  const owned = (list) => (typeof window !== 'undefined' && window.LifeLedgerNetWorthClose ? window.LifeLedgerNetWorthClose.ownedAsOf(list, date, dateOfTxn) : (list || []).filter(t => !dateOfTxn(t) || dateOfTxn(t) <= date));

  // Net holdings on `date`
  const groupNet = (list, keyFn, netFn) => {
    const groups = {};
    owned(list).forEach(t => { const k = keyFn(t); (groups[k] = groups[k] || []).push(t); });
    return Object.entries(groups).map(([k, txns]) => ({ key: k, txns, qty: netFn(txns) })).filter(g => g.qty > 0);
  };
  const stockKey = t => `${ledgerStockKey(t.symbol || t.company)}|${t.owner || 'Me'}|${t.demat || ''}`;
  const heldStocks = groupNet(st.stocks, stockKey, tx => calcStockCostBasis(tx).netQty);
  const heldUs = groupNet(st.usstocks, t => `${String(t.symbol || '').toUpperCase().trim()}|${t.owner || 'Me'}|${t.demat || ''}`, tx => calcStockCostBasis(tx).netQty);
  const heldMf = groupNet(st.mutualFunds, t => `${t.fundName || 'Unknown'}|${t.owner || 'Me'}`, tx => Math.max(0, calcMfCostBasis(tx).netUnits));
  const heldGold = owned(st.gold).filter(g => toNumber(g.weightGrams || g.weight) > 0);

  const mfCode = (g) => String(parseInt(g.txns.find(t => t.schemeCode || t.amfiCode)?.schemeCode || g.txns.find(t => t.amfiCode)?.amfiCode, 10) || '');
  const mfNavISO = (rec) => {
    let oldest = '';
    heldMf.forEach(g => {
      const iso = navDateToISO(rec.mf?.[mfCode(g)]?.date);
      if (!iso) { oldest = oldest || '0000'; return; }
      if (!oldest || iso < oldest) oldest = iso;
    });
    return oldest === '0000' ? '' : oldest;
  };

  // Choose the record that represents each class's close (else the latest of the day)
  const pick = (cls, held) => {
    if (held.length === 0) return { rec: dayRecords[dayRecords.length - 1], settled: true };
    const ok = dayRecords.filter(r => isNetWorthClassSettled(cls, new Date(r.ts).getTime(), date, cls === 'mutualFunds' ? mfNavISO(r) : ''));
    return ok.length ? { rec: ok[ok.length - 1], settled: true } : { rec: dayRecords[dayRecords.length - 1], settled: false };
  };

  const out = { values: {}, changes: {}, settled: {}, asOf: {}, complete: {} };

  let c = pick('stocks', heldStocks), missing = 0, value = 0, change = 0;
  heldStocks.forEach(g => {
    const q = c.rec.stocks?.[g.key.split('|')[0]];
    if (!q || !(q.price > 0)) { missing++; return; }
    value += g.qty * q.price;
    if (q.prevClose > 0) change += g.qty * (q.price - q.prevClose);
  });
  Object.assign(out.values, { stocks: value }); out.changes.stocks = change; out.settled.stocks = c.settled && missing === 0; out.asOf.stocks = c.rec.ts; out.complete.stocks = missing === 0;

  c = pick('usStocks', heldUs); missing = 0; value = 0; change = 0;
  const fx = Number(c.rec.fx?.usdInr) || Number(dayRecords.find(r => r.fx?.usdInr)?.fx?.usdInr) || getUsdInrRate();
  heldUs.forEach(g => {
    const q = c.rec.us?.[g.key.split('|')[0]];
    if (!q || !(q.price > 0)) { missing++; return; }
    value += g.qty * q.price * fx;
    if (q.prevClose > 0) change += g.qty * (q.price - q.prevClose) * fx;
  });
  out.values.usStocks = value; out.changes.usStocks = change; out.settled.usStocks = c.settled && missing === 0; out.asOf.usStocks = c.rec.ts; out.complete.usStocks = missing === 0;

  c = pick('mutualFunds', heldMf); missing = 0; value = 0; change = 0;
  heldMf.forEach(g => {
    const q = c.rec.mf?.[mfCode(g)];
    if (!q || !(q.nav > 0)) { missing++; return; }
    value += g.qty * q.nav;
    if (q.prevNav > 0) change += g.qty * (q.nav - q.prevNav);
  });
  out.values.mutualFunds = value; out.changes.mutualFunds = change; out.settled.mutualFunds = c.settled && missing === 0; out.asOf.mutualFunds = c.rec.ts; out.complete.mutualFunds = missing === 0;   // a fund the ledger had no price for would silently drop out of the sum

  c = pick('gold', heldGold); value = 0; change = 0; let goldOk = true;
  const gr = c.rec.gold || dayRecords.map(r => r.gold).filter(Boolean).pop();
  if (heldGold.length && !(gr && gr.price24k > 0)) goldOk = false;
  heldGold.forEach(g => {
    if (!goldOk) return;
    const w = toNumber(g.weightGrams || g.weight);
    const mult = getCaratMultiplier(g.carat || '22K');
    value += w * gr.price24k * mult;
    if (gr.prevClose24k > 0) change += w * (gr.price24k - gr.prevClose24k) * mult;
  });
  out.values.gold = value; out.changes.gold = change; out.settled.gold = c.settled && goldOk; out.asOf.gold = c.rec.ts; out.complete.gold = goldOk;

  // Non-market classes cannot be reconstructed: carry forward the last known values
  const carry = {};
  ['silver', 'crypto', 'fd', 'epf', 'ppf', 'bonds', 'bankSaving', 'others', 'liabilities'].forEach(k => { carry[k] = toNumber(baseEntry?.[k]); });

  const totalAssets = Number((out.values.mutualFunds + out.values.stocks + out.values.usStocks + out.values.gold +
    carry.silver + carry.crypto + carry.fd + carry.epf + carry.ppf + carry.bonds + carry.bankSaving + carry.others).toFixed(2));
  const dayChange = Number(NWH_MARKET_CLASSES.reduce((sum, k) => sum + out.changes[k], 0).toFixed(2));
  const marketValue = NWH_MARKET_CLASSES.reduce((sum, k) => sum + out.values[k], 0);
  const roundMap = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Number(Number(v).toFixed(2))]));

  return {
    id: `nwh-${generateUUID()}`,
    date,
    timestamp: dayRecords[dayRecords.length - 1].ts,
    netWorth: Number((totalAssets - carry.liabilities).toFixed(2)),
    totalAssets,
    totalLiabilities: carry.liabilities,
    dayChange,
    dayChangePct: marketValue - dayChange > 0 ? Number(((dayChange / (marketValue - dayChange)) * 100).toFixed(2)) : 0,
    changes: roundMap(out.changes),
    settled: out.settled,
    asOf: out.asOf,
    final: NWH_MARKET_CLASSES.every(k => out.settled[k]),
    mutualFunds: Number(out.values.mutualFunds.toFixed(2)),
    stocks: Number(out.values.stocks.toFixed(2)),
    usStocks: Number(out.values.usStocks.toFixed(2)),
    gold: Number(out.values.gold.toFixed(2)),
    ...carry,
    complete: out.complete,   // not saved: the backfill reads it and drops it
    source: 'backend-ledger'
  };
}

// Fills missed past days (and completes partial ones) from the backend price ledger.
async function backfillNetWorthFromLedger(force = false) {
  const proxyUrl = getProxyBaseUrl();
  if (!proxyUrl || !state.netWorthHistory) return 0;
  const nowMs = Date.now();
  try {
    if (!force && nowMs - parseInt(localStorage.getItem(NWH_BACKFILL_KEY) || '0', 10) < 60 * 60 * 1000) return 0;
  } catch {}

  const today = istTodayISO(nowMs);
  const floorDate = istTodayISO(nowMs - 45 * 24 * 3600 * 1000);
  const since = floorDate; // covers gaps as well as partially captured days

  let records = [];
  try {
    const sep = proxyUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${proxyUrl}${sep}ledger=1&since=${since}`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) return 0;
    records = (await res.json())?.records || [];
  } catch (e) {
    console.warn('[Ledger] Backfill fetch failed:', e.message);
    return 0;
  }
  try { localStorage.setItem(NWH_BACKFILL_KEY, String(nowMs)); } catch {}
  if (!records.length) return 0;

  const dates = [...new Set(records.map(r => r.date))].filter(d => d >= floorDate && d < today).sort();
  let changed = 0;
  dates.forEach((date) => {
    const idx = state.netWorthHistory.findIndex(e => e.date === date);
    const existing = idx >= 0 ? state.netWorthHistory[idx] : null;
    if (existing && (!existing.settled || !Object.keys(existing.settled).length || existing.final)) return;
    const baseEntry = state.netWorthHistory.filter(e => e.date < date).sort((a, b) => b.date.localeCompare(a.date))[0]
      || { ...captureCurrentNetWorthBreakdown() };
    const entry = buildNetWorthEntryFromLedger({ date, records, st: state, baseEntry });
    if (!entry) return;
    // Class by class, and only where the rebuild is complete: a fund the ledger had no price for must not drop out of the day's value
    const merged = NWS.mergeLedgerEntry({ existing, entry, base: baseEntry, classes: NWH_MARKET_CLASSES });
    if (!merged.changed) return;
    if (existing) { merged.record.id = existing.id; state.netWorthHistory[idx] = merged.record; }
    else state.netWorthHistory.push(merged.record);
    changed++;
  });

  if (changed > 0) {
    state.netWorthHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
    persist();
    if (typeof renderNetWorthHistory === 'function') renderNetWorthHistory();
    toast(`📈 Net worth history: filled ${changed} day${changed > 1 ? 's' : ''} from backend price records`);
  }
  return changed;
}

// Called every 15 min while the app is open: once a class's close has passed and today's
// snapshot is still holding a live value for it, fetch fresh prices and lock the class.
let nwhSettleInFlight = false;
async function runNetWorthSettlementCheck() {
  if (nwhSettleInFlight || !state.netWorthHistory) return;
  const nowMs = Date.now();
  const today = istTodayISO(nowMs);
  const snap = state.netWorthHistory.find(e => e.date === today);
  const settled = snap?.settled || {};
  const metrics = calculatePortfolio1DayChange();
  const due = [];
  NWH_MARKET_CLASSES.forEach((cls) => {
    const c = metrics.classes[cls];
    if (!c.held || settled[cls] || cls === 'mutualFunds') return;
    if (isNetWorthClassSettled(cls, nowMs, today, '')) due.push(cls);
  });
  if (due.length === 0) return;

  const lastKey = 'lifeLedger_nwhSettleAttempt';
  const last = parseInt(localStorage.getItem(lastKey) || '0', 10);
  if (nowMs - last < 30 * 60 * 1000) return;
  try { localStorage.setItem(lastKey, String(nowMs)); } catch {}

  nwhSettleInFlight = true;
  try {
    const jobs = [];
    if (due.includes('stocks')) jobs.push(refreshStockPrices(true, true));
    if (due.includes('usStocks')) jobs.push(refreshUsStockPrices(true, true));
    if (due.includes('gold')) jobs.push(fetchLiveGoldPrice(true));
    await Promise.allSettled(jobs);
    recalculateGoldHoldingsValues();
    renderAll();
    recordDailyNetWorthSnapshot({ source: 'settle' });
  } finally {
    nwhSettleInFlight = false;
  }
}

function renderNetWorthHistory() {
  const tableBody = document.getElementById("nwhTableBody");
  if (!tableBody) return;

  // Today's row is shown from the same live calculation the dashboard uses, so the two screens
  // can never disagree (the stored record is only refreshed on price/edit events).
  const liveToday = getNetWorthSummary().snapshot;
  const history = (state.netWorthHistory || [])
    .map((h) => (h.date === liveToday.date ? { ...h, ...liveToday, id: h.id } : h))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const latest = history[0] || captureCurrentNetWorthBreakdown();
  const currentNetWorth = latest.netWorth ?? (latest.totalAssets - latest.totalLiabilities);
  const nwDeltas = window.LifeLedgerNetWorth ? window.LifeLedgerNetWorth.computeDeltas(history) : new Map();
  const latestDelta = nwDeltas.get(latest.id || latest.date);
  // Headline = net worth today minus net worth at the previous snapshot. Falls back to the
  // market-move figure only while there is a single snapshot.
  const currentDayChange = latestDelta ? latestDelta.change : (latest.dayChange ?? 0);
  const currentDayChangePct = latestDelta ? latestDelta.pct : (latest.dayChangePct ?? 0);
  const deltaBasis = latestDelta ? `vs ${formatDate(latestDelta.prevDate)}` : "market move";
  const deltaSplit = latestDelta ? dayChangeSplitText(latestDelta) : "";

  // 1. Banner
  const nwDisplay = document.getElementById("nwhLatestNetWorthDisplay");
  const changeDisplay = document.getElementById("nwh1DayChangeDisplay");
  if (nwDisplay) {
    nwDisplay.textContent = formatINR(currentNetWorth);
  }
  if (changeDisplay) {
    const sign = currentDayChange >= 0 ? "+" : "";
    const color = currentDayChange >= 0 ? "var(--positive, #16a34a)" : "var(--negative, #dc2626)";
    const arrow = currentDayChange >= 0 ? "▲" : "▼";
    changeDisplay.innerHTML = `<span style="color:${color}; font-weight:600;">${arrow} ${deltaBasis}: ${sign}${formatINR(Math.abs(currentDayChange))} (${sign}${currentDayChangePct}%)</span>${deltaSplit ? ` <span class="muted-small">(${escapeHTML(deltaSplit)})</span>` : ""} &nbsp;•&nbsp; Total Assets: ${formatINR(latest.totalAssets || 0)} &nbsp;•&nbsp; Liabilities: ${formatINR(latest.totalLiabilities || 0)}`;
  }

  renderNetWorthWeekly(history);

  // 2. Stats Grid
  const statsGrid = document.getElementById("nwhStatsGrid");
  if (statsGrid) {
    const peakNetWorth = history.length > 0 ? Math.max(...history.map(h => toNumber(h.netWorth))) : currentNetWorth;
    const peakEntry = history.find(h => toNumber(h.netWorth) === peakNetWorth);
    const dayColor = currentDayChange >= 0 ? "var(--positive, #16a34a)" : "var(--negative, #dc2626)";
    const daySign = currentDayChange >= 0 ? "+" : "";

    statsGrid.innerHTML = `
      <article class="metric-card">
        <div class="label">Current Net Worth</div>
        <div class="value" style="color:var(--brand);">${formatINR(currentNetWorth)}</div>
        <div class="hint">Total Assets: ${formatINR(latest.totalAssets || 0)}</div>
      </article>
      <article class="metric-card">
        <div class="label">Net worth change</div>
        <div class="value" style="color:${dayColor};">${daySign}${formatINR(currentDayChange)}</div>
        <div class="hint" style="color:${dayColor}; font-weight:600;">${daySign}${currentDayChangePct}% ${deltaBasis}${latest.dayChange != null ? ` · market move ${latest.dayChange >= 0 ? "+" : "−"}${formatINR(Math.abs(latest.dayChange))}` : ""}</div>
      </article>
      <article class="metric-card">
        <div class="label">All-Time High (Peak)</div>
        <div class="value">${formatINR(peakNetWorth)}</div>
        <div class="hint">${peakEntry?.date ? `Achieved on ${formatDate(peakEntry.date)}` : "Current peak"}</div>
      </article>
      <article class="metric-card">
        <div class="label">Historical Records</div>
        <div class="value">${history.length} Days</div>
        <div class="hint">Liabilities: ${formatINR(latest.totalLiabilities || 0)}</div>
      </article>
    `;
  }

  // 3. Empty State
  const emptyEl = document.getElementById("nwhEmptyState");
  if (emptyEl) {
    emptyEl.hidden = history.length > 0;
  }

  // 4. Render Table Rows (latest 90 by default: the table grows by one row every day)
  const today = istTodayISO();
  const NWH_ROW_LIMIT = 90;
  const showAllBtn = document.getElementById("nwhShowAllBtn");
  const limited = !nwhShowAllRows && history.length > NWH_ROW_LIMIT;
  if (showAllBtn) {
    showAllBtn.hidden = !limited;
    showAllBtn.textContent = `Show all ${history.length} days`;
    showAllBtn.onclick = () => { nwhShowAllRows = true; renderNetWorthHistory(); };
  }
  renderRows(
    tableBody,
    limited ? history.slice(0, NWH_ROW_LIMIT) : history,
    (item) => {
      const isToday = item.date === today;
      const delta = nwDeltas.get(item.id || item.date);
      const chg = delta ? delta.change : 0;
      const chgPct = delta ? delta.pct : 0;
      const chgBadgeClass = !delta ? "neutral" : chg > 0 ? "positive" : chg < 0 ? "negative" : "neutral";
      const chgSign = chg >= 0 ? "+" : "−";

      const cashAndOthers = toNumber(item.fd) + toNumber(item.epf) + toNumber(item.ppf) +
                            toNumber(item.bonds) + toNumber(item.bankSaving) + toNumber(item.others) +
                            toNumber(item.silver) + toNumber(item.crypto);

      return [
        `<div>
          <strong>${formatDate(item.date)}</strong>
          ${isToday ? `<span class="nwh-today-pill">Today</span>` : ""}
          ${(() => {
            const waiting = nwhWaitingFor(item);
            const closes = item.audit && item.audit.closes ? Object.entries(item.audit.closes).filter(([, d]) => d).map(([c, d]) => `${NWH_CLASS_LABELS[c]} ${d}`).join(' · ') : '';
            const warn = item.audit && item.audit.warnings && item.audit.warnings.length ? `<div style="font-size:0.7rem;color:var(--negative,#dc2626);" title="${escapeHTML(item.audit.warnings.join('; '))}">⚠ Check this day</div>` : '';
            if (isToday) {
              return `<div style="font-size:0.7rem;color:var(--muted);" title="Today's record is live. It is checked against the official closing prices and locked the next morning (mutual-fund NAVs are published overnight, the US market closes about 2 am IST).">🟡 Live — locks tomorrow morning</div>${warn}`;
            }
            if (item.audit && item.audit.warnings && item.audit.warnings.length) {
              return `<div class="nwh-why" data-id="${escapeHTML(item.id)}" role="button" tabindex="0" style="font-size:0.7rem;color:var(--negative,#dc2626);cursor:pointer;text-decoration:underline;" title="Click to see which holding differs">⚠ Needs a look — click to see why</div>`;
            }
            if (item.final) {
              return `<div style="font-size:0.7rem;color:var(--positive,#16a34a);" title="${escapeHTML((closes ? 'Prices used (date of each official close): ' + closes : 'All prices were captured after their close.') + (item.audit && item.audit.estimated ? ' · Estimated from today\'s price (no price history): ' + item.audit.estimated.join(', ') : ''))}">✅ Final — official closing prices${item.audit && item.audit.estimated ? ` (${item.audit.estimated.length} small estimate${item.audit.estimated.length > 1 ? 's' : ''})` : ''}</div>${warn}`;
            }
            return `<div style="font-size:0.7rem;color:var(--muted);" title="This day is still waiting for official closing data. It fills in automatically and then locks.">⏳ Waiting for: ${escapeHTML(waiting.join(', ') || 'closing prices')}</div>${warn}`;
          })()}
        </div>`,
        `<strong style="color:var(--brand); font-size:1rem;">${formatINR(item.netWorth)}</strong>`,
        `<div>${delta
          ? `<span class="nwh-change-badge ${chgBadgeClass}" title="Net worth ${formatDate(item.date)} minus ${formatDate(delta.prevDate)}${item.dayChange != null ? `. Market move on holdings (price change vs previous close): ${formatINR(item.dayChange)}` : ""}">${chgSign}${formatINR(Math.abs(chg))} (${chgSign}${Math.abs(chgPct)}%)</span>
            <div style="font-size:0.68rem;color:var(--muted);margin-top:3px;line-height:1.35;">${delta.gapDays > 1 ? `vs ${formatDate(delta.prevDate)} · ` : ""}${[
              ["MF", delta.parts.mutualFunds], ["Stocks", delta.parts.stocks], ["US", delta.parts.usStocks],
              ["Gold", delta.parts.gold], ["Cash & other", delta.parts.cashOthers], ["Liabilities", delta.parts.liabilities],
            ].filter(([, v]) => Math.abs(v) >= 0.5).map(([label, v]) => `${label} ${v >= 0 ? "+" : "−"}${formatINR(Math.abs(v))}`).join(" · ") || "no movement"}</div>`
          : `<span class="nwh-change-badge neutral">First record</span>`}
        </div>`,
        `<strong>${formatINR(item.totalAssets)}</strong>`,
        `${item.totalLiabilities > 0 ? `<span style="color:var(--negative, #dc2626);">${formatINR(item.totalLiabilities)}</span>` : "₹0.00"}`,
        `${formatINR(item.mutualFunds || 0)}`,
        `${formatINR(item.stocks || 0)}`,
        `${formatINR(item.usStocks || 0)}`,
        `${formatINR(item.gold || 0)}`,
        `${formatINR(cashAndOthers)}`,
        `<span style="font-size:0.75rem; color:var(--muted);">${item.timestamp ? formatRelativeTime(item.timestamp) : "—"}</span>`,
        `<div class="actions-wrapper">
          <button class="action-btn delete-btn delete-nwh-btn" data-id="${item.id}" title="Delete snapshot">🗑️</button>
        </div>`
      ];
    },
    "No net worth snapshots recorded yet.",
    12
  );
}


/* ── Official-close finalization ───────────────────────────────────────────
   Each past day's record is recomputed from the OFFICIAL closing prices for that exact date
   (Indian stocks close of D, US close of D in New York, the mutual-fund NAV dated D, USD/INR of D)
   using the quantity you held on D, then locked as final. This removes any dependence on when the
   app or the backend happened to fetch a price. Gold keeps the evening rate captured for the day. */
const NWH_FINALIZE_KEY = 'lifeLedger_nwhFinalizeAt';
const NWH_FINALIZE_DAYS = 10;
const NWH_FINALIZE_METHOD = 'official-close-v1';
const NWH_CLASS_DUE = { mutualFunds: 'mutual-fund NAV (published the next morning)', stocks: 'Indian stock close', usStocks: 'US close (about 2 am IST)' };

function heldAsOfForClose(date, st) {
  // Mirrors the live totals exactly (calcStockTotalValue / captureCurrentNetWorthBreakdown):
  // stocks per symbol|owner|demat, funds per fund|owner, and only groups with a positive quantity.
  const owned = (list) => (typeof window !== 'undefined' && window.LifeLedgerNetWorthClose ? window.LifeLedgerNetWorthClose.ownedAsOf(list, date, dateOfTxn) : (list || []).filter((t) => !dateOfTxn(t) || dateOfTxn(t) <= date));
  const stocksOf = (list, isUS) => {
    const groups = {};
    owned(list).forEach((t) => {
      if (!t.symbol && !t.company) return;
      const key = `${(t.symbol || t.company || 'Unknown').toUpperCase()}|${t.owner || 'Me'}|${t.demat || ''}`;
      (groups[key] = groups[key] || []).push(t);
    });
    return Object.entries(groups).map(([key, txns]) => {
      const sym = String(txns[0].symbol || txns[0].company || '').toUpperCase().replace(/\s*-EQ$/i, '').trim();
      return { key, name: txns[0].company || sym, qty: calcStockCostBasis(txns).netQty, histKey: isUS ? sym : advisorYahooTicker(sym), sym };
    }).filter((g) => g.qty > 0);
  };
  const mfGroups = {};
  owned(st.mutualFunds).forEach((t) => { const k = `${t.fundName || 'Unknown'}|${t.owner || 'Me'}`; (mfGroups[k] = mfGroups[k] || []).push(t); });
  const mutualFunds = Object.entries(mfGroups).map(([key, txns]) => {
    const code = String(parseInt(txns.find((t) => t.schemeCode || t.amfiCode)?.schemeCode || txns.find((t) => t.amfiCode)?.amfiCode, 10) || '');
    return { key, name: txns[0].fundName || 'Unknown', qty: Math.max(0, calcMfCostBasis(txns).netUnits), histKey: code ? `mf:${code}` : null };
  }).filter((g) => g.qty > 0);
  return { mutualFunds, stocks: stocksOf(st.stocks, false), usStocks: stocksOf(st.usstocks, true) };
}

async function finalizeRecentNetWorthDays(opts = {}) {
  const C = window.LifeLedgerNetWorthClose;
  const PH = window.LifeLedgerPriceHistory;
  if (!C || !PH || !(state.netWorthHistory || []).length) return 0;
  const nowMs = Date.now();
  try {
    if (!opts.force && nowMs - parseInt(localStorage.getItem(NWH_FINALIZE_KEY) || '0', 10) < 20 * 60 * 1000) return 0;
  } catch { /* ignore */ }

  const today = istTodayISO(nowMs);
  const floor = istTodayISO(nowMs - NWH_FINALIZE_DAYS * 86400000);
  const rows = state.netWorthHistory.filter((e) => e.date < today && e.date >= floor
    && !(e.audit && e.audit.method === NWH_FINALIZE_METHOD && e.final));
  if (!rows.length) return 0;

  const heldByDate = {};
  const keys = new Set(['INR=X']);
  rows.forEach((e) => {
    const h = heldAsOfForClose(e.date, state);
    heldByDate[e.date] = h;
    ['mutualFunds', 'stocks', 'usStocks'].forEach((c) => h[c].forEach((x) => { if (x.histKey) keys.add(x.histKey); }));
  });
  try { localStorage.setItem(NWH_FINALIZE_KEY, String(nowMs)); } catch { /* ignore */ }
  const hist = await PH.load([...keys], { network: true, maxAgeMs: 2 * 3600 * 1000 });
  const fxSeries = PH.toSeries(hist['INR=X']) || getUsdInrRate();

  // The app's own current price per holding: used only to estimate a holding that has no price history
  const fallbackPrices = { mutualFunds: {}, stocks: {}, usStocks: {} };
  collectNetStockHoldings(state.stocks, false).forEach((h) => { if (!fallbackPrices.stocks[h.sym]) fallbackPrices.stocks[h.sym] = h.price; });
  collectNetStockHoldings(state.usstocks, true).forEach((h) => { if (!fallbackPrices.usStocks[h.sym]) fallbackPrices.usStocks[h.sym] = h.price; });
  (state.mutualFunds || []).forEach((t) => { if (toNumber(t.latestNav) > 0) fallbackPrices.mutualFunds[t.fundName || 'Unknown'] = toNumber(t.latestNav); });

  let changed = 0;
  const warnings = [];
  rows.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((row) => {
    const held = heldByDate[row.date];
    const withSeries = {};
    ['mutualFunds', 'stocks', 'usStocks'].forEach((c) => {
      withSeries[c] = held[c].map((x) => ({ key: x.key, qty: x.qty, series: x.histKey ? PH.toSeries(hist[x.histKey]) : null, fallback: fallbackPrices[c][x.sym || x.name] || 0 }));
    });
    const r = C.rebuildMarketClasses({ date: row.date, nowMs, held: withSeries, fx: fxSeries });

    const next = { ...row };
    const before = { mutualFunds: row.mutualFunds, stocks: row.stocks, usStocks: row.usStocks, netWorth: row.netWorth };
    const settled = { ...(row.settled || {}) };
    const changes = { ...(row.changes || {}) };
    const closes = { ...((row.audit && row.audit.closes) || {}) };
    const rowWarn = [];
    const unverified = [];
    const warnDetail = [];
    const estimatedHoldings = [];
    ['mutualFunds', 'stocks', 'usStocks'].forEach((c) => {
      // no usable price history for some holding of this class: leave the captured value and flags alone
      if (r.missing[c].length > 0 && held[c].length > 0) { unverified.push(c); return; }
      const captured = toNumber(row[c]);
      const rebuilt = r.values[c];
      if (captured > 0 && Math.abs(rebuilt - captured) / captured > 0.10) {
        rowWarn.push(`${NWH_CLASS_LABELS[c]} differs by more than 10% from what was captured — kept the original`);
        const live = {};
        if (c === 'stocks') collectNetStockHoldings(state.stocks, false).forEach((h) => { live[h.sym] = h.price; });
        if (c === 'usStocks') collectNetStockHoldings(state.usstocks, true).forEach((h) => { live[h.sym] = h.price; });
        const lines = withSeries[c].map((x, i) => {
          const cl = C.closeOnOrBefore(x.series, row.date);
          const meta = held[c][i];
          const px = cl ? cl.value : null;
          const appPx = c === 'mutualFunds' ? toNumber([...(state.mutualFunds || [])].reverse().find((t) => (t.fundName || 'Unknown') === meta.name && t.latestNav)?.latestNav) : live[meta.sym];
          return { name: meta.name, qty: Math.round(x.qty * 1000) / 1000, closeDate: cl ? cl.date : '', close: px, appPrice: appPx || null, value: px ? Math.round(x.qty * px) : 0, histKey: meta.histKey };
        }).sort((a, b) => b.value - a.value).slice(0, 6);
        warnDetail.push({ cls: c, label: NWH_CLASS_LABELS[c], captured: Math.round(captured), rebuilt: Math.round(rebuilt), lines });
        return;
      }
      next[c] = rebuilt;
      // The same close as the previous day's record (a weekend or holiday, or no new NAV yet): that session's move
      // was counted there already, so it is not this day's change.
      const prevRow = state.netWorthHistory.filter((e) => e.date < row.date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
      const prevClose = prevRow && prevRow.audit && prevRow.audit.closes ? prevRow.audit.closes[c] : '';
      const sameValue = prevRow && toNumber(prevRow[c]) > 0 && Math.abs(rebuilt / toNumber(prevRow[c]) - 1) < 0.0005;
      changes[c] = prevClose && r.asOf[c] && prevClose === r.asOf[c] && sameValue ? 0 : r.changes[c];
      settled[c] = r.settled[c];
      closes[c] = r.asOf[c] || '';
      if (r.estimated[c] && r.estimated[c].length) estimatedHoldings.push(...r.estimated[c].map((k) => `${NWH_CLASS_LABELS[c]}: ${k}`));
    });
    // gold: the evening rate captured that day stands; it becomes final once the next day has begun
    if (!(toNumber(row.gold) > 0) || settled.gold === undefined) settled.gold = toNumber(row.gold) > 0 ? !!row.settled?.gold : true;
    if (!settled.gold && nowMs >= C.istMs(C.dayAfter(row.date), 12, 0)) settled.gold = true;

    const otherAssets = toNumber(row.silver) + toNumber(row.crypto) + toNumber(row.fd) + toNumber(row.epf) + toNumber(row.ppf) + toNumber(row.bonds) + toNumber(row.bankSaving) + toNumber(row.others);
    next.totalAssets = Number((toNumber(next.mutualFunds) + toNumber(next.stocks) + toNumber(next.usStocks) + toNumber(next.gold) + otherAssets).toFixed(2));
    next.netWorth = Number((next.totalAssets - toNumber(row.totalLiabilities)).toFixed(2));
    next.settled = settled;
    next.changes = changes;
    next.dayChange = Number(NWH_MARKET_CLASSES.reduce((sum, k) => sum + toNumber(changes[k]), 0).toFixed(2));
    const marketValue = NWH_MARKET_CLASSES.reduce((sum, k) => sum + toNumber(next[k]), 0);
    next.dayChangePct = marketValue - next.dayChange > 0 ? Number(((next.dayChange / (marketValue - next.dayChange)) * 100).toFixed(2)) : 0;
    next.final = NWH_MARKET_CLASSES.every((k) => settled[k]) && rowWarn.length === 0;   // a flagged day is never called final
    next.source = 'official-close';
    next.audit = {
      method: NWH_FINALIZE_METHOD, at: (row.audit && row.audit.at) || new Date().toISOString(), closes,
      capturedBefore: (row.audit && row.audit.capturedBefore) || before,
      ...(unverified.length ? { unverified } : {}),
      ...(estimatedHoldings.length ? { estimated: estimatedHoldings } : {}),
      ...(rowWarn.length ? { warnings: rowWarn, warnDetail } : {}),
    };
    if (rowWarn.length) warnings.push(`${row.date}: ${rowWarn.join('; ')}`);
    if (JSON.stringify(next) !== JSON.stringify(row)) {
      next.audit.at = new Date().toISOString();            // stamp only when something actually changed
      const idx = state.netWorthHistory.findIndex((e) => e.id === row.id);
      if (idx >= 0) { state.netWorthHistory[idx] = next; changed++; }
    }
  });

  if (warnings.length) console.warn('[NetWorth] finalize warnings:', warnings);
  if (changed > 0) {
    persist();
    if (activeFinanceTab === 'networthhistory') renderNetWorthHistory();
    if (opts.toast !== false) toast(`✅ Net worth history: ${changed} day${changed > 1 ? 's' : ''} checked against official closing prices`);
  }
  return changed;
}

/** What a past or live record is still waiting for, in plain words. */
function nwhWaitingFor(item) {
  return NWH_MARKET_CLASSES.filter((c) => item.settled && item.settled[c] === false).map((c) => NWH_CLASS_DUE[c] || NWH_CLASS_LABELS[c]);
}


function showNetWorthWarning(id) {
  const row = (state.netWorthHistory || []).find((e) => e.id === id);
  const d = row && row.audit && row.audit.warnDetail;
  if (!d || !d.length) { alert('No details are stored for this day.'); return; }
  const f = (v) => '₹' + Math.round(toNumber(v)).toLocaleString('en-IN');
  const text = [`Net worth for ${row.date}: something differs from the official closing prices.`, '']
    .concat(d.flatMap((w) => [
      `${w.label}: what was captured ${f(w.captured)} vs recomputed from official closes ${f(w.rebuilt)}.`,
      ...w.lines.map((l) => `  • ${l.name}: ${l.qty} × ${l.close != null ? l.close : 'no price'}${l.closeDate ? ' (close of ' + l.closeDate + ')' : ''} = ${f(l.value)}${l.appPrice ? ` — the app currently shows ${l.appPrice}` : ''}`),
      '',
    ]))
    .concat(['If a price or quantity above looks wrong (wrong ticker, missing scheme code, a split or a transfer between accounts), fix that holding; the day is re-checked automatically.']);
  alert(text.join('\n'));
}

function downloadNetWorthHistoryCSV() {
  const history = state.netWorthHistory || [];
  if (history.length === 0) {
    toast("⚠️ No net worth records to export. Take a snapshot first.");
    return;
  }

  const headers = [
    "Date",
    "Net Worth (INR)",
    "Net Worth Change vs Previous Snapshot (INR)",
    "Net Worth Change (%)",
    "Compared With",
    "MF Change (INR)",
    "Indian Stocks Change (INR)",
    "US Stocks Change (INR)",
    "Gold Change (INR)",
    "Cash & Other Change (INR)",
    "Liabilities Effect (INR)",
    "Market Price Move (INR)",
    "Final (all prices closed)",
    "Total Assets (INR)",
    "Total Liabilities (INR)",
    "Mutual Funds (INR)",
    "Indian Stocks (INR)",
    "US Stocks (INR)",
    "Gold (INR)",
    "Silver (INR)",
    "Crypto (INR)",
    "Fixed Deposits (INR)",
    "EPF (INR)",
    "PPF (INR)",
    "Bonds (INR)",
    "Bank Savings (INR)",
    "Other Assets (INR)",
    "Liabilities (INR)",
    "Source",
    "Timestamp"
  ];

  const csvDeltas = window.LifeLedgerNetWorth ? window.LifeLedgerNetWorth.computeDeltas(history) : new Map();
  const rows = history.map(item => {
    const dl = csvDeltas.get(item.id || item.date);
    return [
    item.date,
    (item.netWorth ?? 0).toFixed(2),
    dl ? dl.change.toFixed(2) : "",
    dl ? dl.pct.toFixed(2) : "",
    dl ? dl.prevDate : "",
    dl ? dl.parts.mutualFunds.toFixed(2) : "",
    dl ? dl.parts.stocks.toFixed(2) : "",
    dl ? dl.parts.usStocks.toFixed(2) : "",
    dl ? dl.parts.gold.toFixed(2) : "",
    dl ? dl.parts.cashOthers.toFixed(2) : "",
    dl ? dl.parts.liabilities.toFixed(2) : "",
    (item.dayChange ?? 0).toFixed(2),
    item.final || item.date < istTodayISO() ? "Yes" : "No",
    (item.totalAssets ?? 0).toFixed(2),
    (item.totalLiabilities ?? 0).toFixed(2),
    (item.mutualFunds ?? 0).toFixed(2),
    (item.stocks ?? 0).toFixed(2),
    (item.usStocks ?? 0).toFixed(2),
    (item.gold ?? 0).toFixed(2),
    (item.silver ?? 0).toFixed(2),
    (item.crypto ?? 0).toFixed(2),
    (item.fd ?? 0).toFixed(2),
    (item.epf ?? 0).toFixed(2),
    (item.ppf ?? 0).toFixed(2),
    (item.bonds ?? 0).toFixed(2),
    (item.bankSaving ?? 0).toFixed(2),
    (item.others ?? 0).toFixed(2),
    (item.liabilities ?? 0).toFixed(2),
    item.source || "snapshot",
    item.timestamp || ""
  ];
  });

  const csvContent = [
    headers.join(","),
    ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `LifeLedger_NetWorth_History_${todayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast("📥 Net Worth History CSV downloaded successfully!");
}

function deleteNetWorthSnapshot(id) {
  const item = (state.netWorthHistory || []).find(e => e.id === id);
  if (!item) return;
  if (!confirm(`Delete Net Worth record for ${formatDate(item.date)} (${formatINR(item.netWorth)})?`)) {
    return;
  }
  state.netWorthHistory = (state.netWorthHistory || []).filter(e => e.id !== id);
  persist();
  renderNetWorthHistory();
  toast(`🗑️ Net worth record for ${formatDate(item.date)} deleted.`);
}

function clearAllNetWorthHistory() {
  if (typeof confirm === 'function' && !confirm("Are you sure you want to delete all previous net worth snapshots? This will clear history and capture a fresh snapshot for today.")) {
    return;
  }
  state.netWorthHistory = [];
  recordDailyNetWorthSnapshot({ source: "fresh-today" });
  persist();
  if (typeof renderNetWorthHistory === 'function') {
    renderNetWorthHistory();
  }
  toast("🗑️ All previous snapshots deleted. Fresh snapshot recorded for today!");
}

function bindNetWorthHistoryEvents() {
  const handleSnapshot = () => {
    const snap = recordDailyNetWorthSnapshot({ source: "manual" });
    renderNetWorthHistory();
    toast(`📸 Net worth snapshot captured for ${formatDate(snap.date)}: ${formatINR(snap.netWorth)}`);
  };

  document.getElementById("nwhSnapshotBtn")?.addEventListener("click", handleSnapshot);
  document.getElementById("nwhSnapshotBtn2")?.addEventListener("click", handleSnapshot);
  document.getElementById("nwhSnapshotBtnEmpty")?.addEventListener("click", handleSnapshot);

  document.getElementById("nwhDownloadCsvBtn")?.addEventListener("click", downloadNetWorthHistoryCSV);
  document.getElementById("nwhDownloadCsvBtn2")?.addEventListener("click", downloadNetWorthHistoryCSV);

  document.getElementById("nwhRefreshPricesBtn")?.addEventListener("click", async () => {
    await refreshAllLivePrices(true);
    finalizeRecentNetWorthDays({ force: true });
  });
  // Also verify past days whenever the app is brought back to the foreground (throttled to every 20 min)
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(() => finalizeRecentNetWorthDays({ toast: false }), 4000); });
  setInterval(() => { if (!document.hidden) finalizeRecentNetWorthDays({ toast: false }); }, 30 * 60 * 1000);

  document.getElementById("nwhClearAllBtn")?.addEventListener("click", clearAllNetWorthHistory);
  document.getElementById("nwhClearAllBtn2")?.addEventListener("click", clearAllNetWorthHistory);

  document.getElementById("nwhTableBody")?.addEventListener("click", (e) => {
    const why = e.target.closest(".nwh-why");
    if (why) { showNetWorthWarning(why.dataset.id); return; }
    const delBtn = e.target.closest(".delete-nwh-btn");
    if (delBtn && delBtn.dataset.id) {
      deleteNetWorthSnapshot(delBtn.dataset.id);
    }
  });
}

let activeCareerTab = "devops";
let activeInterviewDifficulty = "all";
let interviewSearchQuery = "";
let activeInterviewCategory = "all";
let activeInterviewPage = 0;
const INTERVIEW_PAGE_SIZE = 12;
let showAllAnswers = false;
let activeSimulatorSession = null;

function renderCareer() {
  const addBtn = document.getElementById("careerAddBtn");
  if (addBtn) {
    addBtn.style.display = activeCareerTab === "interview" ? "none" : "";
    if (activeCareerTab === "habits") {
      addBtn.textContent = "Add habit";
      addBtn.dataset.kind = "habit";
    } else {
      addBtn.textContent = "Add topic";
      addBtn.dataset.kind = "study";
    }
  }

  // Helper to render roadmap board for study topics
  const renderRoadmap = (boardId, readinessId, owner) => {
    const board = document.getElementById(boardId);
    if (!board) return;
    board.innerHTML = "";

    const list = state.studies
      .filter((topic) => (topic.owner || "Me") === owner)
      .sort((a, b) => (a.confidence || 0) - (b.confidence || 0));

    if (list.length === 0) {
      board.innerHTML = `<div class="empty-state">Nothing here yet. Press "Add topic" above to start your roadmap.</div>`;
    } else {
      list.forEach((topic) => {
        const confidence = clamp(toNumber(topic.confidence), 0, 100);
        const hoursRatio = clamp(((topic.hours || 0) / Math.max(1, topic.targetHours || 20)) * 100, 0, 100);
        const card = document.createElement("article");
        card.className = "topic-card";
        card.innerHTML = `
          <div class="topic-card-top">
            <div style="flex: 1;">
              <h4 style="display: flex; align-items: center; justify-content: space-between;">
                <span>${escapeHTML(topic.topic)}</span>
                <span class="actions-wrapper" style="margin-left: 12px;">
                  <button class="action-btn edit-btn" type="button" data-kind="study" data-id="${topic.id}" title="Edit topic">✏️</button>
                  <button class="action-btn delete-btn" type="button" data-kind="study" data-id="${topic.id}" title="Delete topic">🗑️</button>
                </span>
              </h4>
              <div class="stack-meta" style="margin-top: 4px;">${escapeHTML(topic.status || "Planned")} • ${topic.hours || 0}/${topic.targetHours || 20}h</div>
            </div>
            <strong style="margin-left: 12px;">${confidence}%</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${confidence}%"></div></div>
          <div class="bar-track"><div class="bar-fill accent" style="width:${hoursRatio}%"></div></div>
        `;
        board.append(card);
      });
    }

    const readiness = calculateReadiness(owner);
    renderStackList(document.getElementById(readinessId), readiness, (item) => ({
      title: item.title,
      meta: item.meta,
      value: item.value,
    }));
  };

  if (activeCareerTab === "devops") {
    renderRoadmap("devopsStudyBoard", "readinessList", "Me");
  } else if (activeCareerTab === "dataeng") {
    renderRoadmap("dataengStudyBoard", "wifeReadinessList", "Wife");
  } else if (activeCareerTab === "interview") {
    renderInterviewProgress();
    renderInterviewQuestions();
  }
}

function getFilteredQuestions() {
  if (!window.LifeLedgerInterviewQuestions) { ensureInterviewDb(); return []; }
  return window.LifeLedgerInterviewQuestions.filter((q) => {
    const matchesSearch = !interviewSearchQuery || 
      q.question.toLowerCase().includes(interviewSearchQuery) || 
      q.answer.toLowerCase().includes(interviewSearchQuery) ||
      (q.tags || []).some(t => t.toLowerCase().includes(interviewSearchQuery));

    const matchesCategory = activeInterviewCategory === "all" || q.category === activeInterviewCategory;
    const matchesDifficulty = activeInterviewDifficulty === "all" || q.difficulty === activeInterviewDifficulty;

    return matchesSearch && matchesCategory && matchesDifficulty;
  });
}

function renderInterviewProgress() {
  const prep = state.interviewPrep || { mastered: [], flagged: [], customProjects: [] };
  const masteredSet = new Set(prep.mastered || []);
  const total = window.LifeLedgerInterviewQuestions?.length || 1000;
  const masteredCount = masteredSet.size;

  const overallPercent = Math.round((masteredCount / total) * 100) || 0;

  const overallValEl = document.getElementById("interviewOverallProgressVal");
  const countEl = document.getElementById("interviewMasteredCount");
  const barEl = document.getElementById("interviewOverallProgressBar");

  if (overallValEl) overallValEl.textContent = `${overallPercent}%`;
  if (countEl) countEl.textContent = masteredCount;
  if (barEl) barEl.style.width = `${overallPercent}%`;

  // Render category progress lists
  const categoriesList = document.getElementById("interviewCategoryProgressList");
  if (categoriesList && window.LifeLedgerInterviewQuestions) {
    categoriesList.innerHTML = "";
    const cats = ["Kubernetes", "Docker", "AWS", "GCP", "Terraform", "GitLab", "MLOps", "Observability", "Security", "Linux", "Networking", "Troubleshooting", "System Design", "Scripting"];
    cats.forEach(cat => {
      const catQuestions = window.LifeLedgerInterviewQuestions.filter(q => q.category === cat);
      if (catQuestions.length === 0) return;
      const catMastered = catQuestions.filter(q => masteredSet.has(q.id)).length;
      const percent = Math.round((catMastered / catQuestions.length) * 100) || 0;
      
      const row = document.createElement("div");
      row.innerHTML = `
        <div class="progress-row">
          <span>${cat}</span>
          <strong>${catMastered}/${catQuestions.length} (${percent}%)</strong>
        </div>
        <div class="progress-row-bar-wrapper">
          <div class="progress-row-bar" style="width: ${percent}%;"></div>
        </div>
      `;
      categoriesList.appendChild(row);
    });
  }
}

function renderInterviewQuestions() {
  const grid = document.getElementById("interviewQuestionsGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const filtered = getFilteredQuestions();
  const totalPages = Math.max(1, Math.ceil(filtered.length / INTERVIEW_PAGE_SIZE));
  if (activeInterviewPage >= totalPages) activeInterviewPage = totalPages - 1;
  if (activeInterviewPage < 0) activeInterviewPage = 0;

  const pageNumEl = document.getElementById("interviewPageNumber");
  if (pageNumEl) pageNumEl.textContent = `Page ${activeInterviewPage + 1} of ${totalPages}`;

  const prevBtn = document.getElementById("interviewPagePrev");
  const nextBtn = document.getElementById("interviewPageNext");
  if (prevBtn) prevBtn.disabled = activeInterviewPage === 0;
  if (nextBtn) nextBtn.disabled = activeInterviewPage === totalPages - 1;

  const startIndex = activeInterviewPage * INTERVIEW_PAGE_SIZE;
  const pageItems = filtered.slice(startIndex, startIndex + INTERVIEW_PAGE_SIZE);

  if (pageItems.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">No questions matched your search criteria.</div>`;
    return;
  }

  const prep = state.interviewPrep || { mastered: [], flagged: [], customProjects: [] };
  const masteredSet = new Set(prep.mastered || []);
  const flaggedSet = new Set(prep.flagged || []);

  pageItems.forEach((q) => {
    const card = document.createElement("article");
    card.className = "interview-card";
    card.dataset.id = q.id;

    const diffClass = q.difficulty.toLowerCase();
    const isMastered = masteredSet.has(q.id);
    const isFlagged = flaggedSet.has(q.id);

    card.innerHTML = `
      <div class="interview-card-header">
        <span class="badge-difficulty ${diffClass}">${q.difficulty}</span>
        <span class="stack-meta" style="font-weight:700;">${escapeHTML(q.category)}</span>
      </div>
      <div class="interview-card-question">${escapeHTML(q.question)}</div>
      
      <div class="answer-box ${showAllAnswers ? "" : "hidden"}" id="ans-${q.id}">
        ${q.answer.replace(/\n/g, "<br>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/### (.+)/g, "<strong>$1</strong>")}
      </div>

      <div class="interview-card-actions">
        <button class="secondary-button toggle-ans-btn" type="button" style="padding: 4px 8px; font-size: 0.8rem;">
          ${showAllAnswers ? "🙈 Hide Answer" : "👁 Show Answer"}
        </button>
        
        <div class="interview-card-checkboxes" style="margin-left: auto;">
          <label>
            <input type="checkbox" class="cb-mastered" ${isMastered ? "checked" : ""} />
            <span style="color:${isMastered ? "var(--good)" : "inherit"}">Mastered</span>
          </label>
          <label>
            <input type="checkbox" class="cb-flagged" ${isFlagged ? "checked" : ""} />
            <span style="color:${isFlagged ? "var(--chart-expense)" : "inherit"}">Review</span>
          </label>
        </div>
      </div>
    `;

    // Bind Answer Toggle
    card.querySelector(".toggle-ans-btn").addEventListener("click", (e) => {
      const box = card.querySelector(".answer-box");
      const isHidden = box.classList.toggle("hidden");
      e.target.textContent = isHidden ? "👁 Show Answer" : "🙈 Hide Answer";
    });

    // Bind Mastered Toggle
    card.querySelector(".cb-mastered").addEventListener("change", async (e) => {
      const isChecked = e.target.checked;
      const prepState = state.interviewPrep || { mastered: [], flagged: [], customProjects: [] };
      if (!prepState.mastered) prepState.mastered = [];
      
      if (isChecked) {
        if (!prepState.mastered.includes(q.id)) prepState.mastered.push(q.id);
      } else {
        prepState.mastered = prepState.mastered.filter(id => id !== q.id);
      }
      state.interviewPrep = prepState;
      renderInterviewProgress();
      
      // Highlight label
      const labelText = e.target.nextElementSibling;
      labelText.style.color = isChecked ? "var(--good)" : "inherit";
      
      await saveData(true, "study");
    });

    // Bind Flagged Toggle
    card.querySelector(".cb-flagged").addEventListener("change", async (e) => {
      const isChecked = e.target.checked;
      const prepState = state.interviewPrep || { mastered: [], flagged: [], customProjects: [] };
      if (!prepState.flagged) prepState.flagged = [];

      if (isChecked) {
        if (!prepState.flagged.includes(q.id)) prepState.flagged.push(q.id);
      } else {
        prepState.flagged = prepState.flagged.filter(id => id !== q.id);
      }
      state.interviewPrep = prepState;
      
      // Highlight label
      const labelText = e.target.nextElementSibling;
      labelText.style.color = isChecked ? "var(--chart-expense)" : "inherit";

      await saveData(true, "study");
    });

    grid.appendChild(card);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// INTERVIEW TRACKER — Data, Render, Modal, CRUD
// ═══════════════════════════════════════════════════════════════════════════

let itvSearchQuery = "";
const ITV_PAGE = 25;
let itvShown = ITV_PAGE;
let itvListSignature = "";
let itvFeedbackFilter = "";

// ── Helpers ───────────────────────────────────────────────────────────────

function itvFeedbackClass(feedback) {
  if (!feedback) return "pending";
  const f = feedback.toLowerCase();
  if (f.includes("positive") || f.includes("offer")) return "positive";
  if (f.includes("negative") || f.includes("reject")) return "negative";
  if (f.includes("hold") || f.includes("progress")) return "hold";
  return "pending";
}

function itvFeedbackEmoji(feedback) {
  const cls = itvFeedbackClass(feedback);
  if (cls === "positive") return "✅";
  if (cls === "negative") return "❌";
  if (cls === "hold") return "⏳";
  return "🔔";
}

function itvFormatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric"
    });
  } catch (e) { return dateStr; }
}

function itvCompanyInitials(name) {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase() || name[0].toUpperCase();
}

function itvVal(v) {
  return (v || "").trim();
}

// ── Render Stats ─────────────────────────────────────────────────────────

function renderItvStats() {
  const entries = state.interviewTrackerEntries || [];
  const total = entries.length;
  const positive = entries.filter(e => itvFeedbackClass(e.feedback) === "positive").length;
  const hold = entries.filter(e => itvFeedbackClass(e.feedback) === "hold").length;
  const negative = entries.filter(e => itvFeedbackClass(e.feedback) === "negative").length;
  const pending = total - positive - hold - negative;   // no feedback yet, so the four tiles always add up to the total

  document.getElementById("itvStatTotal")?.textContent && (document.getElementById("itvStatTotal").textContent = total);
  document.getElementById("itvStatPositive")?.textContent && (document.getElementById("itvStatPositive").textContent = positive);
  document.getElementById("itvStatHold")?.textContent && (document.getElementById("itvStatHold").textContent = hold);
  document.getElementById("itvStatNegative")?.textContent && (document.getElementById("itvStatNegative").textContent = negative);

  const setNum = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setNum("itvStatTotal", total);
  setNum("itvStatPositive", positive);
  setNum("itvStatHold", hold);
  setNum("itvStatNegative", negative);
  setNum("itvStatPending", pending);
}

// ── Render Entry Cards ───────────────────────────────────────────────────

function renderInterviewTracker() {
  renderItvStats();

  const list = document.getElementById("itvEntriesList");
  const emptyState = document.getElementById("itvEmptyState");
  if (!list) return;

  const allEntries = [...(state.interviewTrackerEntries || [])];

  // Sort by date descending (latest first)
  allEntries.sort((a, b) => {
    const da = a.date ? new Date(a.date) : new Date(0);
    const db = b.date ? new Date(b.date) : new Date(0);
    return db - da;
  });

  // Apply filters
  const q = itvSearchQuery.toLowerCase().trim();
  const ff = itvFeedbackFilter.trim();

  const filtered = allEntries.filter(e => {
    const matchQ = !q ||
      (e.company || "").toLowerCase().includes(q) ||
      (e.recruiter || "").toLowerCase().includes(q) ||
      (e.role || "").toLowerCase().includes(q) ||
      (e.interviewer || "").toLowerCase().includes(q) ||
      (e.emailSubject || "").toLowerCase().includes(q) ||
      (e.notes || "").toLowerCase().includes(q);
    const matchF = !ff || (e.feedback || "") === ff;
    return matchQ && matchF;
  });

  // A new search or filter starts again from the first page
  const signature = `${q}|${ff}`;
  if (signature !== itvListSignature) { itvListSignature = signature; itvShown = ITV_PAGE; }

  list.innerHTML = "";
  list.parentElement?.querySelector(".itv-more")?.remove();

  if (filtered.length === 0) {
    if (emptyState) emptyState.style.display = "";
  } else {
    if (emptyState) emptyState.style.display = "none";
    filtered.slice(0, itvShown).forEach(entry => {
      list.appendChild(buildItvCard(entry));
    });
    if (filtered.length > itvShown) {
      const more = document.createElement("div");
      more.className = "itv-more";
      const left = filtered.length - itvShown;
      more.innerHTML = `<span class="itv-more-count"></span><button type="button" class="secondary-button"></button>`;
      more.querySelector(".itv-more-count").textContent = `Showing ${itvShown} of ${filtered.length}`;
      more.querySelector("button").textContent = `Show ${Math.min(ITV_PAGE, left)} more`;
      more.querySelector("button").addEventListener("click", () => { itvShown += ITV_PAGE; renderInterviewTracker(); });
      list.after(more);
    }
  }
}

function buildItvCard(entry) {
  const feedbackCls = itvFeedbackClass(entry.feedback);
  const card = document.createElement("div");
  card.className = `itv-entry-card feedback-${feedbackCls}`;
  card.dataset.itvId = entry.id;

  const initials = itvCompanyInitials(entry.company);
  const dateStr = itvFormatDate(entry.date);
  const rolePart = itvVal(entry.role) ? `<span class="itv-dot"></span><span class="itv-role-tag">${escapeHtml(entry.role)}</span>` : "";
  const roundPart = itvVal(entry.round) ? `<span class="itv-dot"></span><span class="itv-round-tag">${escapeHtml(entry.round)}</span>` : "";
  const pillLabel = `${itvFeedbackEmoji(entry.feedback)} ${entry.feedback || "Pending"}`;

  // Questions formatted as list
  const questionsHtml = itvVal(entry.questions)
    ? `<div class="itv-detail-item itv-full-width" style="margin-bottom:16px;">
         <div class="itv-section-heading">❓ Questions Asked</div>
         <div class="itv-questions-block">${escapeHtml(entry.questions)}</div>
       </div>`
    : "";

  const notesHtml = itvVal(entry.notes)
    ? `<div class="itv-detail-item itv-full-width" style="margin-bottom:16px;">
         <div class="itv-section-heading">📝 Notes & Observations</div>
         <div class="itv-notes-block">${escapeHtml(entry.notes)}</div>
       </div>`
    : "";

  const linkedinHtml = itvVal(entry.linkedin)
    ? `<a href="${escapeAttr(entry.linkedin)}" target="_blank" rel="noopener noreferrer">${escapeHtml(entry.linkedin.replace(/^https?:\/\/(www\.)?/i, ""))}</a>`
    : `<span class="empty-val">—</span>`;

  card.innerHTML = `
    <div class="itv-card-header" aria-expanded="false" role="button" tabindex="0">
      <div class="itv-card-header-left">
        <div class="itv-company-logo">${escapeHtml(initials)}</div>
        <div class="itv-header-text">
          <div class="itv-company-name">${escapeHtml(entry.company || "Unknown Company")}</div>
          <div class="itv-meta-row">
            <span class="itv-date-badge">📅 ${dateStr}</span>
            ${rolePart}
            ${roundPart}
          </div>
        </div>
      </div>
      <div class="itv-header-right">
        <span class="itv-feedback-pill ${feedbackCls}">${pillLabel}</span>
        <span class="itv-chevron">▼</span>
      </div>
    </div>
    <div class="itv-card-body">
      <div class="itv-detail-grid">
        <div class="itv-detail-item">
          <div class="itv-detail-label">📧 Email Subject</div>
          <div class="itv-detail-value">${itvVal(entry.emailSubject) ? escapeHtml(entry.emailSubject) : '<span class="empty-val">—</span>'}</div>
        </div>
        <div class="itv-detail-item">
          <div class="itv-detail-label">👤 Recruiter</div>
          <div class="itv-detail-value">${itvVal(entry.recruiter) ? escapeHtml(entry.recruiter) : '<span class="empty-val">—</span>'}</div>
        </div>
        <div class="itv-detail-item">
          <div class="itv-detail-label">📞 HR Contact</div>
          <div class="itv-detail-value">${itvVal(entry.hrContact) ? escapeHtml(entry.hrContact) : '<span class="empty-val">—</span>'}</div>
        </div>
        <div class="itv-detail-item">
          <div class="itv-detail-label">🧑‍💻 Interviewer</div>
          <div class="itv-detail-value">${itvVal(entry.interviewer) ? escapeHtml(entry.interviewer) : '<span class="empty-val">—</span>'}</div>
        </div>
        <div class="itv-detail-item">
          <div class="itv-detail-label">🔗 LinkedIn</div>
          <div class="itv-detail-value">${linkedinHtml}</div>
        </div>
        <div class="itv-detail-item">
          <div class="itv-detail-label">🏷️ Outcome</div>
          <div class="itv-detail-value">${escapeHtml(entry.feedback || "Pending")}</div>
        </div>
      </div>
      ${questionsHtml}
      ${notesHtml}
      <div class="itv-card-actions">
        <button class="itv-edit-btn" data-itv-edit="${escapeAttr(entry.id)}">✏️ Edit</button>
        <button class="itv-delete-btn" data-itv-delete="${escapeAttr(entry.id)}">🗑️ Delete</button>
      </div>
    </div>
  `;

  // Toggle expand on header click / keyboard
  const header = card.querySelector(".itv-card-header");
  const expand = () => {
    const expanded = card.classList.toggle("expanded");
    header.setAttribute("aria-expanded", expanded);
  };

  header.addEventListener("click", expand);
  header.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); expand(); } });

  // Edit
  card.querySelector("[data-itv-edit]")?.addEventListener("click", e => {
    e.stopPropagation();
    openItvModal(entry.id);
  });

  // Delete
  card.querySelector("[data-itv-delete]")?.addEventListener("click", e => {
    e.stopPropagation();
    if (!confirm(`Delete the interview entry for "${entry.company}"? This cannot be undone.`)) return;
    state.interviewTrackerEntries = (state.interviewTrackerEntries || []).filter(en => en.id !== entry.id);
    saveData();
    renderInterviewTracker();
    toast("Interview entry deleted.");
  });

  return card;
}

// ── HTML Escape helpers ───────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function escapeAttr(str) {
  return String(str || "").replace(/"/g, "&quot;");
}

// ── Modal open / prefill ─────────────────────────────────────────────────

function openItvModal(editId = null) {
  const modal = document.getElementById("itvModal");
  const title = document.getElementById("itvModalTitle");
  if (!modal) return;

  // Reset form
  document.getElementById("itvFieldDate").value = "";
  document.getElementById("itvFieldCompany").value = "";
  document.getElementById("itvFieldRole").value = "";
  document.getElementById("itvFieldFeedback").value = "";
  document.getElementById("itvFieldRound").value = "";
  document.getElementById("itvFieldEmailSubject").value = "";
  document.getElementById("itvFieldRecruiter").value = "";
  document.getElementById("itvFieldHRContact").value = "";
  document.getElementById("itvFieldInterviewer").value = "";
  document.getElementById("itvFieldLinkedIn").value = "";
  document.getElementById("itvFieldQuestions").value = "";
  document.getElementById("itvFieldNotes").value = "";
  document.getElementById("itvFieldEditId").value = "";

  if (editId) {
    const entry = (state.interviewTrackerEntries || []).find(e => e.id === editId);
    if (entry) {
      document.getElementById("itvFieldDate").value = entry.date || "";
      document.getElementById("itvFieldCompany").value = entry.company || "";
      document.getElementById("itvFieldRole").value = entry.role || "";
      document.getElementById("itvFieldFeedback").value = entry.feedback || "";
      document.getElementById("itvFieldRound").value = entry.round || "";
      document.getElementById("itvFieldEmailSubject").value = entry.emailSubject || "";
      document.getElementById("itvFieldRecruiter").value = entry.recruiter || "";
      document.getElementById("itvFieldHRContact").value = entry.hrContact || "";
      document.getElementById("itvFieldInterviewer").value = entry.interviewer || "";
      document.getElementById("itvFieldLinkedIn").value = entry.linkedin || "";
      document.getElementById("itvFieldQuestions").value = entry.questions || "";
      document.getElementById("itvFieldNotes").value = entry.notes || "";
      document.getElementById("itvFieldEditId").value = editId;
      if (title) title.textContent = `Edit Interview — ${entry.company || ""}`;
    }
  } else {
    // Default date to today
    document.getElementById("itvFieldDate").value = new Date().toISOString().slice(0, 10);
    if (title) title.textContent = "Add Interview Entry";
  }

  openModal("itvModal");

  setTimeout(() => {
    document.getElementById("itvFieldCompany")?.focus();
  }, 60);
}

function closeItvModal() {
  const modal = document.getElementById("itvModal");
  if (modal) closeModal(modal);
}

// ── Save ──────────────────────────────────────────────────────────────────

function saveItvEntry() {
  const dateVal = document.getElementById("itvFieldDate")?.value?.trim();
  const company = document.getElementById("itvFieldCompany")?.value?.trim();
  const feedback = document.getElementById("itvFieldFeedback")?.value?.trim();

  if (!dateVal) { toast("⚠️ Please enter an interview date."); return; }
  if (!company) { toast("⚠️ Please enter the company name."); return; }
  if (!feedback) { toast("⚠️ Please select an outcome/feedback."); return; }

  const editId = document.getElementById("itvFieldEditId")?.value?.trim();

  const newEntry = {
    date: dateVal,
    company,
    role: document.getElementById("itvFieldRole")?.value?.trim() || "",
    feedback,
    round: document.getElementById("itvFieldRound")?.value?.trim() || "",
    emailSubject: document.getElementById("itvFieldEmailSubject")?.value?.trim() || "",
    recruiter: document.getElementById("itvFieldRecruiter")?.value?.trim() || "",
    hrContact: document.getElementById("itvFieldHRContact")?.value?.trim() || "",
    interviewer: document.getElementById("itvFieldInterviewer")?.value?.trim() || "",
    linkedin: document.getElementById("itvFieldLinkedIn")?.value?.trim() || "",
    questions: document.getElementById("itvFieldQuestions")?.value?.trim() || "",
    notes: document.getElementById("itvFieldNotes")?.value?.trim() || "",
  };

  if (editId) {
    const idx = (state.interviewTrackerEntries || []).findIndex(e => e.id === editId);
    if (idx >= 0) {
      state.interviewTrackerEntries[idx] = { ...state.interviewTrackerEntries[idx], ...newEntry };
      toast("✅ Interview entry updated!");
    }
  } else {
    newEntry.id = `itv-${generateUUID()}`;
    if (!state.interviewTrackerEntries) state.interviewTrackerEntries = [];
    state.interviewTrackerEntries.push(newEntry);
    toast("✅ Interview entry added!");
  }

  saveData();
  closeItvModal();
  renderInterviewTracker();
}


// ── CSV Import / Export ───────────────────────────────────────────────────
// Accepts the same columns as the interview tracker sheet (Interview Date, Company Name, Role / Position,
// Outcome / Feedback, Round / Stage, Email Subject Line, Recruiter Name, HR Contact Number, Interviewer Name,
// Interviewer LinkedIn, Questions Asked, plus optional Notes and Verification). "NA" cells become empty.

const ITV_IMPORT_HEADERS = {
  "interview date": "date", "date": "date",
  "company name": "company", "company": "company",
  "role position": "role", "role": "role", "position": "role",
  "outcome feedback": "outcome", "outcome": "outcome", "feedback": "outcome",
  "round stage": "round", "round": "round", "stage": "round",
  "email subject line": "emailSubject", "email subject": "emailSubject", "subject": "emailSubject",
  "recruiter name": "recruiter", "recruiter": "recruiter",
  "hr contact number": "hrContact", "hr contact": "hrContact", "phone": "hrContact",
  "interviewer name": "interviewer", "interviewer": "interviewer",
  "interviewer linkedin": "linkedin", "linkedin": "linkedin",
  "questions asked": "questions", "questions": "questions",
  "notes": "notes", "verification": "verification",
};

function itvNormalizeHeader(h) {
  return String(h || "").replace(/^﻿/, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function itvCleanCell(v) {
  const s = String(v ?? "").trim();
  return /^(na|n\/a|-|—|none|null)$/i.test(s) ? "" : s;
}

// Maps free-text outcomes ("Completed (Rejected)", "Selected / Joined"...) to the tracker's 4 feedback values.
function itvMapOutcomeToFeedback(text) {
  const t = String(text || "").toLowerCase();
  if (!t.trim()) return "Pending";
  if (/rejected|not selected|failed|no show|not advanced|farewell|removed from|not shortlisted|did not proceed/.test(t)) return "Negative";
  if (/offer|selected|joined|cleared|moved to round|proceed|positive/.test(t)) return "Positive";
  if (/cancel|reschedul/.test(t)) return "Hold";
  return "Pending";
}

// DD/MM/YYYY (day first), D-M-YYYY or YYYY-MM-DD → YYYY-MM-DD; "" when unreadable.
function itvParseImportDate(v) {
  const s = String(v || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (!m) return "";
  const day = Number(m[1]), month = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${m[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseInterviewTrackerCSV(text) {
  // parseCSV returns one object per data row, keyed by the header text
  const records = parseCSV(String(text || "").replace(/^\uFEFF/, ""));
  if (!records.length) return { entries: [], skipped: 0, error: "The file is empty." };
  const fieldOf = Object.fromEntries(Object.keys(records[0]).map(h => [h, ITV_IMPORT_HEADERS[itvNormalizeHeader(h)] || null]));
  const fields = Object.values(fieldOf);
  if (!fields.includes("company") || !fields.includes("date")) {
    return { entries: [], skipped: 0, error: "Could not find the 'Interview Date' and 'Company Name' columns." };
  }
  const entries = [];
  let skipped = 0;
  records.forEach((record) => {
    const rec = {};
    Object.entries(record).forEach(([header, value]) => { if (fieldOf[header]) rec[fieldOf[header]] = itvCleanCell(value); });
    if (!Object.values(rec).some(Boolean)) return;
    const date = itvParseImportDate(rec.date);
    if (!date || !rec.company) { skipped += 1; return; }
    const noteParts = [];
    if (rec.outcome) noteParts.push(`Outcome: ${rec.outcome}`);
    if (rec.notes) noteParts.push(rec.notes);
    if (rec.verification) noteParts.push(`Source check: ${rec.verification}`);
    entries.push({
      date,
      company: rec.company,
      role: rec.role || "",
      feedback: itvMapOutcomeToFeedback(rec.outcome),
      round: rec.round || "",
      emailSubject: rec.emailSubject || "",
      recruiter: rec.recruiter || "",
      hrContact: rec.hrContact || "",
      interviewer: rec.interviewer || "",
      linkedin: rec.linkedin || "",
      questions: rec.questions || "",
      notes: noteParts.join("\n"),
    });
  });
  return { entries, skipped, error: "" };
}

function itvEntryKey(e) {
  return `${e.date}|${String(e.company || "").trim().toLowerCase()}|${String(e.round || "").trim().toLowerCase()}`;
}

// Adds only entries that are not already present (same date + company + round).
function mergeInterviewEntries(existing, incoming) {
  const seen = new Set((existing || []).map(itvEntryKey));
  const added = [];
  let duplicates = 0;
  (incoming || []).forEach((e) => {
    const key = itvEntryKey(e);
    if (seen.has(key)) { duplicates += 1; return; }
    seen.add(key);
    added.push({ ...e, id: `itv-${generateUUID()}` });
  });
  return { added, duplicates };
}

function importInterviewTrackerFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const parsed = parseInterviewTrackerCSV(reader.result);
    if (parsed.error) { toast(`⚠️ ${parsed.error}`); return; }
    const { added, duplicates } = mergeInterviewEntries(state.interviewTrackerEntries, parsed.entries);
    if (added.length === 0) {
      toast(`ℹ️ Nothing new to import (${duplicates} already in the tracker${parsed.skipped ? `, ${parsed.skipped} unreadable rows` : ""}).`);
      return;
    }
    if (!confirm(`Import ${added.length} interview entr${added.length === 1 ? "y" : "ies"}?\n\n${duplicates} already in the tracker will be skipped${parsed.skipped ? `, ${parsed.skipped} unreadable rows ignored` : ""}.`)) return;
    if (!state.interviewTrackerEntries) state.interviewTrackerEntries = [];
    state.interviewTrackerEntries.push(...added);
    saveData();
    renderInterviewTracker();
    toast(`✅ Imported ${added.length} interview entr${added.length === 1 ? "y" : "ies"}.`);
  };
  reader.onerror = () => toast("⚠️ Could not read that file.");
  reader.readAsText(file);
}

function exportInterviewTrackerCSV() {
  const entries = (state.interviewTrackerEntries || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (entries.length === 0) { toast("⚠️ No interview entries to export yet."); return; }
  const headers = ["Interview Date", "Company Name", "Role / Position", "Outcome / Feedback", "Round / Stage", "Email Subject Line", "Recruiter Name", "HR Contact Number", "Interviewer Name", "Interviewer LinkedIn", "Questions Asked", "Notes"];
  const dmy = (iso) => { const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || ""); };
  const lines = entries.map(e => [dmy(e.date), e.company, e.role, e.feedback, e.round, e.emailSubject, e.recruiter, e.hrContact, e.interviewer, e.linkedin, e.questions, e.notes]
    .map(v => `"${String(v || "NA").replace(/"/g, '""')}"`).join(","));
  const blob = new Blob(["﻿" + [headers.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `LifeLedger_Interview_Tracker_${todayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast("📤 Interview tracker exported.");
}

// ── Bind Interview Tracker Controls ──────────────────────────────────────

let isItvBound = false;
function bindInterviewTracker() {
  if (isItvBound) return;
  isItvBound = true;

  // Add button
  document.getElementById("itvAddBtn")?.addEventListener("click", () => openItvModal());

  // Modal close
  document.getElementById("itvModalClose")?.addEventListener("click", closeItvModal);
  document.getElementById("itvModalCancel")?.addEventListener("click", closeItvModal);

  // Save button
  document.getElementById("itvModalSave")?.addEventListener("click", saveItvEntry);

  // Backdrop click closes modal
  document.getElementById("itvModal")?.addEventListener("click", e => {
    if (e.target === e.currentTarget) closeItvModal();
  });

  // ESC key closes modal (handled by global modal handler, but also local guard)
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !document.getElementById("itvModal")?.hidden) {
      closeItvModal();
    }
  });

  // Search
  document.getElementById("itvSearchInput")?.addEventListener("input", e => {
    itvSearchQuery = e.target.value;
    renderInterviewTracker();
  });

  // Feedback filter
  document.getElementById("itvFeedbackFilter")?.addEventListener("change", e => {
    itvFeedbackFilter = e.target.value;
    renderInterviewTracker();
  });

  // CSV import / export
  const importInput = document.getElementById("itvImportFile");
  document.getElementById("itvImportBtn")?.addEventListener("click", () => importInput?.click());
  importInput?.addEventListener("change", (e) => {
    importInterviewTrackerFile(e.target.files?.[0]);
    e.target.value = "";
  });
  document.getElementById("itvExportBtn")?.addEventListener("click", exportInterviewTrackerCSV);
}

let isInterviewControlsInitialized = false;
function initInterviewControls() {
  if (isInterviewControlsInitialized) return;
  isInterviewControlsInitialized = true;

  const search = document.getElementById("interviewSearch");
  const catFilter = document.getElementById("interviewCategoryFilter");
  const diffBtns = document.querySelectorAll("[data-diff-btn]");
  const toggleAllBtn = document.getElementById("interviewToggleAllAnswersBtn");

  if (search) {
    search.addEventListener("input", debounce(() => {
      interviewSearchQuery = search.value.toLowerCase().trim();
      activeInterviewPage = 0;
      renderInterviewQuestions();
    }, 150));
  }

  if (catFilter) {
    catFilter.addEventListener("change", (e) => {
      activeInterviewCategory = e.target.value;
      activeInterviewPage = 0;
      renderInterviewQuestions();
    });
  }

  diffBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      diffBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeInterviewDifficulty = btn.dataset.diffBtn;
      activeInterviewPage = 0;
      renderInterviewQuestions();
    });
  });

  if (toggleAllBtn) {
    toggleAllBtn.addEventListener("click", () => {
      showAllAnswers = !showAllAnswers;
      toggleAllBtn.textContent = showAllAnswers ? "🙈 Hide all answers" : "👁 Show all answers";
      renderInterviewQuestions();
    });
  }

  document.getElementById("interviewPagePrev")?.addEventListener("click", () => {
    activeInterviewPage = Math.max(0, activeInterviewPage - 1);
    renderInterviewQuestions();
  });

  document.getElementById("interviewPageNext")?.addEventListener("click", () => {
    activeInterviewPage += 1;
    renderInterviewQuestions();
  });
}

function initSimulator() {
  const profileSelect = document.getElementById("simulatorProfileSelect");
  const customForm = document.getElementById("customProjectForm");
  const startBtn = document.getElementById("startSimulatorBtn");

  if (profileSelect) {
    profileSelect.addEventListener("change", (e) => {
      if (customForm) {
        customForm.style.display = e.target.value === "custom" ? "block" : "none";
      }
    });
  }

  if (startBtn) {
    startBtn.addEventListener("click", () => {
      const profileVal = profileSelect.value;
      let title = "";
      let techStack = "";
      let challenges = "";
      let rounds = [];

      if (profileVal === "custom") {
        title = document.getElementById("customProjectTitle").value.trim() || "Custom Personal Project";
        techStack = document.getElementById("customProjectStack").value.trim() || "DevOps & Cloud Stack";
        challenges = document.getElementById("customProjectChallenges").value.trim() || "Scalability and reliability";

        if (!title || !techStack) {
          toast("Please enter a project title and tech stack.");
          return;
        }

        // Dynamically build 3 mock rounds based on their custom project input
        rounds = [
          {
            question: `Interviewer: Let's discuss your project: "${title}". Looking at your tech stack: "${techStack}", how do you design the Infrastructure as Code (IaC) to ensure it can be deployed consistently across dev, staging, and production environments?`,
            keywords: ["terraform", "workspace", "module", "variables", "state", "backend", "git", "ci/cd", "env"],
            modelAnswer: `For IaC in "${title}", we use Terraform modules to define reusable infrastructure components. Environment differences are handled via separate tfvars files (e.g. dev.tfvars, prod.tfvars) or Terraform workspaces. The state files are stored in a secure remote backend (like S3/GCS) with state locking enabled.`
          },
          {
            question: `Interviewer: You mentioned challenges: "${challenges}". In your architecture, if you experience sudden scaling bottlenecks or outages related to these challenges, what is your SRE incident response plan to mitigate them in real time?`,
            keywords: ["restart", "logs", "metrics", "prometheus", "grafana", "autoscaling", "rollback", "cpu", "memory", "replica"],
            modelAnswer: `First, I inspect Prometheus/Grafana dashboards for metric anomalies (CPU/Memory spikes, network drop) and view stdout logs. Immediate mitigations include scaling the deployment replicas horizontally, temporary cache introduction, or rollback to the last stable deployment if caused by a recent release.`
          },
          {
            question: `Interviewer: For SRE observability, what Service Level Indicators (SLIs) and Service Level Objectives (SLOs) would you define for this application to monitor user happiness?`,
            keywords: ["sli", "slo", "latency", "error rate", "availability", "prometheus", "99%", "p99", "p95", "uptime"],
            modelAnswer: `I would define two core SLIs: 1) Availability: % of HTTP requests returning 2xx/3xx over 30 days (SLO target: 99.9%). 2) Latency: % of successful requests completed in < 200ms (p95) over 30 days (SLO target: 99%). We track the error budget spend in Prometheus to track reliability.`
          }
        ];
      } else {
        const config = window.LifeLedgerSimulatorConfigs[profileVal];
        if (!config) return;
        title = config.title;
        techStack = config.techStack;
        challenges = config.challenges;
        rounds = config.rounds;
      }

      // Start session
      activeSimulatorSession = {
        title,
        techStack,
        challenges,
        rounds,
        currentRound: 0,
        history: []
      };

      // Switch view to console
      document.getElementById("interviewQAExplorer").style.display = "none";
      document.getElementById("interviewConsolePanel").style.display = "block";
      document.getElementById("interviewTabQA").classList.remove("active");
      
      const consoleTab = document.getElementById("interviewTabConsole");
      if (consoleTab) {
        consoleTab.disabled = false;
        consoleTab.classList.add("active");
      }
      
      const liveBadge = document.getElementById("simulatorLiveBadge");
      if (liveBadge) liveBadge.style.display = "inline";

      document.getElementById("simulatorCurrentTitle").textContent = title;
      document.getElementById("simulatorCurrentStack").textContent = techStack;

      // Reset terminal and start
      const terminal = document.getElementById("simulatorTerminal");
      terminal.innerHTML = "";

      addTerminalMessage("system", `Starting SRE Mock Interview Simulator for "${title}"...`);
      addTerminalMessage("interviewer", `Hello! Thanks for taking the time today. I see you've worked on "${title}". Let's start the technical evaluation. \n\n${rounds[0].question}`);
      
      updateSimulatorRoundIndicator();
      
      document.getElementById("simulatorUserAnswer").value = "";
      document.getElementById("simulatorEvaluationCard").style.display = "none";
    });
  }

  // Bind Console Tab buttons
  document.getElementById("interviewTabQA")?.addEventListener("click", () => {
    document.getElementById("interviewQAExplorer").style.display = "block";
    document.getElementById("interviewConsolePanel").style.display = "none";
    document.getElementById("interviewTabQA").classList.add("active");
    document.getElementById("interviewTabConsole").classList.remove("active");
  });

  document.getElementById("interviewTabConsole")?.addEventListener("click", () => {
    if (activeSimulatorSession) {
      document.getElementById("interviewQAExplorer").style.display = "none";
      document.getElementById("interviewConsolePanel").style.display = "block";
      document.getElementById("interviewTabQA").classList.remove("active");
      document.getElementById("interviewTabConsole").classList.add("active");
    }
  });

  document.getElementById("endSimulatorBtn")?.addEventListener("click", () => {
    if (confirm("Are you sure you want to end the mock interview? All progress in this session will be lost.")) {
      endSimulatorSession();
    }
  });

  document.getElementById("simulatorRevealModelBtn")?.addEventListener("click", () => {
    if (!activeSimulatorSession) return;
    const currentRound = activeSimulatorSession.rounds[activeSimulatorSession.currentRound];
    
    // Auto populate the answer field with the model answer or reveal it
    const textarea = document.getElementById("simulatorUserAnswer");
    textarea.value = `[Model Answer Draft]: ${currentRound.modelAnswer}`;
    toast("Model answer suggestion copied to input!");
  });

  document.getElementById("simulatorSubmitAnswerBtn")?.addEventListener("click", () => {
    submitSimulatorResponse();
  });
}

function endSimulatorSession() {
  activeSimulatorSession = null;
  document.getElementById("interviewQAExplorer").style.display = "block";
  document.getElementById("interviewConsolePanel").style.display = "none";
  document.getElementById("interviewTabQA").classList.add("active");
  
  const consoleTab = document.getElementById("interviewTabConsole");
  if (consoleTab) {
    consoleTab.disabled = true;
    consoleTab.classList.remove("active");
  }
  
  const liveBadge = document.getElementById("simulatorLiveBadge");
  if (liveBadge) liveBadge.style.display = "none";
  document.getElementById("simulatorEvaluationCard").style.display = "none";
}

function addTerminalMessage(sender, text) {
  const terminal = document.getElementById("simulatorTerminal");
  if (!terminal) return;

  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${sender}`;
  bubble.innerHTML = text.replace(/\n/g, "<br>");
  terminal.appendChild(bubble);
  
  // Scroll to bottom
  terminal.scrollTop = terminal.scrollHeight;
}

function updateSimulatorRoundIndicator() {
  const indicator = document.getElementById("simulatorRoundIndicator");
  if (!indicator || !activeSimulatorSession) return;
  const current = activeSimulatorSession.currentRound + 1;
  const total = activeSimulatorSession.rounds.length;
  indicator.textContent = `Round ${current} of ${total}`;
}

function submitSimulatorResponse() {
  if (!activeSimulatorSession) return;
  const textarea = document.getElementById("simulatorUserAnswer");
  const text = textarea.value.trim();
  
  if (!text) {
    toast("Please enter your response before submitting.");
    return;
  }

  // Add user message to terminal
  addTerminalMessage("user", text);

  // Evaluate answer
  const roundIdx = activeSimulatorSession.currentRound;
  const round = activeSimulatorSession.rounds[roundIdx];
  
  // Keyword evaluation algorithm
  const textLower = text.toLowerCase();
  const matchedKeywords = round.keywords.filter((kw) => textLower.includes(kw));
  const totalKeywords = round.keywords.length;
  const scoreRatio = matchedKeywords.length / Math.max(1, totalKeywords);
  
  let grade = "Needs Improvement";
  let scorePercent = Math.round(scoreRatio * 100);
  
  if (scorePercent >= 80) grade = "Excellent SRE Knowledge!";
  else if (scorePercent >= 45) grade = "Good Conceptual Understanding";

  // Show Evaluation Card
  const evalCard = document.getElementById("simulatorEvaluationCard");
  const evalBody = document.getElementById("simulatorEvaluationBody");
  
  if (evalCard && evalBody) {
    evalCard.style.display = "block";
    evalBody.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <span style="font-weight:700; font-size:1.1rem;">Score: <span style="color:var(--brand);">${scorePercent}%</span> (${grade})</span>
      </div>
      <div style="margin-bottom:12px;">
        <strong>SRE Keywords Analyzed:</strong><br>
        <div style="margin-top:6px;">
          ${round.keywords.map(kw => {
            const matched = matchedKeywords.includes(kw);
            return `<span class="keyword-badge ${matched ? 'matched' : ''}">${matched ? '✓' : '✗'} ${kw}</span>`;
          }).join("")}
        </div>
      </div>
      <div style="border-top:1px dashed var(--line); padding-top:12px; margin-top:12px;">
        <strong>Model Answer Suggestion:</strong>
        <p style="margin-top:6px; background:var(--panel-soft); padding:10px; border-radius:var(--radius-small); font-size:0.88rem; line-height:1.55;">
          ${round.modelAnswer}
        </p>
      </div>
    `;
    
    // Scroll evaluation card into view
    evalCard.scrollIntoView({ behavior: "smooth" });
  }

  // Advance session
  activeSimulatorSession.currentRound++;
  
  // Clear input
  textarea.value = "";

  if (activeSimulatorSession.currentRound < activeSimulatorSession.rounds.length) {
    // Post next question after a brief delay
    setTimeout(() => {
      addTerminalMessage("interviewer", `Moving on. \n\n${activeSimulatorSession.rounds[activeSimulatorSession.currentRound].question}`);
      updateSimulatorRoundIndicator();
    }, 1500);
  } else {
    // End of interview
    setTimeout(() => {
      addTerminalMessage("system", "Mock Interview Session Completed.");
      addTerminalMessage("interviewer", "Excellent work. We have completed the rounds. I'll pass my feedback to the SRE review panel. You can check the evaluation feedback on the dashboard!");
      
      // Keep evaluation visible, change submit button to Finish
      const submitBtn = document.getElementById("simulatorSubmitAnswerBtn");
      if (submitBtn) {
        submitBtn.textContent = "Finish & Return";
        submitBtn.onclick = () => {
          endSimulatorSession();
          submitBtn.textContent = "Submit Response";
          submitBtn.onclick = submitSimulatorResponse;
        };
      }
    }, 1500);
  }
}

function calculateTimeRemaining(dueDateStr) {
  if (!dueDateStr) return { text: "No due date", class: "" };
  const due = new Date(dueDateStr);
  if (isNaN(due.getTime())) return { text: "No due date", class: "" };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  const diffTime = due - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const days = Math.abs(diffDays);
    if (days === 1) return { text: "⚠️ Overdue by 1 day", class: "overdue-tag urgent" };
    if (days < 30) return { text: `⚠️ Overdue by ${days} days`, class: "overdue-tag urgent" };
    const months = Math.floor(days / 30);
    if (months === 1) return { text: "⚠️ Overdue by 1 month", class: "overdue-tag urgent" };
    return { text: `⚠️ Overdue by ${months} months`, class: "overdue-tag urgent" };
  } else if (diffDays === 0) {
    return { text: "📅 Due Today", class: "urgent" };
  } else if (diffDays === 1) {
    return { text: "📅 Due Tomorrow", class: "urgent" };
  } else if (diffDays < 30) {
    return { text: `📅 ${diffDays} days left`, class: diffDays <= 7 ? "urgent" : "" };
  } else {
    const months = Math.floor(diffDays / 30);
    if (months < 12) {
      if (months === 1) return { text: `📅 1 month left`, class: "" };
      return { text: `📅 ${months} months left`, class: "" };
    } else {
      const years = (diffDays / 365).toFixed(1);
      return { text: `📅 ${years} years left`, class: "" };
    }
  }
}

function getGoalCategoryConfig(category) {
  const cat = String(category || "").trim().toLowerCase();
  if (cat.includes("finance") || cat.includes("money") || cat.includes("saving") || cat.includes("investment")) {
    return { emoji: "💰", class: "cat-finance" };
  }
  if (cat.includes("career") || cat.includes("job") || cat.includes("prep") || cat.includes("study") || cat.includes("work")) {
    return { emoji: "💼", class: "cat-career" };
  }
  if (cat.includes("travel") || cat.includes("trip") || cat.includes("vacation") || cat.includes("flight")) {
    return { emoji: "✈️", class: "cat-travel" };
  }
  if (cat.includes("health") || cat.includes("exercise") || cat.includes("medical") || cat.includes("fit")) {
    return { emoji: "🩺", class: "cat-health" };
  }
  if (cat.includes("personal") || cat.includes("family") || cat.includes("milestone") || cat.includes("life")) {
    return { emoji: "🎓", class: "cat-personal" };
  }
  return { emoji: "✨", class: "cat-other" };
}

/**
 * What a goal needs to finish on time. months = whole months left (at least 1 while it isn't overdue),
 * perMonth = remaining ÷ months. Overdue goals ask for the whole remainder now.
 */
// ── Goals that follow your holdings ──────────────────────────────────────────
// A goal can take its "saved" amount from live holdings instead of a hand-typed number, so it never goes stale.
const GOAL_TRACK_OPTIONS = ["Entered by me", "Mutual funds", "Stocks & ETFs", "Gold", "All my assets"];
const GOAL_TRACK_BUCKET = { "Mutual funds": "mf", "Stocks & ETFs": "stocks", "Gold": "gold", "All my assets": "all" };
let goalLiveCache = { at: 0, list: null, src: null };

function goalTrackedValue(goal) {
  const bucket = GOAL_TRACK_BUCKET[goal && goal.track];
  if (!bucket) return null;
  const owner = goal.owner || "Both";
  const mine = (list) => (owner === "Both" ? list || [] : (list || []).filter((x) => (x.owner || "Me") === owner));
  if (bucket === "mf") return calcMfTotalValue(mine(state.mutualFunds));
  if (bucket === "stocks") return calcStockTotalValue(mine(state.stocks));
  if (bucket === "gold") {
    return mine(state.gold).reduce((t, i) => {
      const v = toNumber(i.value);
      if (v > 0) return t + v;
      const w = toNumber(i.weightGrams || i.weight);
      return w > 0 ? t + w * getCaratGoldRate(i.carat) : t;
    }, 0);
  }
  return getNetWorthSummary().totalAssets;   // "All my assets" is always the whole family
}

/** state.goals with `saved` replaced by the live figure for goals that follow holdings (copies; state is untouched). */
function liveGoals() {
  const now = Date.now();
  if (goalLiveCache.src === state.goals && goalLiveCache.list && now - goalLiveCache.at < 1500) return goalLiveCache.list;
  const list = (state.goals || []).map((g) => {
    if (g.track === "Body measurements") { const w = latestWeightKg(g.owner); return w > 0 ? { ...g, current: w, tracked: true } : g; }
    if (g.track === "Salary (yearly gross)") { const y = annualPayNow(g.owner); return y > 0 ? { ...g, current: y, tracked: true } : g; }
    const v = goalTrackedValue(g);
    return v == null ? g : { ...g, saved: Math.round(v), tracked: true };
  });
  goalLiveCache = { at: now, list, src: state.goals };
  return list;
}

function goalNeedPerMonth(goal, today) {
  const target = toNumber(goal && goal.target);
  const saved = toNumber(goal && goal.saved);
  const remaining = Math.max(0, target - saved);
  if (!(target > 0) || remaining === 0) return { remaining: 0, months: 0, perMonth: 0, done: true };
  const due = goal.dueDate ? new Date(String(goal.dueDate).slice(0, 10) + "T00:00:00Z") : null;
  const now = new Date(String(today || istTodayISO()).slice(0, 10) + "T00:00:00Z");
  if (!due || Number.isNaN(due.getTime())) return { remaining, months: null, perMonth: null, done: false };
  const monthsExact = (due - now) / (30.4375 * 86400000);
  if (monthsExact <= 0) return { remaining, months: 0, perMonth: remaining, done: false, overdue: true };
  const months = Math.max(1, Math.ceil(monthsExact));
  return { remaining, months, perMonth: Math.ceil(remaining / months), done: false };
}

// Goal planning (pure core in goals-plan-core.js): what each goal asks per day, and what the household must earn per day.
const goalsPlanCore = () => (typeof window !== "undefined" && window.LifeLedgerGoalsPlan) || (typeof require === "function" ? require("./goals-plan-core.js") : null);
const goalsMeasureCore = () => (typeof window !== "undefined" && window.LifeLedgerGoalsMeasure) || (typeof require === "function" ? require("./goals-measure-core.js") : null);
/** A goal measured in its own unit (kg, hours a week, income) rather than as a pile of money. */
const goalIsMeasured = (g) => Boolean(g) && (g.kind === "measure" || g.kind === "income");
function goalView(goal) { return goalsMeasureCore().view(goal, istTodayISO(), { inr: rupees0 }); }
/** How far along a goal is, 0 to 100, in its own unit: the figure on its card and the one the list is sorted by. */
function goalProgressPct(goal) {
  return goalIsMeasured(goal) ? goalView(goal).pct : clamp((toNumber(goal.saved) / Math.max(1, toNumber(goal.target))) * 100, 0, 100);
}
function goalDone(goal) {
  if (goalIsMeasured(goal)) { const v = goalView(goal); return v.done && !v.ongoing; }   // a weekly or monthly habit is met for a while, never finished
  return (goal.saved || 0) >= (goal.target || 1) && (goal.target || 0) > 0;
}
/** The newest weigh-in (by date, then time of day) that has a weight, or null. The array order is never trusted: new readings are appended. */
function latestWeighIn() {
  const rows = [...(state.bodyMetrics || [])].filter((b) => toNumber(b.weight) > 0).sort((a, b) => new Date(b.date + "T" + (b.time || "00:00")) - new Date(a.date + "T" + (a.time || "00:00")));
  return rows[0] || null;
}
/** The latest measured weight for the person (only the owner "Me" has body measurements), or 0. */
function latestWeightKg(owner) {
  if (owner === "Wife") return 0;
  const rows = [...(state.bodyMetrics || [])].filter((b) => toNumber(b.weight) > 0).sort((a, b) => new Date(b.date + "T" + (b.time || "00:00")) - new Date(a.date + "T" + (a.time || "00:00")));
  return rows.length ? Math.round(toNumber(rows[0].weight) * 10) / 10 : 0;
}
/** Latest payslip, gross (or net when gross is missing), times 12: what the person earns in a year at the current pay. */
function annualPayNow(owner) {
  const who = owner === "Wife" ? "Wife" : "Me";
  const rows = (state.income || []).filter((i) => (i.person || "Me") === who && (!i.type || /salary/i.test(i.type)) && /^\d{4}-\d{2}/.test(String(i.date || ""))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!rows.length) return 0;
  const r = rows[0];
  return Math.round((toNumber(r.grossEarnings) || toNumber(r.netSalary) || toNumber(r.amount)) * 12);
}
const protectionCore = () => (typeof window !== "undefined" && window.LifeLedgerProtection) || (typeof require === "function" ? require("./protection-core.js") : null);
/** Take-home and spending come from the household's own payslips and expenses; growth is whatever the household set (0 when unset). */
function goalsPlanOptions() {
  const P = protectionCore(), today = istTodayISO();
  return {
    takeHomeMonthly: P ? P.monthlyIncome(state, "Me") + P.monthlyIncome(state, "Wife") : 0,
    spendMonthly: P ? P.monthlySpending(state, today) : 0,
    growthPct: toNumber((state.ruleSettings || {}).goalGrowthPct),
  };
}
function goalsPlan() {
  const G = goalsPlanCore();
  return G ? G.plan(liveGoals(), istTodayISO(), goalsPlanOptions()) : null;
}
const inrPerDay = (n) => rupees0(n);
/** "payslips up to Nov 2026 (Prafful) and Oct 2026 (Archana)": how recent the income behind the plan is. */
function payslipMonths() {
  const last = (who) => (state.income || []).filter((i) => (i.person || "Me") === who && (!i.type || /salary/i.test(i.type)) && /^\d{4}-\d{2}/.test(String(i.date || ""))).map((i) => String(i.date).slice(0, 7)).sort().pop();
  const bits = [["Me", "Prafful"], ["Wife", "Archana"]].map(([w, n]) => [last(w), n]).filter(([m]) => m).map(([m, n]) => `${new Date(m + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })} (${n})`);
  return bits.length ? `payslips up to ${bits.join(" and ")}` : "your payslips";
}

function renderGoalsPlan() {
  const box = document.getElementById("goalsPlanPanel");
  if (!box) return;
  const p = goalsPlan();
  if (!p) { box.innerHTML = ""; return; }
  const growth = toNumber((state.ruleSettings || {}).goalGrowthPct);
  const names = (list) => list.map((x) => escapeHTML(x.name)).join(", ");
  const rows = p.items.filter((x) => !x.done && x.kind !== "networth").slice(0, 6).map((x) => `<tr><td>${escapeHTML(x.name)}</td><td>${x.overdue ? "overdue" : formatDate(x.dueDate)}</td><td><b>${inrPerDay(x.perDay)}</b></td><td>${rupees0(x.perMonth)}</td></tr>`).join("");
  const e = p.earn;
  const earnLine = !e
    ? `<p class="goals-plan-note">Add your salary and expenses to see what you need to earn each day.</p>`
    : `<div class="goals-plan-headline"><span>To finish these goals on time, take home about</span><b>${inrPerDay(e.needPerDay)} a day</b><span>(${rupees0(e.needPerMonth)} a month: ${rupees0(e.spendPerMonth)} living costs + ${rupees0(p.savePerMonth)} for goals)</span></div>
       <p class="goals-plan-note">You take home about <b>${inrPerDay(e.havePerDay)}</b> a day now${e.gapPerDay > 0 ? `, so the gap is <b>${inrPerDay(e.gapPerDay)}</b> a day.` : ", which covers it."} At today's income you can set aside about ${rupees0(e.canSavePerMonth)} a month, which is ${e.coveragePct}% of what the goals ask.</p>
       ${e.yearsAtCurrentSaving != null ? `<p class="goals-plan-note"><b>Reality check:</b> at that saving rate, with no growth, everything above would take about <b>${e.yearsAtCurrentSaving} years</b>. Moving dates or dropping goals changes the daily number most.</p>` : ""}`;
  box.innerHTML = `<div class="goals-plan-card">
      <h3>What your goals ask each day</h3>
      <p class="goals-plan-sub">Put aside <b>${inrPerDay(p.savePerDay)} a day</b> (${rupees0(p.savePerMonth)} a month) for every goal that has an amount and a date.</p>
      ${earnLine}
      ${(() => {
        const n = goalsMeasureCore().needs(liveGoals(), istTodayISO());
        const bits = [];
        bits.push(`<div><span>Money</span><b>${inrPerDay(p.savePerDay)} a day</b></div>`);
        if (n.incomeGapPerMonth > 0) bits.push(`<div><span>Income</span><b>${rupees0(n.incomeGapPerMonth)} a month more</b></div>`);
        for (const w of n.weights) bits.push(`<div><span>${escapeHTML(w.name.replace(/^Weight [\d.]+ kg /, "Weight "))}</span><b>${w.kgPerMonth} kg a month</b></div>`);
        if (n.hoursPerWeek > 0) bits.push(`<div><span>Time with people and skills</span><b>${n.hoursPerDay} h a day (${n.hoursPerWeek} h a week)</b></div>`);
        return `<div class="goals-plan-cats"><h4>What each category asks</h4>${bits.join("")}</div>`;
      })()}
      ${(p.networth || []).filter((x) => !x.done).map((x) => `<p class="goals-plan-note">Your net-worth goal <b>${escapeHTML(x.name)}</b> asks about <b>${inrPerDay(x.perDay)}</b> a day (${rupees0(x.perMonth)} a month) on its own. It is the same money as the goals above, so it is not added to the totals.</p>`).join("")}
      ${rows ? `<table class="goals-plan-table"><thead><tr><th>Biggest asks</th><th>By</th><th>Per day</th><th>Per month</th></tr></thead><tbody>${rows}</tbody></table>` : ""}
      ${p.needsAmount.length ? `<p class="goals-plan-note">No amount yet, so not counted: ${names(p.needsAmount)}.</p>` : ""}
      ${p.needsDate.length ? `<p class="goals-plan-note">No due date yet, so not counted: ${names(p.needsDate)}.</p>` : ""}
      ${p.notMoney.length ? `<p class="goals-plan-note">${p.notMoney.length} income and personal goals are listed below but not added in.</p>` : ""}
      <label class="goals-plan-growth"><span>Expected yearly growth on the portfolio goal (%)</span><input type="number" id="goalGrowthInput" min="0" max="30" step="0.5" value="${growth || ""}" placeholder="0" inputmode="decimal" /><small>0 means no growth is assumed. Only the portfolio goal uses it.</small></label>
      <p class="goals-plan-note">Estimates from ${payslipMonths()} and your last six months of spending. If someone has changed or left a job since, the income here is out of date. Not advice.</p>
    </div>`;
  box.querySelector("#goalGrowthInput")?.addEventListener("change", (ev) => {
    const v = Math.min(30, Math.max(0, toNumber(ev.target.value)));
    state.ruleSettings = { ...(state.ruleSettings || {}), goalGrowthPct: v };
    saveData(true, "goal");
    renderGoalsOnly();
  });
}

/** Adds the starter goals once, after asking. A household that already has its own list of goals is left alone. */
function importSheetGoals() {
  const G = goalsPlanCore();
  if (!G) return;
  const w = latestWeightKg("Me");
  const res = G.planStarterGoals(state.goals, istTodayISO(), (k) => `goal-sheet-${k}`, { weightKg: w > 0 ? { Me: w } : {} });
  if (!res.add.length && !res.update.length) { toast("Your goals are already in."); return; }
  const lines = [];
  if (res.add.length) lines.push(`Add ${res.add.length} goal${res.add.length === 1 ? "" : "s"} to start from, all due 31 Dec 2030.`);
  const up = res.update.filter((u) => u.measure);
  if (up.length) lines.push(`Give ${up.length} goal${up.length === 1 ? "" : "s"} their own unit and category (kg, hours a week, days a week, income) instead of "out of 100". Check the height on the weight goals; it is an example.`);
  for (const u of res.update.filter((x) => !x.measure)) lines.push(`Raise "${u.name}" from ${rupees0(u.from)} to ${rupees0(u.changes.target)}.`);
  lines.push("The amounts are only examples; edit any of them on its card.", "Nothing else changes.");
  if (!confirm(lines.join("\n\n"))) return;
  state.goals.push(...res.add);
  for (const u of res.update) { const g = state.goals.find((x) => x.id === u.id); if (g) Object.assign(g, u.changes); }
  goalLiveCache.at = 0;
  renderGoalsOnly();
  saveData(true, "goal");
  toast(`Added ${res.add.length} goal${res.add.length === 1 ? "" : "s"}${res.update.length ? ` and updated ${res.update.length}` : ""}.`);
}

// "What if": investments grow at the rate typed here, everything else stays as it is today. Nothing is saved.
function renderWhatIf() {
  const W = window.LifeLedgerWhatIf, out = document.getElementById("whatIfOut");
  if (!W || !out) return;
  const el = (id) => document.getElementById(id);
  const t = state.mfMonthlyTarget || {}, monthly = toNumber(t.me) + toNumber(t.wife);
  if (!el("wiMonthly").dataset.typed) el("wiMonthly").value = monthly || "";
  if (!el("whatIfPanel").dataset.bound) {
    el("whatIfPanel").dataset.bound = "1";
    el("whatIfPanel").addEventListener("input", (e) => { if (e.target.id === "wiMonthly") e.target.dataset.typed = "1"; renderWhatIf(); });
  }
  const s = getNetWorthSummary().snapshot, invested = toNumber(s.mutualFunds) + toNumber(s.stocks) + toNumber(s.usStocks);
  const goal = (state.goals || []).find((g) => g.kind === "networth" && toNumber(g.target) > 0);
  const r = W.compare({ invested, flat: toNumber(s.netWorth) - invested, monthly, newMonthly: el("wiMonthly").value, emi: el("wiEmi").value, rate: el("wiRate").value, target: goal ? goal.target : 0 });
  if (r.error) { out.innerHTML = `<p class="stack-meta">${escapeHTML(r.error)}</p>`; return; }
  const money = (n) => escapeHTML(rupees0(n));
  const when = (m) => (m == null ? "not within 50 years" : m === 0 ? "already there" : formatDate(addMonthsToToday(m)));
  const diff = (n) => (n === 0 ? "—" : `${n > 0 ? "+" : "−"}${money(Math.abs(n))}`);
  out.innerHTML = `<div class="table-wrap"><table class="dv-table"><thead><tr><th>After</th><th>Current plan (${money(monthly)} a month)</th><th>This plan (${money(r.monthly)} a month)</th><th>Difference</th></tr></thead><tbody>${
    r.rows.map((x) => `<tr><td data-label="After">${x.years} year${x.years === 1 ? "" : "s"}</td><td data-label="Current plan">${money(x.base)}</td><td data-label="This plan"><b>${money(x.changed)}</b></td><td data-label="Difference" class="${x.diff > 0 ? "wi-up" : x.diff < 0 ? "wi-down" : ""}">${diff(x.diff)}</td></tr>`).join("")}</tbody></table></div>${
    r.short ? `<p class="wi-down">The EMI is ${money(r.short)} a month more than you would invest.</p>` : ""}${
    r.goal ? `<p><b>${escapeHTML(goal.name)}</b> (due ${formatDate(goal.dueDate)}): current plan ${when(r.goal.base)}; this plan ${when(r.goal.changed)}.</p>` : ""}
    <p class="stack-meta">Your mutual funds and shares (${money(invested)}) grow at the rate above; the rest of your net worth stays as it is today. An illustration from your figures, not a forecast or advice.</p>`;
}

/** The date some months from today, keeping the day within the month. */
function addMonthsToToday(months) {
  const [y, m, d] = todayISO().split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

// Which goals are open: kept so logging progress (which redraws the list) does not close the card being used.
const openGoals = new Set();

function renderGoals() {
  const container = document.getElementById("goalsGrid");
  if (!container) return;
  container.innerHTML = "";

  const searchInput = document.getElementById("goalSearchInput");
  const categoryFilter = document.getElementById("goalCategoryFilter");
  const ownerFilter = document.getElementById("goalOwnerFilter");
  const statusFilter = document.getElementById("goalStatusFilter");
  const sortSelector = document.getElementById("goalSortSelector");

  const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : "";
  const categoryVal = categoryFilter ? categoryFilter.value : "All";
  const ownerVal = ownerFilter ? ownerFilter.value : "All";
  const statusVal = statusFilter ? statusFilter.value : "All";
  const sortVal = sortSelector ? sortSelector.value : "dueDate";

  // Calculate stats on ALL goals first (before filtering)
  let activeCount = 0;
  let completedCount = 0;
  let totalTarget = 0;
  let totalSaved = 0;

  liveGoals().forEach(goal => {
    const isCompleted = goalDone(goal);
    if (isCompleted) {
      completedCount++;
    } else {
      activeCount++;
    }
    if (goalsPlanCore().kindOf(goal) === "save") {   // income, personal and portfolio goals are not piles of money to add up
      totalTarget += (goal.target || 0);
      totalSaved += (goal.saved || 0);
    }
  });

  const statActiveEl = document.getElementById("goalStatActive");
  const statCompletedEl = document.getElementById("goalStatCompleted");
  const statProgressEl = document.getElementById("goalStatProgress");
  const statProgressPercentEl = document.getElementById("goalStatProgressPercent");

  const statMonthlyEl = document.getElementById("goalStatMonthly");
  if (statMonthlyEl) {
    const gp = goalsPlan();
    const open = gp ? gp.items.filter((x) => !x.done && x.kind !== "networth") : [];   // the same goals the amount adds up
    statMonthlyEl.textContent = open.length ? rupees0(gp.savePerMonth) : "—";
    const sub = document.getElementById("goalStatMonthlySub");
    if (sub) sub.textContent = open.length ? `${inrPerDay(gp.savePerDay)} a day, for ${open.length} goal${open.length === 1 ? "" : "s"} on time` : "Set amounts and due dates to see this";
  }
  renderGoalsPlan();
  if (statActiveEl) statActiveEl.textContent = activeCount;
  if (statCompletedEl) statCompletedEl.textContent = completedCount;
  if (statProgressEl) statProgressEl.textContent = `${rupees0(totalSaved)} / ${rupees0(totalTarget)}`;
  if (statProgressPercentEl) {
    const pct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;
    statProgressPercentEl.textContent = `${pct}% overall progress`;
  }

  // Now apply filtering
  let filtered = liveGoals().filter(goal => {
    // Search
    if (searchVal) {
      const name = String(goal.name || "").toLowerCase();
      const category = String(goal.category || "").toLowerCase();
      if (!name.includes(searchVal) && !category.includes(searchVal)) return false;
    }
    // Category
    if (categoryVal !== "All") {
      const catConfig = getGoalCategoryConfig(goal.category);
      const normalizedCat = String(goal.category || "").toLowerCase();
      if (categoryVal.toLowerCase() === "finance" && !normalizedCat.includes("finance") && !normalizedCat.includes("money") && !normalizedCat.includes("saving") && !normalizedCat.includes("investment")) return false;
      if (categoryVal.toLowerCase() === "career" && !normalizedCat.includes("career") && !normalizedCat.includes("job") && !normalizedCat.includes("prep") && !normalizedCat.includes("study") && !normalizedCat.includes("work")) return false;
      if (categoryVal.toLowerCase() === "travel" && !normalizedCat.includes("travel") && !normalizedCat.includes("trip") && !normalizedCat.includes("vacation") && !normalizedCat.includes("flight")) return false;
      if (categoryVal.toLowerCase() === "health" && !normalizedCat.includes("health") && !normalizedCat.includes("exercise") && !normalizedCat.includes("medical") && !normalizedCat.includes("fit")) return false;
      if (categoryVal.toLowerCase() === "personal" && !normalizedCat.includes("personal") && !normalizedCat.includes("family") && !normalizedCat.includes("milestone") && !normalizedCat.includes("life")) return false;
      if (categoryVal.toLowerCase() === "other" && catConfig.class !== "cat-other") return false;
    }
    // Owner
    if (ownerVal !== "All" && goal.owner !== ownerVal) return false;
    // Status
    const isCompleted = goalDone(goal);
    if (statusVal === "Completed" && !isCompleted) return false;
    if (statusVal === "Active" && isCompleted) return false;
    if (statusVal === "Overdue") {
      if (isCompleted) return false;
      const timeInfo = calculateTimeRemaining(goal.dueDate);
      if (!timeInfo.text.includes("Overdue")) return false;
    }
    return true;
  });

  // Apply sorting
  filtered.sort((a, b) => {
    if (sortVal === "dueDate") {
      return new Date(a.dueDate || "2999-12-31") - new Date(b.dueDate || "2999-12-31");
    }
    if (sortVal === "progressDesc") {
      return goalProgressPct(b) - goalProgressPct(a);
    }
    if (sortVal === "progressAsc") {
      return goalProgressPct(a) - goalProgressPct(b);
    }
    if (sortVal === "targetDesc") {
      return (b.target || 0) - (a.target || 0);
    }
    if (sortVal === "nameAsc") {
      return String(a.name || "").localeCompare(String(b.name || ""));
    }
    return 0;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">No goals match the selected filters.</div>`;
    return;
  }

  const MC = goalsMeasureCore();
  const planNow = goalsPlan(), needsNow = MC.needs(liveGoals(), istTodayISO());
  const groupLine = (g) => {
    if (g.id === "money") return planNow && planNow.savePerDay > 0 ? `${inrPerDay(planNow.savePerDay)} a day to put aside` : "";
    if (g.id === "income") return needsNow.incomeGapPerMonth > 0 ? `${rupees0(needsNow.incomeGapPerMonth)} a month still to add` : "";
    if (g.id === "body") return needsNow.weights.map((w) => `${escapeHTML(w.name.replace(/^Weight [\d.]+ kg /, ""))} ${w.kgPerMonth} kg a month`).join(" · ");
    const hrs = g.goals.reduce((a, x) => a + (x.unit === "hours/week" && x.direction !== "atMost" ? toNumber(x.target) : 0), 0);
    return hrs > 0 ? `${Math.round(hrs * 10) / 10} hours a week, about ${Math.round((hrs / 7) * 10) / 10} a day` : "";
  };
  const ordered = MC.groupByCategory(filtered).flatMap((g) => [{ __group: g }, ...g.goals]);
  ordered.forEach(goal => {
    if (goal.__group) {
      const g = goal.__group, head = document.createElement("div");
      head.className = "goal-group-head";
      head.innerHTML = `<h3>${escapeHTML(g.label)}</h3><span>${g.goals.length} goal${g.goals.length === 1 ? "" : "s"} · ${escapeHTML(g.unit)}</span>${groupLine(g) ? `<b>${groupLine(g)}</b>` : ""}`;
      container.append(head);
      return;
    }
    const measured = goalIsMeasured(goal), gv = measured ? goalView(goal) : null;
    const isCompleted = goalDone(goal);
    const progress = goalProgressPct(goal);
    const catConfig = getGoalCategoryConfig(goal.category);
    const timeInfo = isCompleted ? { text: "✅ Completed!", class: "completed-tag" } : gv && gv.ongoing && gv.done ? { text: `${goal.direction === "atMost" ? "✓ Within the limit" : "✓ Done"} this ${gv.period}`, class: "" } : calculateTimeRemaining(goal.dueDate);

    const GPc = goalsPlanCore(), gKind = GPc.kindOf(goal), gMoney = GPc.isMoney(goal);
    const savedText = measured ? escapeHTML(gv.headline) : gKind === "score" ? `${Math.round(goal.saved || 0)} of 100 done` : `${rupees0(goal.saved || 0)} saved`;
    const targetText = measured ? `${escapeHTML(gv.detail)}${goal.dueDate ? ` · by ${formatDate(goal.dueDate)}` : ""}${gv.notes.map((n) => `<div class="goal-note">${escapeHTML(n)}</div>`).join("")}` : gKind === "score" ? "" : `Target: ${rupees0(goal.target || 0)} ${goal.dueDate ? `by ${formatDate(goal.dueDate)}` : ""}`;
    const logUnit = { "hours/week": "Hours", "days/week": "Days", "count/month": "Count", "count/year": "Count", "check-ups/year": "Check-ups" }[goal.unit];
    const measureAction = !measured ? "" : goal.tracked ? `<div class="goal-quick-contribute goal-follows"><span>🔗 ${goal.unit === "kg" ? "Follows your latest body measurement" : "Follows your latest payslip (gross × 12)"}</span></div>`
      : goal.unit === "kg" ? `<div class="goal-quick-contribute"><span>Update weight (kg):</span><form class="measure-form" data-id="${goal.id}" data-mode="weight"><input type="number" class="quick-contribute-input" placeholder="kg" required min="1" step="0.1" inputmode="decimal" /><button type="submit" class="quick-contribute-btn">✓</button></form></div>`
      : logUnit ? `<div class="goal-quick-contribute"><span>Log ${logUnit.toLowerCase()}:</span><form class="measure-form" data-id="${goal.id}" data-mode="log"><input type="number" class="quick-contribute-input" placeholder="${logUnit}" required min="0.1" step="any" inputmode="decimal" /><button type="submit" class="quick-contribute-btn">+</button></form></div>`
      : `<div class="goal-quick-contribute goal-follows"><span>Edit the goal to update what you earn now</span></div>`;
    const card = document.createElement("div");
    card.className = `goal-card ${isCompleted ? "completed-card" : ""} ${timeInfo.text.includes("Overdue") ? "overdue" : ""}`;
    card.innerHTML = `
      <button type="button" class="goal-row" aria-expanded="false">
        <span class="goal-card-title">${catConfig.emoji} ${escapeHTML(goal.name)}</span>
        <span class="goal-progress-percent">${Math.round(progress)}%</span>
        <span class="goal-time-left ${timeInfo.class}">${timeInfo.text} · ${escapeHTML(goal.owner || "Both")}</span>
        <span class="goal-progress-bar-track"><span class="goal-progress-bar-fill" style="width: ${progress}%"></span></span>
      </button>
      <div class="goal-body" hidden>
      <div>
        <div class="goal-card-top">
          <div class="goal-badges">
            <span class="goal-badge ${catConfig.class}">${catConfig.emoji} ${escapeHTML(goal.category || "Goal")}</span>
            <span class="goal-badge owner-tag">${escapeHTML(goal.owner || "Both")}</span>
          </div>
          <div class="goal-card-actions actions-wrapper">
            <button class="action-btn edit-btn" type="button" data-kind="goal" data-id="${goal.id}" title="Edit goal">✏️</button>
            <button class="action-btn delete-btn" type="button" data-kind="goal" data-id="${goal.id}" title="Delete goal">🗑️</button>
          </div>
        </div>
        <div class="goal-progress-info">
          <span>${savedText}</span>
        </div>
        <div style="font-size:12px; font-weight:700; color:var(--muted); margin-bottom: 10px;">
          ${targetText}${goal.dueDate && gKind === "score" ? `Due ${formatDate(goal.dueDate)}` : ""}
        </div>
        ${(() => {
          if (!gMoney) return "";
          if (!(toNumber(goal.target) > 0)) return `<div class="goal-need"><span class="goal-need-warn">No amount yet. Edit the goal to add one.</span></div>`;
          const plan = goalNeedPerMonth(goal);
          if (plan.done) return "";
          const gday = GPc.perDay(goal, istTodayISO(), goalsPlanOptions());
          if (gKind === "networth" && gday.counted && !gday.overdue) return `<div class="goal-need"><span><b>${rupees0(gday.remaining)}</b> to go</span><span><b>${inrPerDay(gday.perDay)}</b> a day, ${rupees0(gday.perMonth)} a month</span></div>`;
          const togo = `<span><b>${rupees0(plan.remaining)}</b> to go</span>`;
          const per = plan.perMonth == null ? "" : plan.overdue ? `<span class="goal-need-warn">Overdue — needs the full amount now</span>` : `<span><b>${inrPerDay(gday.perDay)}</b> a day, <b>${rupees0(plan.perMonth)}</b> a month for ${plan.months} month${plan.months === 1 ? "" : "s"} <button type="button" class="explain-btn" data-explain="goal:${escapeHTML(String(goal.id))}" aria-label="How this is worked out">How?</button></span>`;
          return `<div class="goal-need">${togo}${per}</div>`;
        })()}
      </div>
      
      ${measured ? measureAction : goal.tracked ? `<div class="goal-quick-contribute goal-follows"><span>🔗 Follows ${goal.track === "All my assets" ? "everything you own" : `your ${escapeHTML(String(goal.track).toLowerCase())}`} automatically</span></div>` : `<div class="goal-quick-contribute">
        <span>Add progress:</span>
        <form class="quick-contribute-form" data-id="${goal.id}">
          <input type="number" class="quick-contribute-input" placeholder="Amount" required min="1" step="any" inputmode="decimal" />
          <button type="submit" class="quick-contribute-btn">+</button>
        </form>
      </div>`}
      </div>
    `;

    const row = card.querySelector(".goal-row"), body = card.querySelector(".goal-body");
    const show = (open) => { body.hidden = !open; row.setAttribute("aria-expanded", String(open)); card.classList.toggle("open", open); };
    show(openGoals.has(goal.id));
    row.addEventListener("click", () => {
      const open = body.hidden;
      if (open) openGoals.add(goal.id); else openGoals.delete(goal.id);
      show(open);
    });

    // Weight and time goals: a typed weight, or hours / days / counts logged against today
    const measureForm = card.querySelector(".measure-form");
    measureForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = toNumber(measureForm.querySelector(".quick-contribute-input").value);
      if (!(v > 0)) return;
      const real = state.goals.find((g) => g.id === goal.id) || goal;
      if (measureForm.dataset.mode === "weight") { if (!(toNumber(real.start) > 0)) real.start = v; real.current = v; real.log = [...(real.log || []), { date: istTodayISO(), value: v }]; toast(`Weight saved: ${v} kg.`); }
      else { real.log = [...(real.log || []), { date: istTodayISO(), value: v }]; toast(`Logged ${v} for "${goal.name}".`); }
      goalLiveCache.at = 0;
      renderGoalsOnly();
      saveData(true, "goal");
    });

    // Bind quick contribute form (not present for goals that follow holdings)
    const quickForm = card.querySelector(".quick-contribute-form");
    quickForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = quickForm.querySelector(".quick-contribute-input");
      const amount = toNumber(input.value);
      if (amount > 0) {
        const real = state.goals.find((g) => g.id === goal.id) || goal;
        real.saved = (real.saved || 0) + amount;
        goalLiveCache.at = 0;
        renderGoalsOnly();
        toast(`Added ${rupees0(amount)} to "${goal.name}". Progress updated! 🎯`);
        saveData(true, "goal");
      }
    });

    container.append(card);
  });

  if (filtered.length === state.goals.length) container.append(makeAddTile("New goal", "Plan the next milestone", () => document.querySelector('#goals .section-heading [data-kind="goal"]')?.click()));
}

function makeAddTile(title, hint, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "add-tile";
  b.innerHTML = `<span class="add-tile-plus" aria-hidden="true">+</span><strong></strong><small></small>`;
  b.querySelector("strong").textContent = title;
  b.querySelector("small").textContent = hint;
  b.addEventListener("click", onClick);
  return b;
}

let todoFilter = "all";
let todoSearchQuery = "";
let currentCardColor = "default";
let isChecklistMode = false;
let editTaskId = null;
let editWorkoutId = null;

function bindTodoAndKeepEvents() {
  const collapsed = document.getElementById("keepAddCollapsed");
  const expanded = document.getElementById("keepAddExpanded");
  const btnChecklist = document.getElementById("btnChecklistMode");
  const btnTextNote = document.getElementById("btnTextNoteMode");
  const btnCancel = document.getElementById("btnCancelKeepAdd");
  const btnSave = document.getElementById("btnSaveKeepAdd");
  const btnAddChecklist = document.getElementById("btnAddChecklistItem");
  const colorPickerTrigger = document.getElementById("colorPickerTrigger");
  const colorPalette = document.getElementById("keepAddColorPalette");
  const pinBtn = document.getElementById("keepAddPin");
  
  if (!collapsed || !expanded) return;

  // Expand container on collapsed click
  collapsed.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    collapsed.classList.add("hidden");
    expanded.classList.remove("hidden");
    document.getElementById("keepAddTitle").focus();
  });

  // Cancel notes
  btnCancel.addEventListener("click", () => {
    resetKeepAddForm();
  });

  // Modes toggling
  btnChecklist.addEventListener("click", () => {
    collapsed.classList.add("hidden");
    expanded.classList.remove("hidden");
    setChecklistMode(true);
  });
  
  btnTextNote?.addEventListener("click", () => {
    collapsed.classList.add("hidden");
    expanded.classList.remove("hidden");
    setChecklistMode(false);
  });

  // Add checklist item
  btnAddChecklist.addEventListener("click", () => {
    addChecklistInputRow();
  });

  // Color picker popover toggling
  colorPickerTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    colorPalette.classList.toggle("hidden");
  });
  
  // Clicking outside color palette hides it
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".color-palette-wrapper") && colorPalette) {
      colorPalette.classList.add("hidden");
    }
  });

  // Selecting color dot
  colorPalette.querySelectorAll(".color-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      colorPalette.querySelectorAll(".color-dot").forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
      currentCardColor = dot.dataset.color;
    });
  });

  // Pinned toggle
  let isPinned = false;
  pinBtn.addEventListener("click", () => {
    isPinned = !isPinned;
    pinBtn.textContent = isPinned ? "📌 Pinned" : "📌 Pin";
    pinBtn.classList.toggle("active", isPinned);
  });

  // Save Keep note card
  btnSave.addEventListener("click", async () => {
    const titleVal = document.getElementById("keepAddTitle").value.trim();
    const noteVal = document.getElementById("keepAddNote").value.trim();
    const priorityVal = document.getElementById("keepAddPriority").value;
    const categoryVal = document.getElementById("keepAddArea").value.trim() || "Personal";

    if (!titleVal && !noteVal && (!isChecklistMode || document.getElementById("keepAddChecklistItems").children.length === 0)) {
      toast("Note cannot be empty.");
      return;
    }

    // Collect checklist items
    const checklist = [];
    if (isChecklistMode) {
      document.querySelectorAll("#keepAddChecklistItems .checklist-item-editor").forEach((row) => {
        const itemText = row.querySelector('input[type="text"]').value.trim();
        const itemDone = row.querySelector('input[type="checkbox"]').checked;
        if (itemText) {
          checklist.push({ text: itemText, done: itemDone });
        }
      });
    }

    let task;
    if (editTaskId) {
      task = state.tasks.find((t) => t.id === editTaskId);
    }

    if (task) {
      task.text = titleVal || (isChecklistMode ? "Checklist" : "Note");
      task.note = noteVal;
      task.checklist = checklist.length > 0 ? checklist : undefined;
      task.priority = priorityVal;
      task.area = categoryVal;
      task.color = currentCardColor;
      task.pinned = isPinned;
    } else {
      const newTask = {
        id: `task-${generateUUID()}`,
        text: titleVal || (isChecklistMode ? "Checklist" : "Note"),
        note: noteVal,
        checklist: checklist.length > 0 ? checklist : undefined,
        done: false,
        pinned: isPinned,
        color: currentCardColor,
        priority: priorityVal,
        area: categoryVal,
        date: todayISO(),
      };
      state.tasks.push(newTask);
    }

    resetKeepAddForm();
    renderTodoOnly();
    toast(editTaskId ? "Note updated." : "Note added.");
    await saveData(true, "todo");
  });

  // Search filter
  document.getElementById("todoSearch")?.addEventListener("input", debounce(() => {
    const el = document.getElementById("todoSearch");
    todoSearchQuery = el ? el.value.toLowerCase().trim() : "";
    renderTodoView();
  }, 150));

  // Filter chips click
  document.querySelectorAll(".todo-filters .filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".todo-filters .filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      todoFilter = chip.dataset.filter;
      renderTodoView();
    });
  });

  function resetKeepAddForm() {
    document.getElementById("keepAddTitle").value = "";
    document.getElementById("keepAddNote").value = "";
    document.getElementById("keepAddChecklistItems").innerHTML = "";
    document.getElementById("keepAddArea").value = "";
    document.getElementById("keepAddPriority").value = "Medium";
    isPinned = false;
    pinBtn.textContent = "📌 Pin";
    pinBtn.classList.remove("active");
    currentCardColor = "default";
    colorPalette.querySelectorAll(".color-dot").forEach((d) => {
      d.classList.toggle("active", d.dataset.color === "default");
    });
    setChecklistMode(false);
    editTaskId = null;
    expanded.classList.add("hidden");
    collapsed.classList.remove("hidden");
  }

  function setChecklistMode(active) {
    isChecklistMode = active;
    const noteArea = document.getElementById("keepAddNote");
    const listArea = document.getElementById("keepAddChecklistContainer");
    if (active) {
      noteArea.classList.add("hidden");
      listArea.classList.remove("hidden");
      if (document.getElementById("keepAddChecklistItems").children.length === 0) {
        addChecklistInputRow();
      }
    } else {
      noteArea.classList.remove("hidden");
      listArea.classList.add("hidden");
    }
  }
}

function addChecklistInputRow(text = "", done = false) {
  const container = document.getElementById("keepAddChecklistItems");
  if (!container) return;
  const row = document.createElement("div");
  row.className = "checklist-item-editor";
  row.innerHTML = `
    <input type="checkbox" ${done ? "checked" : ""} style="width: 16px; height: 16px; cursor: pointer; margin-right: 4px;" />
    <input type="text" placeholder="List item" value="${escapeHTML(text)}" style="flex: 1;" />
    <button type="button" class="icon-button btn-remove-item" style="padding: 2px 6px; font-weight:700;">×</button>
  `;
  row.querySelector(".btn-remove-item").addEventListener("click", () => row.remove());
  container.append(row);
  row.querySelector('input[type="text"]').focus();
}

/**
 * What the Log Activity form should start with: the values from your most recent entry of that kind
 * (so a regular ride or walk is two taps), falling back to sensible starters for the first time.
 */
function getActivityDefaults(type, activities, today) {
  const base = {
    durationMin: type === "steps" ? 45 : type === "cycling" ? 60 : 30,
    steps: type === "steps" ? 8000 : "",
    distanceKm: type === "cycling" ? 20 : type === "running" ? 5 : "",
    intensity: "Moderate",
    title: "",
    from: null,
  };
  const mine = (activities || [])
    .filter((a) => a && a.type === type && /^\d{4}-\d{2}-\d{2}$/.test(String(a.date || "")))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const last = mine.find((a) => a.date !== today) || mine[0];
  if (!last) return base;
  const pos = (v) => (Number(v) > 0 ? Number(v) : null);
  return {
    durationMin: pos(last.durationMin) || base.durationMin,
    steps: type === "steps" ? (pos(last.steps) || base.steps) : "",
    distanceKm: pos(last.distanceKm) || (type === "steps" || type === "workout" || type === "other" ? "" : base.distanceKm),
    intensity: last.intensity || "Moderate",
    title: last.title && !/\(Apple Health\)/.test(last.title) ? String(last.title) : "",
    from: { date: last.date, distanceKm: pos(last.distanceKm), durationMin: pos(last.durationMin), steps: pos(last.steps) },
  };
}

/** A steps entry already logged for this day (so a second one isn't added by accident). */
function findStepsEntryFor(date, activities) {
  return (activities || []).find((a) => a && a.type === "steps" && a.date === date) || null;
}

function openActivityLoggerModal(type = "steps", editEntry = null) {
  const modal = document.getElementById("activityLoggerModal");
  if (!modal) return;

  const f = document.getElementById("activityLoggerForm");
  if (f) f.reset();

  const titleEl = document.getElementById("actLoggerTitle");
  const idInput = document.getElementById("actLogId");
  const typeInput = document.getElementById("actLogSelectedType");
  const dateInput = document.getElementById("actLogDate");
  const nameInput = document.getElementById("actLogTitle");
  const durationInput = document.getElementById("actLogDuration");
  const stepsInput = document.getElementById("actLogSteps");
  const distInput = document.getElementById("actLogDistance");
  const calInput = document.getElementById("actLogCalories");
  const intensityInput = document.getElementById("actLogIntensity");
  const elevInput = document.getElementById("actLogElevation");
  const hrInput = document.getElementById("actLogHeartRate");
  const notesInput = document.getElementById("actLogNotes");

  editActivityId = editEntry ? editEntry.id : null;
  if (idInput) idInput.value = editActivityId || "";

  const selType = editEntry ? (editEntry.type || "steps") : type;
  if (typeInput) typeInput.value = selType;

  if (titleEl) titleEl.textContent = editEntry ? "Edit Activity" : "Log Activity";
  if (dateInput) dateInput.value = editEntry?.date || todayISO();
  if (nameInput) {
    nameInput.value = editEntry?.title || "";
    nameInput.dataset.autoGenerated = editEntry ? "false" : "true";
  }
  const dflt = editEntry ? null : getActivityDefaults(selType, state.activities, todayISO());
  if (nameInput && dflt && dflt.title) { nameInput.value = dflt.title; nameInput.dataset.autoGenerated = "false"; }
  if (durationInput) durationInput.value = editEntry?.durationMin || dflt?.durationMin || "";
  if (stepsInput) stepsInput.value = editEntry?.steps || dflt?.steps || "";
  if (distInput) distInput.value = editEntry?.distanceKm || dflt?.distanceKm || "";
  if (calInput) {
    calInput.value = editEntry?.caloriesBurned || "";
    calInput.dataset.manual = editEntry?.caloriesBurned ? "true" : "false";
  }
  if (intensityInput) intensityInput.value = editEntry?.intensity || (dflt && dflt.intensity) || "Moderate";
  if (elevInput) elevInput.value = editEntry?.elevationMeters || "";
  if (hrInput) hrInput.value = editEntry?.avgHeartRate || "";
  if (notesInput) notesInput.value = editEntry?.notes || "";

  // Set active tab button
  document.querySelectorAll("#actTypeTabs .act-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.actType === selType);
  });

  updateActivityModalFields(selType);
  recalculateActivityModalLive();
  renderActivityPrefillHint(selType, editEntry, dflt);

  openModal("activityLoggerModal");
}

function applyActivityTypeDefaults(type) {
  const d = getActivityDefaults(type, state.activities, todayISO());
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set("actLogDuration", d.durationMin);
  set("actLogSteps", d.steps);
  set("actLogDistance", d.distanceKm);
  set("actLogIntensity", d.intensity || "Moderate");
  set("actLogElevation", "");
  set("actLogHeartRate", "");
  const cal = document.getElementById("actLogCalories");
  if (cal) { cal.value = ""; cal.dataset.manual = "false"; }
  const name = document.getElementById("actLogTitle");
  if (name) { name.value = d.title || ""; name.dataset.autoGenerated = d.title ? "false" : "true"; }
}

function renderActivityPrefillHint(type, editEntry, dflt) {
  const el = document.getElementById("actPrefillHint");
  if (!el) return;
  el.innerHTML = "";
  el.hidden = true;
  if (editEntry) return;
  const existing = type === "steps" ? findStepsEntryFor(todayISO(), state.activities) : null;
  if (existing) {
    el.hidden = false;
    el.append(document.createTextNode(`Today already has ${Number(existing.steps || 0).toLocaleString("en-IN")} steps logged. Saving adds a second entry. `));
    const b = document.createElement("button");
    b.type = "button";
    b.className = "secondary-button";
    b.textContent = "Edit today's entry instead";
    b.addEventListener("click", () => openActivityLoggerModal("steps", existing));
    el.append(b);
    return;
  }
  if (dflt && dflt.from) {
    const f = dflt.from;
    const bits = [];
    if (f.distanceKm) bits.push(`${f.distanceKm} km`);
    if (f.steps) bits.push(`${f.steps.toLocaleString("en-IN")} steps`);
    if (f.durationMin) bits.push(`${f.durationMin} min`);
    el.hidden = false;
    el.textContent = `Pre-filled from your last one (${formatDate(f.date)}${bits.length ? ": " + bits.join(", ") : ""}). Change anything you like.`;
  }
}

function updateActivityModalFields(type) {
  const stepsGroup = document.getElementById("groupStepsFields");
  const distGroup = document.getElementById("groupDistanceFields");
  const elevGroup = document.getElementById("groupElevationField");
  const hrGroup = document.getElementById("groupHeartRateField");
  const nameInput = document.getElementById("actLogTitle");

  if (stepsGroup) stepsGroup.style.display = (type === "steps" || type === "other") ? "block" : "none";
  if (distGroup) distGroup.style.display = (type === "cycling" || type === "running" || type === "steps" || type === "other") ? "block" : "none";
  if (elevGroup) elevGroup.style.display = (type === "cycling" || type === "running") ? "block" : "none";
  if (hrGroup) hrGroup.style.display = (type === "cycling" || type === "running" || type === "workout") ? "block" : "none";

  if (nameInput && (!nameInput.value || nameInput.dataset.autoGenerated === "true")) {
    if (type === "steps") nameInput.value = "Daily Steps & Walk";
    else if (type === "cycling") nameInput.value = "Cycling Ride";
    else if (type === "running") nameInput.value = "Cardio Run";
    else if (type === "workout") nameInput.value = "Gym Workout";
    else nameInput.value = "Activity Session";
    nameInput.dataset.autoGenerated = "true";
  }
}

function recalculateActivityModalLive() {
  const type = document.getElementById("actLogSelectedType")?.value || "steps";
  const steps = toNumber(document.getElementById("actLogSteps")?.value) || 0;
  const dist = toNumber(document.getElementById("actLogDistance")?.value) || 0;
  const dur = toNumber(document.getElementById("actLogDuration")?.value) || 0;
  const intensity = document.getElementById("actLogIntensity")?.value || "Moderate";

  const speedBadge = document.getElementById("actCalcSpeed");
  const paceBadge = document.getElementById("actCalcPace");
  const calBadge = document.getElementById("actCalcCaloriesBadge");
  const calInput = document.getElementById("actLogCalories");

  // Speed
  if (dist > 0 && dur > 0) {
    const spd = calcCyclingSpeed(dist, dur);
    if (speedBadge) speedBadge.textContent = spd ? `${spd} km/h` : "—";
    const pace = calcRunningPace(dist, dur);
    if (paceBadge) paceBadge.textContent = pace || "—";
  } else {
    if (speedBadge) speedBadge.textContent = "—";
    if (paceBadge) paceBadge.textContent = "—";
  }

  // Calories
  const estCalories = calcCaloriesBurned(type, dur, dist, steps, intensity);
  if (calBadge) calBadge.textContent = `${estCalories} kcal`;
  if (calInput && (!calInput.value || calInput.dataset.manual !== "true")) {
    calInput.value = estCalories;
  }
}

function bindExerciseEvents() {
  const btnLogWorkout = document.getElementById("btnLogWorkoutManual");
  const btnTemplates = document.getElementById("btnWorkoutTemplates");
  const btnAddEx = document.getElementById("btnWorkoutAddExercise");
  const workoutForm = document.getElementById("workoutLoggerForm");

  // 1. Quick Action Strip & Open Activity Logger
  document.getElementById("btnOpenActivityModal")?.addEventListener("click", () => openActivityLoggerModal("steps"));
  document.getElementById("quickLogStepsBtn")?.addEventListener("click", () => openActivityLoggerModal("steps"));
  document.getElementById("quickLogCyclingBtn")?.addEventListener("click", () => openActivityLoggerModal("cycling"));
  document.getElementById("quickLogRunningBtn")?.addEventListener("click", () => openActivityLoggerModal("running"));

  // 2. Activity Type Tabs in Logger Modal
  document.querySelectorAll("#actTypeTabs .act-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#actTypeTabs .act-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const selType = btn.dataset.actType;
      const typeInput = document.getElementById("actLogSelectedType");
      if (typeInput) typeInput.value = selType;
      // A new kind of entry starts from that kind's last values (and never keeps the previous tab's steps).
      const editing = Boolean(document.getElementById("actLogId")?.value);
      if (!editing) applyActivityTypeDefaults(selType);
      else if (selType !== "steps" && selType !== "other") { const si = document.getElementById("actLogSteps"); if (si) si.value = ""; }
      updateActivityModalFields(selType);
      recalculateActivityModalLive();
      if (!editing) renderActivityPrefillHint(selType, null, getActivityDefaults(selType, state.activities, todayISO()));
    });
  });

  // 3. Quick Increments (+1000 steps, +5km, +15m)
  document.querySelectorAll(".quick-inc-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById("actLogSteps");
      if (!input) return;
      const add = toNumber(btn.dataset.addSteps) || 0;
      input.value = (toNumber(input.value) || 0) + add;
      recalculateActivityModalLive();
    });
  });

  document.querySelectorAll(".quick-inc-dist").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById("actLogDistance");
      if (!input) return;
      const add = toNumber(btn.dataset.addDist) || 0;
      input.value = (toNumber(input.value) || 0) + add;
      recalculateActivityModalLive();
    });
  });

  document.querySelectorAll(".quick-inc-time").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById("actLogDuration");
      if (!input) return;
      const add = toNumber(btn.dataset.addTime) || 0;
      input.value = (toNumber(input.value) || 0) + add;
      recalculateActivityModalLive();
    });
  });

  // 4. Live calculations on input
  ["actLogSteps", "actLogDistance", "actLogDuration", "actLogIntensity"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", () => {
      recalculateActivityModalLive();
    });
  });

  document.getElementById("actLogCalories")?.addEventListener("input", (e) => {
    e.target.dataset.manual = "true";
  });

  // 5. Activity Logger Form Submit
  const actForm = document.getElementById("activityLoggerForm");
  if (actForm) {
    actForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const idVal = document.getElementById("actLogId")?.value;
      const typeVal = document.getElementById("actLogSelectedType")?.value || "steps";
      const dateVal = document.getElementById("actLogDate")?.value || todayISO();
      const titleVal = document.getElementById("actLogTitle")?.value.trim() || (typeVal.charAt(0).toUpperCase() + typeVal.slice(1));
      const durationVal = toNumber(document.getElementById("actLogDuration")?.value) || 0;
      // Only walking-style entries carry steps; the field is hidden for rides, runs and strength.
      const stepsVal = (typeVal === "steps" || typeVal === "other") ? (toNumber(document.getElementById("actLogSteps")?.value) || 0) : 0;
      const distVal = toNumber(document.getElementById("actLogDistance")?.value) || 0;
      const calVal = toNumber(document.getElementById("actLogCalories")?.value) || calcCaloriesBurned(typeVal, durationVal, distVal, stepsVal);
      const intensityVal = document.getElementById("actLogIntensity")?.value || "Moderate";
      const elevVal = toNumber(document.getElementById("actLogElevation")?.value) || 0;
      const hrVal = toNumber(document.getElementById("actLogHeartRate")?.value) || 0;
      const notesVal = document.getElementById("actLogNotes")?.value.trim() || "";

      let avgSpeed = null;
      let avgPace = null;
      if (typeVal === "cycling" && distVal > 0 && durationVal > 0) {
        avgSpeed = toNumber(calcCyclingSpeed(distVal, durationVal));
      }
      if ((typeVal === "running" || typeVal === "steps") && distVal > 0 && durationVal > 0) {
        avgPace = calcRunningPace(distVal, durationVal);
      }

      state.activities = state.activities || [];

      if (idVal) {
        const act = state.activities.find((a) => a.id === idVal);
        if (act) {
          act.type = typeVal;
          act.date = dateVal;
          act.title = titleVal;
          act.durationMin = durationVal;
          act.steps = stepsVal > 0 ? stepsVal : undefined;
          act.distanceKm = distVal > 0 ? distVal : undefined;
          act.caloriesBurned = calVal > 0 ? calVal : undefined;
          act.intensity = intensityVal;
          act.elevationMeters = elevVal > 0 ? elevVal : undefined;
          act.avgHeartRate = hrVal > 0 ? hrVal : undefined;
          act.avgSpeedKmh = avgSpeed || undefined;
          act.avgPace = avgPace || undefined;
          act.notes = notesVal;
        }
      } else {
        const newAct = {
          id: `act-${generateUUID()}`,
          date: dateVal,
          type: typeVal,
          title: titleVal,
          durationMin: durationVal,
          steps: stepsVal > 0 ? stepsVal : undefined,
          distanceKm: distVal > 0 ? distVal : undefined,
          caloriesBurned: calVal > 0 ? calVal : undefined,
          intensity: intensityVal,
          elevationMeters: elevVal > 0 ? elevVal : undefined,
          avgHeartRate: hrVal > 0 ? hrVal : undefined,
          avgSpeedKmh: avgSpeed || undefined,
          avgPace: avgPace || undefined,
          notes: notesVal,
        };
        state.activities.push(newAct);
      }

      closeModal(document.getElementById("activityLoggerModal"));
      renderExerciseOnly();
      renderDashboardOnly();
      toast(idVal ? "Activity updated." : "Activity logged successfully.");
      await saveData(true, "exercise");
    });
  }

  // 6. Filter Chips
  document.querySelectorAll("#activityFilterChips .filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#activityFilterChips .filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeActivityFilter = chip.dataset.filter || "all";
      renderUnifiedActivityFeed(activeActivityFilter);
    });
  });

  // 7. 7-Day Chart Metric Toggle
  document.querySelectorAll("#activityMetricToggle [data-chart-metric]").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#activityMetricToggle [data-chart-metric]").forEach((c) => c.classList.remove("active-metric-chip"));
      chip.classList.add("active-metric-chip");
      selectedChartMetric = chip.dataset.chartMetric || "calories";
      renderExercise7DayChart(selectedChartMetric);
    });
  });

  // 8. Fitness Goals Modal
  document.getElementById("btnFitnessGoals")?.addEventListener("click", () => {
    const goals = state.fitnessGoals || { dailySteps: 10000, activeCalories: 500, activeMinutes: 45, weeklyCyclingKm: 50 };
    const stepsInput = document.getElementById("goalDailySteps");
    const calInput = document.getElementById("goalActiveCalories");
    const minInput = document.getElementById("goalActiveMinutes");
    const cyclingInput = document.getElementById("goalWeeklyCyclingKm");
    if (stepsInput) stepsInput.value = goals.dailySteps || 10000;
    if (calInput) calInput.value = goals.activeCalories || 500;
    if (minInput) minInput.value = goals.activeMinutes || 45;
    if (cyclingInput) cyclingInput.value = goals.weeklyCyclingKm || 50;
    openModal("fitnessGoalsModal");
  });

  document.getElementById("fitnessGoalsForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    state.fitnessGoals = {
      dailySteps: toNumber(document.getElementById("goalDailySteps")?.value) || 10000,
      activeCalories: toNumber(document.getElementById("goalActiveCalories")?.value) || 500,
      activeMinutes: toNumber(document.getElementById("goalActiveMinutes")?.value) || 45,
      weeklyCyclingKm: toNumber(document.getElementById("goalWeeklyCyclingKm")?.value) || 50,
    };
    closeModal(document.getElementById("fitnessGoalsModal"));
    renderActivityRings();
    toast("✅ Fitness goals updated!");
    await saveData(true, "exercise");
  });

  // 9. AI Fitness Coach Modal & LLM Prompt Generator
  const updateAiCoachPrompt = () => {
    const mode = document.getElementById("aiFitnessPromptMode")?.value || "comprehensive";
    const timeframe = document.getElementById("aiFitnessTimeframe")?.value || "30";
    const promptTextEl = document.getElementById("aiFitnessPromptText");
    const labelEl = document.getElementById("aiPromptStatsLabel");
    if (promptTextEl) {
      promptTextEl.value = buildFitnessLlmSummary(mode, timeframe);
    }
    if (labelEl) {
      labelEl.textContent = `${timeframe === "all" ? "All-time" : timeframe + "-day"} summary (${mode})`;
    }
  };

  document.getElementById("btnAiFitnessCoach")?.addEventListener("click", () => {
    updateAiCoachPrompt();
    openModal("aiFitnessCoachModal");
  });

  document.getElementById("aiFitnessPromptMode")?.addEventListener("change", updateAiCoachPrompt);
  document.getElementById("aiFitnessTimeframe")?.addEventListener("change", updateAiCoachPrompt);

  document.getElementById("btnCopyFitnessPrompt")?.addEventListener("click", () => {
    const text = document.getElementById("aiFitnessPromptText")?.value;
    if (text) {
      navigator.clipboard.writeText(text).then(() => {
        toast("📋 LLM prompt copied to clipboard!");
      }).catch(() => {
        toast("Prompt copied!");
      });
    }
  });

  document.getElementById("btnDownloadFitnessJson")?.addEventListener("click", () => {
    const timeframe = document.getElementById("aiFitnessTimeframe")?.value || "30";
    const jsonStr = buildFitnessLlmSummary("rawjson", timeframe);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `fitness-data-${todayISO()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast("📥 Fitness JSON downloaded.");
  });

  document.getElementById("btnLaunchInAppAssistant")?.addEventListener("click", async () => {
    const prompt = document.getElementById("aiFitnessPromptText")?.value;
    closeModal(document.getElementById("aiFitnessCoachModal"));
    switchView("assistant");
    const chatInput = document.getElementById("chatInput");
    if (chatInput && prompt) {
      const summaryRequest = "Coach, analyze my recent fitness, steps, cycling, and workout performance data and give me your strategic assessment:\n\n" + prompt.slice(0, 1500) + "...";
      chatInput.value = summaryRequest;
      chatInput.focus();
      const chatForm = document.getElementById("chatForm");
      chatForm?.dispatchEvent(new Event("submit"));
    }
  });

  // 10. Existing Legacy Workout Logging & Templates
  if (!btnLogWorkout || !workoutForm) return;

  btnLogWorkout.addEventListener("click", () => {
    editWorkoutId = null;
    workoutForm.reset();
    document.getElementById("workoutLogDate").value = todayISO();
    document.getElementById("workoutLogExercisesContainer").innerHTML = "";
    addExerciseLogBlock();
    openModal("workoutLoggerModal");
  });

  btnTemplates?.addEventListener("click", () => {
    openModal("workoutTemplatesModal");
  });

  document.querySelectorAll(".template-btn-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(document.getElementById("workoutTemplatesModal"));
      editWorkoutId = null;
      workoutForm.reset();
      document.getElementById("workoutLogDate").value = todayISO();
      
      const container = document.getElementById("workoutLogExercisesContainer");
      container.innerHTML = "";
      
      const template = btn.dataset.template;
      let type = "Strength Training";
      let minutes = 45;
      let notes = "";
      
      if (template === "push") {
        notes = "Push Day template (Chest, Shoulders, Triceps)";
        addExerciseLogBlock("Bench Press", [{ weight: 50, reps: 10 }, { weight: 60, reps: 8 }, { weight: 65, reps: 6 }]);
        addExerciseLogBlock("Overhead Press", [{ weight: 30, reps: 10 }, { weight: 35, reps: 8 }, { weight: 40, reps: 6 }]);
        addExerciseLogBlock("Tricep Pushdowns", [{ weight: 15, reps: 12 }, { weight: 20, reps: 10 }, { weight: 20, reps: 10 }]);
      } else if (template === "pull") {
        notes = "Pull Day template (Back, Biceps)";
        addExerciseLogBlock("Deadlift", [{ weight: 60, reps: 10 }, { weight: 80, reps: 8 }, { weight: 90, reps: 5 }]);
        addExerciseLogBlock("Pull-ups", [{ weight: 0, reps: 8 }, { weight: 0, reps: 8 }, { weight: 0, reps: 6 }]);
        addExerciseLogBlock("Bicep Curls", [{ weight: 10, reps: 12 }, { weight: 12, reps: 10 }, { weight: 12, reps: 10 }]);
      } else if (template === "legs") {
        notes = "Leg Day template (Quads, Hamstrings, Calves)";
        addExerciseLogBlock("Squats", [{ weight: 60, reps: 10 }, { weight: 70, reps: 8 }, { weight: 80, reps: 6 }]);
        addExerciseLogBlock("Leg Press", [{ weight: 100, reps: 12 }, { weight: 120, reps: 10 }, { weight: 140, reps: 10 }]);
        addExerciseLogBlock("Calf Raises", [{ weight: 20, reps: 15 }, { weight: 25, reps: 15 }, { weight: 30, reps: 12 }]);
      } else if (template === "cardio") {
        type = "Cardio / Running";
        minutes = 30;
        notes = "Cardio template (HIIT Run)";
        addExerciseLogBlock("Treadmill Run", [{ weight: 0, reps: 1 }]);
        addExerciseLogBlock("Burpees", [{ weight: 0, reps: 20 }]);
      } else if (template === "yoga") {
        type = "Yoga / Stretching";
        minutes = 40;
        notes = "Yoga template (Flexibility & Flow)";
        addExerciseLogBlock("Sun Salutation", [{ weight: 0, reps: 5 }]);
        addExerciseLogBlock("Hamstring Stretch", [{ weight: 0, reps: 3 }]);
      }
      
      document.getElementById("workoutLogType").value = type;
      document.getElementById("workoutLogMinutes").value = minutes;
      document.getElementById("workoutLogNotes").value = notes;
      
      openModal("workoutLoggerModal");
    });
  });

  btnAddEx?.addEventListener("click", () => {
    addExerciseLogBlock();
  });

  workoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const dateVal = document.getElementById("workoutLogDate").value;
    const typeVal = document.getElementById("workoutLogType").value;
    const minutesVal = toNumber(document.getElementById("workoutLogMinutes").value);
    const intensityVal = document.getElementById("workoutLogIntensity").value;
    const notesVal = document.getElementById("workoutLogNotes").value.trim();
    
    const exercises = [];
    document.querySelectorAll("#workoutLogExercisesContainer .log-exercise-block").forEach((block) => {
      const exName = block.querySelector(".ex-name-input").value.trim();
      if (!exName) return;
      
      const sets = [];
      block.querySelectorAll(".log-set-row").forEach((row) => {
        const weight = toNumber(row.querySelector(".set-weight").value);
        const reps = toNumber(row.querySelector(".set-reps").value);
        sets.push({ weight, reps });
      });
      
      exercises.push({ name: exName, sets });
    });
    
    if (editWorkoutId) {
      const workout = state.workouts.find((w) => w.id === editWorkoutId);
      if (workout) {
        workout.date = dateVal;
        workout.type = typeVal;
        workout.minutes = minutesVal;
        workout.intensity = intensityVal;
        workout.notes = notesVal;
        workout.exercises = exercises.length > 0 ? exercises : undefined;
      }
    } else {
      const newWorkout = {
        id: `work-${generateUUID()}`,
        date: dateVal,
        type: typeVal,
        minutes: minutesVal,
        intensity: intensityVal,
        notes: notesVal,
        exercises: exercises.length > 0 ? exercises : undefined,
      };
      state.workouts.push(newWorkout);
    }
    
    closeModal(document.getElementById("workoutLoggerModal"));
    renderExerciseOnly();
    renderDashboardOnly();
    toast(editWorkoutId ? "Workout updated." : "Workout logged successfully.");
    await saveData(true, "workout");
  });

  // Month navigation
  document.getElementById("prevExerciseMonthBtn")?.addEventListener("click", () => {
    activeExerciseMonth--;
    if (activeExerciseMonth < 0) { activeExerciseMonth = 11; activeExerciseYear--; }
    renderExerciseOnly();
  });
  document.getElementById("nextExerciseMonthBtn")?.addEventListener("click", () => {
    const now = new Date();
    if (activeExerciseYear > now.getFullYear() || (activeExerciseYear === now.getFullYear() && activeExerciseMonth >= now.getMonth())) return;
    activeExerciseMonth++;
    if (activeExerciseMonth > 11) { activeExerciseMonth = 0; activeExerciseYear++; }
    renderExerciseOnly();
  });

  // Log Body Metrics button → open modal
  document.getElementById("btnLogBodyMetrics")?.addEventListener("click", () => {
    const modal = document.getElementById("bodyMetricsModal");
    if (!modal) return;
    const dateField = document.getElementById("bmDate");
    const timeField = document.getElementById("bmTime");
    if (dateField) dateField.value = todayISO();
    if (timeField) timeField.value = new Date().toTimeString().slice(0, 5);
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
  });

  // Close body metrics modal
  document.getElementById("bodyMetricsModalClose")?.addEventListener("click", () => {
    const modal = document.getElementById("bodyMetricsModal");
    if (modal) { modal.hidden = true; modal.setAttribute("aria-hidden", "true"); }
  });

  // Body Metrics form submit
  document.getElementById("bodyMetricsForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const getVal = (id) => { const el = f.elements[id]; return el ? (toNumber(el.value) || null) : null; };
    const entry = {
      id: `bm-${generateUUID()}`,
      date: f.elements.bmDate?.value || todayISO(),
      time: f.elements.bmTime?.value || "",
      weight: getVal("bmWeight"),
      bmi: getVal("bmBmi"),
      bodyFat: getVal("bmBodyFat"),
      subcutaneousFat: getVal("bmSubcutFat"),
      visceralFat: getVal("bmVisceralFat"),
      bodyWater: getVal("bmBodyWater"),
      skeletalMuscle: getVal("bmSkeletalMuscle"),
      muscleMass: getVal("bmMuscleMass"),
      boneMass: getVal("bmBoneMass"),
      protein: getVal("bmProtein"),
      bmr: getVal("bmBmr"),
      bodyAge: getVal("bmBodyAge"),
    };
    state.bodyMetrics = state.bodyMetrics || [];
    state.bodyMetrics.push(entry);
    await saveData(true);
    renderBodyCompositionPanel();
    const modal = document.getElementById("bodyMetricsModal");
    if (modal) { modal.hidden = true; modal.setAttribute("aria-hidden", "true"); }
    f.reset();
    toast("✅ Body metrics logged!");
  });

  // Import Body Metrics CSV
  document.getElementById("btnImportBodyMetricsCSV")?.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,text/csv";
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = parseBodyMetricsCSV(text);
        if (!imported.length) { toast("⚠️ No body metrics found in CSV. Check the format."); return; }
        state.bodyMetrics = state.bodyMetrics || [];
        const existingKeys = new Set(state.bodyMetrics.map(b => `${b.date}|${b.time}`));
        let added = 0;
        imported.forEach(entry => {
          const key = `${entry.date}|${entry.time}`;
          if (!existingKeys.has(key)) {
            state.bodyMetrics.push({ ...entry, id: `bm-${generateUUID()}` });
            existingKeys.add(key);
            added++;
          }
        });
        await saveData(true);
        renderBodyCompositionPanel();
        toast(`✅ Imported ${added} body metric entries (${imported.length - added} duplicates skipped).`);
      } catch (err) {
        toast("❌ Failed to import CSV: " + err.message);
      }
    };
    input.click();
  });
}

function addExerciseLogBlock(name = "", sets = []) {
  const container = document.getElementById("workoutLogExercisesContainer");
  if (!container) return;
  
  const block = document.createElement("div");
  block.className = "log-exercise-block";
  block.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
      <input type="text" placeholder="Exercise (e.g. Bench Press)" class="ex-name-input" value="${escapeHTML(name)}" style="font-weight: 700; width: 70%; background: transparent; border: none; border-bottom: 1.5px dashed var(--line); font-size: 13px;" required />
      <button type="button" class="secondary-button btn-remove-ex" style="padding: 2px 6px; font-size: 10px;">Remove</button>
    </div>
    <div class="log-sets-container" style="display: flex; flex-direction: column; gap: 6px;"></div>
    <button type="button" class="secondary-button btn-add-set" style="padding: 4px 8px; font-size: 10px; align-self: flex-start; margin-top: 6px;">+ Add Set</button>
  `;

  const setsContainer = block.querySelector(".log-sets-container");
  const addSetBtn = block.querySelector(".btn-add-set");
  const removeExBtn = block.querySelector(".btn-remove-ex");

  removeExBtn.addEventListener("click", () => block.remove());

  const addSetRow = (weight = "", reps = "") => {
    const row = document.createElement("div");
    row.className = "log-set-row";
    const setNum = setsContainer.children.length + 1;
    row.innerHTML = `
      <span style="width: 45px; font-weight:700; color:var(--muted); font-size:11px;">Set ${setNum}</span>
      <input type="number" placeholder="kg" class="set-weight" min="0" step="any" inputmode="decimal" value="${weight}" style="width: 65px;" required />
      <span style="opacity: 0.6; font-size:11px;">kg</span>
      <input type="number" placeholder="reps" class="set-reps" min="1" inputmode="numeric" value="${reps}" style="width: 65px;" required />
      <span style="opacity: 0.6; font-size:11px;">reps</span>
      <button type="button" class="icon-button btn-remove-set" style="margin-left: auto;">×</button>
    `;
    row.querySelector(".btn-remove-set").addEventListener("click", () => {
      row.remove();
      const rows = setsContainer.querySelectorAll(".log-set-row");
      rows.forEach((r, idx) => {
        r.querySelector("span").textContent = `Set ${idx + 1}`;
      });
    });
    setsContainer.append(row);
  };

  addSetBtn.addEventListener("click", () => addSetRow());

  if (sets.length > 0) {
    sets.forEach((s) => addSetRow(s.weight, s.reps));
  } else {
    addSetRow();
  }

  container.append(block);
}

function renderTodoView() {
  const pinnedGrid = document.getElementById("pinnedNotesGrid");
  const otherGrid = document.getElementById("otherNotesGrid");
  const pinnedSection = document.getElementById("pinnedNotesSection");
  const otherTitle = document.getElementById("otherNotesTitle");

  if (!otherGrid) return;

  pinnedGrid.innerHTML = "";
  otherGrid.innerHTML = "";

  const filtered = state.tasks.filter((task) => {
    if (todoSearchQuery) {
      const matchText = (task.text || "").toLowerCase().includes(todoSearchQuery);
      const matchNote = (task.note || "").toLowerCase().includes(todoSearchQuery);
      const matchArea = (task.area || "").toLowerCase().includes(todoSearchQuery);
      const matchChecklist = task.checklist ? task.checklist.some((item) => (item.text || "").toLowerCase().includes(todoSearchQuery)) : false;
      if (!matchText && !matchNote && !matchArea && !matchChecklist) return false;
    }
    
    if (todoFilter === "High" || todoFilter === "Medium" || todoFilter === "Low") {
      if (task.priority !== todoFilter) return false;
    }
    
    if (todoFilter === "pinned") {
      if (!task.pinned) return false;
    }

    return true;
  });

  const pinnedTasks = filtered.filter((t) => t.pinned && !t.done);
  const otherTasks = filtered.filter((t) => !t.pinned && !t.done);
  const doneTasks = filtered.filter((t) => t.done);

  const mainOthersList = [...otherTasks, ...doneTasks];

  if (pinnedTasks.length > 0) {
    pinnedSection.classList.remove("hidden");
    if (otherTitle) otherTitle.style.display = "block";
    pinnedTasks.forEach((task) => pinnedGrid.append(createKeepCard(task)));
  } else {
    pinnedSection.classList.add("hidden");
    if (otherTitle) otherTitle.style.display = "none";
  }

  if (mainOthersList.length > 0) {
    mainOthersList.forEach((task) => otherGrid.append(createKeepCard(task)));
  } else {
    otherGrid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--muted);">No matching notes found. Take a note above!</div>`;
  }

  function createKeepCard(task) {
    const card = document.createElement("div");
    card.className = `keep-card ${task.color || "default"} ${task.done ? "done" : ""}`;
    if (task.done) card.style.opacity = "0.55";

    let checklistHtml = "";
    if (task.checklist && task.checklist.length > 0) {
      checklistHtml = `<div class="keep-card-checklist">`;
      task.checklist.forEach((item, idx) => {
        checklistHtml += `
          <label class="keep-checklist-row ${item.done ? "checked" : ""}">
            <input type="checkbox" ${item.done ? "checked" : ""} data-idx="${idx}" style="cursor:pointer;" />
            <span>${escapeHTML(item.text)}</span>
          </label>
        `;
      });
      checklistHtml += `</div>`;
    }

    card.innerHTML = `
      <div>
        <div class="keep-card-header">
          <h4 class="keep-card-title">${escapeHTML(task.text)}</h4>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="icon-button btn-pin-card" title="${task.pinned ? "Unpin note" : "Pin note"}" style="padding:2px 4px; font-size:13px; background:none; border:none; cursor:pointer;">
              📌
            </button>
            <button type="button" class="icon-button btn-edit-card" title="Edit note" style="padding:2px 4px; font-size:12px; background:none; border:none; cursor:pointer;">✏️</button>
            <button type="button" class="icon-button btn-delete-card" title="Delete note" style="padding:2px 4px; font-size:12px; background:none; border:none; cursor:pointer;">🗑️</button>
          </div>
        </div>
        
        ${task.note ? `<div class="keep-card-body" style="margin-top:8px;">${escapeHTML(task.note)}</div>` : ""}
        ${checklistHtml}
      </div>

      <div>
        <div class="keep-card-footer">
          <label style="display:flex; align-items:center; gap:6px; font-weight:700; color:var(--muted); cursor:pointer;">
            <input type="checkbox" class="btn-complete-card" ${task.done ? "checked" : ""} /> Done
          </label>
          
          <div class="keep-card-badges" style="display:flex; align-items:center;">
            <button type="button" class="icon-button btn-cycle-color" title="Change color" style="padding: 2px 4px; font-size: 11px; margin-right: 4px; background:none; border:none; cursor:pointer;">🎨</button>
            <span class="badge-priority ${task.priority ? task.priority.toLowerCase() : "medium"}">${task.priority || "Medium"}</span>
            ${task.area ? `<span class="badge-category" style="margin-left:4px;">${escapeHTML(task.area)}</span>` : ""}
            ${(() => { const TD = window.LifeLedgerTaskDue; const d = TD && !task.done && task.date ? TD.dueOf(task, todayISO()) : null; if (!d || d.state === "none") return ""; const txt = d.state === "overdue" ? `overdue ${-d.days}d` : d.state === "today" ? "due today" : formatDate(task.date); return `<span class="badge-category task-due ${d.state}" style="margin-left:4px;${d.state === "overdue" ? "color:#dc2626;font-weight:700;" : ""}">${escapeHTML(txt)}</span>`; })()}
          </div>
        </div>
      </div>
    `;

    card.querySelectorAll(".keep-checklist-row input").forEach((box) => {
      box.addEventListener("change", async (e) => {
        const idx = parseInt(box.dataset.idx);
        task.checklist[idx].done = e.target.checked;
        renderTodoOnly();
        await saveData(false, "todo");
      });
    });

    card.querySelector(".btn-complete-card").addEventListener("change", async (e) => {
      task.done = e.target.checked;
      renderTodoOnly();
      await saveData(false, "todo");
    });

    card.querySelector(".btn-pin-card").addEventListener("click", async () => {
      task.pinned = !task.pinned;
      renderTodoOnly();
      await saveData(false, "todo");
    });

    card.querySelector(".btn-cycle-color").addEventListener("click", async () => {
      const colors = ["default", "red", "yellow", "blue", "green", "purple"];
      const currentIdx = colors.indexOf(task.color || "default");
      const nextIdx = (currentIdx + 1) % colors.length;
      task.color = colors[nextIdx];
      renderTodoOnly();
      await saveData(false, "todo");
    });

    card.querySelector(".btn-edit-card").addEventListener("click", () => {
      editTaskId = task.id;
      document.getElementById("keepAddTitle").value = task.text || "";
      document.getElementById("keepAddNote").value = task.note || "";
      document.getElementById("keepAddArea").value = task.area || "";
      document.getElementById("keepAddPriority").value = task.priority || "Medium";
      
      const pinBtn = document.getElementById("keepAddPin");
      const isPinned = !!task.pinned;
      pinBtn.textContent = isPinned ? "📌 Pinned" : "📌 Pin";
      pinBtn.classList.toggle("active", isPinned);

      currentCardColor = task.color || "default";
      const palette = document.getElementById("keepAddColorPalette");
      palette.querySelectorAll(".color-dot").forEach((d) => {
        d.classList.toggle("active", d.dataset.color === currentCardColor);
      });

      const itemsContainer = document.getElementById("keepAddChecklistItems");
      itemsContainer.innerHTML = "";

      const noteArea = document.getElementById("keepAddNote");
      const listArea = document.getElementById("keepAddChecklistContainer");

      if (task.checklist && task.checklist.length > 0) {
        isChecklistMode = true;
        noteArea.classList.add("hidden");
        listArea.classList.remove("hidden");
        task.checklist.forEach((item) => addChecklistInputRow(item.text, item.done));
      } else {
        isChecklistMode = false;
        noteArea.classList.remove("hidden");
        listArea.classList.add("hidden");
      }

      document.getElementById("keepAddCollapsed").classList.add("hidden");
      document.getElementById("keepAddExpanded").classList.remove("hidden");
      document.getElementById("keepAddContainer").scrollIntoView({ behavior: "smooth" });
    });

    card.querySelector(".btn-delete-card").addEventListener("click", async () => {
      if (confirm("Delete this card?")) {
        state.tasks = state.tasks.filter((t) => t.id !== task.id);
        renderTodoOnly();
        toast("Card deleted.");
        await saveData(true, "todo");
      }
    });

    return card;
  }
}

function getLatestBodyWeightKg() {
  if (state.bodyMetrics && state.bodyMetrics.length > 0) {
    const sorted = [...state.bodyMetrics]
      .filter((b) => toNumber(b.weight) > 0)
      .sort((a, b) => new Date((b.date || "1970-01-01") + "T" + (b.time || "00:00")) - new Date((a.date || "1970-01-01") + "T" + (a.time || "00:00")));
    if (sorted.length > 0 && toNumber(sorted[0].weight) > 0) {
      return toNumber(sorted[0].weight);
    }
  }
  return 75; // Default 75 kg
}

function calcCaloriesBurned(type, durationMin = 0, distanceKm = 0, steps = 0, intensity = "Moderate", customWeight = null) {
  const weight = customWeight || getLatestBodyWeightKg();
  const durHours = (toNumber(durationMin) || 0) / 60;
  const dist = toNumber(distanceKm) || 0;
  const st = toNumber(steps) || 0;
  const normType = String(type || "").toLowerCase();

  // 1. Steps-focused
  if (normType === "steps" || normType.includes("walk") || (st > 0 && !normType.includes("cycl") && !normType.includes("run"))) {
    const kcalPerStep = (weight / 75) * 0.04;
    const fromSteps = Math.round(st * kcalPerStep);
    if (fromSteps > 0) return fromSteps;
    if (dist > 0) return Math.round(dist * 50 * (weight / 75));
    if (durHours > 0) return Math.round(3.5 * weight * durHours);
  }

  // 2. Cycling
  if (normType.includes("cycl") || normType.includes("bike") || normType.includes("ride")) {
    let speed = 0;
    if (dist > 0 && durHours > 0) speed = dist / durHours;
    let met = 6.0;
    if (speed > 0) {
      if (speed < 16) met = 4.0;
      else if (speed < 19) met = 6.0;
      else if (speed < 22) met = 8.0;
      else if (speed < 26) met = 10.0;
      else met = 12.0;
    } else {
      if (intensity === "High") met = 9.0;
      else if (intensity === "Low") met = 4.5;
      else met = 6.8;
    }
    if (durHours > 0) return Math.round(met * weight * durHours);
    if (dist > 0) return Math.round(dist * 30 * (weight / 75));
  }

  // 3. Running / Jogging
  if (normType.includes("run") || normType.includes("jog")) {
    if (dist > 0) return Math.round(dist * weight * 1.036);
    const met = intensity === "High" ? 11.5 : (intensity === "Low" ? 7.0 : 9.5);
    return Math.round(met * weight * Math.max(durHours, 0.25));
  }

  // 4. Strength / Gym / Weights
  if (normType.includes("strength") || normType.includes("gym") || normType.includes("workout") || normType.includes("weight")) {
    const met = intensity === "High" ? 6.0 : (intensity === "Low" ? 3.8 : 5.0);
    return Math.round(met * weight * (durHours || 0.75));
  }

  // 5. Yoga / Flexibility
  if (normType.includes("yoga") || normType.includes("stretch")) {
    return Math.round(3.0 * weight * (durHours || 0.5));
  }

  // Default general cardio
  const met = intensity === "High" ? 7.5 : (intensity === "Low" ? 4.0 : 5.5);
  return Math.round(met * weight * (durHours || 0.5));
}

function calcCyclingSpeed(distanceKm, durationMin) {
  const dist = toNumber(distanceKm);
  const dur = toNumber(durationMin);
  if (dist > 0 && dur > 0) {
    return (dist / (dur / 60)).toFixed(1);
  }
  return null;
}

function calcRunningPace(distanceKm, durationMin) {
  const dist = toNumber(distanceKm);
  const dur = toNumber(durationMin);
  if (dist > 0 && dur > 0) {
    const paceMinTotal = dur / dist;
    const mins = Math.floor(paceMinTotal);
    const secs = Math.round((paceMinTotal - mins) * 60);
    return `${mins}:${String(secs).padStart(2, "0")} /km`;
  }
  return null;
}

function getAllUnifiedActivities(year = null, month = null) {
  const list = [];
  const existingWorkIds = new Set();

  // 1. From state.activities
  (state.activities || []).forEach((act) => {
    existingWorkIds.add(act.id);
    list.push({
      ...act,
      source: "activity",
      date: act.date || todayISO(),
      type: act.type || "other",
      title: act.title || (act.type ? act.type.charAt(0).toUpperCase() + act.type.slice(1) : "Activity"),
      durationMin: toNumber(act.durationMin || act.minutes) || 0,
      caloriesBurned: toNumber(act.caloriesBurned) || calcCaloriesBurned(act.type, act.durationMin, act.distanceKm, act.steps, act.intensity),
    });
  });

  // 2. From legacy state.workouts (if not already represented in activities)
  (state.workouts || []).forEach((w) => {
    if (!existingWorkIds.has(w.id)) {
      const typeLower = String(w.type || "").toLowerCase();
      let actType = "workout";
      if (typeLower.includes("cycl") || typeLower.includes("bike")) actType = "cycling";
      else if (typeLower.includes("run") || typeLower.includes("cardio")) actType = "running";
      else if (typeLower.includes("walk") || typeLower.includes("step")) actType = "steps";

      list.push({
        id: w.id,
        date: w.date || todayISO(),
        type: actType,
        title: w.type || "Workout",
        durationMin: toNumber(w.minutes) || 0,
        intensity: w.intensity || "Medium",
        notes: w.notes || "",
        exercises: w.exercises,
        source: "workout",
        caloriesBurned: calcCaloriesBurned(w.type, w.minutes, 0, 0, w.intensity),
      });
    }
  });

  // Filter by year & month if provided
  if (year !== null && month !== null) {
    return list.filter((item) => {
      const d = parseCalendarDate(item.date);
      return d && d.getFullYear() === year && d.getMonth() === month;
    }).sort(sortByDateDesc);
  }

  return list.sort(sortByDateDesc);
}

function getTodayFitnessMetrics() {
  const today = todayISO();
  const allToday = getAllUnifiedActivities().filter((a) => sameDay(a.date, today));
  const goals = state.fitnessGoals || { dailySteps: 10000, activeCalories: 500, activeMinutes: 45, weeklyCyclingKm: 50 };

  let todaySteps = 0;
  let todayCalories = 0;
  let todayMinutes = 0;
  let todayCyclingKm = 0;

  allToday.forEach((a) => {
    todaySteps += toNumber(a.steps) || 0;
    todayCalories += toNumber(a.caloriesBurned) || 0;
    todayMinutes += toNumber(a.durationMin) || 0;
    if (a.type === "cycling") {
      todayCyclingKm += toNumber(a.distanceKm) || 0;
    }
  });

  // Calculate rolling 7-day cycling km
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const sevenDaysAgoStr = dateToISODate(sevenDaysAgo);

  let weeklyCyclingKm = 0;
  getAllUnifiedActivities().forEach((a) => {
    if (a.type === "cycling" && a.date >= sevenDaysAgoStr && a.date <= today) {
      weeklyCyclingKm += toNumber(a.distanceKm) || 0;
    }
  });

  return {
    todaySteps,
    todayCalories,
    todayMinutes,
    todayCyclingKm,
    weeklyCyclingKm,
    goals,
    pctCalories: goals.activeCalories > 0 ? (todayCalories / goals.activeCalories) * 100 : 0,
    pctSteps: goals.dailySteps > 0 ? (todaySteps / goals.dailySteps) * 100 : 0,
    pctMinutes: goals.activeMinutes > 0 ? (todayMinutes / goals.activeMinutes) * 100 : 0,
    pctCycling: goals.weeklyCyclingKm > 0 ? (weeklyCyclingKm / goals.weeklyCyclingKm) * 100 : 0,
  };
}

function renderExerciseView() {
  const historyFeed = document.getElementById("exerciseHistoryFeed");
  if (!historyFeed) return;

  // Month navigation label
  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const navLabel = document.getElementById("exerciseMonthNavLabel");
  if (navLabel) navLabel.textContent = `${MONTH_NAMES[activeExerciseMonth]} ${activeExerciseYear}`;

  // Pull all unified activities for the active month
  const monthActivities = getAllUnifiedActivities(activeExerciseYear, activeExerciseMonth);

  // Compute monthly totals
  let totalSteps = 0;
  let totalCyclingKm = 0;
  let cyclingRidesCount = 0;
  let cyclingDurationMin = 0;
  let totalCalories = 0;
  let totalMinutes = 0;
  let totalSessions = monthActivities.length;

  let walkKm = 0;
  monthActivities.forEach((act) => {
    totalSteps += toNumber(act.steps) || 0;
    // Prefer the distance you logged for a walk; estimate from steps only when it is missing
    if (toNumber(act.steps) > 0) walkKm += toNumber(act.distanceKm) > 0 ? toNumber(act.distanceKm) : toNumber(act.steps) * 0.00075;
    totalCalories += toNumber(act.caloriesBurned) || 0;
    totalMinutes += toNumber(act.durationMin) || 0;
    if (act.type === "cycling") {
      totalCyclingKm += toNumber(act.distanceKm) || 0;
      cyclingDurationMin += toNumber(act.durationMin) || 0;
      cyclingRidesCount++;
    }
  });

  // Days in month
  const daysInMonth = new Date(activeExerciseYear, activeExerciseMonth + 1, 0).getDate();
  // The month in progress averages over the days so far, not the whole month
  const [tY, tM, tD] = istTodayISO().split("-").map(Number);
  const daysCounted = tY === activeExerciseYear && tM === activeExerciseMonth + 1 ? tD : daysInMonth;
  const avgDailySteps = Math.round(totalSteps / daysCounted);
  const avgDailyCalories = Math.round(totalCalories / daysCounted);
  const avgCyclingSpeed = cyclingDurationMin > 0 ? (totalCyclingKm / (cyclingDurationMin / 60)).toFixed(1) : "0";
  const stepKmApprox = walkKm.toFixed(1);

  // Update Monthly Cards
  const elSteps = document.getElementById("monthTotalSteps");
  const elStepsSub = document.getElementById("monthStepsSub");
  if (elSteps) elSteps.textContent = totalSteps.toLocaleString();
  if (elStepsSub) elStepsSub.textContent = `${stepKmApprox} km • ~${avgDailySteps.toLocaleString()} /day`;

  const elCycling = document.getElementById("monthTotalCycling");
  const elCyclingSub = document.getElementById("monthCyclingSub");
  if (elCycling) elCycling.textContent = `${totalCyclingKm.toFixed(1)} km`;
  if (elCyclingSub) elCyclingSub.textContent = `${cyclingRidesCount} rides • ${avgCyclingSpeed} km/h avg`;

  const elCalories = document.getElementById("monthTotalCalories");
  const elCaloriesSub = document.getElementById("monthCaloriesSub");
  if (elCalories) elCalories.textContent = `${totalCalories.toLocaleString()} kcal`;
  if (elCaloriesSub) elCaloriesSub.textContent = `~${avgDailyCalories} kcal daily avg`;

  const elMinutes = document.getElementById("workoutTotalMinutes");
  const elSessions = document.getElementById("workoutTotalSessions");
  const elAvgDuration = document.getElementById("workoutAvgDuration");
  if (elMinutes) elMinutes.textContent = `${totalMinutes} min`;
  if (elSessions) elSessions.textContent = `${totalSessions} sessions`;
  if (elAvgDuration) elAvgDuration.textContent = totalSessions > 0 ? `${Math.round(totalMinutes / totalSessions)} min avg` : "0 min avg";

  // Sub-renderers
  renderActivityRings();
  renderStreakCalendar(activeExerciseYear, activeExerciseMonth);
  renderExercise7DayChart(selectedChartMetric);
  renderPersonalRecords();
  renderWorkoutConsistencyChart();
  renderBodyCompositionPanel();
  renderWorkoutYearHeatmap();
  renderUnifiedActivityFeed(activeActivityFilter);
}

function renderActivityRings() {
  const svg = document.getElementById("activityRingsSvg");
  if (!svg) return;

  const metrics = getTodayFitnessMetrics();
  const centerKcal = document.getElementById("ringsCenterKcal");
  if (centerKcal) centerKcal.textContent = Math.round(metrics.todayCalories);

  // Targets text & progress bars
  const calTargetEl = document.getElementById("ringCaloriesTarget");
  const calBar = document.getElementById("ringCaloriesBar");
  if (calTargetEl) calTargetEl.textContent = `${Math.round(metrics.todayCalories)} / ${metrics.goals.activeCalories} kcal (${Math.round(metrics.pctCalories)}%)`;
  if (calBar) calBar.style.width = `${Math.min(100, Math.round(metrics.pctCalories))}%`;

  const stepsTargetEl = document.getElementById("ringStepsTarget");
  const stepsBar = document.getElementById("ringStepsBar");
  if (stepsTargetEl) stepsTargetEl.textContent = `${metrics.todaySteps.toLocaleString()} / ${metrics.goals.dailySteps.toLocaleString()} steps (${Math.round(metrics.pctSteps)}%)`;
  if (stepsBar) stepsBar.style.width = `${Math.min(100, Math.round(metrics.pctSteps))}%`;

  const minTargetEl = document.getElementById("ringMinutesTarget");
  const minBar = document.getElementById("ringMinutesBar");
  if (minTargetEl) minTargetEl.textContent = `${Math.round(metrics.todayMinutes)} / ${metrics.goals.activeMinutes} min (${Math.round(metrics.pctMinutes)}%)`;
  if (minBar) minBar.style.width = `${Math.min(100, Math.round(metrics.pctMinutes))}%`;

  const cyclingTargetEl = document.getElementById("ringCyclingTarget");
  const cyclingBar = document.getElementById("ringCyclingBar");
  if (cyclingTargetEl) cyclingTargetEl.textContent = `${metrics.weeklyCyclingKm.toFixed(1)} / ${metrics.goals.weeklyCyclingKm} km (${Math.round(metrics.pctCycling)}%)`;
  if (cyclingBar) cyclingBar.style.width = `${Math.min(100, Math.round(metrics.pctCycling))}%`;

  // Draw 3 concentric rings in SVG
  svg.innerHTML = "";
  const cx = 110;
  const cy = 110;
  const strokeWidth = 14;

  const rings = [
    { radius: 85, color: "#f97316", bg: "rgba(249, 115, 22, 0.2)", pct: metrics.pctCalories },
    { radius: 67, color: "#06b6d4", bg: "rgba(6, 182, 212, 0.2)", pct: metrics.pctSteps },
    { radius: 49, color: "#10b981", bg: "rgba(16, 185, 129, 0.2)", pct: metrics.pctMinutes },
  ];

  rings.forEach((r) => {
    const circumference = 2 * Math.PI * r.radius;
    // Background track
    const bgCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    bgCircle.setAttribute("cx", cx);
    bgCircle.setAttribute("cy", cy);
    bgCircle.setAttribute("r", r.radius);
    bgCircle.setAttribute("fill", "none");
    bgCircle.setAttribute("stroke", r.bg);
    bgCircle.setAttribute("stroke-width", strokeWidth);
    svg.append(bgCircle);

    // Active progress arc
    if (r.pct > 0) {
      const fillPct = Math.min(r.pct, 100);
      const dashoffset = circumference - (circumference * fillPct) / 100;
      const fgCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      fgCircle.setAttribute("cx", cx);
      fgCircle.setAttribute("cy", cy);
      fgCircle.setAttribute("r", r.radius);
      fgCircle.setAttribute("fill", "none");
      fgCircle.setAttribute("stroke", r.color);
      fgCircle.setAttribute("stroke-width", strokeWidth);
      fgCircle.setAttribute("stroke-linecap", "round");
      fgCircle.setAttribute("stroke-dasharray", circumference);
      fgCircle.setAttribute("stroke-dashoffset", dashoffset);
      fgCircle.style.transition = "stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)";
      svg.append(fgCircle);
    }
  });
}

function renderExercise7DayChart(metric = "calories") {
  const svg = document.getElementById("exercise7DayChartSvg");
  if (!svg) return;
  svg.innerHTML = "";

  const days = [];
  const now = new Date();
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push({
      dateStr: dateToISODate(d),
      dayLabel: i === 0 ? "Today" : weekdayNames[d.getDay()],
      dayNum: d.getDate(),
      value: 0,
    });
  }

  // Aggregate by day
  const allActs = getAllUnifiedActivities();
  days.forEach((day) => {
    const matching = allActs.filter((a) => sameDay(a.date, day.dateStr));
    matching.forEach((a) => {
      if (metric === "calories") day.value += toNumber(a.caloriesBurned) || 0;
      else if (metric === "steps") day.value += toNumber(a.steps) || 0;
      else if (metric === "cycling") {
        if (a.type === "cycling") day.value += toNumber(a.distanceKm) || 0;
      } else if (metric === "minutes") day.value += toNumber(a.durationMin) || 0;
    });
  });

  const width = svg.clientWidth || 340;
  const height = svg.clientHeight || 160;
  const paddingLeft = 24;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 26;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;
  const maxVal = Math.max(...days.map((d) => d.value), metric === "steps" ? 5000 : metric === "cycling" ? 15 : 200);

  const colW = chartW / 7;
  const barW = Math.max(12, Math.min(32, colW * 0.55));

  const metricColors = {
    calories: "#f97316",
    steps: "#06b6d4",
    cycling: "#8b5cf6",
    minutes: "#10b981",
  };
  const fillColor = metricColors[metric] || "var(--primary)";

  days.forEach((day, idx) => {
    const x = paddingLeft + idx * colW + (colW - barW) / 2;
    const barHeight = maxVal > 0 ? (day.value / maxVal) * chartH : 0;
    const y = height - paddingBottom - barHeight;

    // Background slot bar
    const bgBar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bgBar.setAttribute("x", x);
    bgBar.setAttribute("y", paddingTop);
    bgBar.setAttribute("width", barW);
    bgBar.setAttribute("height", chartH);
    bgBar.setAttribute("rx", 4);
    bgBar.setAttribute("fill", "var(--panel-soft, rgba(255,255,255,0.03))");
    svg.append(bgBar);

    // Active value bar
    if (day.value > 0) {
      const fgBar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      fgBar.setAttribute("x", x);
      fgBar.setAttribute("y", y);
      fgBar.setAttribute("width", barW);
      fgBar.setAttribute("height", barHeight);
      fgBar.setAttribute("rx", 4);
      fgBar.setAttribute("fill", fillColor);
      svg.append(fgBar);

      // Value label on top
      const valText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      valText.setAttribute("x", x + barW / 2);
      valText.setAttribute("y", y - 5);
      valText.setAttribute("text-anchor", "middle");
      valText.setAttribute("fill", "var(--text)");
      valText.setAttribute("font-size", "10px");
      valText.setAttribute("font-weight", "700");
      let displayVal = Math.round(day.value);
      if (metric === "steps" && day.value >= 1000) displayVal = (day.value / 1000).toFixed(1) + "k";
      else if (metric === "cycling") displayVal = day.value.toFixed(1);
      valText.textContent = displayVal;
      svg.append(valText);
    }

    // X-axis label
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x + barW / 2);
    label.setAttribute("y", height - 8);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", idx === 6 ? "var(--text)" : "var(--muted)");
    label.setAttribute("font-size", "10px");
    label.setAttribute("font-weight", idx === 6 ? "700" : "500");
    label.textContent = day.dayLabel;
    svg.append(label);
  });
}

function renderUnifiedActivityFeed(filter = "all") {
  const feed = document.getElementById("exerciseHistoryFeed");
  if (!feed) return;
  feed.innerHTML = "";

  const monthActivities = getAllUnifiedActivities(activeExerciseYear, activeExerciseMonth);

  const filtered = monthActivities.filter((act) => {
    if (filter === "all") return true;
    if (filter === "steps") return act.type === "steps" || (toNumber(act.steps) > 0);
    if (filter === "cycling") return act.type === "cycling";
    if (filter === "running") return act.type === "running" || act.type === "cardio";
    if (filter === "workout") return act.type === "workout" || act.source === "workout";
    return true;
  });

  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  if (filtered.length === 0) {
    feed.innerHTML = `<div class="empty-state" style="padding: 40px 20px; text-align: center; color: var(--muted);">No activities found for ${MONTH_NAMES[activeExerciseMonth]} ${activeExerciseYear} with filter "${filter}". Tap "+ Log Activity" to add one!</div>`;
    return;
  }

  filtered.forEach((act) => {
    const card = document.createElement("div");
    card.className = "activity-feed-card";

    // Icon & color by type
    let icon = "✨";
    let pillClass = "pill-other";
    if (act.type === "steps") { icon = "🚶"; pillClass = "pill-steps"; }
    else if (act.type === "cycling") { icon = "🚴"; pillClass = "pill-cycling"; }
    else if (act.type === "running" || act.type === "cardio") { icon = "🏃"; pillClass = "pill-running"; }
    else if (act.type === "workout") { icon = "🏋️"; pillClass = "pill-workout"; }

    // Metric tags
    let tagsHtml = "";
    if (act.caloriesBurned) {
      tagsHtml += `<span class="act-metric-tag tag-cal">🔥 ${act.caloriesBurned} kcal</span>`;
    }
    if (act.steps) {
      tagsHtml += `<span class="act-metric-tag">🚶 ${act.steps.toLocaleString()} steps</span>`;
    }
    if (act.distanceKm) {
      tagsHtml += `<span class="act-metric-tag tag-dist">📍 ${act.distanceKm} km</span>`;
    }
    if (act.durationMin) {
      tagsHtml += `<span class="act-metric-tag">⏱️ ${act.durationMin} min</span>`;
    }
    if (act.avgSpeedKmh) {
      tagsHtml += `<span class="act-metric-tag tag-speed">⚡ ${act.avgSpeedKmh} km/h</span>`;
    }
    if (act.avgPace) {
      tagsHtml += `<span class="act-metric-tag tag-speed">⏱️ ${escapeHTML(act.avgPace)}</span>`;
    }
    if (act.elevationMeters) {
      tagsHtml += `<span class="act-metric-tag">⛰️ +${act.elevationMeters}m</span>`;
    }
    if (act.avgHeartRate) {
      tagsHtml += `<span class="act-metric-tag">❤️ ${act.avgHeartRate} bpm</span>`;
    }
    if (act.intensity) {
      tagsHtml += `<span class="act-metric-tag" style="opacity:0.8;">Intensity: ${escapeHTML(act.intensity)}</span>`;
    }

    // Exercise details if gym workout
    let exercisesHtml = "";
    if (act.exercises && act.exercises.length > 0) {
      exercisesHtml = `<div class="workout-history-details">`;
      act.exercises.forEach((ex) => {
        const setsList = ex.sets ? ex.sets.map((s, idx) => `<span class="history-set-badge">S${idx + 1}: ${s.reps} × ${s.weight}kg</span>`).join("") : "";
        exercisesHtml += `
          <div class="history-exercise-row">
            <span class="history-exercise-name">${escapeHTML(ex.name)}</span>
            <div class="history-sets-list">${setsList}</div>
          </div>
        `;
      });
      exercisesHtml += `</div>`;
    }

    card.innerHTML = `
      <div class="activity-card-header">
        <div class="activity-card-title-row">
          <div class="activity-type-icon-pill ${pillClass}">${icon}</div>
          <div>
            <div style="font-weight: 700; font-size: 14px; color: var(--text);">${escapeHTML(act.title)}</div>
            <div style="font-size: 11px; color: var(--muted); margin-top: 2px;">${formatDate(act.date)}</div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button class="action-btn edit-btn btn-edit-activity" type="button" title="Edit activity">✏️</button>
          <button class="action-btn delete-btn btn-delete-activity" type="button" title="Delete activity">🗑️</button>
        </div>
      </div>
      <div class="activity-metrics-pills">${tagsHtml}</div>
      ${act.notes ? `<div style="font-size: 12px; color: var(--muted); font-style: italic;">Note: ${escapeHTML(act.notes)}</div>` : ""}
      ${exercisesHtml}
    `;

    // Edit handler
    card.querySelector(".btn-edit-activity").addEventListener("click", () => {
      if (act.source === "workout") {
        // Edit via legacy workout modal
        editWorkoutId = act.id;
        document.getElementById("workoutLogDate").value = act.date || todayISO();
        document.getElementById("workoutLogType").value = act.title || "Strength Training";
        document.getElementById("workoutLogMinutes").value = act.durationMin || 30;
        document.getElementById("workoutLogIntensity").value = act.intensity || "Medium";
        document.getElementById("workoutLogNotes").value = act.notes || "";
        const container = document.getElementById("workoutLogExercisesContainer");
        container.innerHTML = "";
        if (act.exercises && act.exercises.length > 0) {
          act.exercises.forEach((ex) => addExerciseLogBlock(ex.name, ex.sets));
        } else {
          addExerciseLogBlock();
        }
        openModal("workoutLoggerModal");
      } else {
        // Edit via unified activity modal
        openActivityLoggerModal(act.type || "steps", act);
      }
    });

    // Delete handler
    card.querySelector(".btn-delete-activity").addEventListener("click", async () => {
      if (confirm(`Delete this "${act.title}" activity entry?`)) {
        if (act.source === "workout") {
          state.workouts = state.workouts.filter((w) => w.id !== act.id);
        } else {
          state.activities = (state.activities || []).filter((a) => a.id !== act.id);
        }
        renderExerciseOnly();
        renderDashboardOnly();
        toast("Activity deleted.");
        await saveData(true, "exercise");
      }
    });

    feed.append(card);
  });
}

function buildFitnessLlmSummary(mode = "comprehensive", timeframe = "30") {
  const allActs = getAllUnifiedActivities();
  const now = new Date();
  let filterDateStr = "";

  if (timeframe === "7") {
    const d = new Date(now); d.setDate(d.getDate() - 7);
    filterDateStr = dateToISODate(d);
  } else if (timeframe === "30") {
    const d = new Date(now); d.setDate(d.getDate() - 30);
    filterDateStr = dateToISODate(d);
  } else if (timeframe === "90") {
    const d = new Date(now); d.setDate(d.getDate() - 90);
    filterDateStr = dateToISODate(d);
  }

  const filtered = filterDateStr ? allActs.filter((a) => a.date >= filterDateStr) : allActs;
  const latestWeight = getLatestBodyWeightKg();
  const goals = state.fitnessGoals || { dailySteps: 10000, activeCalories: 500, activeMinutes: 45, weeklyCyclingKm: 50 };

  // Aggregate stats
  let totalSteps = 0;
  let stepDaysCount = 0;
  let totalCyclingKm = 0;
  let cyclingRidesCount = 0;
  let totalCyclingMin = 0;
  let totalCalories = 0;
  let totalWorkoutSessions = 0;
  let totalWorkoutMin = 0;

  filtered.forEach((a) => {
    totalCalories += toNumber(a.caloriesBurned) || 0;
    if (a.steps) { totalSteps += toNumber(a.steps); stepDaysCount++; }
    if (a.type === "cycling") {
      totalCyclingKm += toNumber(a.distanceKm) || 0;
      totalCyclingMin += toNumber(a.durationMin) || 0;
      cyclingRidesCount++;
    }
    if (a.type === "workout" || a.source === "workout") {
      totalWorkoutSessions++;
      totalWorkoutMin += toNumber(a.durationMin) || 0;
    }
  });

  const daysNum = timeframe === "7" ? 7 : timeframe === "30" ? 30 : timeframe === "90" ? 90 : 365;
  const avgDailySteps = Math.round(totalSteps / (stepDaysCount || 1));
  const avgDailyCalories = Math.round(totalCalories / daysNum);
  const avgCyclingSpeed = totalCyclingMin > 0 ? ((totalCyclingKm / (totalCyclingMin / 60))).toFixed(1) : "0";

  // Body composition latest
  const latestBm = latestWeighIn();   // the newest reading, not whichever row happens to be first

  // Raw JSON payload mode
  if (mode === "rawjson") {
    return JSON.stringify({
      user: "Prafful",
      reportDate: todayISO(),
      timeframe: `${timeframe} days`,
      bodyProfile: {
        weightKg: latestWeight,
        bmi: latestBm?.bmi || null,
        bodyFatPct: latestBm?.bodyFat || null,
        skeletalMusclePct: latestBm?.skeletalMuscle || null,
        bmrKcal: latestBm?.bmr || null,
      },
      goals,
      aggregateTotals: {
        totalCaloriesBurned: totalCalories,
        avgDailyCalories,
        totalSteps,
        avgDailySteps,
        totalCyclingKm: Number(totalCyclingKm.toFixed(1)),
        cyclingRidesCount,
        avgCyclingSpeedKmh: Number(avgCyclingSpeed),
        totalWorkoutSessions,
        totalWorkoutMinutes: totalWorkoutMin,
      },
      recentActivities: filtered.slice(0, 30),
    }, null, 2);
  }

  // Markdown Prompt Builder
  let promptHeader = `=== FITNESS & HEALTH PERFORMANCE AUDIT ===\n` +
    `User: Prafful | Date: ${todayISO()} | Analysis Window: Last ${timeframe} Days\n` +
    `Current Weight: ${latestWeight} kg` +
    (latestBm ? ` | Body Fat: ${latestBm.bodyFat || "—"}% | Skeletal Muscle: ${latestBm.skeletalMuscle || "—"}% | BMR: ${latestBm.bmr || "—"} kcal` : "") +
    `\nFitness Goals: ${goals.dailySteps.toLocaleString()} steps/day • ${goals.activeCalories} kcal/day • ${goals.activeMinutes} min/day • ${goals.weeklyCyclingKm} km cycling/wk\n\n` +
    `=== AGGREGATE ACTIVITY TOTALS (${timeframe} DAYS) ===\n` +
    `• 🔥 Total Active Calories Burned: ${totalCalories.toLocaleString()} kcal (Avg: ${avgDailyCalories} kcal/day)\n` +
    `• 🚶 Total Steps Walked: ${totalSteps.toLocaleString()} steps (Avg on walking days: ${avgDailySteps.toLocaleString()} steps/day)\n` +
    `• 🚴 Cycling Volume: ${totalCyclingKm.toFixed(1)} km across ${cyclingRidesCount} rides (Avg speed: ${avgCyclingSpeed} km/h, Total time: ${totalCyclingMin} mins)\n` +
    `• 🏋️ Strength Workouts: ${totalWorkoutSessions} gym sessions (Total time: ${totalWorkoutMin} mins)\n\n` +
    `=== RECENT SESSIONS LOG ===\n` +
    filtered.slice(0, 15).map((a) => `• ${formatDate(a.date)}: [${a.type.toUpperCase()}] "${a.title}" — ` +
      (a.steps ? `${a.steps.toLocaleString()} steps, ` : "") +
      (a.distanceKm ? `${a.distanceKm} km, ` : "") +
      (a.durationMin ? `${a.durationMin} mins, ` : "") +
      (a.caloriesBurned ? `${a.caloriesBurned} kcal` : "") +
      (a.notes ? ` (${a.notes})` : "")
    ).join("\n") + "\n\n";

  let promptInstruction = "";
  if (mode === "comprehensive") {
    promptInstruction = `=== COACHING PROMPT OBJECTIVE ===\n` +
      `As an elite sports scientist and personal health coach, provide a deep, actionable review of my training volume, recovery, and daily movement consistency.\n` +
      `1. Evaluate my cardiovascular endurance vs strength balance based on my cycling, walking, and gym logs.\n` +
      `2. Analyze my calorie expenditure consistency against my body weight and BMR.\n` +
      `3. Give me 3 concrete, prioritized recommendations for next week to accelerate progress without overtraining.\n` +
      `Tone: Encouraging, data-driven, and high-performance.`;
  } else if (mode === "fatloss") {
    promptInstruction = `=== COACHING PROMPT OBJECTIVE ===\n` +
      `Provide a targeted fat-loss and energy-balance audit.\n` +
      `1. Review my active daily calorie expenditure (${avgDailyCalories} kcal/day) and daily step count.\n` +
      `2. Suggest an optimal daily calorie deficit intake target (based on my estimated TDEE with BMR ~${latestBm?.bmr || 1750} kcal).\n` +
      `3. Recommend how to optimize zone-2 cardio (cycling & walking) to maximize fat oxidation while preserving skeletal muscle mass.\n` +
      `Tone: Clear, scientifically rigorous, and realistic.`;
  } else if (mode === "cycling") {
    promptInstruction = `=== COACHING PROMPT OBJECTIVE ===\n` +
      `Analyze my cycling performance, pacing, and endurance progress.\n` +
      `1. Evaluate my total distance (${totalCyclingKm.toFixed(1)} km) and speed (${avgCyclingSpeed} km/h).\n` +
      `2. Suggest a structured 4-week progressive cycling plan (interval days, tempo rides, and endurance long rides) to build VO2 max and reach 75+ km/week comfortably.\n` +
      `3. Recommend optimal cadence, on-bike hydration/fueling, and post-ride recovery strategies.`;
  } else if (mode === "strength") {
    promptInstruction = `=== COACHING PROMPT OBJECTIVE ===\n` +
      `Audit my strength training volume and progressive overload consistency.\n` +
      `1. Review my gym frequency (${totalWorkoutSessions} sessions in ${timeframe} days).\n` +
      `2. Advise how to structure Push/Pull/Legs splits around my cycling and walking to avoid leg fatigue interference.\n` +
      `3. Recommend optimal set/rep ranges and deload protocols for strength milestones and hypertrophy.`;
  }

  return promptHeader + promptInstruction;
}

function renderStreakCalendar(year, month) {
  const calHeader = document.getElementById("streakCalendarHeader");
  const calGrid = document.getElementById("streakCalendarGrid");
  if (!calHeader || !calGrid) return;
  
  calGrid.innerHTML = "";
  
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  calHeader.innerHTML = `
    <span>${monthNames[month]} ${year}</span>
    <span style="font-size:11px; opacity: 0.6;">Streak: ${calculateStreak()} ${calculateStreak() === 1 ? "day" : "days"}</span>
  `;
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement("div");
    calGrid.append(emptyCell);
  }
  
  const activeDays = new Set();
  getAllUnifiedActivities().forEach((w) => {
    const wDate = parseCalendarDate(w.date);
    if (wDate && wDate.getFullYear() === year && wDate.getMonth() === month) {
      activeDays.add(wDate.getDate());
    }
  });
  
  const today = new Date();
  
  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement("div");
    cell.className = "streak-cal-day";
    cell.textContent = day;
    
    if (activeDays.has(day)) {
      cell.classList.add("active");
    }
    
    if (today.getFullYear() === year && today.getMonth() === month && today.getDate() === day) {
      cell.classList.add("today");
    }
    
    calGrid.append(cell);
  }
}

function calculateStreak() {
  const allActs = getAllUnifiedActivities();
  if (allActs.length === 0) return 0;
  
  const dates = [...new Set(allActs.map((w) => calendarDateToISO(w.date)))]
    .filter(Boolean)
    .sort()
    .reverse();
    
  if (dates.length === 0) return 0;
  
  let streak = 0;
  let checkDate = new Date();
  
  const toISO = (d) => dateToISODate(d);
  
  const todayStr = toISO(checkDate);
  checkDate.setDate(checkDate.getDate() - 1);
  const yesterdayStr = toISO(checkDate);
  
  if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
    return 0;
  }
  
  let lastLoggedDate = parseCalendarDate(dates[0]);
  if (!lastLoggedDate) return 0;
  
  streak = 1;
  let curr = new Date(lastLoggedDate);
  
  for (let i = 1; i < dates.length; i++) {
    curr.setDate(curr.getDate() - 1);
    const expected = toISO(curr);
    if (dates[i] === expected) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}

function renderPersonalRecords() {
  const prListEl = document.getElementById("workoutPRList");
  if (!prListEl) return;
  
  prListEl.innerHTML = "";
  
  const prs = {};
  const allActs = getAllUnifiedActivities();
  allActs.forEach((w) => {
    if (w.exercises) {
      w.exercises.forEach((ex) => {
        const name = (ex.name || "").trim();
        if (!name) return;
        
        let maxWeight = 0;
        if (ex.sets) {
          ex.sets.forEach((set) => {
            const wVal = toNumber(set.weight);
            if (wVal > maxWeight) maxWeight = wVal;
          });
        }
        
        if (maxWeight > 0) {
          if (!prs[name] || maxWeight > prs[name]) {
            prs[name] = maxWeight;
          }
        }
      });
    }
  });
  
  const prItems = Object.entries(prs).sort((a, b) => b[1] - a[1]).slice(0, 4);
  
  if (prItems.length === 0) {
    prListEl.innerHTML = `<div style="font-size:12px; opacity:0.6; font-style:italic; padding: 4px 0;">No strength weights logged yet.</div>`;
  } else {
    prItems.forEach(([name, weight]) => {
      const item = document.createElement("div");
      item.className = "pr-item";
      item.innerHTML = `
        <span class="pr-item-name">${escapeHTML(name)}</span>
        <span class="pr-item-value">${weight} kg</span>
      `;
      prListEl.append(item);
    });
  }
}

function renderWorkoutConsistencyChart() {
  const svg = document.getElementById("workoutConsistencyChart");
  if (!svg) return;
  svg.innerHTML = "";
  
  const weeks = Array(8).fill(0);
  const now = new Date();
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  
  state.workouts.forEach((w) => {
    const wDate = parseCalendarDate(w.date);
    if (!wDate) return;
    const diffWeeks = Math.floor((now.getTime() - wDate.getTime()) / oneWeekMs);
    if (diffWeeks >= 0 && diffWeeks < 8) {
      weeks[7 - diffWeeks]++;
    }
  });
  
  const width = svg.clientWidth || 300;
  const height = svg.clientHeight || 120;
  const paddingLeft = 20;
  const paddingRight = 10;
  const paddingTop = 15;
  const paddingBottom = 20;
  
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  
  const maxVal = Math.max(...weeks, 3);
  const colWidth = chartWidth / 8;
  const barWidth = colWidth * 0.6;
  
  weeks.forEach((count, i) => {
    const x = paddingLeft + i * colWidth + (colWidth - barWidth) / 2;
    const barHeight = (count / maxVal) * chartHeight;
    const y = height - paddingBottom - barHeight;
    
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", x);
    rect.setAttribute("y", y);
    rect.setAttribute("width", barWidth);
    rect.setAttribute("height", barHeight);
    rect.setAttribute("rx", 3);
    rect.setAttribute("fill", count > 0 ? "var(--primary)" : "var(--line)");
    rect.setAttribute("opacity", count > 0 ? "0.85" : "0.3");
    
    if (count > 0) {
      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("x", x + barWidth / 2);
      text.setAttribute("y", y - 4);
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("fill", "var(--text)");
      text.setAttribute("font-size", "10px");
      text.setAttribute("font-weight", "700");
      text.textContent = count;
      svg.append(text);
    }
    
    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", x + barWidth / 2);
    label.setAttribute("y", height - 6);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", "var(--muted)");
    label.setAttribute("font-size", "9px");
    label.textContent = i === 7 ? "Now" : `Wk -${7 - i}`;
    
  });
}

function renderBodyCompositionPanel() {
  const panel = document.getElementById("bodyCompositionPanel");
  if (!panel) return;

  const metrics = [...(state.bodyMetrics || [])].sort((a, b) => new Date(b.date + "T" + (b.time || "00:00")) - new Date(a.date + "T" + (a.time || "00:00")));
  if (metrics.length === 0) {
    panel.innerHTML = `<div class="empty-state" style="text-align:center;padding:24px;color:var(--muted);">No body metrics logged yet. Click "Log Body Metrics" to start!</div>`;
    return;
  }

  const latest = metrics[0];
  const prev = metrics.length > 1 ? metrics[1] : null;
  const earliest = metrics[metrics.length - 1];

  const wChange = prev && prev.weight ? (latest.weight - prev.weight).toFixed(1) : null;
  const wChangeColor = wChange !== null ? (parseFloat(wChange) <= 0 ? 'var(--positive,#22c55e)' : 'var(--negative,#ef4444)') : 'var(--muted)';
  const wChangeSign = wChange !== null ? (parseFloat(wChange) <= 0 ? '▼' : '▲') : '';
  const totalWChange = (latest.weight - earliest.weight).toFixed(1);
  const totalWSign = parseFloat(totalWChange) <= 0 ? '▼' : '▲';
  const totalWColor = parseFloat(totalWChange) <= 0 ? 'var(--positive,#22c55e)' : 'var(--negative,#ef4444)';

  const fmt = (v, unit = '') => v != null ? `${v}${unit}` : '—';
  const fmtChg = (cur, prevVal, unit = '', lowerIsBetter = true) => {
    if (cur == null || prevVal == null) return '';
    const diff = cur - prevVal;
    const good = lowerIsBetter ? diff <= 0 : diff >= 0;
    const color = good ? 'var(--positive,#22c55e)' : 'var(--negative,#ef4444)';
    const sign = diff > 0 ? '+' : '';
    return `<span style="font-size:10px;color:${color};font-weight:600;display:block;"> ${sign}${diff.toFixed(1)}${unit} vs prev</span>`;
  };

  const bmiStatus = (bmi) => {
    if (!bmi) return '';
    if (bmi < 18.5) return '🟡 Underweight';
    if (bmi < 25) return '🟢 Normal';
    if (bmi < 30) return '🟡 Overweight';
    return '🔴 Obese';
  };

  // Overweight or obese: the weight and BMI turn red and a warning says by how much (healthy range from the height on the weight goal)
  const GMc = goalsMeasureCore();
  const band = GMc ? GMc.bmiBand(latest.bmi) : null;
  const flagged = Boolean(band && band.tone === "bad");
  const redText = flagged ? "var(--negative,#ef4444)" : "var(--text)";
  const heightGoal = (state.goals || []).find((g) => g.track === "Body measurements" && (g.owner || "Me") === "Me" && toNumber(g.heightCm) > 0);
  const range = GMc && heightGoal ? GMc.healthyRange(toNumber(heightGoal.heightCm)) : null;   // weights that give a BMI of 18.5 to 24.9
  const toLose = range && flagged ? Math.round((toNumber(latest.weight) - range.maxKg) * 10) / 10 : 0;
  const w = toNumber(latest.weight);
  // always visible: your height and the ideal (healthy) weight range, and where you are against it
  const ideal = range ? `<div style="display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;justify-content:space-between;border:1px solid var(--line,#e5e7eb);background:var(--panel-soft,transparent);border-radius:12px;padding:10px 14px;margin-bottom:14px;">
      <div><div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);">🎯 Ideal weight for ${Math.round(toNumber(heightGoal.heightCm))} cm</div>
        <div style="font-size:1.25rem;font-weight:800;color:var(--text);">${range.minKg}–${range.maxKg} kg</div></div>
      <div style="font-size:12px;font-weight:700;color:${w > range.maxKg ? "var(--negative,#ef4444)" : w < range.minKg ? "var(--warning,#b45309)" : "var(--positive,#16a34a)"};">${w > range.maxKg ? `${Math.round((w - range.maxKg) * 10) / 10} kg above the top of the range` : w < range.minKg ? `${Math.round((range.minKg - w) * 10) / 10} kg below the range` : "You are in the healthy range"}</div>
    </div>` : `<div style="font-size:12px;color:var(--muted);margin-bottom:14px;">Add your height on your weight goal to see your ideal weight here.</div>`;
  const warning = flagged ? `<div role="alert" style="border:1px solid var(--negative,#ef4444);background:rgba(239,68,68,0.10);border-radius:12px;padding:12px 14px;margin-bottom:14px;color:var(--negative,#ef4444);">
      <div style="font-weight:800;font-size:14px;">⚠️ ${escapeHTML(band.label)}: BMI ${band.bmi}</div>
      <div style="font-size:12px;margin-top:4px;">${toLose > 0 ? `About ${toLose} kg to lose to reach the healthy range. ` : ""}Extra weight raises the risk of diabetes, blood pressure and heart trouble. Walk daily and eat less sugar and fried food.</div>
    </div>` : "";

  panel.innerHTML = `
    ${warning}
    ${ideal}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:20px;">
      <div class="metric-card" style="text-align:center;padding:12px 8px;${flagged ? "border:1px solid var(--negative,#ef4444);" : ""}">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">⚖️ Weight</div>
        <div style="font-size:1.5rem;font-weight:800;color:${redText};">${fmt(latest.weight, 'kg')}</div>
        <div style="color:${wChangeColor};font-size:10px;font-weight:600;">${wChange !== null ? `${wChangeSign} ${Math.abs(wChange)}kg vs prev` : 'First entry'}</div>
        <div style="color:${totalWColor};font-size:9px;">${totalWSign} ${Math.abs(totalWChange)}kg total</div>
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;${flagged ? "border:1px solid var(--negative,#ef4444);" : ""}">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">📊 BMI</div>
        <div style="font-size:1.5rem;font-weight:800;color:${redText};">${fmt(latest.bmi)}</div>
        <div style="font-size:9px;color:${flagged ? "var(--negative,#ef4444)" : "var(--muted)"};font-weight:${flagged ? 700 : 400};">${band ? escapeHTML(band.label) : bmiStatus(latest.bmi)}</div>
        ${fmtChg(latest.bmi, prev?.bmi, '', true)}
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">🔥 Body Fat</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.bodyFat, '%')}</div>
        ${fmtChg(latest.bodyFat, prev?.bodyFat, '%', true)}
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">💧 Body Water</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.bodyWater, '%')}</div>
        ${fmtChg(latest.bodyWater, prev?.bodyWater, '%', false)}
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">🩺 Visceral Fat</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.visceralFat)}</div>
        ${fmtChg(latest.visceralFat, prev?.visceralFat, '', true)}
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">💪 Skeletal Muscle</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.skeletalMuscle, '%')}</div>
        ${fmtChg(latest.skeletalMuscle, prev?.skeletalMuscle, '%', false)}
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">🦴 Bone Mass</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.boneMass, 'kg')}</div>
        <div style="font-size:9px;color:var(--muted);">Stable</div>
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">🔋 BMR</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.bmr)}</div>
        <div style="font-size:9px;color:var(--muted);">kcal/day</div>
      </div>
      <div class="metric-card" style="text-align:center;padding:12px 8px;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:4px;">🧬 Body Age</div>
        <div style="font-size:1.5rem;font-weight:800;color:var(--text);">${fmt(latest.bodyAge)}</div>
        ${fmtChg(latest.bodyAge, prev?.bodyAge, '', true)}
      </div>
    </div>
    <div class="chart-pair-grid">
      <div class="panel" style="padding:14px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:10px;">⚖️ Weight Journey (kg)</div>
        <svg id="weightTrendChart" style="width:100%;height:110px;overflow:visible;"></svg>
      </div>
      <div class="panel" style="padding:14px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:10px;">🔥 Body Fat % &amp; 💪 Skeletal Muscle %</div>
        <svg id="bodyCompChart" style="width:100%;height:110px;overflow:visible;"></svg>
      </div>
    </div>
    <div>
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:10px;">📅 Recent Body Metrics Log</div>
      <div id="bodyMetricsFeed" style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;"></div>
    </div>
  `;

  // Render charts after DOM update
  setTimeout(() => {
    renderWeightTrendChart(metrics);
    renderBodyCompChart(metrics);
  }, 0);

  // Render body metrics feed
  const feed = document.getElementById("bodyMetricsFeed");
  if (feed) {
    const recent = metrics.slice(0, 25);
    if (recent.length === 0) {
      feed.innerHTML = `<div style="color:var(--muted);font-size:12px;font-style:italic;">No entries yet.</div>`;
    } else {
      recent.forEach(entry => {
        const row = document.createElement("div");
        row.className = "stack-row";
        row.style.cssText = "flex-direction:row;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;";
        row.innerHTML = `
          <div style="min-width:90px;">
            <div style="font-weight:700;font-size:12px;">${formatDate(entry.date)}</div>
            <div style="font-size:10px;color:var(--muted);">${entry.time || ''}</div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;flex:1;">
            <span style="font-size:12px;font-weight:700;color:var(--primary);">⚖️ ${entry.weight}kg</span>
            ${entry.bmi != null ? `<span style="font-size:11px;color:var(--muted);">BMI ${entry.bmi}</span>` : ''}
            ${entry.bodyFat != null ? `<span style="font-size:11px;color:var(--negative,#ef4444);">🔥 ${entry.bodyFat}%</span>` : ''}
            ${entry.bodyWater != null ? `<span style="font-size:11px;color:var(--info,#3b82f6);">💧 ${entry.bodyWater}%</span>` : ''}
            ${entry.skeletalMuscle != null ? `<span style="font-size:11px;color:var(--positive,#22c55e);">💪 ${entry.skeletalMuscle}%</span>` : ''}
            ${entry.bmr != null ? `<span style="font-size:11px;color:var(--muted);">🔋 ${entry.bmr}kcal</span>` : ''}
          </div>
          <div class="actions-wrapper">
            <button class="action-btn delete-btn btn-delete-bodymetric" data-bmid="${entry.id}" title="Delete">🗑️</button>
          </div>
        `;
        row.querySelector(".btn-delete-bodymetric").addEventListener("click", async (e) => {
          const id = e.currentTarget.dataset.bmid;
          if (confirm("Delete this body metrics entry?")) {
            state.bodyMetrics = state.bodyMetrics.filter(b => b.id !== id);
            renderBodyCompositionPanel();
            toast("Body metric entry deleted.");
            await saveData(true);
          }
        });
        feed.append(row);
      });
    }
  }
}

function renderWeightTrendChart(metrics) {
  const svg = document.getElementById("weightTrendChart");
  if (!svg) return;
  svg.innerHTML = "";

  const data = metrics.filter(m => m.weight).slice().reverse(); // oldest first
  if (data.length < 2) {
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", "50%"); text.setAttribute("y", "50%");
    text.setAttribute("text-anchor", "middle"); text.setAttribute("fill", "var(--muted)");
    text.setAttribute("font-size", "11px"); text.textContent = "Need 2+ readings for chart";
    svg.append(text);
    return;
  }

  const W = svg.clientWidth || 280;
  const H = svg.clientHeight || 110;
  const pl = 34, pr = 8, pt = 12, pb = 22;
  const cW = W - pl - pr;
  const cH = H - pt - pb;

  const weights = data.map(m => m.weight);
  const minW = Math.min(...weights) - 0.5;
  const maxW = Math.max(...weights) + 0.5;

  const xScale = (i) => pl + (i / (data.length - 1)) * cW;
  const yScale = (v) => pt + cH - ((v - minW) / (maxW - minW)) * cH;

  // Grid lines + Y labels
  const gridVals = [minW, (minW + maxW) / 2, maxW];
  gridVals.forEach(v => {
    const y = yScale(v);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", pl); line.setAttribute("x2", pl + cW);
    line.setAttribute("y1", y); line.setAttribute("y2", y);
    line.setAttribute("stroke", "var(--line)"); line.setAttribute("stroke-width", "0.5");
    svg.append(line);
    const lbl = document.createElementNS("http://www.w3.org/2000/svg", "text");
    lbl.setAttribute("x", pl - 3); lbl.setAttribute("y", y + 3);
    lbl.setAttribute("text-anchor", "end"); lbl.setAttribute("font-size", "8px");
    lbl.setAttribute("fill", "var(--muted)"); lbl.textContent = v.toFixed(0);
    svg.append(lbl);
  });

  // Gradient fill area
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
  grad.setAttribute("id", "weightGrad"); grad.setAttribute("x1", "0"); grad.setAttribute("y1", "0");
  grad.setAttribute("x2", "0"); grad.setAttribute("y2", "1");
  const s1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
  s1.setAttribute("offset", "0%"); s1.setAttribute("stop-color", "var(--primary,#6366f1)"); s1.setAttribute("stop-opacity", "0.25");
  const s2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
  s2.setAttribute("offset", "100%"); s2.setAttribute("stop-color", "var(--primary,#6366f1)"); s2.setAttribute("stop-opacity", "0.02");
  grad.append(s1, s2); defs.append(grad); svg.append(defs);

  const areaPoints = data.map((m, i) => `${xScale(i)},${yScale(m.weight)}`).join(" ");
  const area = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  area.setAttribute("points", `${pl},${yScale(minW)} ${areaPoints} ${xScale(data.length - 1)},${yScale(minW)}`);
  area.setAttribute("fill", "url(#weightGrad)");
  svg.append(area);

  // Line
  const path = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  path.setAttribute("points", data.map((m, i) => `${xScale(i)},${yScale(m.weight)}`).join(" "));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "var(--primary,#6366f1)");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);

  // Dots (only for first and last, and extremes)
  [0, data.length - 1].forEach(i => {
    const cx = xScale(i), cy = yScale(data[i].weight);
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", cx); circle.setAttribute("cy", cy);
    circle.setAttribute("r", "3.5");
    circle.setAttribute("fill", "var(--primary,#6366f1)");
    circle.setAttribute("stroke", "var(--bg,white)"); circle.setAttribute("stroke-width", "1.5");
    svg.append(circle);
    // Label weight value
    const wLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
    wLabel.setAttribute("x", cx); wLabel.setAttribute("y", cy - 6);
    wLabel.setAttribute("text-anchor", i === 0 ? "start" : "end"); wLabel.setAttribute("font-size", "9px");
    wLabel.setAttribute("font-weight", "700"); wLabel.setAttribute("fill", "var(--primary,#6366f1)");
    wLabel.textContent = `${data[i].weight}kg`;
    svg.append(wLabel);
  });

  // Date labels
  const startLbl = document.createElementNS("http://www.w3.org/2000/svg", "text");
  startLbl.setAttribute("x", pl); startLbl.setAttribute("y", H - 4);
  startLbl.setAttribute("text-anchor", "start"); startLbl.setAttribute("font-size", "8px");
  startLbl.setAttribute("fill", "var(--muted)"); startLbl.textContent = data[0].date.slice(0, 7);
  svg.append(startLbl);
  const endLbl = document.createElementNS("http://www.w3.org/2000/svg", "text");
  endLbl.setAttribute("x", pl + cW); endLbl.setAttribute("y", H - 4);
  endLbl.setAttribute("text-anchor", "end"); endLbl.setAttribute("font-size", "8px");
  endLbl.setAttribute("fill", "var(--muted)"); endLbl.textContent = data[data.length - 1].date.slice(0, 7);
  svg.append(endLbl);
}

function renderBodyCompChart(metrics) {
  const svg = document.getElementById("bodyCompChart");
  if (!svg) return;
  svg.innerHTML = "";

  const data = metrics.filter(m => m.bodyFat != null && m.skeletalMuscle != null).slice().reverse();
  if (data.length < 2) {
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", "50%"); text.setAttribute("y", "50%");
    text.setAttribute("text-anchor", "middle"); text.setAttribute("fill", "var(--muted)");
    text.setAttribute("font-size", "11px"); text.textContent = "Need 2+ readings for chart";
    svg.append(text);
    return;
  }

  const W = svg.clientWidth || 280;
  const H = svg.clientHeight || 110;
  const pl = 28, pr = 8, pt = 12, pb = 22;
  const cW = W - pl - pr;
  const cH = H - pt - pb;

  const fatVals = data.map(m => m.bodyFat);
  const muscleVals = data.map(m => m.skeletalMuscle);
  const allVals = [...fatVals, ...muscleVals];
  const minV = Math.min(...allVals) - 1;
  const maxV = Math.max(...allVals) + 1;

  const xScale = (i) => pl + (i / (data.length - 1)) * cW;
  const yScale = (v) => pt + cH - ((v - minV) / (maxV - minV)) * cH;

  // Grid
  [minV, (minV + maxV) / 2, maxV].forEach(v => {
    const y = yScale(v);
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", pl); line.setAttribute("x2", pl + cW);
    line.setAttribute("y1", y); line.setAttribute("y2", y);
    line.setAttribute("stroke", "var(--line)"); line.setAttribute("stroke-width", "0.5");
    svg.append(line);
    const lbl = document.createElementNS("http://www.w3.org/2000/svg", "text");
    lbl.setAttribute("x", pl - 3); lbl.setAttribute("y", y + 3);
    lbl.setAttribute("text-anchor", "end"); lbl.setAttribute("font-size", "8px");
    lbl.setAttribute("fill", "var(--muted)"); lbl.textContent = v.toFixed(0);
    svg.append(lbl);
  });

  const drawLine = (vals, color) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    path.setAttribute("points", vals.map((v, i) => `${xScale(i)},${yScale(v)}`).join(" "));
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", color);
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linejoin", "round");
    svg.append(path);
    vals.forEach((v, i) => {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", xScale(i)); circle.setAttribute("cy", yScale(v));
      circle.setAttribute("r", "2.5");
      circle.setAttribute("fill", color);
      circle.setAttribute("stroke", "var(--bg,white)"); circle.setAttribute("stroke-width", "1");
      svg.append(circle);
    });
  };

  drawLine(fatVals, "#ef4444");
  drawLine(muscleVals, "#22c55e");

  // Legend
  const legend = [{ label: "Fat %", color: "#ef4444" }, { label: "Muscle %", color: "#22c55e" }];
  legend.forEach((l, i) => {
    const x = pl + i * 70;
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", x); rect.setAttribute("y", H - 14);
    rect.setAttribute("width", 8); rect.setAttribute("height", 8);
    rect.setAttribute("fill", l.color); rect.setAttribute("rx", "2");
    svg.append(rect);
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", x + 11); text.setAttribute("y", H - 7);
    text.setAttribute("font-size", "9px"); text.setAttribute("fill", "var(--muted)");
    text.textContent = l.label;
    svg.append(text);
  });
}

function renderWorkoutYearHeatmap() {
  const container = document.getElementById("workoutYearHeatmap");
  if (!container) return;

  const now = new Date();
  const weeks = 52;
  const days = weeks * 7;
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - days + 1);

  // Build activity day map
  const workoutDayMap = {};
  const allActs = getAllUnifiedActivities();
  allActs.forEach(w => {
    const d = parseCalendarDate(w.date);
    if (!d) return;
    const key = dateToISODate(d);
    workoutDayMap[key] = (workoutDayMap[key] || 0) + 1;
  });

  let html = `<div class="heatmap-grid" style="display:flex;gap:3px;overflow-x:auto;padding-bottom:4px;">`;
  for (let w = 0; w < weeks; w++) {
    html += `<div style="display:flex;flex-direction:column;gap:3px;">`;
    for (let d = 0; d < 7; d++) {
      const dayOffset = w * 7 + d;
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + dayOffset);
      if (date > now) {
        html += `<div style="width:11px;height:11px;border-radius:2px;background:transparent;"></div>`;
        continue;
      }
      const key = dateToISODate(date);
      const count = workoutDayMap[key] || 0;
      const opacity = count === 0 ? '0.12' : count === 1 ? '0.45' : count === 2 ? '0.72' : '1';
      const dateStr = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      const title = `${dateStr}: ${count > 0 ? count + ' activity' + (count > 1 ? 'ies' : '') : 'Rest day'}`;
      html += `<div title="${title}" style="width:11px;height:11px;border-radius:2px;background:var(--primary,#6366f1);opacity:${opacity};cursor:default;"></div>`;
    }
    html += `</div>`;
  }
  html += `</div>`;

  const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const totalActs = allActs.length;
  const activeDays = Object.values(workoutDayMap).filter(v => v > 0).length;
  html += `<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:6px;">
    <span>${MONTH_NAMES[startDate.getMonth()]} ${startDate.getFullYear()}</span>
    <span style="font-weight:600;">${totalActs} activities · ${activeDays} active days</span>
    <span>${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}</span>
  </div>`;

  container.innerHTML = html;
  // On a phone the year is wider than the screen: start at today (the right end), not at last October
  const grid = container.querySelector(".heatmap-grid");
  if (grid) grid.scrollLeft = grid.scrollWidth;
}

function parseBodyMetricsCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const header = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
  const results = [];

  const findCol = (...keys) => {
    for (const key of keys) {
      const idx = header.findIndex(h => h.includes(key.toLowerCase()));
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const dateIdx = findCol("date");
  const weightIdx = findCol("weight");
  const bmiIdx = findCol("bmi");
  const bodyFatIdx = findCol("body fat");
  const subcutIdx = findCol("subcutaneous");
  const visceralIdx = findCol("visceral");
  const bodyWaterIdx = findCol("body water");
  const skeletalIdx = findCol("skeletal muscle");
  const muscleMassIdx = findCol("muscle mass");
  const boneIdx = findCol("bone");
  const proteinIdx = findCol("protein");
  const bmrIdx = findCol("bmr");
  const bodyAgeIdx = findCol("body age");

  const parseVal = (str) => {
    if (!str || str.trim() === '--' || str.trim() === '') return null;
    const n = parseFloat(str.replace(/[^0-9.-]/g, ''));
    return isNaN(n) ? null : n;
  };

  const MONTH_MAP = { jan:1, feb:2, mar:3, apr:4, may:5, jun:6, jul:7, aug:8, sep:9, oct:10, nov:11, dec:12 };

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map(c => c.trim().replace(/^"|"$/g, ''));
    if (!cols[dateIdx]) continue;

    let dateStr = cols[dateIdx] || '';
    let timeStr = '';
    // Format: "09:37 Aug.01 2026"
    const dtMatch = dateStr.match(/(\d{1,2}:\d{2})\s+([A-Za-z]+)\.(\d{2})\s+(\d{4})/);
    if (dtMatch) {
      timeStr = dtMatch[1];
      const month = MONTH_MAP[dtMatch[2].slice(0,3).toLowerCase()] || 1;
      dateStr = `${dtMatch[4]}-${String(month).padStart(2,'0')}-${dtMatch[3]}`;
    }

    results.push({
      date: dateStr,
      time: timeStr,
      weight: parseVal(cols[weightIdx]),
      bmi: parseVal(cols[bmiIdx]),
      bodyFat: parseVal(cols[bodyFatIdx]),
      subcutaneousFat: parseVal(cols[subcutIdx]),
      visceralFat: parseVal(cols[visceralIdx]),
      bodyWater: parseVal(cols[bodyWaterIdx]),
      skeletalMuscle: parseVal(cols[skeletalIdx]),
      muscleMass: parseVal(cols[muscleMassIdx]),
      boneMass: parseVal(cols[boneIdx]),
      protein: parseVal(cols[proteinIdx]),
      bmr: parseVal(cols[bmrIdx]),
      bodyAge: parseVal(cols[bodyAgeIdx]),
    });
  }
  return results;
}

function bindHabitsEvents() {
  const btnLog = document.getElementById("btnLogHabitManual");
  if (btnLog) {
    btnLog.addEventListener("click", () => {
      buildQuickAddForm("habit");
      openModal("quickAddModal");
    });
  }
}

function recalculateHabitStreaks(habit) {
  if (!habit.history) habit.history = [];
  const completions = [...new Set(habit.history)].sort().reverse();
  
  if (completions.length === 0) {
    habit.streak = 0;
    return;
  }
  
  let streak = 0;
  let checkDate = new Date();
  
  const toISO = (d) => dateToISODate(d);
  
  const todayStr = toISO(checkDate);
  checkDate.setDate(checkDate.getDate() - 1);
  const yesterdayStr = toISO(checkDate);
  
  if (completions[0] === todayStr || completions[0] === yesterdayStr) {
    streak = 1;
    let curr = new Date(parseCalendarDate(completions[0]));
    
    for (let i = 1; i < completions.length; i++) {
      curr.setDate(curr.getDate() - 1);
      const expected = toISO(curr);
      if (completions[i] === expected) {
        streak++;
      } else {
        break;
      }
    }
  } else {
    streak = 0;
  }
  
  habit.streak = streak;
  if (streak > (habit.bestStreak || 0)) {
    habit.bestStreak = streak;
  }
}

function renderHabitsView() {
  const grid = document.getElementById("habitsDashboardGrid");
  const rateEl = document.getElementById("habitCompletionRate");
  const countEl = document.getElementById("habitActiveCount");
  const bestEl = document.getElementById("habitBestStreak");
  const todayEl = document.getElementById("habitTodayProgress");

  if (!grid) return;

  grid.innerHTML = "";

  const habits = state.habits || [];
  countEl.textContent = habits.length;

  let totalBestStreak = 0;
  let totalCompletionsToday = 0;
  let totalCompletionsThisWeek = 0;

  const last7Days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    last7Days.push(d);
  }

  habits.forEach((habit) => {
    if (!habit.history) habit.history = [];
    recalculateHabitStreaks(habit);

    if (habit.bestStreak > totalBestStreak) totalBestStreak = habit.bestStreak;

    const todayStr = todayISO();
    if (habit.history.includes(todayStr)) totalCompletionsToday++;

    const weeklySet = new Set(habit.history);
    last7Days.forEach((d) => {
      if (weeklySet.has(dateToISODate(d))) totalCompletionsThisWeek++;
    });
  });

  bestEl.textContent = `${totalBestStreak} ${totalBestStreak === 1 ? "day" : "days"}`;
  todayEl.textContent = `${totalCompletionsToday} / ${habits.length}`;

  const weeklyPossible = habits.length * 7;
  const rate = weeklyPossible > 0 ? Math.round((totalCompletionsThisWeek / weeklyPossible) * 100) : 0;
  rateEl.textContent = `${rate}%`;

  if (habits.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--muted);">No habits tracked yet. Click "Add Habit" above!</div>`;
  } else {
    habits.forEach((habit) => {
      const card = document.createElement("div");
      card.className = `keep-card ${habit.color || "default"}`;

      let calendarHtml = `<div class="habit-calendar">`;
      last7Days.forEach((d) => {
        const dStr = dateToISODate(d);
        const isDone = habit.history.includes(dStr);
        const dayLetter = d.toLocaleDateString("en-US", { weekday: "narrow" });
        const isToday = dStr === todayISO();
        
        calendarHtml += `
          <div class="habit-day-col">
            <span class="habit-day-label">${dayLetter}</span>
            <div class="habit-day-circle ${isDone ? "active" : ""} ${isToday ? "today" : ""}" data-date="${dStr}" title="${formatDate(dStr)}">
              ${isDone ? "✓" : d.getDate()}
            </div>
          </div>
        `;
      });
      calendarHtml += `</div>`;

      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const thisMonthCompletions = habit.history.filter((h) => {
        const hDate = parseCalendarDate(h);
        return hDate && hDate.getFullYear() === now.getFullYear() && hDate.getMonth() === now.getMonth();
      }).length;
      
      // Rate over the days of the month so far (a full month would make every habit look behind until the 31st)
      const monthRate = Math.round((thisMonthCompletions / Math.max(1, Math.min(daysInMonth, now.getDate()))) * 100);
      const todayStr = todayISO();

      card.innerHTML = `
        <div>
          <div class="keep-card-header" style="margin-bottom: 8px;">
            <h4 class="keep-card-title">${escapeHTML(habit.name)}</h4>
            <div class="actions-wrapper">
              <button class="action-btn edit-btn btn-edit-habit" type="button" title="Edit habit">✏️</button>
              <button class="action-btn delete-btn btn-delete-habit" type="button" title="Delete habit">🗑️</button>
            </div>
          </div>
          <div style="font-size: 11px; color: var(--muted); margin-bottom: 12px; display:flex; gap:6px;">
            <span class="badge-category">${escapeHTML(habit.frequency || "Daily")}</span>
            <span class="badge-category">${escapeHTML(habit.owner || "Both")}</span>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <span style="font-weight: 700; color: #f59e0b; font-size:13px;">🔥 ${habit.streak || 0} streak</span>
            <span style="font-weight: 700; color: #10b981; font-size:12px;">👑 Best: ${habit.bestStreak || 0}</span>
          </div>

          ${calendarHtml}
        </div>

        <div>
          <div style="margin-top: 10px; font-size: 11px;">
            <div style="display:flex; justify-content:space-between; color: var(--muted); font-weight:700;">
              <span>Monthly consistency</span>
              <span>${monthRate}%</span>
            </div>
            <div class="habit-progress-bar-wrapper">
              <div class="habit-progress-bar" style="width: ${monthRate}%;"></div>
            </div>
          </div>

          <div class="keep-card-footer" style="margin-top:12px;">
            <button type="button" class="secondary-button btn-checkin-today" style="width: 100%; padding: 6px; font-weight: 700; font-size: 12px;">
              ${habit.history.includes(todayStr) ? "✓ Done for Today" : "🔥 Log Today"}
            </button>
          </div>
        </div>
      `;

      card.querySelectorAll(".habit-day-circle").forEach((circle) => {
        circle.addEventListener("click", async () => {
          const clickedDate = circle.dataset.date;
          if (habit.history.includes(clickedDate)) {
            habit.history = habit.history.filter((h) => h !== clickedDate);
          } else {
            habit.history.push(clickedDate);
          }
          renderHabitsOnly();
          renderDashboardOnly();
          await saveData(true, "habit");
        });
      });

      card.querySelector(".btn-checkin-today").addEventListener("click", async () => {
        const todayStr = todayISO();
        if (habit.history.includes(todayStr)) {
          habit.history = habit.history.filter((h) => h !== todayStr);
        } else {
          habit.history.push(todayStr);
        }
        renderHabitsOnly();
        renderDashboardOnly();
        await saveData(true, "habit");
      });

      card.querySelector(".btn-edit-habit").addEventListener("click", () => {
        buildQuickAddForm("habit", habit.id);
        openModal("quickAddModal");
      });

      card.querySelector(".btn-delete-habit").addEventListener("click", async () => {
        if (confirm(`Delete habit "${habit.name}"?`)) {
          state.habits = state.habits.filter((h) => h.id !== habit.id);
          renderHabitsOnly();
          renderDashboardOnly();
          toast("Habit deleted.");
          await saveData(true, "habit");
        }
      });

      grid.append(card);
    });
    grid.append(makeAddTile("Add habit", "Build a new daily routine", () => document.getElementById("btnLogHabitManual")?.click()));
  }
}

function formatChatMarkdown(text) {
  return text
    // Escape HTML
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // Code blocks ```...``` (multi-line)
    .replace(/```([\s\S]*?)```/g, (_, code) => `<pre style="background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin:8px 0;overflow-x:auto;font-size:11.5px;line-height:1.6;">${code.trim()}</pre>`)
    // Inline code `...`
    .replace(/`([^`]+)`/g, `<code style="background:var(--card);border:1px solid var(--line);border-radius:4px;padding:1px 5px;font-size:11px;font-family:monospace;">$1</code>`)
    // ## headers
    .replace(/^## (.+)$/gm, `<h4 style="margin:14px 0 6px;font-size:13.5px;font-weight:700;color:var(--primary);">$1</h4>`)
    // ### subheaders
    .replace(/^### (.+)$/gm, `<h5 style="margin:10px 0 4px;font-size:12.5px;font-weight:700;color:var(--text);">$1</h5>`)
    // #### sub-subheaders
    .replace(/^#### (.+)$/gm, `<h6 style="margin:8px 0 3px;font-size:12px;font-weight:700;color:var(--text);">$1</h6>`)
    // Blockquote > ...
    .replace(/^&gt; (.+)$/gm, `<div style="border-left:3px solid var(--primary);padding:6px 12px;margin:6px 0;opacity:0.85;font-style:italic;">$1</div>`)
    // Horizontal rule ---
    .replace(/^---$/gm, `<hr style="border:none;border-top:1px solid var(--line);margin:12px 0;">`)
    // Bold **text**
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    // Italic *text* (but not bullets)
    .replace(/(?<![\-\*])\*(?!\*)(.+?)\*(?!\*)/g, "<em>$1</em>")
    // Italic _text_
    .replace(/\_(.+?)\_/g, "<em>$1</em>")
    // Unordered bullets - or * at line start
    .replace(/^[\-\*] (.+)$/gm, `<div style="display:flex;gap:6px;padding:2px 0;">● <span>$1</span></div>`)
    // Numbered list 1. ...
    .replace(/^(\d+)\. (.+)$/gm, `<div style="display:flex;gap:6px;padding:2px 0;"><span style="font-weight:700;min-width:16px;color:var(--primary);">$1.</span><span>$2</span></div>`)
    // Remaining newlines to <br>
    .replace(/\n{2,}/g, "<br><br>")
    .replace(/\n/g, "<br>");
}

function renderChat() {
  const log = document.getElementById("chatLog");
  log.innerHTML = "";
  state.chat.slice(-80).forEach((message) => {
    const bubble = document.createElement("div");
    bubble.className = `chat-message ${message.role}`;
    bubble.innerHTML = formatChatMarkdown(message.text);
    log.append(bubble);
  });
  log.scrollTop = log.scrollHeight;
  // Toggle suggestion chips visibility
  const suggestions = document.getElementById("chatSuggestions");
  if (suggestions) {
    suggestions.style.display = state.chat.length > 0 ? "none" : "";
  }
}

function addChat(role, text) {
  state.chat.push({ id: `chat-${generateUUID()}`, role, text, at: new Date().toISOString() });
  saveData();
  renderChat();
}

function answerQuestion(question) {
  const q = question.toLowerCase().trim();
  const metrics = calculateMetrics();

  // ─── DATA READERS (always fresh from state) ───────────────────────────────
  const monthExpenseRows = state.expenses.filter((e) => isTargetDashboardMonth(e.date));
  const topMonthExpenses = Object.entries(
    groupSum(monthExpenseRows, (e) => catOf(e), "amount")
  ).sort((a, b) => b[1] - a[1]);

  const allExpenseCategories = Object.entries(
    groupSum(state.expenses, (e) => catOf(e), "amount")
  ).sort((a, b) => b[1] - a[1]);

  const pendingTasks = state.tasks.filter((t) => !t.done);
  const doneTasks = state.tasks.filter((t) => t.done);
  const myStudies = state.studies.filter((s) => (s.owner || "Me") === "Me");
  const wifeStudies = state.studies.filter((s) => (s.owner || "Me") === "Wife");
  const myHabits = state.habits.filter((h) => (h.owner || "Me") === "Me" || h.owner === "Both");
  const wifeHabits = state.habits.filter((h) => h.owner === "Wife" || h.owner === "Both");
  const myGoals = state.goals.filter((g) => (g.owner || "Me") === "Me" || g.owner === "Both");
  const wifeGoals = state.goals.filter((g) => g.owner === "Wife" || g.owner === "Both");
  const sortedGoals = [...liveGoals()].sort((a, b) => new Date(a.dueDate || "2999-01-01") - new Date(b.dueDate || "2999-01-01"));
  const nextGoal = sortedGoals[0];
  const weakestMyTopic = [...myStudies].sort((a, b) => (a.confidence || 0) - (b.confidence || 0))[0];
  const weakestWifeTopic = [...wifeStudies].sort((a, b) => (a.confidence || 0) - (b.confidence || 0))[0];

  // Investment totals (pulled fresh every time) — Average Cost Method
  // cost is worked out fund by fund and person by person: one fund's sale must never use up another fund's units
  const mfGroups = Object.values(state.mutualFunds.reduce((g, t) => { const k = `${t.fundName || "Unknown"}|${t.owner || "Me"}`; (g[k] = g[k] || []).push(t); return g; }, {}));
  const mfInvested = mfGroups.reduce((total, txns) => total + calcMfCostBasis(txns).invested, 0);
  const mfCurrentCalc = (() => {
    const byFund = {};
    state.mutualFunds.forEach((t) => {
      const key = t.fundName || "Unknown";
      if (!byFund[key]) byFund[key] = { txns: [], latestNav: t.latestNav || t.nav || 0 };
      byFund[key].txns.push(t);
      if (t.latestNav) byFund[key].latestNav = toNumber(t.latestNav);
    });
    return Object.entries(byFund).reduce((total, [, f]) => {
      const netUnits = calcMfCostBasis(f.txns).netUnits;
      return total + netUnits * f.latestNav;
    }, 0);
  })();
  const mfCurrent = mfCurrentCalc;
  const stocksVal = calcStockTotalValue(state.stocks);
  const fdVal = sum(state.fd, "value");
  const epfVal = sum(state.epf, "value");
  const ppfVal = sum(state.ppf, "value");
  const bondsVal = sum(state.bonds, "value");
  const goldVal = sum(state.gold, "value");
  const silverVal = sum(state.silver, "value");
  const cryptoVal = sum(state.crypto, "value");
  const usStocksVal = calcUsStockTotalValueINR();
  const bankSavingVal = sum(state.banksaving, "value");
  const othersVal = sum(state.others, "value");
  const registeredAssets = sum(state.assets, "value");
  const allHoldingsTotal = mfCurrent + stocksVal + fdVal + epfVal + ppfVal + bondsVal + goldVal + silverVal + cryptoVal + usStocksVal + bankSavingVal + othersVal;
  const totalLiabilities = sum(state.liabilities, "value");

  // income totals
  const totalAllIncome = sum(state.income, "amount");
  const totalAllExpenses = sum(state.expenses, "amount");

  // helper for formatting owner splits
  function ownerSplit(arr, valKey) {
    const mine = sum(arr.filter((r) => (r.owner || r.paidBy || "Me") === "Me"), valKey);
    const hers = sum(arr.filter((r) => (r.owner || r.paidBy) === "Wife"), valKey);
    const both = sum(arr.filter((r) => (r.owner || r.paidBy) === "Both"), valKey);
    return { mine, hers, both };
  }

  // ─── GREET / HELLO ──────────────────────────────────────────────────────────
  if (/^(hi|hello|hey|howdy|sup|yo|namaste|hola)\b/.test(q)) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    return `${greeting}, Prafful! 👋 Ready to help.\n\n• Net worth: **${formatINR(metrics.netWorth)}**\n• This month income: **${formatINR(metrics.monthIncome)}** | expenses: **${formatINR(metrics.monthExpenses)}**\n• Pending tasks: **${pendingTasks.length}** | Active habits: **${state.habits.length}**\n• Career topics: **${state.studies.length}** tracked\n\nWhat do you want to know?`;
  }

  // ─── HOW MUCH / TOTAL / COUNT questions ─────────────────────────────────────
  // "how much in gold", "total gold", "how many mutual funds"
  if (/how (?:much|many)|total|count|kitna|kitne/.test(q)) {
    if (/mutual fund|mf\b|sip/.test(q)) {
      const fundCount = new Set(state.mutualFunds.map((f) => f.fundName)).size;
      const gain = mfCurrent - mfInvested;
      return `**Mutual Fund Data** 📈\n• Unique funds: **${fundCount}**\n• Total entries: **${state.mutualFunds.length}**\n• Invested: **${formatINR(mfInvested)}**\n• Current value: **${formatINR(mfCurrent)}**\n• Gain/Loss: **${formatINR(gain)}** (${mfInvested ? ((gain / mfInvested) * 100).toFixed(1) : 0}%)`;
    }
    if (/stock/.test(q) && !/us stock/.test(q)) return `**Indian Stocks**: **${formatINR(stocksVal)}** across **${state.stocks.length}** entries.`;
    if (/us stock|foreign/.test(q)) return `**US Stocks**: **${formatINR(usStocksVal)}** across **${state.usstocks.length}** entries.`;
    if (/\bfd\b|fixed deposit/.test(q)) return `**FD total**: **${formatINR(fdVal)}** across **${state.fd.length}** entries.`;
    if (/\bepf\b|provident fund/.test(q)) return `**EPF total**: **${formatINR(epfVal)}** across **${state.epf.length}** entries.`;
    if (/\bppf\b/.test(q)) return `**PPF total**: **${formatINR(ppfVal)}** across **${state.ppf.length}** entries.`;
    if (/gold/.test(q)) return `**Gold total**: **${formatINR(goldVal)}** across **${state.gold.length}** entries.`;
    if (/silver/.test(q)) return `**Silver total**: **${formatINR(silverVal)}** across **${state.silver.length}** entries.`;
    if (/crypto|bitcoin/.test(q)) return `**Crypto total**: **${formatINR(cryptoVal)}** across **${state.crypto.length}** entries.`;
    if (/bond/.test(q)) return `**Bonds total**: **${formatINR(bondsVal)}** across **${state.bonds.length}** entries.`;
    if (/bank/.test(q)) return `**Bank Savings total**: **${formatINR(bankSavingVal)}** across **${state.banksaving.length}** entries.`;
    if (/income|salary|earn/.test(q)) return `**Total income entries**: **${state.income.length}** totalling **${formatINR(totalAllIncome)}** (all time). This month: **${formatINR(metrics.monthIncome)}**.`;
    if (/expense|spend|kharcha/.test(q)) return `**Total expense entries**: **${state.expenses.length}** totalling **${formatINR(totalAllExpenses)}** (all time). This month: **${formatINR(metrics.monthExpenses)}**.`;
    if (/goal/.test(q)) return `**Goals**: **${state.goals.length}** tracked. ${liveGoals().filter((g) => toNumber(g.saved) >= toNumber(g.target) && toNumber(g.target) > 0).length} completed.`;
    if (/task|todo/.test(q)) return `**Tasks**: **${state.tasks.length}** total. **${pendingTasks.length}** pending, **${doneTasks.length}** done.`;
    if (/habit/.test(q)) return `**Habits**: **${state.habits.length}** tracked. Best streak: **${[...state.habits].sort((a, b) => (b.streak || 0) - (a.streak || 0))[0]?.name || "none"}**.`;
    if (/stud|topic|career|roadmap/.test(q)) return `**Career/Study topics**: **${state.studies.length}** total. DevOps: **${myStudies.length}**, ETL: **${wifeStudies.length}**.`;
    if (/workout|exercise/.test(q)) return `**Workouts**: **${state.workouts.length}** logged.`;
    if (/asset/.test(q)) return `**Registered assets**: **${formatINR(registeredAssets)}** across **${state.assets.length}** entries.\n**Investment holdings**: **${formatINR(allHoldingsTotal)}**.`;
    if (/liabilit|loan|debt/.test(q)) return `**Liabilities**: **${formatINR(totalLiabilities)}** across **${state.liabilities.length}** entries.`;
    if (/net worth|networth/.test(q)) return `**Net worth**: **${formatINR(metrics.netWorth)}** (investments ${formatINR(metrics.assets)} − liabilities ${formatINR(totalLiabilities)}).\n_Only investment holdings counted — salary not included._`;
    if (/invest|portfolio/.test(q)) return `**Total investment holdings**: **${formatINR(allHoldingsTotal)}** across MF, stocks, FD, EPF, PPF, bonds, gold, silver, crypto, US stocks, bank savings, and others.`;
  }

  // ─── FINANCE SUMMARY / SAVINGS ──────────────────────────────────────────────
  if (/saving|surplus|finance summ|month.* summary|this month|kitna bacha/.test(q) && !/bank|savings?\s*account/.test(q)) {
    const surplus = metrics.monthIncome - metrics.monthExpenses;
    const topCat = topMonthExpenses[0];
    let fallbackNote = "";
    if (metrics.isFallbackIncome) {
      fallbackNote = `\n⚠️ No income found for current month — using the latest salary (${metrics.fallbackMonthLabel}) against this month's spending.`;
    }
    return `**Monthly Finance Summary** 📊\n• Income: **${formatINR(metrics.monthIncome)}**\n• Expenses: **${formatINR(metrics.monthExpenses)}**\n• Surplus: **${formatINR(surplus)}**\n• Savings rate: **${metrics.savingsRate}%**${topCat ? `\n• Top expense: **${topCat[0]}** — ${formatINR(topCat[1])}` : ""}${fallbackNote}\n\n${surplus > 0 ? "👍 Great job saving this month!" : "⚠️ Spending exceeds income. Check your top categories."}`;
  }

  // ─── EXPENSES ───────────────────────────────────────────────────────────────
  if (/expense|spend|kharcha|kharche|where.*money|cost|bill|budget/.test(q)) {
    if (!topMonthExpenses.length && !allExpenseCategories.length) return "No expenses recorded yet. Add entries via the Expenses tab or import your sheet.";
    const isAllTime = /all time|overall|total|all expense|ever/.test(q);
    const data = isAllTime ? allExpenseCategories : topMonthExpenses;
    const label = isAllTime ? "All-Time" : "This Month";
    if (!data.length) return `No expenses found for ${label.toLowerCase()}. Try asking "all time expenses" or add this month's data.`;
    const total = data.reduce((s, [, v]) => s + v, 0);
    const lines = data.slice(0, 6).map(([name, val], i) => `${i + 1}. **${name}**: ${formatINR(val)} (${total ? Math.round((val / total) * 100) : 0}%)`).join("\n");
    return `**${label} Expense Breakdown** 💸\n${lines}\n\n• Total: **${formatINR(total)}**\n• Categories tracked: **${data.length}**`;
  }

  // ─── NET WORTH ───────────────────────────────────────────────────────────────
  if (/net\s*worth|networth|wealth|total\s*asset/.test(q)) {
    return `**Net Worth** 💼\n_Formula: Investment Holdings (current value) − Liabilities_\n\n**Investments (current value only)**\n• Mutual Funds (current): ${formatINR(mfCurrent)}\n• Stocks: ${formatINR(stocksVal)}\n• FD: ${formatINR(fdVal)}\n• EPF: ${formatINR(epfVal)}\n• PPF: ${formatINR(ppfVal)}\n• Gold: ${formatINR(goldVal)}\n• Silver: ${formatINR(silverVal)}\n• Crypto: ${formatINR(cryptoVal)}\n• US Stocks: ${formatINR(usStocksVal)}\n• Bonds: ${formatINR(bondsVal)}\n• Bank Savings: ${formatINR(bankSavingVal)}\n• Others: ${formatINR(othersVal)}\n• **Total investments: ${formatINR(metrics.assets)}**\n\n**Liabilities (what you owe)**\n${state.liabilities.length ? state.liabilities.slice(0, 5).map((l) => `• ${l.name || l.category}: ${formatINR(l.value)}`).join("\n") : "• No liabilities"}\n• **Total liabilities: ${formatINR(totalLiabilities)}**\n\n**Net Worth: ${formatINR(metrics.netWorth)}**\n_MF invested amount (${formatINR(mfInvested)}) is NOT counted — only current value._`;
  }

  // ─── SALARY / INCOME ────────────────────────────────────────────────────────
  if (/salary|income|earn|in.hand|payslip|ctc|pay\b|wage|kamai/.test(q)) {
    if (!state.income.length) return "No income data found. Import salary sheets or add entries via the Income tab.";
    const byPerson = groupBy(state.income, (i) => i.person || "Me");
    const lines = Object.entries(byPerson).map(([person, rows]) => {
      const sorted = rows.sort((a, b) => new Date(a.date) - new Date(b.date));
      const latest = sorted.at(-1);
      const latestVal = latest?.netSalary || latest?.amount || 0;
      const first = sorted[0]?.netSalary || sorted[0]?.amount || 0;
      const growth = first && first !== latestVal ? (((latestVal - first) / first) * 100).toFixed(1) : "0";
      return `• **${person}**: ${formatINR(latestVal)} latest (${latest?.source || "—"}, ${formatDate(latest?.date)}) — ${growth}% growth tracked over ${sorted.length} entries`;
    });
    return `**Income / Salary** 💰\n${lines.join("\n")}\n\n• Total income entries: **${state.income.length}**\n• All-time total: **${formatINR(totalAllIncome)}**\n• This month: **${formatINR(metrics.monthIncome)}**`;
  }

  // ─── MUTUAL FUNDS ──────────────────────────────────────────────────────────
  if (/mutual fund|mf portfolio|sip|kuvera|groww|nav\b/.test(q)) {
    if (!state.mutualFunds.length) return "No mutual fund data. Import your MF statement or add entries manually.";
    const gain = mfCurrent - mfInvested;
    const fundNames = [...new Set(state.mutualFunds.map((f) => f.fundName))];
    // a sale is stored with a positive value, so the stored values are never just added up: units held x latest price, as net worth does it
    const mine = calcMfTotalValue(state.mutualFunds.filter((f) => (f.owner || "Me") === "Me"));
    const hers = calcMfTotalValue(state.mutualFunds.filter((f) => f.owner === "Wife"));
    const topFunds = fundNames.map((name) => [name, calcMfTotalValue(state.mutualFunds.filter((f) => (f.fundName || "Unknown") === (name || "Unknown")))])
      .filter(([, val]) => val > 0).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([name, val]) => `  • ${name}: ${formatINR(val)}`).join("\n");
    return `**Mutual Fund Portfolio** 📈\n• Funds held: **${fundNames.filter((name) => calcMfTotalValue(state.mutualFunds.filter((f) => (f.fundName || "Unknown") === (name || "Unknown"))) > 0).length}** | Transactions: **${state.mutualFunds.length}**\n• Invested: **${formatINR(mfInvested)}**\n• Current: **${formatINR(mfCurrent)}**\n• Gain/Loss: **${formatINR(gain)}** (${mfInvested ? ((gain / mfInvested) * 100).toFixed(1) : 0}%)\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}\n\n**Top funds:**\n${topFunds}`;
  }

  // ─── INDIVIDUAL INVESTMENT TYPES ────────────────────────────────────────────
  // share rows carry no "value" of their own: held quantity x price, the same way net worth counts them
  const sharesOf = (list, who) => calcStockTotalValue(list.filter((s) => (s.owner || "Me") === who));

  if (/\bstocks?\b|equity|shares?\b|nse|bse/.test(q) && !/us stock|foreign/.test(q)) {
    const names = [...new Set(state.stocks.map((s) => s.symbol || s.company).filter(Boolean))];
    const top = names.map((n) => [n, calcStockTotalValue(state.stocks.filter((s) => (s.symbol || s.company) === n))])
      .filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const lines = top.slice(0, 3).map(([n, v]) => `  • ${n}: ${formatINR(v)}`).join("\n");
    return `**Indian Stocks** 📊\n• Total: **${formatINR(stocksVal)}** across **${top.length}** shares held\n• Prafful: ${formatINR(sharesOf(state.stocks, "Me"))} | Wife: ${formatINR(sharesOf(state.stocks, "Wife"))}\n\n${lines ? "**Largest:**\n" + lines : ""}`;
  }

  if (/us stock|usstocks|foreign|s&p|nasdaq|dollar invest/.test(q)) {
    const fx = getUsdInrRate();
    return `**US Stocks / Foreign** 🌐\n• Total: **${formatINR(usStocksVal)}**\n• Prafful: ${formatINR(sharesOf(state.usstocks, "Me") * fx)} | Wife: ${formatINR(sharesOf(state.usstocks, "Wife") * fx)}`;
  }

  if (/gold|silver|precious|sona|chandi/.test(q)) {
    const gSplit = ownerSplit(state.gold, "value");
    const sSplit = ownerSplit(state.silver, "value");
    return `**Precious Metals** 🥇\n• Gold: **${formatINR(goldVal)}** (${state.gold.length} entries) — Prafful: ${formatINR(gSplit.mine)}, Wife: ${formatINR(gSplit.hers)}\n• Silver: **${formatINR(silverVal)}** (${state.silver.length} entries) — Prafful: ${formatINR(sSplit.mine)}, Wife: ${formatINR(sSplit.hers)}\n• Combined: **${formatINR(goldVal + silverVal)}**`;
  }

  if (/crypto|bitcoin|btc|eth\b|ethereum|web3|coin/.test(q)) {
    const { mine, hers } = ownerSplit(state.crypto, "value");
    return `**Crypto** 🔐\n• Total: **${formatINR(cryptoVal)}** across **${state.crypto.length}** entries\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}`;
  }

  if (/\bfd\b|fixed deposit/.test(q)) {
    const { mine, hers } = ownerSplit(state.fd, "value");
    return `**Fixed Deposits** 🏛️\n• Total: **${formatINR(fdVal)}** across **${state.fd.length}** entries\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}`;
  }

  if (/\bepf\b|employee provident|pf balance/.test(q)) {
    const { mine, hers } = ownerSplit(state.epf, "value");
    return `**EPF / Provident Fund** 🏢\n• Total: **${formatINR(epfVal)}** across **${state.epf.length}** entries\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}`;
  }

  if (/\bppf\b|public provident/.test(q)) {
    const { mine, hers } = ownerSplit(state.ppf, "value");
    return `**PPF** 🏦\n• Total: **${formatINR(ppfVal)}** across **${state.ppf.length}** entries\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}`;
  }

  if (/\bbond|debenture|sgb|sovereign/.test(q)) {
    const { mine, hers } = ownerSplit(state.bonds, "value");
    return `**Bonds** 📜\n• Total: **${formatINR(bondsVal)}** across **${state.bonds.length}** entries\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}`;
  }

  if (/bank\s*saving|savings?\s*account|current\s*account/.test(q)) {
    const { mine, hers } = ownerSplit(state.banksaving, "value");
    return `**Bank Savings** 🏦\n• Total: **${formatINR(bankSavingVal)}** across **${state.banksaving.length}** entries\n• Prafful: ${formatINR(mine)} | Wife: ${formatINR(hers)}`;
  }

  // ─── FULL PORTFOLIO ─────────────────────────────────────────────────────────
  if (/portfolio|all invest|breakdown|where.*invest|invest/.test(q)) {
    const items = [
      ["Mutual Funds (current)", mfCurrent], ["Stocks", stocksVal], ["FD", fdVal], ["EPF", epfVal],
      ["PPF", ppfVal], ["Gold", goldVal], ["Silver", silverVal], ["Crypto", cryptoVal],
      ["US Stocks", usStocksVal], ["Bank Savings", bankSavingVal], ["Bonds", bondsVal], ["Others", othersVal],
    ].filter(([, v]) => v > 0);
    const total = items.reduce((s, [, v]) => s + v, 0);
    const lines = items.map(([name, val]) => `• ${name}: **${formatINR(val)}** (${total ? Math.round((val / total) * 100) : 0}%)`).join("\n");
    return `**Investment Portfolio Breakdown** 💹\n${lines}\n\n• **Total investments: ${formatINR(total)}**\n• **Net worth: ${formatINR(metrics.netWorth)}**\n_MF shows current value only, not invested amount._`;
  }

  // ─── LIABILITIES ────────────────────────────────────────────────────────────
  if (/liabilit|loan|debt|emi\b|borrow|owe|outstanding/.test(q)) {
    if (!state.liabilities.length) return "No liabilities tracked. Add loans, credit cards, or EMIs via the Liabilities tab.";
    const sorted = [...state.liabilities].sort((a, b) => toNumber(b.value) - toNumber(a.value));
    const lines = sorted.map((l) => `• **${l.name || l.category || "—"}** (${l.owner || "Both"}): ${formatINR(l.value)}`).join("\n");
    return `**Liabilities / Loans** ⚠️\n${lines}\n\n• **Total outstanding: ${formatINR(totalLiabilities)}**\n• Entries: **${state.liabilities.length}**`;
  }

  // ─── GOALS ──────────────────────────────────────────────────────────────────
  if (/goal|target|dream|ambition|lakshya/.test(q)) {
    if (!state.goals.length) return "No goals tracked yet. Add goals like house, vacation, emergency fund with a target and due date.";
    const completed = liveGoals().filter((g) => toNumber(g.saved) >= toNumber(g.target) && toNumber(g.target) > 0);
    const lines = sortedGoals.map((g) => {
      const pct = toNumber(g.target) > 0 ? Math.round((toNumber(g.saved) / toNumber(g.target)) * 100) : 0;
      return `• **${g.name}** (${g.owner || "Me"}): ${formatINR(toNumber(g.saved))} / ${formatINR(toNumber(g.target))} — **${pct}%** done, due ${formatDate(g.dueDate)}`;
    }).join("\n");
    return `**Goals Tracker** 🎯\n${lines}\n\n• Total: **${state.goals.length}** (${completed.length} completed)`;
  }

  // ─── TASKS / TO-DO ──────────────────────────────────────────────────────────
  if (/task|todo|to.do|pending|checklist|kaam/.test(q)) {
    if (!state.tasks.length) return "No tasks tracked. Add to-do items via the Tasks tab.";
    const pendingLines = pendingTasks.slice(0, 8).map((t) => `• ${t.done ? "✅" : "⬜"} ${t.text}${t.area ? " [" + t.area + "]" : ""}`).join("\n");
    return `**To-Do List** ✅\n• Pending: **${pendingTasks.length}** | Done: **${doneTasks.length}** | Total: **${state.tasks.length}**\n\n${pendingLines || "All tasks completed! 🎉"}`;
  }

  // ─── HABITS ─────────────────────────────────────────────────────────────────
  if (/habit|streak|routine|discipline/.test(q)) {
    if (!state.habits.length) return "No habits tracked yet. Add daily habits like reading, exercise, or learning to track streaks.";
    const sorted = [...state.habits].sort((a, b) => (b.streak || 0) - (a.streak || 0));
    const myLines = sorted.filter((h) => (h.owner || "Me") === "Me" || h.owner === "Both")
      .map((h) => `• ${h.name} — 🔥 **${h.streak || 0}** day streak (${h.frequency || "Daily"})`).join("\n");
    const wifeLines = sorted.filter((h) => h.owner === "Wife")
      .map((h) => `• ${h.name} — 🔥 **${h.streak || 0}** day streak (${h.frequency || "Daily"})`).join("\n");
    return `**Habit Tracker** 🔥\n\n**Prafful's habits:**\n${myLines || "• None yet"}\n\n**Wife's habits:**\n${wifeLines || "• None yet"}\n\nTotal: **${state.habits.length}** habits tracked`;
  }

  // ─── EXERCISE / WORKOUTS / CYCLING / STEPS ────────────────────────────────
  if (/exercise|workout|gym|walk\b|step|cycl|bike|ride|run\b|jog|calorie|fitness|active|health/.test(q)) {
    const allActs = typeof getAllUnifiedActivities === "function" ? getAllUnifiedActivities() : (state.workouts || []);
    if (!allActs.length) return "No exercise or activities logged yet. Tap + Log Activity in the Exercise tab.";
    const recent = allActs.slice(0, 7);
    const todayMetrics = typeof getTodayFitnessMetrics === "function" ? getTodayFitnessMetrics() : { todaySteps: 0, todayCalories: 0, todayMinutes: 0 };
    const totalMin = recent.reduce((s, w) => s + (toNumber(w.durationMin || w.minutes) || 0), 0);
    const totalCal = recent.reduce((s, w) => s + (toNumber(w.caloriesBurned) || 0), 0);
    const streakDays = typeof calculateStreak === "function" ? calculateStreak() : 0;
    const lines = recent.map((w) => {
      let extra = [];
      if (w.steps) extra.push(`${w.steps.toLocaleString()} steps`);
      if (w.distanceKm) extra.push(`${w.distanceKm} km`);
      if (w.durationMin || w.minutes) extra.push(`${w.durationMin || w.minutes}m`);
      if (w.caloriesBurned) extra.push(`🔥 ${w.caloriesBurned} kcal`);
      return `• ${formatDate(w.date)}: **${w.title || w.type}** (${extra.join(" • ") || w.intensity || "—"})`;
    }).join("\n");
    return `**Exercise & Activity Log** 🏃🚴\n${lines}\n\n• Today: **${todayMetrics.todaySteps.toLocaleString()} steps** • **${todayMetrics.todayCalories} kcal** • **${todayMetrics.todayMinutes} mins** (Streak: 🔥 **${streakDays} days**)\n• Last 7 activities: **${totalMin} min** • **🔥 ${totalCal.toLocaleString()} kcal** burned\n• Total activities logged: **${allActs.length}**`;
  }

  // ─── DEVOPS / SRE ───────────────────────────────────────────────────────────
  if (/devops|sre|site reliab|kubernetes|k8s|cloud|aws|gcp|azure|terraform|jenkins|ci.cd|docker|monitoring|infra|mlops/.test(q)) {
    if (!myStudies.length) return "No DevOps/SRE roadmap topics added. Go to Career → DevOps/SRE tab to start.";
    const avgConf = Math.round(myStudies.reduce((s, t) => s + (t.confidence || 0), 0) / myStudies.length);
    const completed = myStudies.filter((t) => t.status === "Completed");
    const inProg = myStudies.filter((t) => t.status === "In progress");
    const planned = myStudies.filter((t) => t.status === "Planned");
    const lines = myStudies.sort((a, b) => (a.confidence || 0) - (b.confidence || 0))
      .map((t) => `• **${t.topic}**: ${t.confidence || 0}% confidence, ${t.hours || 0}/${t.targetHours || 20}h (${t.status || "Planned"})`).join("\n");
    return `**DevOps/SRE Roadmap (Prafful)** 🚀\n${lines}\n\n• Topics: **${myStudies.length}** (${completed.length} ✅, ${inProg.length} 🔄, ${planned.length} 📋)\n• Avg confidence: **${avgConf}%**\n• Focus on: **${weakestMyTopic?.topic || "—"}** (${weakestMyTopic?.confidence || 0}%)`;
  }

  // ─── ETL / DATA ENGINEER ────────────────────────────────────────────────────
  if (/etl|data engineer|airflow|spark|pipeline|dbt|warehouse|wife.*career|wife.*study|wife.*roadmap/.test(q)) {
    if (!wifeStudies.length) return "No ETL/Data Engineering topics added for wife. Go to Career → ETL/Data tab to start.";
    const avgConf = Math.round(wifeStudies.reduce((s, t) => s + (t.confidence || 0), 0) / wifeStudies.length);
    const completed = wifeStudies.filter((t) => t.status === "Completed");
    const inProg = wifeStudies.filter((t) => t.status === "In progress");
    const planned = wifeStudies.filter((t) => t.status === "Planned");
    const lines = wifeStudies.sort((a, b) => (a.confidence || 0) - (b.confidence || 0))
      .map((t) => `• **${t.topic}**: ${t.confidence || 0}% confidence, ${t.hours || 0}/${t.targetHours || 20}h (${t.status || "Planned"})`).join("\n");
    return `**ETL/Data Engineering Roadmap (Wife)** 📊\n${lines}\n\n• Topics: **${wifeStudies.length}** (${completed.length} ✅, ${inProg.length} 🔄, ${planned.length} 📋)\n• Avg confidence: **${avgConf}%**\n• Focus on: **${weakestWifeTopic?.topic || "—"}** (${weakestWifeTopic?.confidence || 0}%)`;
  }

  // ─── CAREER SUMMARY ─────────────────────────────────────────────────────────
  if (/career|study|roadmap|learn|skill|progress|interview|switch|prep/.test(q)) {
    const myAvg = myStudies.length ? Math.round(myStudies.reduce((s, t) => s + (t.confidence || 0), 0) / myStudies.length) : 0;
    const wifeAvg = wifeStudies.length ? Math.round(wifeStudies.reduce((s, t) => s + (t.confidence || 0), 0) / wifeStudies.length) : 0;
    return `**Career Roadmap** 🎓\n\n**Prafful (SRE/DevOps)**: ${myStudies.length} topics, ${myAvg}% avg\n• Focus: ${weakestMyTopic?.topic || "add topics"}\n\n**Wife (ETL/Data Eng)**: ${wifeStudies.length} topics, ${wifeAvg}% avg\n• Focus: ${weakestWifeTopic?.topic || "add topics"}\n\nTotal study hours: **${state.studies.reduce((s, t) => s + (t.hours || 0), 0)}h** logged`;
  }

  // ─── TODAY ──────────────────────────────────────────────────────────────────
  if (/today|daily plan|what.*do\b|morning|tonight|focus|aaj/.test(q)) {
    const TD = window.LifeLedgerTaskDue;
    const due = TD ? TD.focusTasks(state.tasks, todayISO(), 5) : [];
    const todayTasks = [...due.map((d) => d.task), ...pendingTasks.filter((t) => !due.some((d) => d.task === t))].slice(0, 5);
    const late = new Map(due.filter((d) => d.state === "overdue").map((d) => [d.task, -d.days]));
    const worked = state.workouts.some((w) => sameDay(w.date, todayISO()));
    const topHabit = [...myHabits].sort((a, b) => (b.streak || 0) - (a.streak || 0))[0];
    return `**Today's Plan** 📅\n\n**Tasks:**\n${todayTasks.length ? todayTasks.map((t) => `• ⬜ ${t.text}${late.has(t) ? ` (overdue ${late.get(t)} days)` : ""}`).join("\n") : "• All clear! ✨"}\n\n**Exercise:** ${worked ? "✅ Done today" : "⚠️ Not yet"}\n**Habit streak to protect:** ${topHabit ? `${topHabit.name} (🔥 ${topHabit.streak || 0} days)` : "Add habits"}\n**Study focus:** ${weakestMyTopic?.topic || "Add career topics"}`;
  }

  // ─── COMPARE ME VS WIFE ─────────────────────────────────────────────────────
  if (/compare|vs\b|versus|couple|family|husband|wife/.test(q)) {
    const myIncome = sum(state.income.filter((i) => (i.person || "Me") === "Me"), "amount");
    const wifeIncome = sum(state.income.filter((i) => i.person === "Wife"), "amount");
    const myMf = calcMfTotalValue(state.mutualFunds.filter((f) => (f.owner || "Me") === "Me"));
    const wifeMf = calcMfTotalValue(state.mutualFunds.filter((f) => f.owner === "Wife"));
    const myStocks = calcStockTotalValue(state.stocks.filter((s) => (s.owner || "Me") === "Me"));
    const wifeStocks = calcStockTotalValue(state.stocks.filter((s) => s.owner === "Wife"));
    return `**Prafful vs Wife** 👫\n\n| | Prafful | Wife |\n|---|---|---|\n| Total income | ${formatINR(myIncome)} | ${formatINR(wifeIncome)} |\n| Mutual funds | ${formatINR(myMf)} | ${formatINR(wifeMf)} |\n| Stocks | ${formatINR(myStocks)} | ${formatINR(wifeStocks)} |\n| Career topics | ${myStudies.length} | ${wifeStudies.length} |\n| Goals | ${myGoals.length} | ${wifeGoals.length} |\n| Habits | ${myHabits.length} | ${wifeHabits.filter((h) => h.owner === "Wife").length} |`;
  }

  // ─── OVERVIEW / HOW AM I DOING ──────────────────────────────────────────────
  if (/how.*doing|overview|status|snapshot|quick|all\b|everything|sab kuch/.test(q)) {
    return `**Life Ledger Overview** 🌟\n\n💰 **Net worth: ${formatINR(metrics.netWorth)}**\n• Investments: ${formatINR(metrics.assets)} | Liabilities: ${formatINR(totalLiabilities)}\n• Month income: ${formatINR(metrics.monthIncome)} | Expenses: ${formatINR(metrics.monthExpenses)} | Savings: ${metrics.savingsRate}%\n\n📈 **Investments: ${formatINR(allHoldingsTotal)}**\n• MF: ${formatINR(mfCurrent)} | Stocks: ${formatINR(stocksVal)} | Gold: ${formatINR(goldVal)} | Crypto: ${formatINR(cryptoVal)}\n\n🎯 **Life**: ${pendingTasks.length} tasks pending | ${state.habits.length} habits | ${state.goals.length} goals | ${state.studies.length} career topics\n\n🏃 Workouts: ${state.workouts.length} logged${state.workouts.some((w) => sameDay(w.date, todayISO())) ? " (✅ today)" : ""}`;
  }

  // ─── HELP / FALLBACK ────────────────────────────────────────────────────────
  return `I can answer questions about all your Life Ledger data 😊\n\nTry asking:\n• "How much in gold?" or "total mutual funds"\n• "This month saving"\n• "Net worth"\n• "Show expenses" or "all time expenses"\n• "Salary income"\n• "My DevOps roadmap" or "wife ETL progress"\n• "Habits and streaks"\n• "Pending tasks"\n• "Goals"\n• "Compare me and wife"\n• "Today's plan"\n• "Full portfolio breakdown"\n• "How am I doing?"`;
}

// Expense category spelling variants are merged when reading (see spending-core.js), so totals and charts never
// split one category in two. Stored data is left exactly as entered.
let categoryCanonCache = { list: null, size: -1, map: {} };
function catOf(e) {
  const raw = String((e && e.category) || "").replace(/\s+/g, " ").trim();
  if (!raw) return "General";
  const C = window.LifeLedgerSpendingCore;
  if (!C) return raw;
  const list = state.expenses || [];
  if (categoryCanonCache.list !== list || categoryCanonCache.size !== list.length) {
    categoryCanonCache = { list, size: list.length, map: C.categoryCanon(list) };
  }
  return categoryCanonCache.map[C.categoryKey(raw)] || raw;
}

function calculateMetrics() {
  let monthIncomeRows = state.income.filter((income) => isTargetDashboardMonth(income.date));
  let isFallbackIncome = false;
  let fallbackMonthLabel = "";

  if (monthIncomeRows.length === 0 && state.income.length > 0) {
    const incomesByMonth = {};
    state.income.forEach((inc) => {
      const key = toMonthKey(inc.date);
      if (!key) return;
      if (!incomesByMonth[key]) incomesByMonth[key] = [];
      incomesByMonth[key].push(inc);
    });

    const sortedMonthKeys = Object.keys(incomesByMonth).sort().reverse();
    if (sortedMonthKeys.length > 0) {
      const latestMonthKey = sortedMonthKeys[0];
      monthIncomeRows = incomesByMonth[latestMonthKey];
      isFallbackIncome = true;

      const [year, month] = latestMonthKey.split("-").map(Number);
      const tempDate = new Date(year, month - 1, 1);
      fallbackMonthLabel = tempDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    }
  }

  // Salary is credited on the last day of a month and pays for the NEXT month's spending (rent etc.), so when the
  // current month has no income yet, the latest salary is compared with the current month's spending.
  const monthExpenseRows = state.expenses.filter((expense) => isTargetDashboardMonth(expense.date));
  const monthIncome = sum(monthIncomeRows, "amount");
  const monthExpenses = sum(monthExpenseRows, "amount");
  const holdings = investmentHoldingsTotal();
  const liabilities = sum(state.liabilities, "value");
  const topExpenseCategory =
    Object.entries(groupSum(monthExpenseRows, (expense) => catOf(expense), "amount")).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  return {
    monthIncome,
    monthExpenses,
    assets: holdings,
    liabilities,
    netWorth: holdings - liabilities,
    incomePeople: new Set(monthIncomeRows.map((income) => income.person || "Me")).size,
    incomeRows: monthIncomeRows,
    expenseCount: monthExpenseRows.length,
    savingsRate: monthIncome ? Math.round(((monthIncome - monthExpenses) / monthIncome) * 100) : 0,
    topExpenseCategory,
    isFallbackIncome,
    fallbackMonthLabel,
  };
}

function monthlyCashflow() {
  const now = new Date();
  const incomeByMonth = new Map();
  const expenseByMonth = new Map();
  state.income.forEach((item) => {
    const key = toMonthKey(item.date);
    if (!key) return;
    incomeByMonth.set(key, (incomeByMonth.get(key) || 0) + toNumber(item.amount));
  });
  state.expenses.forEach((item) => {
    const key = toMonthKey(item.date);
    if (!key) return;
    expenseByMonth.set(key, (expenseByMonth.get(key) || 0) + toNumber(item.amount));
  });

  const months = [];
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = monthKey(date);
    months.push({
      key,
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      income: incomeByMonth.get(key) || 0,
      expenses: expenseByMonth.get(key) || 0,
    });
  }
  return months;
}

function calculateReadiness(owner = "Me") {
  const list = state.studies.filter(topic => (topic.owner || "Me") === owner);
  const studyAverage = list.length
    ? Math.round(list.reduce((total, topic) => total + (topic.confidence || 0), 0) / list.length)
    : 0;
  const projectTopic = list.find((topic) => /resume|project|etl|ware/i.test(topic.topic || ""));
  const dsaTopic = list.find((topic) => /dsa|data|algo|spark|python/i.test(topic.topic || ""));
  const systemTopic = list.find((topic) => /system|design|airflow|pipeline/i.test(topic.topic || ""));
  return [
    { title: "Overall readiness", meta: "Average confidence across topics", value: `${studyAverage}%` },
    {
      title: owner === "Me" ? "DSA & Cloud signal" : "Spark & Python signal",
      meta: dsaTopic ? `${dsaTopic.hours || 0}/${dsaTopic.targetHours || 20}h completed` : "Add core programming topic",
      value: `${dsaTopic?.confidence || 0}%`,
    },
    {
      title: owner === "Me" ? "System Design signal" : "ETL & Airflow signal",
      meta: systemTopic ? `${systemTopic.hours || 0}/${systemTopic.targetHours || 20}h completed` : "Add system/workflow topic",
      value: `${systemTopic?.confidence || 0}%`,
    },
    {
      title: "Projects/Architecture",
      meta: projectTopic ? projectTopic.status || "In progress" : "Add project topic",
      value: `${projectTopic?.confidence || 0}%`,
    },
  ];
}

// ═══════════════════════════════════════════════════════════════
//  SORTABLE HOLDINGS TABLE UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Sort an array of holding objects by a given column key.
 * Handles strings (localeCompare) and numbers.
 */
function sortHoldings(data, col, dir) {
  return [...data].sort((a, b) => {
    let va = a[col], vb = b[col];
    // Null-safe: push nulls to the end
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === 'string' && typeof vb === 'string') {
      return dir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    }
    va = Number(va) || 0;
    vb = Number(vb) || 0;
    return dir === 'asc' ? va - vb : vb - va;
  });
}

/**
 * Build a sortable <thead> row with clickable headers.
 * @param {Array} columns - Array of [dataKey, displayLabel] pairs
 * @param {string} currentSort - Currently active sort column key
 * @param {string} currentDir - 'asc' or 'desc'
 * @param {Function} onSort - Callback(columnKey) when header is clicked
 * @returns {string} HTML for <tr> inside <thead>
 */
function buildSortableThead(columns, currentSort, currentDir, onSort) {
  const ths = columns.map(([key, label]) => {
    if (!key) {
      // Non-sortable column (e.g. "Action", "Invest Signal")
      return `<th>${label}</th>`;
    }
    const isActive = currentSort === key;
    const arrow = isActive ? (currentDir === 'asc' ? '▲' : '▼') : '⇅';
    const cls = isActive ? 'sortable-th sort-active' : 'sortable-th';
    return `<th class="${cls}" data-sort-key="${key}">${label} <span class="sort-arrow">${arrow}</span></th>`;
  }).join('');
  return `<tr>${ths}</tr>`;
}

/**
 * Attach click listeners to sortable <th> elements inside a thead.
 * @param {HTMLElement} thead - The <thead> element
 * @param {Function} onSort - Callback(columnKey) when a header is clicked
 */
function bindSortableHeaders(thead, onSort) {
  if (!thead) return;
  thead.querySelectorAll('.sortable-th').forEach(th => {
    th.addEventListener('click', () => {
      const key = th.getAttribute('data-sort-key');
      if (key) onSort(key);
    });
  });
}

function renderRows(table, rows, mapper, emptyText = "No data yet. Upload a sheet or add an entry.", colSpan = 5) {
  table.innerHTML = "";
  if (rows.length === 0) {
    table.innerHTML = `<tr><td colspan="${colSpan}">${escapeHTML(emptyText)}</td></tr>`;
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    mapper(row).forEach((cell) => {
      const td = document.createElement("td");
      if (cell instanceof HTMLElement) {
        td.appendChild(cell);
      } else if (typeof cell === "string" && cell.trim().startsWith("<") && cell.trim().endsWith(">")) {
        td.innerHTML = cell;
      } else {
        td.textContent = cell || "-";
      }
      tr.append(td);
    });
    table.append(tr);
  });
}

function renderStackList(container, rows, mapper) {
  container.innerHTML = "";
  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">No data yet.</div>`;
    return;
  }

  rows.forEach((row) => {
    const item = mapper(row);
    const element = document.createElement("div");
    element.className = "stack-row";
    element.innerHTML = `
      <div>
        <div class="stack-title">${escapeHTML(item.title || "")}</div>
        <div class="stack-meta">${escapeHTML(item.meta || "")}</div>
        ${
          item.progress !== undefined
            ? `<div class="bar-track" style="margin-top:8px"><div class="bar-fill" style="width:${item.progress}%"></div></div>`
            : ""
        }
      </div>
      <div class="stack-value">${escapeHTML(item.value || "")}</div>
    `;
    container.append(element);
  });
}

function hasCSVHeader(firstRow) {
  if (!firstRow || firstRow.length === 0) return false;
  const headerWords = /date|amount|category|description|note|expense|spend|cost|debit|type|payer|paid/i;
  const hasWord = firstRow.some(cell => headerWords.test(String(cell).trim()));
  if (hasWord) return true;

  const hasDate = firstRow.some(cell => /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$/.test(String(cell).trim()) || /^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/.test(String(cell).trim()));
  const hasNumber = firstRow.some(cell => /^\-?\d+(\.\d+)?$/.test(String(cell).trim()));

  if (hasDate || hasNumber) {
    return false;
  }
  return true;
}

function parseCSV(text) {
  // Auto-detect delimiter: check first line for tabs vs commas
  const firstLine = text.split(/\r?\n/)[0] || "";
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = tabCount > commaCount ? "\t" : ",";

  const rows = [];
  let current = "";
  let row = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"' && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      row.push(current);
      current = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(current);
      rows.push(row);
      row = [];
      current = "";
    } else {
      current += char;
    }
  }
  if (current || row.length) {
    row.push(current);
    rows.push(row);
  }

  const cleanRows = rows.filter(r => r.some(cell => String(cell).trim() !== ""));
  if (cleanRows.length === 0) return [];

  const firstRow = cleanRows[0];
  let headers = [];
  let hasHeader = hasCSVHeader(firstRow);

  if (hasHeader) {
    headers = cleanRows.shift().map(h => h.trim());
  } else {
    headers = firstRow.map((_, i) => `col${i}`);
  }

  console.log(`[parseCSV] Detected delimiter: ${delimiter === "\t" ? "TAB" : "COMMA"}, HasHeader: ${hasHeader}, Headers: [${headers.join(", ")}], Data rows: ${cleanRows.length}`);
  return cleanRows.map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] || ""])));
}

function groupSum(rows, keyFn, valueKey) {
  return rows.reduce((result, row) => {
    const key = keyFn(row);
    result[key] = (result[key] || 0) + toNumber(row[valueKey]);
    return result;
  }, {});
}

function groupBy(rows, keyFn) {
  return rows.reduce((result, row) => {
    const key = keyFn(row);
    result[key] ||= [];
    result[key].push(row);
    return result;
  }, {});
}

function sum(rows, key) {
  return rows.reduce((total, row) => total + toNumber(row[key]), 0);
}

function pick(row, keys) {
  return keys.map((key) => row[key]).find((value) => value !== undefined && value !== null && String(value).trim() !== "");
}

function pickNumber(row, keys) {
  return toNumber(pick(row, keys));
}

function pickDate(row, keys) {
  const value = pick(row, keys);
  return calendarDateToISO(value) || "";
}

function calendarDateToISO(value) {
  const date = parseCalendarDate(value);
  return date ? dateToISODate(date) : "";
}

function parseCalendarDate(value) {
  if (value === undefined || value === null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  if (typeof value === "number" && value > 20000 && value < 70000) {
    const excelEpoch = new Date(1899, 10, 30);
    const converted = new Date(excelEpoch.getTime() + value * 86400000);
    return new Date(converted.getFullYear(), converted.getMonth(), converted.getDate());
  }
  const text = String(value).trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const dmy = text.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (dmy) {
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    const first = Number(dmy[1]);
    const second = Number(dmy[2]);
    if (first > 12) return new Date(year, second - 1, first);
    if (second > 12) return new Date(year, first - 1, second);
    return new Date(year, second - 1, first);
  }
  const maybeMonth = text.match(/([a-zA-Z]+)[\s-]*(\d{4})/);
  if (maybeMonth) {
    const monthName = normalizeMonthName(maybeMonth[1]);
    const date = new Date(`${monthName} 1, ${maybeMonth[2]}`);
    if (!Number.isNaN(date.getTime())) return new Date(date.getFullYear(), date.getMonth(), 1);
  }
  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return null;
}

function toMonthKey(value) {
  const date = parseCalendarDate(value);
  return date ? monthKey(date) : "";
}

function normalizeMonthName(value) {
  const month = String(value || "").toLowerCase();
  const aliases = {
    jan: "Jan",
    january: "Jan",
    feb: "Feb",
    fed: "Feb",
    february: "Feb",
    mar: "Mar",
    march: "Mar",
    apr: "Apr",
    april: "Apr",
    may: "May",
    jun: "Jun",
    june: "Jun",
    jul: "Jul",
    july: "Jul",
    aug: "Aug",
    august: "Aug",
    sep: "Sep",
    sept: "Sep",
    september: "Sep",
    oct: "Oct",
    october: "Oct",
    nov: "Nov",
    november: "Nov",
    dec: "Dec",
    december: "Dec",
  };
  return aliases[month] || value;
}

function toNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = String(value || "").replace(/[^0-9.-]/g, "");
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : 0;
}

function normalizeTransactionType(raw) {
  if (!raw) return "PURCHASE";
  const s = String(raw).toUpperCase().trim();
  if (s === "REDEMPTION" || s.includes("REDEEM") || s.includes("SELL") || s.includes("WITHDRAW") || s.includes("SWITCH OUT") || s.includes("PAYOUT")) {
    return "REDEMPTION";
  }
  return "PURCHASE";
}

function isRedemption(t) {
  if (!t) return false;
  const s = String(t.transactionType || t.type || '').toUpperCase().trim();
  return s === "REDEMPTION" || s.includes("REDEEM") || s.includes("SELL") || s.includes("WITHDRAW") || s.includes("SWITCH OUT") || s.includes("PAYOUT");
}

/**
 * Calculate invested cost basis for a list of MF transactions using FIFO (First-In, First-Out)
 * method as mandated by SEBI and used by Groww in India.
 *
 * How FIFO works:
 *   1. Purchase transactions create lots ordered by purchase date ascending.
 *   2. Redemption transactions consume units from the oldest available purchase lots first.
 *   3. The remaining invested cost basis is the exact sum of unconsumed cost basis of active lots.
 *
 * @param {Array} txns - Array of MF transaction objects
 * @returns {{ invested: number, netUnits: number, purchasedUnits: number, redeemedUnits: number, avgCost: number }}
 */
function calcMfCostBasis(txns) {
  if (!txns || !txns.length) {
    return { invested: 0, netUnits: 0, purchasedUnits: 0, redeemedUnits: 0, avgCost: 0 };
  }

  // 1. Sort transactions by purchase date ASCENDING so oldest buys come first
  const sortedTxns = [...txns].sort((a, b) => {
    const da = new Date(a.purchaseDate || a.date || '1970-01-01').getTime();
    const db = new Date(b.purchaseDate || b.date || '1970-01-01').getTime();
    return da - db;
  });

  // 2. Build purchase lots and accumulate totals
  const purchaseLots = [];
  let totalPurchasedUnits = 0;
  let totalPurchaseCost = 0;
  let totalRedeemedUnits = 0;

  sortedTxns.forEach(t => {
    const u = toNumber(t.units);
    const inv = toNumber(t.invested);
    if (isRedemption(t)) {
      totalRedeemedUnits += u;
    } else {
      if (u > 0) {
        const purchaseNav = t.nav ? toNumber(t.nav) : (inv / u);
        purchaseLots.push({
          units: u,
          remainingUnits: u,
          invested: inv,
          nav: purchaseNav
        });
        totalPurchasedUnits += u;
        totalPurchaseCost += inv;
      }
    }
  });

  // 3. Process redemptions in FIFO order (consuming oldest lots first)
  let unitsToRedeem = totalRedeemedUnits;
  for (let lot of purchaseLots) {
    if (unitsToRedeem <= 0) break;
    if (lot.remainingUnits > 0) {
      const take = Math.min(unitsToRedeem, lot.remainingUnits);
      lot.remainingUnits -= take;
      unitsToRedeem -= take;
    }
  }

  // 4. Calculate remaining cost basis and net units from remaining lots
  let remainingInvested = 0;
  let netUnits = 0;

  purchaseLots.forEach(lot => {
    if (lot.remainingUnits > 0) {
      netUnits += lot.remainingUnits;
      const lotCostBasis = (lot.remainingUnits / lot.units) * lot.invested;
      remainingInvested += lotCostBasis;
    }
  });

  remainingInvested = Math.max(0, remainingInvested);
  netUnits = Math.max(0, netUnits);
  const avgCost = netUnits > 0 ? (remainingInvested / netUnits) : (totalPurchasedUnits > 0 ? totalPurchaseCost / totalPurchasedUnits : 0);

  return {
    invested: remainingInvested,
    netUnits,
    purchasedUnits: totalPurchasedUnits,
    redeemedUnits: totalRedeemedUnits,
    avgCost
  };
}

/**
 * Calculate net cost basis for a list of stock transactions using FIFO.
 *
 * Works the same way as calcMfCostBasis but for equity/US stocks:
 *   1. BUY transactions create lots ordered by purchase date ascending.
 *   2. SELL transactions consume shares from the oldest available lots first.
 *   3. The remaining cost basis reflects only the unsold lots.
 *   4. realizedGain = totalSellProceeds − FIFO cost of consumed lots
 *
 * @param {Array} txns - Array of stock transaction objects
 * @returns {{ netQty, invested, avgPrice, boughtQty, soldQty, realizedGain, totalSellProceeds }}
 */
function calcStockCostBasis(txns) {
  if (!txns || !txns.length) {
    return { netQty: 0, invested: 0, avgPrice: 0, boughtQty: 0, soldQty: 0, realizedGain: 0, totalSellProceeds: 0 };
  }

  // 1. Sort by purchase date ASCENDING so oldest lots come first (FIFO)
  const sorted = [...txns].sort((a, b) => {
    const da = new Date(a.purchaseDate || a.date || '1970-01-01').getTime();
    const db = new Date(b.purchaseDate || b.date || '1970-01-01').getTime();
    return da - db;
  });

  // 2. Build buy lots; collect sell events with their proceeds
  const lots = [];
  let totalBought = 0;
  let totalSold = 0;
  const sellEvents = []; // { qty, proceeds }

  sorted.forEach(t => {
    const qty = Math.abs(toNumber(t.quantity));
    const txnType = String(t.transactionType || '').toUpperCase();
    const isSellTxn = txnType === 'SELL' || txnType === 'S' || txnType === 'SOLD';

    if (isSellTxn) {
      totalSold += qty;
      // Proceeds = sell amount from invested field, or qty * price
      const proceeds = toNumber(t.invested) || qty * toNumber(t.avgPrice || t.price || 0);
      sellEvents.push({ qty, proceeds });
    } else {
      // BUY transaction
      if (qty > 0) {
        const inv = toNumber(t.invested) || qty * toNumber(t.avgPrice || t.price || 0);
        lots.push({ qty, remaining: qty, costPerShare: inv / qty, invested: inv });
        totalBought += qty;
      }
    }
  });

  // 3. Apply sells FIFO — consume oldest lots first; track cost consumed per sale
  let totalFifoCostConsumed = 0;
  let totalSellProceeds = 0;

  for (const sale of sellEvents) {
    let qtyToSell = sale.qty;
    totalSellProceeds += sale.proceeds;
    for (const lot of lots) {
      if (qtyToSell <= 0) break;
      if (lot.remaining > 0) {
        const take = Math.min(qtyToSell, lot.remaining);
        totalFifoCostConsumed += take * lot.costPerShare;
        lot.remaining -= take;
        qtyToSell -= take;
      }
    }
  }

  // 4. Sum remaining cost basis
  let remainingInvested = 0;
  let netQty = 0;
  lots.forEach(lot => {
    if (lot.remaining > 0) {
      netQty += lot.remaining;
      remainingInvested += lot.remaining * lot.costPerShare;
    }
  });

  remainingInvested = Math.max(0, remainingInvested);
  netQty = Math.max(0, netQty);
  const avgPrice = netQty > 0 ? remainingInvested / netQty : 0;
  // Realized gain = what we received from selling − what those shares cost us (FIFO)
  const realizedGain = totalSellProceeds - totalFifoCostConsumed;

  return { netQty, invested: remainingInvested, avgPrice, boughtQty: totalBought, soldQty: totalSold, realizedGain, totalSellProceeds };
}

function openHoldingAuditModal(symbol, owner, demat, isUS = false) {
  const modal = document.getElementById('holdingAuditModal');
  const title = document.getElementById('holdingAuditTitle');
  const subtitle = document.getElementById('holdingAuditSubtitle');
  const body = document.getElementById('holdingAuditBody');
  if (!modal || !body) return;

  const rawList = isUS ? (state.usstocks || []) : (state.stocks || []);
  const matchingTxns = rawList.filter(s => {
    if (!s.symbol && !s.company) return false;
    const symMatch = (s.symbol || s.company || '').toUpperCase().trim() === symbol.toUpperCase().trim();
    const ownerMatch = matchHoldingsOwner(s.owner || 'Me', owner);
    const dematMatch = !demat || demat === '-' || (s.demat || '').toLowerCase() === demat.toLowerCase();
    return symMatch && ownerMatch && dematMatch;
  }).sort((a, b) => new Date(a.purchaseDate || a.date || '1970-01-01') - new Date(b.purchaseDate || b.date || '1970-01-01'));

  const currencyFmt = isUS ? formatUSD : formatINR;
  const companyName = matchingTxns[0]?.company || symbol;

  if (title) title.textContent = `${symbol} — ${companyName}`;
  if (subtitle) subtitle.textContent = `Broker: ${demat || 'General'} | Owner: ${owner} | Currency: ${isUS ? 'USD ($)' : 'INR (₹)'}`;

  // 1. Calculate FIFO step by step lot consumption
  const lots = [];
  let totalBoughtQty = 0;
  let totalSoldQty = 0;
  let totalSellProceeds = 0;
  let totalFifoCostConsumed = 0;

  const ledgerSteps = matchingTxns.map((t, idx) => {
    const qty = Math.abs(toNumber(t.quantity));
    const price = toNumber(t.avgPrice || t.price || 0);
    const txnType = String(t.transactionType || 'BUY').toUpperCase();
    const isSell = txnType === 'SELL' || txnType === 'S' || txnType === 'SOLD';
    const dateStr = formatDate(t.purchaseDate || t.date);

    let amount = toNumber(t.invested) || (qty * price);
    let lotDetail = '';
    let realizedPnLForStep = null;

    if (isSell) {
      totalSoldQty += qty;
      totalSellProceeds += amount;
      let qtyToConsume = qty;
      let stepCostConsumed = 0;

      for (const lot of lots) {
        if (qtyToConsume <= 0) break;
        if (lot.remaining > 0) {
          const take = Math.min(qtyToConsume, lot.remaining);
          stepCostConsumed += take * lot.costPerShare;
          lot.remaining -= take;
          qtyToConsume -= take;
        }
      }
      totalFifoCostConsumed += stepCostConsumed;
      realizedPnLForStep = amount - stepCostConsumed;
      lotDetail = `Sold ${qty} shares (consumed cost: ${currencyFmt(stepCostConsumed)})`;
    } else {
      totalBoughtQty += qty;
      const costPerShare = qty > 0 ? amount / qty : 0;
      lots.push({ qty, remaining: qty, costPerShare, invested: amount, date: dateStr });
      lotDetail = `Bought ${qty} shares @ ${currencyFmt(price)}`;
    }

    let runningQty = 0;
    let runningInvested = 0;
    lots.forEach(l => {
      if (l.remaining > 0) {
        runningQty += l.remaining;
        runningInvested += l.remaining * l.costPerShare;
      }
    });

    return {
      step: idx + 1,
      date: dateStr,
      type: isSell ? 'SELL' : 'BUY',
      qty,
      price,
      amount,
      lotDetail,
      realizedPnLForStep,
      runningQty,
      runningInvested,
      avgCost: runningQty > 0 ? (runningInvested / runningQty) : 0
    };
  });

  const basis = calcStockCostBasis(matchingTxns);
  const { netQty, invested: totalInv, avgPrice: finalAvgPrice, realizedGain } = basis;
  const currentPrice = toNumber(matchingTxns[matchingTxns.length - 1]?.currentPrice || finalAvgPrice);
  const currentValue = netQty * currentPrice;
  const unrealizedGain = currentValue - totalInv;
  const totalPnL = unrealizedGain + realizedGain;

  const gainColor = unrealizedGain >= 0 ? '#22c55e' : '#ef4444';
  const realizedColor = realizedGain >= 0 ? '#22c55e' : '#ef4444';
  const totalPnLColor = totalPnL >= 0 ? '#22c55e' : '#ef4444';

  body.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; border-bottom: 1px solid var(--line); padding-bottom: 16px;">
      <div style="background: var(--surface-2, rgba(255,255,255,0.05)); padding: 10px; border-radius: 8px;">
        <div style="font-size: 0.7rem; opacity: 0.7;">Active Holding Qty</div>
        <div style="font-size: 1.1rem; font-weight: 700;">${netQty.toFixed(netQty % 1 === 0 ? 0 : 4)} shares</div>
        <div style="font-size: 0.65rem; opacity: 0.6;">Bought ${totalBoughtQty.toFixed(0)} · Sold ${totalSoldQty.toFixed(0)}</div>
      </div>
      <div style="background: var(--surface-2, rgba(255,255,255,0.05)); padding: 10px; border-radius: 8px;">
        <div style="font-size: 0.7rem; opacity: 0.7;">Avg Cost Basis</div>
        <div style="font-size: 1.1rem; font-weight: 700;">${currencyFmt(finalAvgPrice)}</div>
        <div style="font-size: 0.65rem; opacity: 0.6;">Total Inv: ${currencyFmt(totalInv)}</div>
      </div>
      <div style="background: var(--surface-2, rgba(255,255,255,0.05)); padding: 10px; border-radius: 8px;">
        <div style="font-size: 0.7rem; opacity: 0.7;">Current Value</div>
        <div style="font-size: 1.1rem; font-weight: 700;">${currencyFmt(currentValue)}</div>
        <div style="font-size: 0.65rem; opacity: 0.6;">CMP: ${currencyFmt(currentPrice)}</div>
      </div>
      <div style="background: var(--surface-2, rgba(255,255,255,0.05)); padding: 10px; border-radius: 8px;">
        <div style="font-size: 0.7rem; opacity: 0.7;">Unrealized P&L</div>
        <div style="font-size: 1.1rem; font-weight: 700; color: ${gainColor}">${currencyFmt(unrealizedGain)}</div>
        <div style="font-size: 0.65rem; color: ${gainColor}">${totalInv > 0 ? ((unrealizedGain/totalInv)*100).toFixed(2) : '0'}% gain</div>
      </div>
      <div style="background: var(--surface-2, rgba(255,255,255,0.05)); padding: 10px; border-radius: 8px;">
        <div style="font-size: 0.7rem; opacity: 0.7;">Realized P&L (Sells)</div>
        <div style="font-size: 1.1rem; font-weight: 700; color: ${realizedColor}">${currencyFmt(realizedGain)}</div>
        <div style="font-size: 0.65rem; opacity: 0.6;">From ${totalSoldQty} sold shares</div>
      </div>
      <div style="background: var(--surface-2, rgba(255,255,255,0.05)); padding: 10px; border-radius: 8px; border-left: 3px solid ${totalPnLColor}">
        <div style="font-size: 0.7rem; opacity: 0.7;">All-Time P&L</div>
        <div style="font-size: 1.1rem; font-weight: 700; color: ${totalPnLColor}">${currencyFmt(totalPnL)}</div>
        <div style="font-size: 0.65rem; opacity: 0.6;">Unrealized + Realized</div>
      </div>
    </div>

    <div>
      <h4 style="margin-bottom: 8px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.8;">Chronological Transaction Ledger (${ledgerSteps.length} trades)</h4>
      <div class="table-wrap" style="max-height: 320px; overflow-y: auto;">
        <table style="width: 100%; font-size: 0.75rem; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1px solid var(--line); text-align: left; opacity: 0.7;">
              <th style="padding: 6px 8px;">Date</th>
              <th style="padding: 6px 8px;">Type</th>
              <th style="padding: 6px 8px;">Qty</th>
              <th style="padding: 6px 8px;">Price</th>
              <th style="padding: 6px 8px;">Trade Amt</th>
              <th style="padding: 6px 8px;">Running Pos</th>
              <th style="padding: 6px 8px;">Step P&L</th>
            </tr>
          </thead>
          <tbody>
            ${ledgerSteps.map(step => {
              const typeBadge = step.type === 'SELL'
                ? `<span style="background:#ef4444;color:white;padding:1px 6px;border-radius:3px;font-size:0.65rem;font-weight:700">SELL</span>`
                : `<span style="background:#22c55e;color:white;padding:1px 6px;border-radius:3px;font-size:0.65rem;font-weight:700">BUY</span>`;
              const stepPlStr = step.realizedPnLForStep !== null
                ? `<span style="color:${step.realizedPnLForStep >= 0 ? '#22c55e' : '#ef4444'};font-weight:600">${step.realizedPnLForStep >= 0 ? '+' : ''}${currencyFmt(step.realizedPnLForStep)}</span>`
                : '<span style="opacity:0.3">—</span>';
              return `
                <tr style="border-bottom: 1px solid var(--line);">
                  <td style="padding: 6px 8px;">${step.date}</td>
                  <td style="padding: 6px 8px;">${typeBadge}</td>
                  <td style="padding: 6px 8px; font-weight:600;">${step.type === 'SELL' ? '-' : '+'}${step.qty}</td>
                  <td style="padding: 6px 8px;">${currencyFmt(step.price)}</td>
                  <td style="padding: 6px 8px;">${currencyFmt(step.amount)}</td>
                  <td style="padding: 6px 8px;"><strong>${step.runningQty.toFixed(step.runningQty % 1 === 0 ? 0 : 2)}</strong> shares @ ${currencyFmt(step.avgCost)}</td>
                  <td style="padding: 6px 8px;">${stepPlStr}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  modal.hidden = false;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatINR(value) {
  return INR.format(toNumber(value));
}

function compactINR(value) {
  const number = toNumber(value);
  if (Math.abs(number) >= 10000000) return `₹${(number / 10000000).toFixed(1)}Cr`;
  if (Math.abs(number) >= 100000) return `₹${(number / 100000).toFixed(1)}L`;
  if (Math.abs(number) >= 1000) return `₹${Math.round(number / 1000)}k`;
  return `₹${Math.round(number)}`;
}

function formatPercent(value) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${Math.round(value)}%`;
}

function formatDate(dateValue) {
  const date = parseCalendarDate(dateValue);
  if (!date) return "-";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatMonth(dateValue) {
  const date = parseCalendarDate(dateValue);
  if (!date) return "-";
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function componentSummary(item) {
  const parts = SAL.componentParts(item, salaryComponentFields, toNumber);
  return parts.length ? parts.map((part) => `${part.label}: ${formatINR(part.value)}`).join(", ") : "-";
}

function sortByDateDesc(a, b) {
  const left = parseCalendarDate(b.date || b.dueDate)?.getTime() || 0;
  const right = parseCalendarDate(a.date || a.dueDate)?.getTime() || 0;
  return left - right;
}

function isCurrentMonth(dateValue) {
  const date = parseCalendarDate(dateValue);
  const now = new Date();
  return Boolean(date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth());
}

function sameDay(dateA, dateB) {
  const first = calendarDateToISO(dateA);
  const second = calendarDateToISO(dateB);
  return Boolean(first && second && first === second);
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function todayISO() {
  return dateToISODate(new Date());
}

function safeISODate(value) {
  return calendarDateToISO(value);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function daysAgoISO(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateToISODate(date);
}

function thisMonthDate(day) {
  const date = new Date();
  date.setDate(day);
  return dateToISODate(date);
}

function lastMonthDate(day) {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  date.setDate(day);
  return dateToISODate(date);
}

function dateToISODate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function cssVar(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

function capitalize(value) {
  const text = String(value || "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ── Data health ───────────────────────────────────────────────────────────────
function computeDataHealth() {
  const DH = window.LifeLedgerDataHealth;
  if (!DH) return null;
  let advisorTotal = null;
  try { advisorTotal = window.LifeLedgerAdvisor?.analyze(buildAdvisorInput())?.metrics?.total ?? null; } catch { /* advisor optional */ }
  const nw = getNetWorthSummary();
  // The tax engine re-checked here against its reference cases and the household's filed returns
  let taxSelfCheck = null;
  try {
    const O = window.LifeLedgerTaxOracle, T = window.LifeLedgerTax, tm = window.LifeLedgerTaxUI?.model?.();
    if (O && T) {
      const filed = ((tm && tm.returnsAudit) || []).filter((r) => !r.unfiled && !r.error);
      const failed = filed.filter((r) => (r.findings || []).some((f) => f.id === "arithmetic")).map((r) => `FY ${r.fy} (${r.person === "Wife" ? "Archana" : "Prafful"})`);
      taxSelfCheck = { oracle: O.run(T.engine), returns: { total: filed.length, reproduced: filed.length - failed.length, failed } };
    }
  } catch (e) { console.warn("[data-health] tax self-check unavailable:", e); }
  return DH.run({
    state,
    taxSelfCheck,
    now: todayISO(),
    dismissed: (state.advisor && state.advisor.healthDismissed) || {},
    reported: { netWorth: nw.netWorth, totalAssets: nw.totalAssets, usStocksInr: nw.snapshot?.usStocks, advisorTotal },
    categoryKey: window.LifeLedgerSpendingCore?.categoryKey,
  });
}

let dataHealthShowDismissed = false;
function renderDataHealth() {
  const body = document.getElementById("dataHealthBody");
  if (!body) return;
  const result = computeDataHealth();
  if (!result) { body.textContent = "The checker did not load. Refresh the page."; return; }
  updateHealthBadge(result);
  const icon = { ok: "✓", info: "i", warn: "!" };
  const head = result.counts.warn
    ? `${result.counts.warn} thing${result.counts.warn > 1 ? "s" : ""} to look at`
    : result.counts.info ? "All good — a few notes" : "Everything adds up";
  const order = { warn: 0, info: 1, ok: 2 };
  const visible = result.checks.filter((c) => !c.snoozed || dataHealthShowDismissed);
  const rows = [...visible].sort((x, y) => order[x.status] - order[y.status]).map((c) => `
    <article class="dh-row ${c.status}${c.snoozed ? " snoozed" : ""}">
      <span class="dh-icon" aria-hidden="true">${icon[c.status]}</span>
      <div>
        <h3>${escapeHTML(c.title)}</h3>
        <p>${escapeHTML(c.detail || "")}</p>
        ${c.items && c.items.length ? `<ul>${c.items.map((i) => `<li>${escapeHTML(i)}</li>`).join("")}</ul>` : ""}
        ${c.action === "remove-duplicate-holdings" ? `<button type="button" class="secondary-button dh-action" data-dh-action="remove-duplicate-holdings">Remove the extra copies</button>` : ""}
        ${c.status === "info" ? `<button type="button" class="dh-dismiss" data-dh-id="${escapeHTML(c.id)}" data-dh-sig="${escapeHTML(c.signature)}" data-dh-undo="${c.snoozed ? "1" : ""}">${c.snoozed ? "Show again" : "Dismiss this note"}</button>` : ""}
      </div>
    </article>`).join("");
  const toggle = result.counts.snoozed ? `<button type="button" class="dh-toggle" id="dhToggleDismissed">${dataHealthShowDismissed ? "Hide" : "Show"} ${result.counts.snoozed} dismissed</button>` : "";
  body.innerHTML = `<div class="dh-summary ${result.counts.warn ? "warn" : "ok"}"><strong>${head}</strong><span>${result.counts.ok} passed · ${result.counts.info} notes · ${result.counts.warn} to fix</span></div>${rows}${toggle}`;
}

/** One tap: keeps one copy of each lot when a book has been doubled (genuine identical lots keep their pair). */
function removeDuplicateHoldings() {
  const HI = typeof window !== "undefined" ? window.LifeLedgerHoldingsIntegrity : null;
  if (!HI) return;
  const rep = HI.duplicateReport(state);
  const hit = rep.filter(HI.looksDuplicated);
  if (!hit.length) { toast("No doubled holdings found."); return; }
  const msg = hit.map((r) => `${r.coll === "mutualFunds" ? "mutual fund" : r.coll === "stocks" ? "stock" : "US stock"} rows: ${r.rows} → about ${Math.round(r.rows - r.rowsInDuplicateGroups / 2)}`).join("\n");
  if (!confirm(`Remove the extra copies?\n\n${msg}\n\nA snapshot of your current data is saved first, so you can undo this from Settings → History.`)) return;
  Promise.resolve(window.LifeLedgerSync?.snapshotNow?.()).catch(() => {}).then(() => {
    hit.forEach((r) => { state[r.coll] = HI.halveDuplicates(r.coll, state[r.coll]); });
    renderAll();
    saveData(true);
    toast("Extra copies removed.");
    renderDataHealth();
  });
}

function setHealthDismissed(id, signature, undo) {
  const cur = state.advisor || { profile: {}, review: null };
  const map = { ...(cur.healthDismissed || {}) };
  if (undo) delete map[id]; else map[id] = signature;
  state.advisor = { ...cur, healthDismissed: map };   // lives inside the vault, so it syncs to your other devices
  saveData(true);
  renderDataHealth();
}

/** Dashboard chip, ⋯ dot and menu count: only real problems ("to fix") are surfaced; notes stay inside the check. */
function updateHealthBadge(result) {
  const warns = result ? result.counts.warn : 0;
  const chip = document.getElementById("healthChip");
  if (chip) {
    chip.hidden = warns === 0;
    chip.textContent = `🩺 ${warns} to fix`;
  }
  document.getElementById("topbarMore")?.classList.toggle("has-dot", warns > 0);
  const item = document.querySelector('[data-open-modal="dataHealthModal"].menu-item');
  if (item) item.textContent = warns > 0 ? `🩺 Data health (${warns} to fix)` : "🩺 Data health";
}

let healthBadgeTimer = null;
function scheduleHealthBadge() {
  if (typeof document === "undefined") return;
  clearTimeout(healthBadgeTimer);
  healthBadgeTimer = setTimeout(() => {
    try { const r = computeDataHealth(); if (r) updateHealthBadge(r); } catch { /* the badge is optional */ }
  }, 1500);
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    if (e.target.closest('[data-open-modal="dataHealthModal"]') || e.target.closest("#dataHealthRerun")) renderDataHealth();
    const dis = e.target.closest(".dh-dismiss");
    if (dis) setHealthDismissed(dis.dataset.dhId, dis.dataset.dhSig, dis.dataset.dhUndo === "1");
    const act = e.target.closest(".dh-action");
    if (act && act.dataset.dhAction === "remove-duplicate-holdings") { removeDuplicateHoldings(); return; }
    if (e.target.closest("#dhToggleDismissed")) { dataHealthShowDismissed = !dataHealthShowDismissed; renderDataHealth(); }
    if (e.target.closest('[data-open-modal="importModal"]')) ensureXlsx();   // start fetching the spreadsheet reader as the dialog opens
  });
}

function viewTitle(view) {
  return (
    {
      dashboard: "Your growth dashboard",
      finance: "Money, salary, and net worth",
      advisor: "Your wealth advisor",
      career: "Career Roadmaps",
      goals: "Goals Tracker",
      todo: "Your tasks and notes",
      protection: "Your protection",
      documents: "Your papers, in Drive",
      cards: "Card bills and statements",
      bank: "Bank accounts and statements",
      tax: "Your tax plan",
      exercise: "Exercise & Workout Tracker",
      habits: "Habit Tracker & Streaks",
      assistant: "Ask your dashboard",
    }[view] || "Life Ledger"
  );
}

let systemLogs = [];

function addSystemLog(message, level = "info", category = "System", details = "") {
  if (!message) return;
  let detectedLevel = level;
  if (level === "info") {
    if (message.includes("❌") || message.includes("Failed") || message.includes("error") || message.includes("Error")) {
      detectedLevel = "error";
    } else if (message.includes("⚠️") || message.includes("Warning") || message.includes("Skipped")) {
      detectedLevel = "warning";
    } else if (message.includes("✅") || message.includes("✓") || message.includes("Loaded") || message.includes("Synced")) {
      detectedLevel = "success";
    }
  }

  const now = new Date();
  const entry = {
    id: `log-${generateUUID()}`,
    time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    date: now.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    message,
    level: detectedLevel,
    category,
    details: details || ""
  };

  systemLogs.unshift(entry);
  if (systemLogs.length > 200) systemLogs.pop();
  updateSyncLogBadges();
}

function updateSyncLogBadges() {
  const issues = systemLogs.filter(l => l.level === "error" || l.level === "warning").length;
  const badges = document.querySelectorAll(".sync-log-badge");
  badges.forEach(b => {
    if (issues > 0) {
      b.style.display = "inline-flex";
      b.textContent = issues;
    } else {
      b.style.display = "none";
    }
  });
}

function toast(message, level = "info") {
  const element = document.getElementById("toast");
  if (element) {
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toast.timeout);
    toast.timeout = setTimeout(() => element.classList.remove("show"), 3200);
  }
  addSystemLog(message, level, "Notification");
}

function openSyncLogModal(filterLevel = "all") {
  const modal = document.getElementById("syncLogModal");
  const body = document.getElementById("syncLogBody");
  if (!modal || !body) return;

  const logsToDisplay = systemLogs.filter(l => {
    if (filterLevel === "issues") return l.level === "error" || l.level === "warning";
    if (filterLevel === "sync") return l.category === "Drive Sync" || l.category === "Import";
    return true;
  });

  body.innerHTML = `
    <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 12px; flex-wrap: wrap;">
      <button class="owner-pill ${filterLevel === 'all' ? 'active' : ''}" type="button" data-log-filter="all">All Logs (${systemLogs.length})</button>
      <button class="owner-pill ${filterLevel === 'issues' ? 'active' : ''}" type="button" data-log-filter="issues">⚠️ Issues &amp; Warnings (${systemLogs.filter(l => l.level==='error'||l.level==='warning').length})</button>
      <button class="owner-pill ${filterLevel === 'sync' ? 'active' : ''}" type="button" data-log-filter="sync">☁ Drive Sync History</button>
      <button class="secondary-button" type="button" style="margin-left: auto; padding: 4px 10px; font-size: 0.75rem;" data-log-clear>🗑️ Clear Log</button>
    </div>
    <div class="table-wrap" style="max-height: 400px; overflow-y: auto;">
      ${logsToDisplay.length === 0 ? '<div style="padding: 20px; text-align: center; opacity: 0.6;">No log entries captured yet.</div>' : `
        <table style="width: 100%; font-size: 0.75rem; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1px solid var(--line); text-align: left; opacity: 0.7;">
              <th style="padding: 6px 8px;">Time</th>
              <th style="padding: 6px 8px;">Category</th>
              <th style="padding: 6px 8px;">Level</th>
              <th style="padding: 6px 8px;">Message &amp; Audit Details</th>
            </tr>
          </thead>
          <tbody>
            ${logsToDisplay.map(l => {
              const bg = l.level === 'error' ? 'rgba(239, 68, 68, 0.15)'
                       : l.level === 'warning' ? 'rgba(245, 158, 11, 0.15)'
                       : l.level === 'success' ? 'rgba(34, 197, 94, 0.15)'
                       : 'rgba(255,255,255,0.03)';
              const badgeColor = l.level === 'error' ? '#ef4444'
                               : l.level === 'warning' ? '#f59e0b'
                               : l.level === 'success' ? '#22c55e'
                               : 'var(--brand)';
              return `
                <tr style="border-bottom: 1px solid var(--line); background: ${bg}">
                  <td style="padding: 6px 8px; white-space: nowrap;">${l.date} ${l.time}</td>
                  <td style="padding: 6px 8px;"><span style="opacity: 0.8; font-weight: 600;">${l.category}</span></td>
                  <td style="padding: 6px 8px;"><span style="background: ${badgeColor}; color: white; padding: 1px 6px; border-radius: 3px; font-weight: 700; font-size: 0.65rem;">${l.level.toUpperCase()}</span></td>
                  <td style="padding: 6px 8px;">
                    <div>${escapeHTML(l.message)}</div>
                    ${l.details ? `<div style="font-family: monospace; font-size: 0.7rem; opacity: 0.7; margin-top: 2px;">${escapeHTML(l.details)}</div>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `}
    </div>
  `;

  modal.hidden = false;
  modal.removeAttribute('hidden');
}

if (typeof window !== 'undefined') {
  window.openSyncLogModal = openSyncLogModal;
  window.addSystemLog = addSystemLog;
}

const CANONICAL_MF_SCHEME_MAP = {
  147946: { schemeCode: 147946, isin: "INF194KB1AL4", amc: "Bandhan", schemeName: "BANDHAN Small Cap Fund - Direct Plan - Growth", plan: "Direct", option: "Growth", owner: "Wife" },
  118955: { schemeCode: 118955, isin: "INF179K01UT0", amc: "HDFC", schemeName: "HDFC Flexi Cap Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Wife" },
  120716: { schemeCode: 120716, isin: "INF789F01XA0", amc: "UTI", schemeName: "UTI Nifty 50 Index Fund - Direct Plan - Growth", plan: "Direct", option: "Growth", owner: "Wife" },
  127042: { schemeCode: 127042, isin: "INF247L01445", amc: "Motilal Oswal", schemeName: "Motilal Oswal Midcap Fund", plan: "Direct", option: "Growth", owner: "Wife" },
  153055: { schemeCode: 153055, isin: "INF277KA1CU2", amc: "Tata", schemeName: "Tata India Innovation Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Wife" },
  152931: { schemeCode: 152931, isin: "INF251K01TY9", amc: "Baroda BNP Paribas", schemeName: "Baroda BNP Paribas Nifty200 Momentum 30 Index Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Wife" },
  118759: { schemeCode: 118759, isin: "INF204K01I50", amc: "Nippon India", schemeName: "Nippon India Pharma Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  122639: { schemeCode: 122639, isin: "INF879O01027", amc: "PPFAS", schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth", plan: "Direct", option: "Growth", owner: "Me" },
  120465: { schemeCode: 120465, isin: "", amc: "Axis", schemeName: "Axis Large Cap Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  120828: { schemeCode: 120828, isin: "INF966L01689", amc: "Quant", schemeName: "Quant Small Cap Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  120503: { schemeCode: 120503, isin: "INF846K01EW2", amc: "Axis", schemeName: "Axis ELSS- Tax Saver Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  120847: { schemeCode: 120847, isin: "INF966L01986", amc: "Quant", schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  152821: { schemeCode: 152821, isin: "", amc: "ITI", schemeName: "ITI Large & Mid Cap Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  152951: { schemeCode: 152951, isin: "INF277KA1CO5", amc: "Tata", schemeName: "Tata Nifty Capital Markets Index Fund - Direct Plan - Growth Option", plan: "Direct", option: "Growth", owner: "Me" },
  152770: { schemeCode: 152770, isin: "INF666M01IL4", amc: "Groww", schemeName: "Groww Nifty EV & New Age Automotive ETF FOF - Direct Plan - Growth", plan: "Direct", option: "Growth", owner: "Me" },
  120334: { schemeCode: 120334, isin: "INF109K015K4", amc: "ICICI Prudential", schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth", plan: "Direct", option: "Growth", owner: "Me" }
};

// ── Dynamic mutual fund matching ─────────────────────────────────────────
// A fund name only matches when both names share exactly the same distinguishing words, so
// "Nifty 50 Index" can never resolve to "Nifty Next 50 Index" or "Bluechip" to "Liquid".
const MF_GENERIC_WORDS = new Set(['fund', 'funds', 'mutual', 'scheme', 'plan', 'option', 'direct', 'regular', 'growth', 'idcw', 'dividend', 'payout', 'reinvestment', 'cumulative', 'the', 'of', 'and', 'amp', 'a']);

function mfSignificantTokens(str) {
  const norm = String(str || '').toLowerCase().replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/mid\s+cap/g, 'midcap').replace(/large\s+cap/g, 'largecap').replace(/small\s+cap/g, 'smallcap')
    .replace(/multi\s+cap/g, 'multicap').replace(/micro\s+cap/g, 'microcap').replace(/flexi\s+cap/g, 'flexicap');
  return [...new Set(norm.split(/\s+/).filter(w => w && !MF_GENERIC_WORDS.has(w)))];
}

function isConfidentMfMatch(query, schemeName) {
  const a = mfSignificantTokens(query);
  const b = new Set(mfSignificantTokens(schemeName));
  return a.length > 0 && a.length === b.size && a.every(w => b.has(w));
}

// Exact ISIN / scheme-code lookup and strict name matching against AMFI's official list, via the proxy.
async function resolveMfViaProxy(query) {
  const proxyUrl = getProxyBaseUrl();
  if (!proxyUrl || !query) return null;
  try {
    const sep = proxyUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${proxyUrl}${sep}resolveMf=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(45000) });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.status ? data : null;
  } catch (e) {
    console.warn('[MF] Proxy resolve failed for', query, e.message);
    return null;
  }
}

// Gives funds without a scheme code one: exact by ISIN/code when known, else strict name match against
// AMFI's list. ONE proxy call covers all funds; failures are remembered for 24h so an old proxy
// or an unknown fund never slows down later refreshes.
const MF_RESOLVE_RETRY_KEY = 'lifeLedger_mfResolveFailed';
async function resolveMissingMfCodes() {
  const funds = {};
  (state.mutualFunds || []).forEach(t => {
    if (!t.fundName || t.schemeCode || t.amfiCode) return;
    (funds[t.fundName] = funds[t.fundName] || []).push(t);
  });
  const names = Object.keys(funds);
  if (names.length === 0) return [];

  let failed = {};
  try { failed = JSON.parse(localStorage.getItem(MF_RESOLVE_RETRY_KEY) || '{}'); } catch {}
  const nowMs = Date.now();
  const queryOf = (name) => funds[name].find(t => t.isin)?.isin || name;
  const toAsk = names.filter(n => !(failed[n] && nowMs - failed[n] < 24 * 3600 * 1000));
  const unresolved = names.filter(n => !toAsk.includes(n)).map(name => ({ name, suggestions: [] }));
  const proxyUrl = getProxyBaseUrl();
  if (toAsk.length === 0 || !proxyUrl) return names.map(name => ({ name, suggestions: [] }));

  let results = null;
  try {
    const sep = proxyUrl.includes('?') ? '&' : '?';
    const joined = toAsk.map(queryOf).join('||');
    const res = await fetch(`${proxyUrl}${sep}resolveMfMany=${encodeURIComponent(joined)}`, { signal: AbortSignal.timeout(40000) });
    const data = res.ok ? await res.json() : null;
    results = data && data.status === 'ok' ? data.results : null;
  } catch (e) {
    console.warn('[MF] Batch resolve failed:', e.message);
  }

  toAsk.forEach((name) => {
    const r = results?.[queryOf(name)];
    if (r && r.status === 'ok' && (r.confidence === 'exact' || r.confidence === 'high')) {
      funds[name].forEach(t => { t.schemeCode = r.schemeCode; t.isin = t.isin || r.isin || ''; });
      delete failed[name];
    } else {
      failed[name] = nowMs;
      unresolved.push({ name, suggestions: (r?.candidates || r?.suggestions || []).slice(0, 3) });
    }
  });
  try { localStorage.setItem(MF_RESOLVE_RETRY_KEY, JSON.stringify(failed)); } catch {}
  return unresolved;
}

function getFundCodesCache() {
  try {
    const cache = localStorage.getItem("lifeLedgerFundCodes:v4");
    if (!cache) {
      localStorage.removeItem("lifeLedgerFundCodes");
      localStorage.removeItem("lifeLedgerFundCodes:v2");
      localStorage.removeItem("lifeLedgerFundCodes:v3"); // v3 held unguarded fuzzy matches that could be wrong funds
      return {};
    }
    return JSON.parse(cache);
  } catch {
    return {};
  }
}

function saveFundCodesCache(cache) {
  try {
    localStorage.setItem("lifeLedgerFundCodes:v4", JSON.stringify(cache));
  } catch (e) {
    console.warn("Failed to write fund codes cache:", e);
  }
}

function inferAmc(fundName) {
  if (!fundName) return "";
  const parts = fundName.split(/\s+/);
  return parts[0] || "";
}

async function resolveSchemeCodes(fundNames, options = {}) {
  if (!fundNames || fundNames.length === 0) return getFundCodesCache();
  const cache = getFundCodesCache();

  // Master overrides for known mutual fund scheme codes and ISINs
  const overrides = {
    // Quant ELSS Tax Saver (BUG B FIX: schemeCode 120847, ISIN INF966L01986, NAV ~₹456.72)
    "quant elss tax saver fund direct growth": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },
    "quant elss tax saver fund direct": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },
    "quant elss tax saver fund": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },
    "quant elss tax saver": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },
    "quant elss": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },
    "inf966l01986": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },
    "120847": { schemeCode: 120847, schemeName: "Quant ELSS Tax Saver Fund - Direct Plan - Growth Option" },

    // Motilal Oswal Midcap (BUG A FIX: schemeCode 127042, ISIN INF247L01445, NAV ~₹117.00)
    "127042": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "127039": { schemeCode: 127039, schemeName: "Motilal Oswal Midcap Fund - Direct Plan Growth Option" },
    "inf247l01445": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "inf247l01411": { schemeCode: 127039, schemeName: "Motilal Oswal Midcap Fund - Direct Plan Growth Option" },
    "motilal oswal midcap fund direct idcw": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap fund idcw": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap fund 127042": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap fund direct": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap fund": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap fund direct growth": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },
    "motilal oswal midcap fund growth": { schemeCode: 127042, schemeName: "Motilal Oswal Midcap Fund" },

    // ICICI Prudential Multi Asset (BUG E FIX: both display names resolve to 120334)
    "icici prudential multi asset allocation fund direct growth": { schemeCode: 120334, schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth" },
    "icici prudential multi asset fund direct growth": { schemeCode: 120334, schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth" },
    "icici prudential multi asset allocation fund": { schemeCode: 120334, schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth" },
    "icici prudential multi asset fund": { schemeCode: 120334, schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth" },
    "inf109k015k4": { schemeCode: 120334, schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth" },
    "120334": { schemeCode: 120334, schemeName: "ICICI Prudential Multi Asset Allocation Fund - Direct Plan - Growth" },

    // Tata India Innovation Fund (schemeCode 153055, ISIN INF277KA1CU2)
    "tata india innovation fund direct growth": { schemeCode: 153055, schemeName: "Tata India Innovation Fund - Direct Plan - Growth Option" },
    "tata india innovation fund direct": { schemeCode: 153055, schemeName: "Tata India Innovation Fund - Direct Plan - Growth Option" },
    "tata india innovation fund": { schemeCode: 153055, schemeName: "Tata India Innovation Fund - Direct Plan - Growth Option" },
    "inf277ka1cu2": { schemeCode: 153055, schemeName: "Tata India Innovation Fund - Direct Plan - Growth Option" },
    "153055": { schemeCode: 153055, schemeName: "Tata India Innovation Fund - Direct Plan - Growth Option" },

    // Bandhan Small Cap
    "bandhan small cap fund direct growth": { schemeCode: 147946, schemeName: "BANDHAN Small Cap Fund - Direct Plan - Growth" },
    "bandhan small cap fund": { schemeCode: 147946, schemeName: "BANDHAN Small Cap Fund - Direct Plan - Growth" },
    "inf194kb1al4": { schemeCode: 147946, schemeName: "BANDHAN Small Cap Fund - Direct Plan - Growth" },
    "147946": { schemeCode: 147946, schemeName: "BANDHAN Small Cap Fund - Direct Plan - Growth" },

    // HDFC Flexi Cap
    "hdfc flexi cap fund direct growth": { schemeCode: 118955, schemeName: "HDFC Flexi Cap Fund - Direct Plan - Growth Option" },
    "hdfc flexi cap fund": { schemeCode: 118955, schemeName: "HDFC Flexi Cap Fund - Direct Plan - Growth Option" },
    "inf179k01ut0": { schemeCode: 118955, schemeName: "HDFC Flexi Cap Fund - Direct Plan - Growth Option" },
    "118955": { schemeCode: 118955, schemeName: "HDFC Flexi Cap Fund - Direct Plan - Growth Option" },

    // Baroda BNP Paribas Nifty200 Momentum 30 Index Fund
    "baroda bnp paribas nifty200 momentum 30 index fund direct growth": { schemeCode: 152931, schemeName: "Baroda BNP Paribas Nifty200 Momentum 30 Index Fund - Direct Plan - Growth Option" },
    "inf251k01ty9": { schemeCode: 152931, schemeName: "Baroda BNP Paribas Nifty200 Momentum 30 Index Fund - Direct Plan - Growth Option" },
    "152931": { schemeCode: 152931, schemeName: "Baroda BNP Paribas Nifty200 Momentum 30 Index Fund - Direct Plan - Growth Option" },

    // Nippon India Pharma
    "nippon india pharma fund direct growth": { schemeCode: 118759, schemeName: "Nippon India Pharma Fund - Direct Plan - Growth Option" },
    "nippon india pharma fund": { schemeCode: 118759, schemeName: "Nippon India Pharma Fund - Direct Plan - Growth Option" },
    "inf204k01i50": { schemeCode: 118759, schemeName: "Nippon India Pharma Fund - Direct Plan - Growth Option" },
    "118759": { schemeCode: 118759, schemeName: "Nippon India Pharma Fund - Direct Plan - Growth Option" },

    // Axis Large Cap
    "axis large cap fund direct growth": { schemeCode: 120465, schemeName: "Axis Large Cap Fund - Direct Plan - Growth Option" },
    "axis large cap fund": { schemeCode: 120465, schemeName: "Axis Large Cap Fund - Direct Plan - Growth Option" },
    "120465": { schemeCode: 120465, schemeName: "Axis Large Cap Fund - Direct Plan - Growth Option" },

    // Axis ELSS Tax Saver
    "axis elss tax saver fund direct growth": { schemeCode: 120503, schemeName: "Axis ELSS- Tax Saver Fund - Direct Plan - Growth Option" },
    "inf846k01ew2": { schemeCode: 120503, schemeName: "Axis ELSS- Tax Saver Fund - Direct Plan - Growth Option" },
    "120503": { schemeCode: 120503, schemeName: "Axis ELSS- Tax Saver Fund - Direct Plan - Growth Option" },

    // Tata Nifty Capital Markets Index Fund
    "tata nifty capital markets index fund direct growth": { schemeCode: 152951, schemeName: "Tata Nifty Capital Markets Index Fund - Direct Plan - Growth Option" },
    "inf277ka1co5": { schemeCode: 152951, schemeName: "Tata Nifty Capital Markets Index Fund - Direct Plan - Growth Option" },
    "152951": { schemeCode: 152951, schemeName: "Tata Nifty Capital Markets Index Fund - Direct Plan - Growth Option" },

    // Groww Nifty EV & New Age Automotive ETF FoF
    "groww nifty ev & new age automotive etf fof direct growth": { schemeCode: 152770, schemeName: "Groww Nifty EV & New Age Automotive ETF FOF - Direct Plan - Growth" },
    "inf666m01il4": { schemeCode: 152770, schemeName: "Groww Nifty EV & New Age Automotive ETF FOF - Direct Plan - Growth" },
    "152770": { schemeCode: 152770, schemeName: "Groww Nifty EV & New Age Automotive ETF FOF - Direct Plan - Growth" },

    // Quant Small Cap
    "quant small cap fund direct growth": { schemeCode: 120828, schemeName: "Quant Small Cap Fund - Direct Plan - Growth Option" },
    "quant small cap fund direct": { schemeCode: 120828, schemeName: "Quant Small Cap Fund - Direct Plan - Growth Option" },
    "quant small cap fund": { schemeCode: 120828, schemeName: "Quant Small Cap Fund - Direct Plan - Growth Option" },
    "inf966l01689": { schemeCode: 120828, schemeName: "Quant Small Cap Fund - Direct Plan - Growth Option" },
    "120828": { schemeCode: 120828, schemeName: "Quant Small Cap Fund - Direct Plan - Growth Option" },

    // Parag Parikh Flexi Cap
    "parag parikh flexi cap fund direct growth": { schemeCode: 122639, schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth" },
    "parag parikh flexi cap fund direct": { schemeCode: 122639, schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth" },
    "parag parikh flexi cap fund": { schemeCode: 122639, schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth" },
    "inf879o01027": { schemeCode: 122639, schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth" },
    "122639": { schemeCode: 122639, schemeName: "Parag Parikh Flexi Cap Fund - Direct Plan - Growth" },

    // UTI Nifty 50 Index Fund
    "uti nifty 50 index fund direct growth": { schemeCode: 120716, schemeName: "UTI Nifty 50 Index Fund - Direct Plan - Growth" },
    "inf789f01xa0": { schemeCode: 120716, schemeName: "UTI Nifty 50 Index Fund - Direct Plan - Growth" },
    "120716": { schemeCode: 120716, schemeName: "UTI Nifty 50 Index Fund - Direct Plan - Growth" }
  };

  fundNames.forEach(name => {
    const norm = name.trim().toLowerCase().replace(/\s+/g, ' ');
    if (overrides[norm]) {
      cache[name] = overrides[norm];
    } else if (/^\d{6}$/.test(norm)) {
      cache[name] = { schemeCode: parseInt(norm, 10), schemeName: name };
    }
  });

  const missing = fundNames.filter(name => !cache[name]);

  if (options.offlineOnly) {
    saveFundCodesCache(cache);
    return cache;
  }

  if (missing.length === 0) {
    saveFundCodesCache(cache);
    return cache;
  }
  
  toast("Looking up mutual fund codes...");
  try {
    // mfapi.in's full list (11 MB) is served from a cache that sends no CORS header, so browsers cannot read it (2026-10-25).
    // The search endpoint is small and always readable: ask it per fund instead.
    const searchSchemes = async (text) => {
      try {
        const res = await fetch(mfapiUrl(`mf/search?q=${encodeURIComponent(text)}`), { signal: AbortSignal.timeout(8000) });
        const list = res.ok ? await res.json() : [];
        return Array.isArray(list) ? list : [];
      } catch (e) { return []; }
    };
    function cleanAndNormalize(str) {
      if (!str) return "";
      let cleaned = str.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ');
      return cleaned
        .replace(/mid\s+cap/g, 'midcap')
        .replace(/large\s+cap/g, 'largecap')
        .replace(/small\s+cap/g, 'smallcap')
        .replace(/multi\s+cap/g, 'multicap')
        .replace(/micro\s+cap/g, 'microcap');
    }
    
    for (const query of missing) {
      const queryNorm = cleanAndNormalize(query);
      const isDirect = !queryNorm.includes("regular");
      const isGrowth = !queryNorm.includes("dividend") && !queryNorm.includes("idcw");
      const hasIndex = queryNorm.includes("index");
      const hasEtf = queryNorm.includes("etf");
      const hasFof = queryNorm.includes("fof");
      const hasLarge = queryNorm.includes("large");

      const queryWords = queryNorm.split(/\s+/).filter(w => w.length > 1 && !["fund", "funds", "mutual", "scheme", "plan", "option"].includes(w));
      const amcWord = queryWords[0];

      const rawWords = query.toLowerCase().replace(/[^a-z0-9\s]+/g, " ").split(/\s+/).filter(w => w.length > 1 && !["fund", "funds", "direct", "regular", "growth", "plan", "option", "idcw", "dividend"].includes(w));
      let found = await searchSchemes(rawWords.slice(0, 3).join(" "));
      if (found.length === 0 && rawWords.length > 1) found = await searchSchemes(rawWords.slice(0, 2).join(" "));
      if (found.length === 0) found = await searchSchemes(rawWords[0] || amcWord);
      let candidates = found.filter(f => {
        const sName = f.schemeName.toLowerCase();
        return sName.includes(amcWord) && queryWords.slice(1).some(w => sName.includes(w));
      });
      if (candidates.length === 0) candidates = found.filter(f => f.schemeName.toLowerCase().includes(amcWord));

      const scored = candidates.map(scheme => {
        const sName = cleanAndNormalize(scheme.schemeName);
        let score = 0;

        queryWords.forEach(w => {
          if (sName.includes(w)) score += 15;
        });

        if (!hasIndex && sName.includes("index")) score -= 80;
        if (!hasEtf && sName.includes("etf")) score -= 80;
        if (!hasFof && (sName.includes("fof") || sName.includes("fund of fund"))) score -= 80;
        if (!hasLarge && sName.includes("large")) score -= 50;

        return { scheme, score };
      });

      scored.sort((a, b) => b.score - a.score);
      const topCandidates = scored.slice(0, 10);

      let best = null;
      let bestScore = -Infinity;

      for (const { scheme } of topCandidates) {
        let fullSchemeName = scheme.schemeName;
        try {
          const detailRes = await fetch(mfapiUrl(`mf/${scheme.schemeCode}`), { signal: AbortSignal.timeout(3000) });
          const detailData = await detailRes.json();
          if (detailData && detailData.meta && detailData.meta.scheme_name) {
            fullSchemeName = detailData.meta.scheme_name;
          }
        } catch (e) {}

        const fnNorm = cleanAndNormalize(fullSchemeName);
        let score = 0;

        queryWords.forEach(w => {
          if (fnNorm.includes(w)) score += 15;
        });

        if (!hasIndex && fnNorm.includes("index")) score -= 80;
        if (!hasEtf && fnNorm.includes("etf")) score -= 80;
        if (!hasFof && (fnNorm.includes("fof") || fnNorm.includes("fund of fund"))) score -= 80;
        if (!hasLarge && fnNorm.includes("large")) score -= 50;

        const sHasDirect = fnNorm.includes("direct");
        const sHasRegular = fnNorm.includes("regular");
        const sHasGrowth = fnNorm.includes("growth");
        const sHasIdcw = fnNorm.includes("idcw") || fnNorm.includes("dividend");

        if (isDirect) {
          if (sHasDirect) score += 70;
          if (sHasRegular) score -= 60;
        } else {
          if (sHasRegular) score += 70;
          if (sHasDirect) score -= 60;
        }

        if (isGrowth) {
          if (sHasGrowth) score += 40;
          if (sHasIdcw) score -= 40;
        } else {
          if (sHasIdcw) score += 40;
          if (sHasGrowth) score -= 40;
        }

        if (score > bestScore) {
          bestScore = score;
          best = { schemeCode: scheme.schemeCode, schemeName: fullSchemeName };
        }
      }

      if (best && !isConfidentMfMatch(query, best.schemeName)) {
        console.warn(`[MF] "${query}" only fuzzily matched "${best.schemeName}" — not used (add the ISIN or scheme code to this fund).`);
        best = null;
      }

      if (best) {
        cache[query] = {
          schemeCode: best.schemeCode,
          schemeName: best.schemeName
        };
      }
    }
    
    saveFundCodesCache(cache);
  } catch (err) {
    console.error("Failed to resolve scheme codes:", err);
    toast("Failed to resolve mutual fund codes. Using cached details.");
  }
  return cache;
}

function generateUUID() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buffer = new Uint8Array(16);
    crypto.getRandomValues(buffer);
    buffer[6] = (buffer[6] & 0x0f) | 0x40;
    buffer[8] = (buffer[8] & 0x3f) | 0x80;
    const hex = Array.from(buffer).map((b) => b.toString(16).padStart(2, "0"));
    return (
      hex.slice(0, 4).join("") +
      "-" +
      hex.slice(4, 6).join("") +
      "-" +
      hex.slice(6, 8).join("") +
      "-" +
      hex.slice(8, 10).join("") +
      "-" +
      hex.slice(10, 16).join("")
    );
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Mutual Fund API Cache & Resolver Utilities
// NAVs refresh if: forced, or cache is older than 4 hours, or the stored NAV date differs from today
const MF_CACHE_EXPIRY = 4 * 60 * 60 * 1000; // 4 hours (was 12 — reduced so same-day NAV updates are picked up)

function getTodayDateStr() {
  // Returns DD-MM-YYYY matching mfapi.in date format
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${d.getFullYear()}`;
}

function isNavStale(cached) {
  if (!cached) return true;
  // Stale if older than MF_CACHE_EXPIRY
  if (Date.now() - (cached.timestamp || 0) > MF_CACHE_EXPIRY) return true;
  // Stale if today's date doesn't match cached nav date (new trading day)
  // NAVs are published after ~9 PM IST for that day's close
  const todayStr = getTodayDateStr();
  if (cached.date && cached.date !== todayStr) {
    // Only force-refresh after 9 PM IST (3:30 PM UTC)
    const nowIST = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    if (nowIST.getHours() >= 21) return true; // After 9 PM IST, today's NAV is available
  }
  return false;
}

/** "24-12-2026" -> 20261224, so NAV dates can be compared; 0 when unknown. */
const navDayNumber = (d) => { const m = /^(\d\d)-(\d\d)-(\d{4})$/.exec(String(d || "")); return m ? Number(m[3] + m[2] + m[1]) : 0; };

/** Puts a fetched NAV on a fund row. The cloud run reads AMFI's official list, so a newer price already there is never replaced by an older one. */
function applyNavToRow(item, got) {
  if (!(toNumber(item.latestNav) > 0 && navDayNumber(item.navDate) > navDayNumber(got.date))) {
    const sameDay = Boolean(got.date) && item.navDate === got.date;
    item.latestNav = got.nav;
    item.navDate = got.date || null;
    item.navFetchedAt = got.timestamp || 0;
    item.prevNav = got.prevNav || (sameDay && toNumber(item.prevNav) > 0 ? item.prevNav : null);
  }
  item.currentValue = toNumber(item.units) * toNumber(item.latestNav);
}

function updateMutualFundsFromCache() {
  const codesCache = getFundCodesCache();
  const navCache = getNavCache();

  state.mutualFunds.forEach(item => {
    const cachedCodeObj = codesCache[item.fundName];
    if (cachedCodeObj) {
      const cachedNavObj = navCache[cachedCodeObj.schemeCode];
      if (cachedNavObj) {
        applyNavToRow(item, cachedNavObj);
      }
    }
  });
}

function getNavCache() {
  try {
    return JSON.parse(localStorage.getItem("lifeLedgerNavCache:v1") || "{}");
  } catch {
    return {};
  }
}

function saveNavCache(cache) {
  try {
    localStorage.setItem("lifeLedgerNavCache:v1", JSON.stringify(cache));
  } catch (e) {
    console.warn("Failed to write NAV cache:", e);
  }
}


let lastMfUnresolved = [];

async function refreshMutualFundNAVs(force = false, silent = false) {
  if (!state.mutualFunds || state.mutualFunds.length === 0) return 0;

  const isinMap = {
    "INF194KB1AL4": 147946,
    "INF179K01UT0": 118955,
    "INF789F01XA0": 120716,
    "INF247L01445": 127042,
    "INF247L01411": 127039,
    "INF247L01437": 127040,
    "INF247L01460": 127044,
    "INF277KA1CU2": 153055,
    "INF251K01TY9": 152931,
    "INF204K01I50": 118759,
    "INF879O01027": 122639,
    "INF966L01689": 120828,
    "INF846K01EW2": 120503,
    "INF966L01986": 120847, // Quant ELSS Tax Saver Direct Growth!
    "INF277KA1CO5": 152951,
    "INF666M01IL4": 152770,
    "INF109K015K4": 120334  // ICICI Prudential Multi Asset Allocation Fund!
  };

  state.mutualFunds.forEach(item => {
    if (item.isin && isinMap[String(item.isin).toUpperCase()]) {
      item.schemeCode = isinMap[String(item.isin).toUpperCase()];
    }
  });

  // Resolve a scheme code for every fund, cheapest first, and remember it on the fund:
  // 1) built-in overrides / earlier results (instant)  2) AMFI exact/strict match via proxy  3) guarded fuzzy search
  const namesWithoutCode = () => [...new Set(state.mutualFunds.filter(item => !item.schemeCode && !item.amfiCode).map(item => item.fundName).filter(Boolean))];
  const adoptCodes = (cacheObj) => state.mutualFunds.forEach(item => {
    if (!item.schemeCode && !item.amfiCode && cacheObj[item.fundName]?.schemeCode) item.schemeCode = cacheObj[item.fundName].schemeCode;
  });
  let codesCache = await resolveSchemeCodes(namesWithoutCode(), { offlineOnly: true });
  adoptCodes(codesCache);
  lastMfUnresolved = await resolveMissingMfCodes().catch(() => []);
  if (namesWithoutCode().length > 0) {
    codesCache = await resolveSchemeCodes(namesWithoutCode());
    adoptCodes(codesCache);
  }
  const schemeEntries = [];
  const seenCodes = new Set();

  state.mutualFunds.forEach(item => {
    let code = item.schemeCode || item.amfiCode || (item.isin && isinMap[String(item.isin).toUpperCase()]);
    if (!code) {
      code = codesCache[item.fundName]?.schemeCode;
    }
    if (code) {
      const codeNum = parseInt(code, 10);
      if (codeNum && !seenCodes.has(codeNum)) {
        seenCodes.add(codeNum);
        schemeEntries.push({ name: item.fundName || String(codeNum), code: codeNum });
      }
    }
  });

  if (schemeEntries.length === 0) return 0;

  try {
    const navCache = getNavCache();
    const now = Date.now();
    let updatedCount = 0;

    const needsFetch = force || schemeEntries.some(e => isNavStale(navCache[e.code]));
    if (needsFetch && !silent) toast('Refreshing mutual fund NAVs from mfapi.in…');

    const fetchPromises = schemeEntries.map(async ({ name, code }) => {
      const cached = navCache[code];
      if (!force && !isNavStale(cached)) return;

      try {
        const response = await fetch(mfapiUrl(`mf/${code}`), { signal: AbortSignal.timeout(5000) });
        if (!response.ok) return;
        const json = await response.json();

        if (json && json.status === 'SUCCESS' && Array.isArray(json.data) && json.data[0]) {
          const todayEntry = json.data[0];
          const prevEntry = json.data[1] || null;

          navCache[code] = {
            nav: toNumber(todayEntry.nav),
            date: todayEntry.date,
            prevNav: prevEntry ? toNumber(prevEntry.nav) : null,
            prevDate: prevEntry ? prevEntry.date : null,
            timestamp: now,
          };
          updatedCount += 1;
          fetchHistoricalNAV(code).catch(() => {});
        }
      } catch (e) {
        console.warn(`Failed to fetch NAV for ${code} (${name}):`, e);
      }
    });

    await Promise.allSettled(fetchPromises);

    if (updatedCount > 0 || force) {
      saveNavCache(navCache);
      if (needsFetch && !silent) {
        toast(updatedCount > 0 ? `✓ Updated ${updatedCount} NAV${updatedCount > 1 ? 's' : ''} from mfapi.in` : 'NAVs are already up to date.');
      }

      state.mutualFunds.forEach(item => {
        let schemeCode = item.schemeCode || item.amfiCode || (item.isin && isinMap[String(item.isin).toUpperCase()]);
        if (!schemeCode) {
          schemeCode = codesCache[item.fundName]?.schemeCode;
        }
        if (schemeCode) {
          const cachedNavObj = navCache[schemeCode];
          if (cachedNavObj) {
            applyNavToRow(item, cachedNavObj);
          }
        }
      });
      await saveData(true);
      renderMutualFundsPanel();
    }
    return updatedCount;
  } catch (err) {
    console.error('Failed to refresh mutual fund NAVs:', err);
    if (!silent) toast('⚠ NAV refresh failed — showing cached values.');
    return 0;
  }
}

function openMfReconciliationModal() {
  const modal = document.getElementById("mfReconcileModal");
  const container = document.getElementById("mfReconcileContent");
  if (!modal || !container) return;

  const codesCache = getFundCodesCache();
  const navCache = getNavCache();

  const groups = {};
  (state.mutualFunds || []).forEach(item => {
    let schemeCode = item.schemeCode || item.amfiCode;
    if (!schemeCode && item.isin) {
      const match = Object.values(CANONICAL_MF_SCHEME_MAP).find(c => c.isin && c.isin.toUpperCase() === String(item.isin).toUpperCase());
      if (match) schemeCode = match.schemeCode;
    }
    if (!schemeCode) {
      schemeCode = codesCache[item.fundName]?.schemeCode;
    }

    const key = `${schemeCode || item.fundName}|${item.owner || 'Me'}`;
    if (!groups[key]) {
      groups[key] = {
        fundName: item.fundName,
        schemeCode: schemeCode || 'Unresolved',
        isin: item.isin || CANONICAL_MF_SCHEME_MAP[schemeCode]?.isin || '—',
        owner: item.owner || 'Me',
        txns: [],
        latestNav: item.latestNav || navCache[schemeCode]?.nav || 0,
        navDate: item.navDate || navCache[schemeCode]?.date || '—',
        isStale: navCache[schemeCode]?.isStale || false
      };
    }
    groups[key].txns.push(item);
  });

  let html = `
    <table style="width:100%;font-size:0.78rem;border-collapse:collapse;">
      <thead>
        <tr style="border-bottom:2px solid var(--border);text-align:left;">
          <th style="padding:6px;">Owner</th>
          <th style="padding:6px;">Fund Name</th>
          <th style="padding:6px;">Code / ISIN</th>
          <th style="padding:6px;text-align:right;">Units</th>
          <th style="padding:6px;text-align:right;">Invested</th>
          <th style="padding:6px;text-align:right;">Latest NAV</th>
          <th style="padding:6px;text-align:right;">Current Value</th>
          <th style="padding:6px;text-align:center;">Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  let grandInvested = 0;
  let grandCurrent = 0;

  Object.values(groups).forEach(g => {
    const basis = calcMfCostBasis(g.txns);
    const units = basis.netUnits;
    const invested = basis.invested;
    const nav = g.latestNav || 0;
    const curVal = units * nav;

    grandInvested += invested;
    grandCurrent += curVal;

    const isOK = g.schemeCode !== 'Unresolved' && nav > 0 && !g.isStale;
    const statusBadge = isOK
      ? `<span style="background:rgba(34,197,94,0.15);color:#22c55e;padding:2px 8px;border-radius:12px;font-weight:600;">✓ Reconciled</span>`
      : `<span style="background:rgba(239,68,68,0.15);color:#ef4444;padding:2px 8px;border-radius:12px;font-weight:600;">⚠ Review</span>`;

    html += `
      <tr style="border-bottom:1px solid var(--border);">
        <td style="padding:6px;font-weight:600;">${escapeHTML(g.owner)}</td>
        <td style="padding:6px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHTML(g.fundName)}">
          ${escapeHTML(g.fundName)}
        </td>
        <td style="padding:6px;font-family:monospace;font-size:0.72rem;opacity:0.8;">
          ${g.schemeCode}<br><span style="opacity:0.6">${g.isin}</span>
        </td>
        <td style="padding:6px;text-align:right;font-family:monospace;">${units.toFixed(3)}</td>
        <td style="padding:6px;text-align:right;">${formatINR(invested)}</td>
        <td style="padding:6px;text-align:right;font-family:monospace;">${nav > 0 ? formatINR(nav) : '—'}<br><span style="font-size:0.68rem;opacity:0.6">${g.navDate}</span></td>
        <td style="padding:6px;text-align:right;font-weight:600;">${formatINR(curVal)}</td>
        <td style="padding:6px;text-align:center;">${statusBadge}</td>
      </tr>
    `;
  });

  html += `
      </tbody>
      <tfoot>
        <tr style="border-top:2px solid var(--border);font-weight:700;">
          <td colspan="4" style="padding:8px;">FAMILY TOTAL</td>
          <td style="padding:8px;text-align:right;">${formatINR(grandInvested)}</td>
          <td></td>
          <td style="padding:8px;text-align:right;color:var(--primary);font-size:0.9rem;">${formatINR(grandCurrent)}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  `;

  container.innerHTML = html;
  modal.hidden = false;
}

function calculateXIRR(cashFlows) {
  if (!cashFlows || cashFlows.length < 2) return 0;
  
  const cleaned = cashFlows
    .map(cf => ({
      date: new Date(cf.date),
      amount: Number(cf.amount)
    }))
    .filter(cf => !isNaN(cf.date.getTime()) && !isNaN(cf.amount) && cf.amount !== 0);
    
  if (cleaned.length < 2) return 0;
  
  cleaned.sort((a, b) => a.date - b.date);
  const d1 = cleaned[0].date;
  
  let hasPositive = false;
  let hasNegative = false;
  for (const cf of cleaned) {
    if (cf.amount > 0) hasPositive = true;
    if (cf.amount < 0) hasNegative = true;
  }
  if (!hasPositive || !hasNegative) return 0;
  
  const years = cleaned.map(cf => (cf.date - d1) / (1000 * 60 * 60 * 24 * 365));
  
  function f(r) {
    let sum = 0;
    for (let i = 0; i < cleaned.length; i++) {
      const cf = cleaned[i];
      const t = years[i];
      const divisor = Math.pow(Math.max(1e-4, 1 + r), t);
      sum += cf.amount / divisor;
    }
    return sum;
  }
  
  function df(r) {
    let sum = 0;
    for (let i = 0; i < cleaned.length; i++) {
      const cf = cleaned[i];
      const t = years[i];
      if (t === 0) continue;
      const divisor = Math.pow(Math.max(1e-4, 1 + r), t + 1);
      sum += -t * cf.amount / divisor;
    }
    return sum;
  }
  
  let r = 0.1;
  const maxIterations = 100;
  const tolerance = 1e-6;
  
  for (let i = 0; i < maxIterations; i++) {
    const val = f(r);
    const deriv = df(r);
    if (Math.abs(deriv) < 1e-12) break;
    
    const nextR = r - val / deriv;
    if (isNaN(nextR) || !isFinite(nextR)) break;
    
    if (Math.abs(nextR - r) < tolerance) {
      const result = nextR * 100;
      return isNaN(result) || !isFinite(result) ? 0 : result;
    }
    r = r + Math.max(-0.5, Math.min(0.5, nextR - r));
  }
  
  // Bisection fallback
  let low = -0.999;
  let high = 5.0;
  let valLow = f(low);
  let valHigh = f(high);
  
  if (valLow * valHigh > 0) {
    let found = false;
    for (let h = 5.0; h <= 100.0; h *= 2) {
      const val = f(h);
      if (val * valLow < 0) {
        high = h;
        valHigh = val;
        found = true;
        break;
      }
    }
    if (!found) {
      for (let l = -0.9; l > -0.999999; l = -1 + (1 + l) * 0.1) {
        const val = f(l);
        if (val * valHigh < 0) {
          low = l;
          valLow = val;
          found = true;
          break;
        }
      }
    }
  }
  
  if (f(low) * f(high) <= 0) {
    for (let i = 0; i < 100; i++) {
      const mid = (low + high) / 2;
      const valMid = f(mid);
      if (Math.abs(valMid) < tolerance || (high - low) < tolerance) {
        const result = mid * 100;
        return isNaN(result) || !isFinite(result) ? 0 : result;
      }
      if (valMid * f(low) < 0) {
        high = mid;
      } else {
        low = mid;
      }
    }
  }
  
  // Fallback to simple ROI
  const totalInvested = cleaned.reduce((sum, cf) => cf.amount < 0 ? sum - cf.amount : sum, 0);
  const totalReceived = cleaned.reduce((sum, cf) => cf.amount > 0 ? sum + cf.amount : sum, 0);
  if (totalInvested > 0) {
    const result = ((totalReceived - totalInvested) / totalInvested) * 100;
    return isNaN(result) || !isFinite(result) ? 0 : result;
  }
  return 0;
}

function isTargetDashboardMonth(dateValue) {
  const date = parseCalendarDate(dateValue);
  if (!date) return false;
  const key = monthKey(date);
  const targetKey = activeDashboardMonth || monthKey(new Date());
  return key === targetKey;
}

function listDashboardMonths() {
  const months = new Set();
  
  // Populate from income
  state.income.forEach((item) => {
    const key = toMonthKey(item.date);
    if (key) months.add(key);
  });
  
  // Populate from expenses
  state.expenses.forEach((item) => {
    const key = toMonthKey(item.date);
    if (key) months.add(key);
  });
  
  // Always ensure current month is in options as a fallback
  months.add(monthKey(new Date()));
  
  return [...months].sort().reverse();
}

let dashboardMonthsSignature = "";
const dashboardMonthFormat = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });

function renderDashboardPeriodSelector() {
  const select = document.getElementById("dashboardMonthSelect");
  if (!select) return;

  const months = listDashboardMonths();
  // Rebuild the options only when the list of months actually changed (this runs on every render).
  const signature = months.join(",");
  if (signature !== dashboardMonthsSignature || select.options.length !== months.length) {
    dashboardMonthsSignature = signature;
    const frag = document.createDocumentFragment();
    months.forEach((key) => {
      const option = document.createElement("option");
      option.value = key;
      const [year, month] = key.split("-").map(Number);
      option.textContent = dashboardMonthFormat.format(new Date(year, month - 1, 1));
      frag.append(option);
    });
    select.replaceChildren(frag);
  }

  if (activeDashboardMonth && months.includes(activeDashboardMonth)) {
    select.value = activeDashboardMonth;
  } else {
    const currentKey = monthKey(new Date());
    if (months.includes(currentKey)) {
      activeDashboardMonth = currentKey;
    } else {
      activeDashboardMonth = months[0] || currentKey;
    }
    select.value = activeDashboardMonth;
  }
}

function bindDashboard() {
  document.getElementById("dashboardMonthSelect")?.addEventListener("change", (event) => {
    activeDashboardMonth = event.target.value;
    renderMetrics();
    renderExpenseMix();
  });
}

function bindGoals() {
  const searchInput = document.getElementById("goalSearchInput");
  const categoryFilter = document.getElementById("goalCategoryFilter");
  const ownerFilter = document.getElementById("goalOwnerFilter");
  const statusFilter = document.getElementById("goalStatusFilter");
  const sortSelector = document.getElementById("goalSortSelector");

  const listener = () => renderGoals();
  const goalSearchListener = debounce(() => renderGoals(), 150);

  searchInput?.addEventListener("input", goalSearchListener);
  categoryFilter?.addEventListener("change", listener);
  ownerFilter?.addEventListener("change", listener);
  statusFilter?.addEventListener("change", listener);
  sortSelector?.addEventListener("change", listener);

  document.getElementById("goalsSheetImportBtn")?.addEventListener("click", importSheetGoals);

  // Click handler to redirect dashboard link to goals panel
  document.getElementById("dashboardGoalPanel")?.addEventListener("click", () => {
    document.querySelector('.nav-item[data-view="goals"]')?.click();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ═════════════════════════════════════════════════════════════════
// SMART INSIGHTS — Historical NAV analysis engine
// ═════════════════════════════════════════════════════════════════

const MF_HISTORY_CACHE_KEY = 'mfNavHistory:v1';
const MF_HISTORY_TTL = 24 * 60 * 60 * 1000; // 24 hours

function getMfHistoryCache() {
  try { return JSON.parse(localStorage.getItem(MF_HISTORY_CACHE_KEY) || '{}'); }
  catch { return {}; }
}
function saveMfHistoryCache(cache) {
  try { localStorage.setItem(MF_HISTORY_CACHE_KEY, JSON.stringify(cache)); } catch {}
}

async function fetchHistoricalNAV(schemeCode) {
  const cache = getMfHistoryCache();
  const cached = cache[schemeCode];
  if (cached && (Date.now() - cached.timestamp) < MF_HISTORY_TTL && cached.data?.length > 10) {
    return cached.data.filter(d => d.nav > 0);
  }
  try {
    const res = await fetch(mfapiUrl(`mf/${schemeCode}`));
    if (!res.ok) return cached?.data || [];
    const json = await res.json();
    if (json?.status === 'SUCCESS' && Array.isArray(json.data) && json.data.length > 0) {
      // Parse and sort oldest-first
      const parsed = json.data.map(d => ({
        date: parseNavDate(d.date),
        nav: parseFloat(d.nav)
      })).filter(d => d.date && d.nav > 0).reverse();
      cache[schemeCode] = { data: parsed, timestamp: Date.now() };
      saveMfHistoryCache(cache);
      return parsed;
    }
  } catch (e) { console.warn(`fetchHistoricalNAV(${schemeCode}) failed:`, e); }
  return cached?.data || [];
}

function parseNavDate(dateStr) {
  // DD-MM-YYYY to Date
  const [d, m, y] = dateStr.split('-').map(Number);
  if (!d || !m || !y) return null;
  return new Date(y, m - 1, d);
}

// ── Technical Indicators ────────────────────────────────────────

function computeSMA(data, period) {
  if (data.length < period) return null;
  const slice = data.slice(-period);
  return slice.reduce((s, d) => s + d.nav, 0) / period;
}

function computeRSI(data, period = 14) {
  if (data.length < period + 1) return null;
  const recent = data.slice(-(period + 1));
  let gains = 0, losses = 0;
  for (let i = 1; i < recent.length; i++) {
    const change = recent[i].nav - recent[i - 1].nav;
    if (change > 0) gains += change;
    else losses -= change;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function computeCAGR(startNav, endNav, years) {
  if (!startNav || startNav <= 0 || !endNav || years <= 0) return null;
  return (Math.pow(endNav / startNav, 1 / years) - 1) * 100;
}

function computeMaxDrawdown(data) {
  if (data.length < 2) return 0;
  let peak = data[0].nav;
  let maxDd = 0;
  for (const d of data) {
    if (d.nav > peak) peak = d.nav;
    const dd = (peak - d.nav) / peak;
    if (dd > maxDd) maxDd = dd;
  }
  return maxDd * 100;
}

function computeVolatility(data, days = 30) {
  if (data.length < days + 1) return null;
  const recent = data.slice(-(days + 1));
  const returns = [];
  for (let i = 1; i < recent.length; i++) {
    returns.push((recent[i].nav - recent[i - 1].nav) / recent[i - 1].nav);
  }
  const mean = returns.reduce((s, r) => s + r, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / returns.length;
  return Math.sqrt(variance) * Math.sqrt(252) * 100; // Annualized
}

function computeConsistency(data) {
  // % of rolling 1-year windows where return > 8%
  if (data.length < 252) return null;
  let good = 0, total = 0;
  for (let i = 252; i < data.length; i++) {
    const startNav = data[i - 252].nav;
    const endNav = data[i].nav;
    const ret = ((endNav - startNav) / startNav) * 100;
    if (ret > 8) good++;
    total++;
  }
  return total > 0 ? (good / total) * 100 : null;
}

function computeNavVs30dAvg(data) {
  if (data.length < 30) return null;
  const avg = data.slice(-30).reduce((s, d) => s + d.nav, 0) / 30;
  const current = data[data.length - 1].nav;
  return ((current - avg) / avg) * 100;
}

function computeFundInsights(navHistory) {
  const result = {
    cagr1y: null, cagr3y: null, cagr5y: null,
    maxDrawdown: 0,
    sma50: null, sma200: null,
    rsi14: null,
    volatility30d: null,
    consistencyScore: null,
    navVs30d: null,
    signalScore: 0,
    signal: 'hold',
    signalLabel: 'Hold · Continue SIP',
    reasons: []
  };
  if (!navHistory || navHistory.length < 30) {
    result.reasons.push('Insufficient data for analysis (need 30+ trading days)');
    return result;
  }

  const currentNav = navHistory[navHistory.length - 1].nav;
  const len = navHistory.length;
  let score = 0;
  const reasons = [];

  // CAGR
  if (len >= 252) {
    result.cagr1y = computeCAGR(navHistory[len - 252].nav, currentNav, 1);
    if (result.cagr1y !== null) {
      if (result.cagr1y > 15) { score += 1; reasons.push(`Strong 1-year return of ${result.cagr1y.toFixed(1)}%`); }
      else if (result.cagr1y < 0) { score -= 1; reasons.push(`Negative 1-year return of ${result.cagr1y.toFixed(1)}%`); }
    }
  }
  if (len >= 756) {
    result.cagr3y = computeCAGR(navHistory[len - 756].nav, currentNav, 3);
    if (result.cagr3y !== null) {
      if (result.cagr3y > 15) { score += 2; reasons.push(`Excellent 3-year CAGR of ${result.cagr3y.toFixed(1)}%`); }
      else if (result.cagr3y < 5) { score -= 2; reasons.push(`Weak 3-year CAGR of only ${result.cagr3y.toFixed(1)}%`); }
    }
  }
  if (len >= 1260) {
    result.cagr5y = computeCAGR(navHistory[len - 1260].nav, currentNav, 5);
  }

  // Max Drawdown
  result.maxDrawdown = computeMaxDrawdown(navHistory);
  if (result.maxDrawdown > 30) { score -= 1; reasons.push(`High max drawdown of ${result.maxDrawdown.toFixed(1)}%`); }

  // SMA Crossover
  result.sma50 = computeSMA(navHistory, 50);
  result.sma200 = computeSMA(navHistory, 200);
  if (result.sma50 && result.sma200) {
    if (currentNav > result.sma200) { score += 1; reasons.push('NAV is above 200-day moving average (uptrend)'); }
    else { score -= 1; reasons.push('NAV is below 200-day moving average (downtrend)'); }
    if (result.sma50 > result.sma200) { score += 1; reasons.push('Golden cross: 50-day SMA above 200-day SMA'); }
    else { score -= 1; reasons.push('Death cross: 50-day SMA below 200-day SMA'); }
  }

  // RSI
  result.rsi14 = computeRSI(navHistory);
  if (result.rsi14 !== null) {
    if (result.rsi14 < 30) { score += 2; reasons.push(`RSI at ${result.rsi14.toFixed(0)} — oversold territory (potential buy signal)`); }
    else if (result.rsi14 < 40) { score += 1; reasons.push(`RSI at ${result.rsi14.toFixed(0)} — approaching oversold`); }
    else if (result.rsi14 > 70) { score -= 1; reasons.push(`RSI at ${result.rsi14.toFixed(0)} — overbought territory`); }
  }

  // Volatility
  result.volatility30d = computeVolatility(navHistory, 30);
  if (result.volatility30d !== null && result.volatility30d > 25) {
    score -= 1;
    reasons.push(`High 30-day volatility at ${result.volatility30d.toFixed(1)}% annualized`);
  }

  // Consistency
  result.consistencyScore = computeConsistency(navHistory);
  if (result.consistencyScore !== null) {
    if (result.consistencyScore > 70) { score += 1; reasons.push(`${result.consistencyScore.toFixed(0)}% of 1-year periods delivered 8%+ returns`); }
    else if (result.consistencyScore < 40) { score -= 1; reasons.push(`Only ${result.consistencyScore.toFixed(0)}% of 1-year periods delivered 8%+ returns`); }
  }

  // NAV vs 30d average
  result.navVs30d = computeNavVs30dAvg(navHistory);
  if (result.navVs30d !== null) {
    if (result.navVs30d <= -5) { score += 2; reasons.push(`NAV is ${Math.abs(result.navVs30d).toFixed(1)}% below its 30-day average — potential entry point`); }
    else if (result.navVs30d <= -2) { score += 1; reasons.push(`NAV is ${Math.abs(result.navVs30d).toFixed(1)}% below its 30-day average`); }
    else if (result.navVs30d >= 5) { score -= 1; reasons.push(`NAV is ${result.navVs30d.toFixed(1)}% above its 30-day average — consider waiting for a dip`); }
  }

  // Final signal
  result.signalScore = score;
  if (score >= 4) { result.signal = 'invest'; result.signalLabel = 'Invest More'; }
  else if (score >= 1) { result.signal = 'hold'; result.signalLabel = 'Hold · Continue SIP'; }
  else if (score >= -1) { result.signal = 'caution'; result.signalLabel = 'Caution · Avoid Lump Sum'; }
  else { result.signal = 'exit'; result.signalLabel = 'Review · Consider Exit'; }

  result.reasons = reasons;
  return result;
}

// ── NAV Timing Badge HTML ───────────────────────────────────────
function getNavTimingBadgeHtml(navVs30d) {
  if (navVs30d === null) return '';
  if (navVs30d <= -5) return '<span class="nav-timing-badge badge-low">▼ Low · Invest</span>';
  if (navVs30d <= -2) return '<span class="nav-timing-badge badge-below">▼ Below Avg</span>';
  if (navVs30d <= 2)  return '<span class="nav-timing-badge badge-fair">● Fair</span>';
  if (navVs30d <= 5)  return '<span class="nav-timing-badge badge-above">▲ Above Avg</span>';
  return '<span class="nav-timing-badge badge-high">▲ High · Wait</span>';
}

// ── Sparkline Drawing ───────────────────────────────────────────
function drawSparkline(canvas, navData, sma50Arr, sma200Arr) {
  if (!canvas || !navData || navData.length < 2) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.offsetWidth;
  const h = canvas.offsetHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const allNavs = navData.map(d => d.nav);
  const min = Math.min(...allNavs) * 0.998;
  const max = Math.max(...allNavs) * 1.002;
  const range = max - min || 1;

  const toX = (i) => (i / (navData.length - 1)) * w;
  const toY = (v) => h - ((v - min) / range) * (h - 4) - 2;

  // Fill area under NAV line
  ctx.beginPath();
  ctx.moveTo(toX(0), h);
  navData.forEach((d, i) => ctx.lineTo(toX(i), toY(d.nav)));
  ctx.lineTo(toX(navData.length - 1), h);
  ctx.closePath();
  const isDark = document.body.dataset.theme === 'dark';
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, isDark ? 'rgba(59,130,246,0.15)' : 'rgba(23,107,91,0.1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fill();

  // NAV line
  ctx.beginPath();
  navData.forEach((d, i) => { i === 0 ? ctx.moveTo(toX(i), toY(d.nav)) : ctx.lineTo(toX(i), toY(d.nav)); });
  ctx.strokeStyle = isDark ? '#3b82f6' : '#176b5b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // SMA 50 line (yellow)
  if (sma50Arr && sma50Arr.length > 1) {
    const offset = navData.length - sma50Arr.length;
    ctx.beginPath();
    sma50Arr.forEach((v, i) => { i === 0 ? ctx.moveTo(toX(i + offset), toY(v)) : ctx.lineTo(toX(i + offset), toY(v)); });
    ctx.strokeStyle = 'rgba(234,179,8,0.6)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // SMA 200 line (cyan)
  if (sma200Arr && sma200Arr.length > 1) {
    const offset = navData.length - sma200Arr.length;
    ctx.beginPath();
    sma200Arr.forEach((v, i) => { i === 0 ? ctx.moveTo(toX(i + offset), toY(v)) : ctx.lineTo(toX(i + offset), toY(v)); });
    ctx.strokeStyle = 'rgba(6,182,212,0.6)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function computeSMAArray(data, period) {
  const arr = [];
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += data[j].nav;
    arr.push(sum / period);
  }
  return arr;
}

// ── Render Smart Insights Panel ─────────────────────────────────
async function renderMfInsightsPanel() {
  const panel = document.getElementById('mfInsightsPanel');
  if (!panel) return;

  // Show loading
  panel.innerHTML = `
    <div class="mf-insights-loading">
      <div class="spinner-dot"></div>
      <div class="spinner-dot"></div>
      <div class="spinner-dot"></div>
      <span>Analyzing fund performance…</span>
    </div>`;

  const uniqueNames = [...new Set(state.mutualFunds
    .filter(t => matchHoldingsOwner(t.owner, activeHoldingsOwner))
    .map(t => t.fundName)
    .filter(Boolean))];

  if (uniqueNames.length === 0) {
    panel.innerHTML = `<div style="padding:32px;text-align:center;color:var(--muted)">No mutual funds to analyze for ${activeHoldingsOwner}.</div>`;
    return;
  }

  // the code already kept on the fund wins; only funds without one are looked up
  const kept = {};
  state.mutualFunds.forEach((t) => { const code = t.schemeCode || t.amfiCode; if (code && !kept[t.fundName]) kept[t.fundName] = { schemeCode: parseInt(code, 10) }; });
  const unknown = uniqueNames.filter((n) => !kept[n]);
  const codesCache = { ...(unknown.length ? await resolveSchemeCodes(unknown).catch(() => getFundCodesCache()) : {}), ...kept };
  const cards = [];

  for (const fundName of uniqueNames) {
    const codeObj = codesCache[fundName];
    if (!codeObj?.schemeCode) {
      cards.push({ fundName, error: 'Scheme code not resolved' });
      continue;
    }

    try {
      const history = await fetchHistoricalNAV(codeObj.schemeCode);
      if (!history || history.length < 10) {
        cards.push({ fundName, error: 'Not enough historical data' });
        continue;
      }

      const insights = computeFundInsights(history);

      // Get 1-year slice for sparkline
      const oneYearData = history.slice(-252);
      const sma50 = computeSMAArray(oneYearData, 50);
      const sma200 = history.length >= 200 ? computeSMAArray(history.slice(-452), 200).slice(-oneYearData.length) : [];

      // Calculate fund's invested + current for the selected owner
      const fundTxns = state.mutualFunds.filter(t => t.fundName === fundName && matchHoldingsOwner(t.owner, activeHoldingsOwner));
      // the same average-cost basis as the holdings list: a sale takes units and cost away, it is never added as a buy
      const { invested: totalInvested, netUnits: totalUnits } = calcMfCostBasis(fundTxns);
      const latestNav = history[history.length - 1].nav;
      const currentValue = totalUnits * latestNav;

      cards.push({
        fundName, insights, oneYearData, sma50, sma200,
        totalInvested, currentValue, totalUnits, latestNav
      });
    } catch (e) {
      cards.push({ fundName, error: e.message });
    }

    // Small delay between fetches
    await new Promise(r => setTimeout(r, 60));
  }

  // Sort by signal score descending (best signals first)
  cards.sort((a, b) => (b.insights?.signalScore || -99) - (a.insights?.signalScore || -99));

  let html = '<div class="insights-grid">';

  for (const card of cards) {
    if (card.error) {
      html += `
        <article class="insight-card" style="opacity: 0.7;">
          <div class="insight-card-header">
            <div class="fund-name" title="${escapeHTML(card.fundName)}">${escapeHTML(card.fundName)}</div>
            <span class="signal-badge signal-caution">No Data</span>
          </div>
          <div style="padding: 24px; text-align: center; color: var(--muted); font-size: 0.8rem;">
            ${escapeHTML(card.error)}
          </div>
        </article>
      `;
      continue;
    }

    const ins = card.insights;
    const signalClass = `signal-${ins.signal}`;
    const valueGainClass = (card.currentValue - card.totalInvested) >= 0 ? 'positive' : 'negative';

    html += `
      <article class="insight-card">
        <div class="insight-card-header">
          <div class="fund-name" title="${escapeHTML(card.fundName)}">${escapeHTML(card.fundName)}</div>
          <span class="signal-badge ${signalClass}">${ins.signalLabel}</span>
        </div>
        <div class="insight-sparkline">
          <canvas data-fund="${escapeHTML(card.fundName)}"></canvas>
        </div>
        <div class="insight-metrics">
          <div class="insight-metric-cell">
            <div class="metric-label">Invested / Value</div>
            <div class="metric-value">${formatINR(card.totalInvested)} / <span class="${valueGainClass}">${formatINR(card.currentValue)}</span></div>
          </div>
          <div class="insight-metric-cell">
            <div class="metric-label">Latest NAV</div>
            <div class="metric-value">${formatINR(card.latestNav)} <span style="font-size:0.7em;opacity:0.6">${ins.navVs30d !== null ? `${ins.navVs30d >= 0 ? '+' : ''}${ins.navVs30d.toFixed(1)}% vs 30d avg` : ''}</span></div>
          </div>
          <div class="insight-metric-cell">
            <div class="metric-label">1Y / 3Y CAGR</div>
            <div class="metric-value">${ins.cagr1y !== null ? `${ins.cagr1y.toFixed(1)}%` : '—'} / ${ins.cagr3y !== null ? `${ins.cagr3y.toFixed(1)}%` : '—'}</div>
          </div>
          <div class="insight-metric-cell">
            <div class="metric-label">RSI / Volatility</div>
            <div class="metric-value">${ins.rsi14 !== null ? ins.rsi14.toFixed(0) : '—'} / ${ins.volatility30d !== null ? `${ins.volatility30d.toFixed(1)}%` : '—'}</div>
          </div>
        </div>
        <div class="insight-reasons">
          <div class="insight-reasons-title">Key Indicators</div>
          <ul>
            ${ins.reasons.length > 0 
              ? ins.reasons.map(r => `<li>${escapeHTML(r)}</li>`).join('') 
              : '<li>Fund performing within normal historical ranges. Continue regular investing.</li>'}
          </ul>
        </div>
      </article>
    `;
  }

  html += '</div>';
  
  html += `
    <div class="insight-disclaimer">
      <strong>Disclaimer</strong>: Smart Insights are generated using quantitative indicators (SMA, RSI, CAGR, volatility) computed from historical NAV data.
      They do NOT constitute financial advice. Always consult a qualified financial advisor before making investment decisions.
      Past performance does not guarantee future returns.
    </div>
  `;

  panel.innerHTML = html;

  // Draw sparklines after DOM is updated
  requestAnimationFrame(() => {
    for (const card of cards) {
      if (card.error) continue;
      const canvas = panel.querySelector(`canvas[data-fund="${CSS.escape(card.fundName)}"]`);
      if (canvas) drawSparkline(canvas, card.oneYearData, card.sma50, card.sma200);
    }
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    applyNavToRow,
    resolveSchemeCodes,
    liveGoals,
    goalsPlan,
    goalsPlanOptions,
    goalTrackedValue,
    __setStateForTest: (next) => { state = next; goalLiveCache.at = 0; },
    parseCSV,
    toNumber,
    generateUUID,
    todayISO,
    escapeHTML,
    normalizeOwner,
    normalizeHeaderKey,
    STOCK_HEADER_ALIASES,
    detectBrokerFromHeaders,
    parseBrokerStockCSV,
    parseInterviewTrackerCSV,
    mergeInterviewEntries,
    itvMapOutcomeToFeedback,
    itvParseImportDate,
    parseCSVDate,
    defaultStockHoldings,
    defaultUsStockHoldings,
    formatUSD,
    calcStockCostBasis,
    calcStockTotalValue,
    parseMasterHoldingsWorkbook,
    addSystemLog,
    matchHoldingsOwner,
    calcMfCostBasis,
    elssLock,
    advisorCardName,
    calculateXIRR,
    isRedemption,
    computeNavVs30dAvg,
    MASTER_ISIN_MAP,
    STOCK_EXCHANGE_TICKER_MAP,
    getExchangeTicker,
    getIsinMapping,
    resolveIsinOnline,
    resolveNseSymbol,
    autoResolveUnknownIsinStocks,
    saveResolvedIsin,
    calcCaloriesBurned,
    getActivityDefaults,
    repairPhantomSteps,
    goalNeedPerMonth,
    goalDone,
    goalProgressPct,
    payslipMonths,
    insightsPlan,
    findStepsEntryFor,
    calcCyclingSpeed,
    calcRunningPace,
    getAllUnifiedActivities,
    getTodayFitnessMetrics,
    buildFitnessLlmSummary,
    calculateStreak,
    getLatestBodyWeightKg,
    normalizeData,
    parseStockProxyPrice,
    STOCK_PROXY_URL_KEY,
    refreshAllLivePrices,
    refreshStockPrices,
    refreshUsStockPrices,
    refreshMutualFundNAVs,
    fetchLiveGoldPrice,
    recalculateGoldHoldingsValues,
    checkAndRunAutoRefresh,
    initBrokerAutoRefresh,
    updateUsStocksFromCache,
    fetchUsStockPriceFallback,
    persist,
    recordDailyNetWorthSnapshot,
    calculatePortfolio1DayChange,
    isNetWorthClassSettled,
    isConfidentMfMatch,
    saveStockPriceCache,
    getStockPriceCache,
    reportUnpricedHoldings,
    buildNetWorthEntryFromLedger,
    istTodayISO,
    prevBusinessDayISO,
    parseGoodReturnsGold,
    calcUsStockTotalValueINR,
    getUsdInrRate,
    getCaratGoldRate,
    getCaratGoldPrevClose,
    getLatestGoldPrice24k,
    clearAllNetWorthHistory,
    captureCurrentNetWorthBreakdown,
    state,
    defaultData,
    demoData
  };
}



