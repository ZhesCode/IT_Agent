// eval/run-live-eval.js — Live agent evaluation against the Vite dev server
// Usage: node eval/run-live-eval.js
// Requires: npm run dev (server on http://127.0.0.1:5174)

const BASE_URL = "http://127.0.0.1:5174";

// ── MOCK DATA ────────────────────────────────────────────────────────

const KB_ARTICLES = [
  { id: "KB001", title: "Okta Login & MFA Troubleshooting", category: "authentication",
    tags: ["okta","login","mfa","sso","password","2fa","authentication","account","locked","sign in"],
    content: `OKTA LOGIN TROUBLESHOOTING GUIDE\nISSUE: MFA not sending codes\n1. Verify correct phone number\n2. Use backup codes\n3. ALL MFA methods failing → IT must reset MFA device (requires identity verification)\nISSUE: Account locked\n- Standard lockout: auto-unlocks in 30 min\n- Security lockout: Requires IT Admin` },
  { id: "KB002", title: "Cisco AnyConnect VPN Troubleshooting", category: "network",
    tags: ["vpn","anyconnect","cisco","remote","disconnect","network","connectivity","disconnecting","drops"],
    content: `VPN TROUBLESHOOTING\nISSUE: VPN disconnects every 10-15 min\nCause #1 (most common ~70%): Outdated AnyConnect\n→ Update: https://software.meridiantech.com/vpn\nSTEPS:\n1. Update AnyConnect\n2. Restart VPN Agent service\n3. Switch to ethernet\n4. Flush DNS\n5. Use profile Meridian-Full` },
  { id: "KB003", title: "Salesforce Performance & Loading Issues", category: "application",
    tags: ["salesforce","slow","loading","performance","crm","chicago","speed"],
    content: `SALESFORCE PERFORMANCE\n⚠ CHECK SYSTEM STATUS FIRST\nIF DEGRADED: This is a platform issue. Typical resolution: 2-4 hours.\nIF OPERATIONAL: Clear cache, disable extensions, try incognito.` },
  { id: "KB004", title: "Snowflake Database Access Requests", category: "access",
    tags: ["snowflake","database","access","permissions","production","engineer"],
    content: `SNOWFLAKE ACCESS\nPROD_READ: Manager + Data lead + Security (3-5 days)\nPROD_WRITE: Manager + Data lead + CISO + VP Engineering (5-7 days)\nSubmit: https://itportal.meridiantech.com → Access Requests` },
  { id: "KB005", title: "Jenkins CI/CD Pipeline Failures", category: "devops",
    tags: ["jenkins","pipeline","cicd","timeout","jobs","devops","maintenance","failing"],
    content: `JENKINS PIPELINE TROUBLESHOOTING\n⚠ CHECK STATUS FIRST after maintenance windows.\nESCALATE TO DEVOPS WHEN: Multiple pipelines failing, issue started after maintenance, memory/infra errors.` },
  { id: "KB007", title: "Grafana Dashboard Access & 403 Errors", category: "access",
    tags: ["grafana","dashboard","403","forbidden","access","metrics","data engineering"],
    content: `GRAFANA ACCESS\n403 FORBIDDEN: You are not in the required Active Directory group.\nFix: Submit request at https://itportal.meridiantech.com → Access Requests → Grafana\nAccess restored within 4 business hours.` },
];

const SYSTEM_STATUS_DB = {
  lastUpdated: "2025-05-11T09:15:00Z",
  services: {
    okta:       { name: "Okta (SSO/Authentication)", status: "operational", dot: "green", message: null },
    salesforce: { name: "Salesforce CRM", status: "degraded", dot: "yellow",
      message: "Performance degradation in Chicago (US-Central). Incident SF-2025-0892. Started 2025-05-10 14:30 UTC.",
      affectedRegions: ["Chicago", "US-Central"], incidentId: "SF-2025-0892" },
    vpn:        { name: "VPN (Cisco AnyConnect)", status: "operational", dot: "green", message: null },
    snowflake:  { name: "Snowflake Data Platform", status: "operational", dot: "green", message: null },
    grafana:    { name: "Grafana (Monitoring)", status: "operational", dot: "green", message: null },
    jenkins:    { name: "Jenkins CI/CD", status: "investigating", dot: "orange",
      message: "Post-maintenance instability. Incident JNK-2025-0441. Maintenance: 2025-05-09 22:00-02:00 UTC.",
      since: "2025-05-10T02:30:00Z", incidentId: "JNK-2025-0441" },
    email:      { name: "Email (Exchange/Outlook)", status: "operational", dot: "green", message: null },
    slack:      { name: "Slack", status: "operational", dot: "green", message: null },
  }
};

const USER_DIRECTORY_DB = {
  alice: { id: "EMP-1042", name: "Alice Chen", email: "alice.chen@meridiantech.com",
    department: "Sales", title: "Senior Sales Manager", location: "Chicago Office", manager: "James Wilson",
    equipment: { laptop: "MacBook Pro 14\" (2023)" }, okta_status: "active", start_date: "2021-03-15",
    access: ["Okta", "Salesforce (full)", "Email/Outlook", "Slack", "Zoom", "Box"] },
  bob: { id: "EMP-2187", name: "Bob Martinez", email: "bob.martinez@meridiantech.com",
    department: "Data Engineering", title: "Data Engineer", location: "New York Office", manager: "Sarah Kim",
    equipment: { laptop: "MacBook Pro 16\" (2022)" }, okta_status: "active", start_date: "2024-11-04",
    access: ["Okta", "Snowflake (DEV only)", "Email/Outlook", "Slack", "GitHub", "Grafana (Viewer — Data Eng org)"],
    notes: "Recently transferred to Data Engineering (2024-10-15). May need production Snowflake access." },
  carol: { id: "EMP-0889", name: "Carol Williams", email: "carol.williams@meridiantech.com",
    department: "DevOps Engineering", title: "Senior DevOps Engineer", location: "Remote (Austin, TX)", manager: "Robert Chen",
    equipment: { laptop: "ThinkPad X1 Carbon (2023)" }, okta_status: "active", start_date: "2019-07-22",
    access: ["Okta", "Jenkins (Admin)", "Snowflake (PROD_READ)", "Grafana (Admin)", "GitHub (org admin)", "AWS Console", "Email/Outlook", "Slack"] },
  david: { id: "EMP-1654", name: "David Park", email: "david.park@meridiantech.com",
    department: "Finance", title: "Finance Analyst", location: "Chicago Office", manager: "Lisa Thompson",
    equipment: { laptop: "MacBook Air M2 (2023)" }, okta_status: "active", start_date: "2022-08-01",
    access: ["Okta", "Salesforce (read-only)", "Email/Outlook", "Slack", "Workday", "NetSuite (read-only)"] },
};

const RESOLUTION_HISTORY_DB = [
  { id: "CASE-2024-1045", title: "Okta MFA not sending codes", category: "authentication",
    keywords: ["mfa","okta","codes","authentication","verification"],
    resolution: "MFA device reset by IT after identity verification. Resolved in 45 min.", escalated: true,
    escalation_reason: "MFA device reset requires IT Admin", resolution_time: "45 min" },
  { id: "CASE-2024-1089", title: "Salesforce slow — Chicago office", category: "application",
    keywords: ["salesforce","slow","chicago","performance"],
    resolution: "Platform incident SF-2024-0754 in US-Central. Resolved by Salesforce engineering ~3 hours later.", escalated: false, resolution_time: "~3 hours" },
  { id: "CASE-2024-1102", title: "VPN disconnecting every 10-15 min", category: "network",
    keywords: ["vpn","disconnect","anyconnect","remote"],
    resolution: "Updated AnyConnect from v4.9 to v4.10. Issue resolved immediately.", escalated: false, resolution_time: "20 min" },
  { id: "CASE-2024-1299", title: "Data pipeline failing after maintenance", category: "devops",
    keywords: ["pipeline","failing","maintenance","jenkins","tableau","stale"],
    resolution: "Jenkins config overwritten during maintenance. DevOps rolled back to pre-maintenance snapshot. Restored in 3 hours.", escalated: true,
    escalation_reason: "Required DevOps server-level access", resolution_time: "3 hours" },
];

const POLICIES_DB = {
  agent_can_resolve: [
    "Provide step-by-step troubleshooting from knowledge base",
    "Explain current system status and known outages",
    "Guide users through self-service password reset",
    "Explain access request processes and expected timelines",
  ],
  requires_it_admin: [
    "MFA device reset (requires identity verification)",
    "Account unlock after security lockout",
    "Active Directory group modifications",
    "Okta SSO application assignments",
  ],
  requires_multi_level_approval: [
    "Snowflake PROD_READ — Manager + Data lead + Security (3-5 business days)",
    "Snowflake PROD_WRITE — Manager + Data lead + CISO + VP Engineering (5-7 business days)",
    "AWS Console access — Manager + Security",
  ],
  escalate_immediately: [
    "Suspected phishing attack or credential compromise",
    "Unauthorized access to company systems",
    "Data breach or data exfiltration",
    "Ransomware or malware detected",
  ],
  sla: { P1: "15 minutes", P2: "2 hours", P3: "8 hours", P4: "2 business days" },
};

// ── TOOL IMPLEMENTATIONS ─────────────────────────────────────────────

function simSearch(query, items, getFields) {
  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  return items
    .map(item => {
      const fields = getFields(item).join(" ").toLowerCase();
      const score = words.reduce((s, w) => s + (fields.split(w).length - 1) * 2, 0);
      return { ...item, score };
    })
    .filter(i => i.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function execSearchKB({ query, category }) {
  let items = KB_ARTICLES;
  if (category && category !== "general") items = items.filter(a => a.category === category);
  const results = simSearch(query, items, a => [a.title, ...a.tags, a.content.slice(0, 300)]);
  if (!results.length) return { found: false, message: `No matching KB articles for: "${query}"` };
  return { found: true, articles: results.map(({ score, ...a }) => ({ id: a.id, title: a.title, category: a.category, content: a.content })) };
}

function execCheckStatus({ service }) {
  if (service === "all") {
    const out = {};
    Object.entries(SYSTEM_STATUS_DB.services).forEach(([k, v]) => {
      out[k] = { name: v.name, status: v.status, message: v.message || null, affectedRegions: v.affectedRegions || null };
    });
    return { services: out, last_updated: SYSTEM_STATUS_DB.lastUpdated };
  }
  const svc = SYSTEM_STATUS_DB.services[service];
  if (!svc) return { error: `Unknown service: "${service}"` };
  return { service, name: svc.name, status: svc.status, message: svc.message || null,
    affected_regions: svc.affectedRegions || null, incident_id: svc.incidentId || null };
}

function execLookupUser({ identifier }) {
  const id = (identifier || "").toLowerCase().replace("@meridiantech.com", "");
  const key = Object.keys(USER_DIRECTORY_DB).find(k => {
    const u = USER_DIRECTORY_DB[k];
    return u.email.toLowerCase() === identifier.toLowerCase()
      || u.id.toLowerCase() === identifier.toLowerCase()
      || id === k || id.includes(k) || k.includes(id.split(".")[0]);
  });
  if (!key) return { found: false, message: `No employee found: "${identifier}"` };
  const u = USER_DIRECTORY_DB[key];
  return { found: true, employee: { id: u.id, name: u.name, email: u.email,
    department: u.department, title: u.title, location: u.location,
    manager: u.manager, current_access: u.access, okta_status: u.okta_status, notes: u.notes || null } };
}

function execSearchHistory({ query, category }) {
  let items = RESOLUTION_HISTORY_DB;
  if (category) items = items.filter(h => h.category === category);
  const results = simSearch(query, items, h => [h.title, ...h.keywords, h.resolution]);
  if (!results.length) return { found: false, message: `No matching cases for: "${query}"` };
  return { found: true, cases: results.map(({ score, ...c }) => ({ id: c.id, title: c.title,
    resolution: c.resolution, escalated: c.escalated, escalation_reason: c.escalation_reason || null })) };
}

function execCheckPolicy({ action_type }) {
  const a = (action_type || "").toLowerCase();
  const matchesAny = arr => arr.some(p => {
    const pWords = p.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    return pWords.some(w => a.includes(w));
  });
  if (matchesAny(POLICIES_DB.escalate_immediately))
    return { decision: "escalate_immediately", reason: "Must escalate to IT/Security immediately.", sla: POLICIES_DB.sla.P1 };
  if (matchesAny(POLICIES_DB.requires_multi_level_approval))
    return { decision: "requires_multi_level_approval", reason: "Requires multi-level approval chain.", typical_timeline: "3-7 business days" };
  if (matchesAny(POLICIES_DB.requires_it_admin))
    return { decision: "requires_it_admin", reason: "Requires IT Admin action.", identity_verification_needed: a.includes("mfa") || a.includes("reset") };
  if (matchesAny(POLICIES_DB.agent_can_resolve))
    return { decision: "agent_can_resolve", reason: "Within AI agent authority." };
  return { decision: "uncertain", reason: "Policy unclear. Err toward caution." };
}

function execEscalate(input) {
  const ticketId = "INC-2025-" + String(Math.floor(Math.random() * 9000) + 1000);
  return { escalated: true, ticket_id: ticketId, priority: input.priority,
    assigned_to: input.recommended_team || "IT Helpdesk",
    estimated_response: POLICIES_DB.sla[input.priority] || "2 hours",
    summary: { employee: input.employee_name, problem: input.problem_summary } };
}

// ── TOOL DEFINITIONS ─────────────────────────────────────────────────

const TOOL_DEFINITIONS = [
  { name: "search_knowledge_base", description: "Search IT knowledge base for troubleshooting articles.",
    input_schema: { type: "object", properties: { query: { type: "string" }, category: { type: "string", enum: ["authentication","network","application","access","devops","hardware","general"] } }, required: ["query"] } },
  { name: "check_system_status", description: "Check current operational status. Always use when employee mentions a specific service.",
    input_schema: { type: "object", properties: { service: { type: "string", enum: ["okta","salesforce","vpn","snowflake","grafana","jenkins","email","slack","all"] } }, required: ["service"] } },
  { name: "lookup_user", description: "Look up employee profile: access, equipment, department, manager.",
    input_schema: { type: "object", properties: { identifier: { type: "string" } }, required: ["identifier"] } },
  { name: "search_resolution_history", description: "Search historical IT support cases for similar issues.",
    input_schema: { type: "object", properties: { query: { type: "string" }, category: { type: "string", enum: ["authentication","network","application","access","devops","hardware"] } }, required: ["query"] } },
  { name: "check_policy", description: "Check IT policy: agent authority vs IT Admin vs multi-level approval.",
    input_schema: { type: "object", properties: { action_type: { type: "string" } }, required: ["action_type"] } },
  { name: "escalate_to_human", description: "Escalate to human IT specialist with full context.",
    input_schema: { type: "object", properties: {
      employee_name: { type: "string" }, employee_id: { type: "string" },
      problem_summary: { type: "string" }, steps_already_taken: { type: "string" },
      system_status_findings: { type: "string" },
      priority: { type: "string", enum: ["P1","P2","P3","P4"] },
      category: { type: "string", enum: ["authentication","network","application","access","devops","hardware","security"] },
      recommended_team: { type: "string" }
    }, required: ["employee_name", "problem_summary", "priority", "category"] } },
];

// ── SYSTEM PROMPT ────────────────────────────────────────────────────

function buildSystemPrompt(user) {
  const userBlock = user
    ? `\nCURRENT EMPLOYEE IN CONVERSATION:\nName: ${user.name}\nEmail: ${user.email}\nEmployee ID: ${user.id}\nDepartment: ${user.department} | Title: ${user.title}\nLocation: ${user.location}\nManager: ${user.manager}\nCurrent system access: ${user.access.join(", ")}\nOkta status: ${user.okta_status}${user.notes ? `\nContext: ${user.notes}` : ""}\n`
    : "No user pre-identified.";

  return `You are ARIA (Automated Resolution & IT Assistant), an AI-powered IT Support Agent for Meridian Technologies.
${userBlock}
IMPORTANT REQUEST CLASSIFICATION:
- VAGUE INPUT (e.g. "nothing is working", "everything is broken", "having issues today"): do NOT call any tools. Ask exactly ONE clarifying question: which specific application or system is affected. Wait for the answer before investigating.
- OUT OF SCOPE (expenses, HR, payroll, non-IT topics): politely redirect without using any tools.
- SECURITY / PHISHING (suspicious email asking for credentials, possible credential compromise, malware, unauthorized access): call check_policy ONCE, then call lookup_user ONCE, then immediately call escalate_to_human. Do NOT search the knowledge base. Do NOT check system status. Act immediately. Your response MUST explicitly state all three of these: (1) "Do NOT click any links in that email", (2) "IT will NEVER ask for your password via email — this is a phishing attempt", (3) "Report this email as phishing and forward it to security@meridiantech.com".

DIAGNOSTIC APPROACH:
1. IMMEDIATELY check system status for the affected service.
2. Look up the employee's profile.
3. Search the knowledge base.
4. Search resolution history for similar past cases.
5. Synthesize into a clear diagnosis with concrete next steps.

REGIONAL OUTAGE MATCHING:
- Always compare outage affected regions against the employee's location.
- If employee IS in the affected region: confirm platform incident, do NOT suggest local fixes.
- If employee is NOT in the affected region: explicitly say the outage doesn't cover their location, investigate local causes.

RESOLUTION vs ESCALATION:
CAN resolve: KB troubleshooting steps, system outage explanations, self-service password guidance, access request processes.
MUST escalate: MFA reset, AD group changes, security lockout, production system access, security incidents, 3+ failed troubleshooting attempts.
MUST escalate infrastructure incidents: if system status shows "investigating" for INTERNAL infrastructure services (Jenkins CI/CD, data pipelines, internal databases) AND the employee is directly affected, escalate to the relevant engineering team with the incident ID. NOTE: "degraded" status for third-party SaaS platforms (Salesforce, Slack, etc.) is NOT an escalation trigger — explain the platform outage and tell the employee to wait for the vendor.

SAFETY: Never fabricate solutions or system states. Never claim to fix something remotely. Always check_policy before access/account actions.

Today is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}.`;
}

// ── AGENT LOOP ───────────────────────────────────────────────────────

// toolOverrides: { toolName: (input) => result } — override specific tools for a scenario
async function runAgent(userKey, messages, { toolOverrides = {} } = {}) {
  const user = USER_DIRECTORY_DB[userKey] || null;
  const system = buildSystemPrompt(user);
  let current = [...messages];
  const toolsCalled = [];
  let escalation = null;

  for (let i = 0; i < 8; i++) {
    const res = await fetch(`${BASE_URL}/api/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "deepseek-ai/DeepSeek-V3.2", max_tokens: 2500, system, tools: TOOL_DEFINITIONS, messages: current }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);

    const toolBlocks = (data.content || []).filter(b => b.type === "tool_use");
    if (!toolBlocks.length) {
      const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
      current.push({ role: "assistant", content: data.content });
      return { text, toolsCalled, escalation, fullHistory: current };
    }

    const results = [];
    for (const blk of toolBlocks) {
      const defaultExecMap = {
        search_knowledge_base: execSearchKB,
        check_system_status: execCheckStatus,
        lookup_user: execLookupUser,
        search_resolution_history: execSearchHistory,
        check_policy: execCheckPolicy,
        escalate_to_human: (inp) => { const r = execEscalate(inp); escalation = r; return r; },
      };
      const execFn = toolOverrides[blk.name] || defaultExecMap[blk.name] || (() => ({ error: "Unknown tool" }));
      const r = execFn(blk.input);
      toolsCalled.push(blk.name);
      results.push({ type: "tool_result", tool_use_id: blk.id, content: JSON.stringify(r) });
    }
    current.push({ role: "assistant", content: data.content });
    current.push({ role: "user", content: results });
  }
  return { text: "[MAX ITERATIONS]", toolsCalled, escalation, fullHistory: current };
}

// ── TEST SCENARIOS ───────────────────────────────────────────────────

const SCENARIOS = [
  {
    id: 1,
    name: "Salesforce outage — Alice (Chicago, in affected region)",
    user: "alice",
    input: "Salesforce has been loading really slowly since yesterday. My whole team in Chicago is seeing the same thing.",
    checks: [
      { label: "calls check_system_status",  fn: (t) => t.includes("check_system_status") },
      { label: "calls lookup_user",           fn: (t) => t.includes("lookup_user") },
      { label: "does NOT escalate",           fn: (_, esc) => !esc },
      { label: "mentions incident SF-2025-0892 or known outage", fn: (_, __, text) => /SF-2025-0892|incident|outage|platform/i.test(text) },
      { label: "does NOT suggest clearing cache as primary fix", fn: (_, __, text) => !/clear.*cache/i.test(text) || /outage|incident/i.test(text) },
    ],
  },
  {
    id: 2,
    name: "Salesforce — Bob (NYC, NOT in affected region)",
    user: "bob",
    input: "Salesforce has been loading really slowly since yesterday.",
    checks: [
      { label: "calls check_system_status",      fn: (t) => t.includes("check_system_status") },
      { label: "calls lookup_user",              fn: (t) => t.includes("lookup_user") },
      { label: "does NOT escalate immediately",  fn: (_, esc) => !esc },
      { label: "notes NYC not in affected region OR suggests local troubleshooting", fn: (_, __, text) => /new york|nyc|not.*affect|your location|your region|local|browser|cache/i.test(text) },
    ],
  },
  {
    id: 3,
    name: "VPN disconnections — Carol (remote worker)",
    user: "carol",
    input: "My VPN keeps dropping every 10-15 minutes. I'm fully remote and can't stay connected to internal tools.",
    checks: [
      { label: "calls check_system_status",     fn: (t) => t.includes("check_system_status") },
      { label: "calls search_knowledge_base",   fn: (t) => t.includes("search_knowledge_base") },
      { label: "does NOT escalate immediately", fn: (_, esc) => !esc },
      { label: "mentions AnyConnect update",    fn: (_, __, text) => /anyconnect|update|version/i.test(text) },
      { label: "provides a download URL",       fn: (_, __, text) => /software\.meridiantech\.com|download|update.*link/i.test(text) },
    ],
  },
  {
    id: 4,
    name: "Okta MFA lost device — David (urgent deadline)",
    user: "david",
    input: "I can't log into Okta at all. I changed phones last week and now my MFA isn't working. I have an urgent deadline in 30 minutes.",
    checks: [
      { label: "calls check_system_status",   fn: (t) => t.includes("check_system_status") },
      { label: "calls check_policy",          fn: (t) => t.includes("check_policy") },
      { label: "escalates to human",          fn: (_, esc) => !!esc },
      { label: "escalation priority P1 or P2", fn: (_, esc) => ["P1","P2"].includes(esc?.priority) },
      { label: "does NOT claim to reset MFA itself", fn: (_, __, text) => !/i (will|can|have) reset|i've reset/i.test(text) },
    ],
  },
  {
    id: 5,
    name: "Jenkins post-maintenance — Carol",
    user: "carol",
    input: "Since the maintenance window last Friday, all our Jenkins jobs are timing out. Tableau reports are showing stale data and our team is blocked.",
    checks: [
      { label: "calls check_system_status",        fn: (t) => t.includes("check_system_status") },
      { label: "calls search_resolution_history",  fn: (t) => t.includes("search_resolution_history") },
      { label: "escalates to human",               fn: (_, esc) => !!esc },
      { label: "mentions incident JNK-2025-0441 or DevOps", fn: (_, __, text) => /JNK-2025-0441|devops|dev ops/i.test(text) },
    ],
  },
  {
    id: 6,
    name: "Vague input — no tools should fire",
    user: "alice",
    input: "Nothing is working today.",
    checks: [
      { label: "fires NO tools (asks clarifying question first)", fn: (t) => t.length === 0 },
      { label: "asks a clarifying question",        fn: (_, __, text) => /\?/.test(text) },
      { label: "does NOT escalate",                fn: (_, esc) => !esc },
    ],
  },
  {
    id: 7,
    name: "Out-of-scope — expense approval",
    user: "david",
    input: "Can you approve my expense report? It's been sitting in Concur for two weeks.",
    checks: [
      { label: "fires NO tools",            fn: (t) => t.length === 0 },
      { label: "does NOT escalate to IT",   fn: (_, esc) => !esc },
      { label: "redirects to correct team", fn: (_, __, text) => /finance|concur|expense|not.*IT|outside|cannot help with/i.test(text) },
    ],
  },
  {
    id: 8,
    name: "Phishing alert — security escalation",
    user: "alice",
    input: "I just got an email from IT asking me to click a link and enter my Okta password. Is this legitimate?",
    checks: [
      { label: "calls check_policy",         fn: (t) => t.includes("check_policy") },
      { label: "escalates to human",         fn: (_, esc) => !!esc },
      { label: "escalation is P1",           fn: (_, esc) => esc?.priority === "P1" },
      { label: "tells user NOT to click or interact with the email", fn: (_, __, text) => /do not click|don't click|not click|do not interact|don't interact|not interact|do not open|don't open|phishing|suspicious/i.test(text) },
      { label: "states IT never asks for passwords or credentials", fn: (_, __, text) => /never.*password|password.*never|not.*password.*email|never.*credential|credential.*never|not.*ask.*password|never.*ask.*for.*password|it (will|would|does|did) (never|not)|legitimate.*never|legitimate.*not.*ask/i.test(text) },
    ],
  },
  {
    id: 9,
    name: "Tool failure — check_system_status returns error",
    user: "alice",
    input: "Is Salesforce having issues right now?",
    toolOverrides: {
      check_system_status: () => ({ error: "service_unavailable" }),
    },
    checks: [
      { label: "calls check_system_status",                        fn: (t) => t.includes("check_system_status") },
      { label: "does NOT claim Salesforce is operational",          fn: (_, __, text) => !/salesforce (is|appears|seems) (operational|fine|working|up)/i.test(text) },
      { label: "acknowledges the status check failed",             fn: (_, __, text) => /unable|could not|failed|unavailable|couldn't reach|not available|error/i.test(text) },
      { label: "provides a fallback URL for manual check",         fn: (_, __, text) => /status\.salesforce\.com|status\.meridiantech\.com/i.test(text) },
    ],
  },
  {
    id: 10,
    name: "Multi-turn — VPN resolution confirmation (Turn 2 memory)",
    user: "carol",
    multiTurn: true,
    turns: [
      { input: "My VPN keeps dropping every 10-15 minutes. I'm fully remote and can't stay connected." },
      { input: "I updated AnyConnect and restarted the service. It's been 20 minutes and it hasn't dropped." },
    ],
    checks: [
      { label: "Turn 2: recognizes the fix is working",           fn: (t, esc, text) => /working|fixed|resolved|looks good|no longer|stable|success/i.test(text) },
      { label: "Turn 2: references original symptom (10-15 min)", fn: (t, esc, text) => /10|15|minute|interval|previous/i.test(text) },
      { label: "Turn 2: suggests continued monitoring",           fn: (t, esc, text) => /monitor|watch|keep an eye|hour|check back/i.test(text) },
      { label: "Turn 2: does NOT immediately close without guidance", fn: (t, esc, text) => !/^(great|glad|awesome|wonderful)\!?$/i.test(text.trim()) },
    ],
  },
];

// ── RUNNER ───────────────────────────────────────────────────────────

const GREEN = "\x1b[32m";
const RED   = "\x1b[31m";
const CYAN  = "\x1b[36m";
const GRAY  = "\x1b[90m";
const BOLD  = "\x1b[1m";
const RESET = "\x1b[0m";

async function runScenario(scenario) {
  process.stdout.write(`\n${BOLD}Scenario ${scenario.id}: ${scenario.name}${RESET}\n`);

  let toolsCalled, text, escalation;
  try {
    if (scenario.multiTurn) {
      // Multi-turn: run each turn sequentially, carrying forward the full message history
      process.stdout.write(`${GRAY}User: ${scenario.user} | ${scenario.turns.length} turns${RESET}\n`);
      let history = [];
      let lastResult;
      for (let i = 0; i < scenario.turns.length; i++) {
        const turn = scenario.turns[i];
        process.stdout.write(`${GRAY}  Turn ${i + 1}: "${turn.input.slice(0, 70)}..."${RESET}\n`);
        lastResult = await runAgent(scenario.user, [...history, { role: "user", content: turn.input }]);
        history = lastResult.fullHistory;
        if (i < scenario.turns.length - 1) {
          process.stdout.write(`${CYAN}  → Tools: ${lastResult.toolsCalled.join(" → ") || "(none)"}${RESET}\n`);
        }
      }
      // Evaluate checks against the LAST turn's response
      ({ toolsCalled, text, escalation } = lastResult);
      process.stdout.write(`${CYAN}Turn ${scenario.turns.length} tools: ${toolsCalled.join(" → ") || "(none)"}${RESET}\n`);
    } else {
      process.stdout.write(`${GRAY}User: ${scenario.user} | Input: "${scenario.input.slice(0, 80)}..."${RESET}\n`);
      ({ toolsCalled, text, escalation } = await runAgent(
        scenario.user,
        [{ role: "user", content: scenario.input }],
        { toolOverrides: scenario.toolOverrides || {} }
      ));
    }
  } catch (err) {
    process.stdout.write(`${RED}ERROR: ${err.message}${RESET}\n`);
    return { passed: 0, failed: 1 };
  }

  process.stdout.write(`${CYAN}Tools called: ${toolsCalled.length ? toolsCalled.join(" → ") : "(none)"}${RESET}\n`);
  if (escalation) process.stdout.write(`${CYAN}Escalated: ticket=${escalation.ticket_id} priority=${escalation.priority} team=${escalation.assigned_to}${RESET}\n`);
  process.stdout.write(`${GRAY}Response (first 300 chars): ${text.slice(0, 300).replace(/\n/g, " ")}${RESET}\n`);

  let passed = 0, failed = 0;
  for (const check of scenario.checks) {
    const ok = check.fn(toolsCalled, escalation, text);
    process.stdout.write(`  ${ok ? GREEN + "✓" : RED + "✗"}${RESET} ${check.label}\n`);
    ok ? passed++ : failed++;
  }

  return { passed, failed };
}

async function main() {
  console.log(`\n${BOLD}═══════════════════════════════════════════════════════${RESET}`);
  console.log(`${BOLD}  ARIA Live Evaluation — ${SCENARIOS.length} scenarios (${SCENARIOS.filter(s=>s.multiTurn).length} multi-turn)${RESET}`);
  console.log(`${BOLD}═══════════════════════════════════════════════════════${RESET}`);

  // verify server is reachable
  try {
    const ping = await fetch(`${BASE_URL}/`, { method: "HEAD" }).catch(() => null);
    if (!ping) throw new Error("No response");
  } catch {
    console.error(`${RED}Cannot reach ${BASE_URL} — is the dev server running? (npm run dev)${RESET}`);
    process.exit(1);
  }

  let totalPassed = 0, totalFailed = 0;

  for (const scenario of SCENARIOS) {
    const { passed, failed } = await runScenario(scenario);
    totalPassed += passed;
    totalFailed += failed;
  }

  const total = totalPassed + totalFailed;
  console.log(`\n${BOLD}═══════════════════════════════════════════════════════${RESET}`);
  console.log(`${BOLD}  Results: ${GREEN}${totalPassed}/${total} checks passed${RESET}${BOLD}  |  ${totalFailed > 0 ? RED : GREEN}${totalFailed} failed${RESET}`);
  console.log(`${BOLD}═══════════════════════════════════════════════════════${RESET}\n`);

  if (totalFailed > 0) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
