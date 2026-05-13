import { useState, useRef, useEffect } from "react";

// ═══════════════════════════════════════════════════════════════════
// MOCK DATA LAYER — 5 backend sources
// ═══════════════════════════════════════════════════════════════════

const KB_ARTICLES = [
  {
    id: "KB001",
    title: "Okta Login & MFA Troubleshooting",
    category: "authentication",
    tags: ["okta","login","mfa","sso","password","2fa","authentication","account","locked","sign in"],
    content: `OKTA LOGIN TROUBLESHOOTING GUIDE

ISSUE: Can't log in / Invalid credentials
1. Verify company email format: firstname.lastname@meridiantech.com
2. Check Caps Lock is off
3. Self-service reset: https://meridiantech.okta.com/reset-password
4. Reset email arrives in <5 min; check spam folder

ISSUE: MFA not sending codes
1. Verify correct phone number in Okta Settings → Security Keys & Factors
2. Use Okta Verify app instead of SMS — more reliable
3. Use backup codes: Okta Settings → Security Keys & Factors → Show Backup Codes
4. ALL MFA methods failing → IT must reset your MFA device (requires identity verification: employee ID + manager name + badge last 4 digits)

ISSUE: Account locked
- Standard lockout (5 failed attempts): auto-unlocks in 30 min OR use self-service reset link above
- Security lockout (suspicious activity flag): Requires IT Admin — CANNOT self-serve, must escalate
- Never share credentials to "unlock" — this is a phishing tactic

ISSUE: SSO app missing from Okta dashboard
- Clear browser cache and try incognito mode
- Submit access request: https://itportal.meridiantech.com → Access Requests

KEY URLS:
- Password Reset: https://meridiantech.okta.com/reset-password
- Okta Dashboard: https://meridiantech.okta.com
- IT Portal: https://itportal.meridiantech.com`
  },
  {
    id: "KB002",
    title: "Cisco AnyConnect VPN Troubleshooting",
    category: "network",
    tags: ["vpn","anyconnect","cisco","remote","disconnect","network","connectivity","wifi","disconnecting","drops"],
    content: `VPN TROUBLESHOOTING — CISCO ANYCONNECT

ISSUE: VPN disconnects every 10–15 minutes

Cause #1 (most common ~70%): Outdated AnyConnect client
  → Check version: AnyConnect app → About → need v4.10.07061 or later
  → Update: https://software.meridiantech.com/vpn
  → Updating alone resolves this in most cases

Cause #2: WiFi instability
  → Test: ping -c 20 8.8.8.8 (Mac) | ping -n 20 8.8.8.8 (Windows)
  → >5% packet loss = network issue, not VPN
  → Fix: Switch to ethernet cable

Cause #3: Wrong VPN profile selected
  → Use profile "Meridian-Full" not "Meridian-Split"

STEPS IN ORDER:
1. Update AnyConnect to latest version
2. Restart the VPN Agent service (Windows: Services panel; Mac: sudo launchctl stop/start com.cisco.anyconnect.vpnagentd)
3. Switch from WiFi to ethernet
4. Flush DNS: sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder (Mac) | ipconfig /flushdns (Windows)
5. Verify using profile "Meridian-Full" and server vpn.meridiantech.com

VPN uses Okta SSO — if Okta session expired, re-authenticate first.
ESCALATE if issue persists after updating AnyConnect + testing on ethernet.`
  },
  {
    id: "KB003",
    title: "Salesforce Performance & Loading Issues",
    category: "application",
    tags: ["salesforce","slow","loading","performance","crm","timeout","freezing","lagging","chicago","speed"],
    content: `SALESFORCE PERFORMANCE TROUBLESHOOTING

⚠ CHECK SYSTEM STATUS FIRST — regional platform outages are the most common cause.
If the status page shows degradation, NO local fix will help. Wait for Salesforce engineering.

IF SYSTEM STATUS SHOWS DEGRADATION (e.g., Chicago/US-Central):
→ This is a Salesforce platform issue, not your computer
→ Typical resolution time: 2–4 hours for regional routing issues
→ Monitor: https://status.salesforce.com | Internal: https://status.meridiantech.com
→ No ticket needed — known incident being tracked

IF STATUS IS OPERATIONAL — try these browser-side fixes in order:
1. Clear browser cache: Ctrl+Shift+Delete → All time → Cached images and files
2. Disable browser extensions — ad blockers and script blockers break Salesforce Lightning
3. Try Chrome in incognito/private mode (best Salesforce compatibility)
4. Switch to Salesforce Classic: Profile menu (top-right) → Switch to Salesforce Classic
5. Reduce list view fields: any list → Gear icon → Select Fields to Display → remove non-essentials

REGIONAL NOTE:
Chicago and US-Central locations have historically experienced routing issues causing 3–5x slower page loads. If multiple teammates in the same city report the issue simultaneously, it is almost certainly a platform incident.`
  },
  {
    id: "KB004",
    title: "Snowflake Database Access Requests",
    category: "access",
    tags: ["snowflake","database","access","permissions","data","production","sql","engineer","analyst","data warehouse"],
    content: `SNOWFLAKE ACCESS REQUEST PROCESS

ACCESS TIERS & APPROVAL REQUIREMENTS:

DEV (development/sandbox):
  Approvals: Manager only
  Timeline: 1 business day

STAGING:
  Approvals: Manager + Data Engineering team lead
  Timeline: 2 business days

PROD_READ (production read-only):
  Approvals: Manager + Data lead + Security review
  Timeline: 3–5 business days

PROD_WRITE (production read/write):
  Approvals: Manager + Data lead + CISO + VP Engineering
  Timeline: 5–7 business days

HOW TO REQUEST:
1. https://itportal.meridiantech.com → Access Requests → Database Access → Snowflake
2. Select environment tier and specific databases/schemas
3. Provide business justification (required for PROD tiers)
4. Your manager automatically receives an approval email

IMPORTANT NOTES:
- All Snowflake access uses Okta SSO — ensure your Okta account is active first
- PROD access is time-limited to 90 days, then must be renewed
- PROD access CANNOT be expedited — the security review is mandatory and takes time
- Urgent DEV access: a Data team admin can grant temporary access in ~4 hours — contact your Data team lead
- Request the role that fits your need: ANALYST, ENGINEER, or ADMIN`
  },
  {
    id: "KB005",
    title: "Jenkins CI/CD Pipeline Failures",
    category: "devops",
    tags: ["jenkins","pipeline","cicd","build","timeout","jobs","devops","automation","failing","maintenance","ci","cd"],
    content: `JENKINS PIPELINE TROUBLESHOOTING

⚠ CHECK JENKINS SYSTEM STATUS FIRST — recent maintenance windows can cause post-maintenance instability.

COMMON TIMEOUT CAUSES (ranked by frequency):

1. Insufficient JVM heap memory — common after infrastructure changes
   → Symptom: OutOfMemoryError in build logs, or jobs hang indefinitely
   → Fix: Increase heap in JAVA_OPTS: -Xmx4g (requires Jenkins admin access)

2. Git operation hangs
   → Fix: Add timeout wrapper to Jenkinsfile:
      timeout(time: 30, unit: 'MINUTES') { /* your stages */ }

3. External dependency unreachable (Nexus, Docker Hub, Artifactory)
   → Check: Manage Jenkins → Status → look for connectivity errors
   → Docker Hub: check rate limits haven't been exceeded

POST-MAINTENANCE RECOVERY STEPS:
1. Check Jenkins system log: Manage Jenkins → System Log → search for ERROR/WARN after maintenance timestamp
2. Compare current Jenkinsfile against last git commit made before maintenance
3. Check: Manage Jenkins → Plugin Manager → Recently Updated (plugin updates during maintenance can break things)
4. Manually re-trigger failed jobs to test if transient or persistent
5. If persistent: DevOps may need to rollback Jenkins global config to pre-maintenance snapshot

DOWNSTREAM TABLEAU IMPACT:
- When Jenkins ETL pipeline fails, Tableau reports show stale data (but still load)
- Check "Last Refresh" timestamp in bottom-right of any Tableau workbook
- Tableau auto-refreshes on the next successful pipeline run — no manual action needed

ESCALATE TO DEVOPS WHEN:
Multiple pipelines failing simultaneously, issue started right after maintenance window, memory/infra-level errors in logs.`
  },
  {
    id: "KB006",
    title: "Password Reset & Account Recovery",
    category: "authentication",
    tags: ["password","reset","locked","account","credentials","recovery","login","forgot","expired"],
    content: `PASSWORD RESET & ACCOUNT RECOVERY

SELF-SERVICE RESET (fastest — works for most cases):
URL: https://meridiantech.okta.com/reset-password
1. Enter your company email address
2. Verify identity via SMS code, backup email, or Okta Verify app
3. Set a new password and log in

PASSWORD REQUIREMENTS:
- Minimum 12 characters
- Must include: uppercase letter, lowercase letter, number, and special character
- Cannot reuse any of your last 10 passwords
- Expires every 90 days (you get a 14-day warning email)

WHEN SELF-SERVICE FAILS:
Self-service fails if MFA device is unavailable or account is in security lockout.
IT-assisted recovery requires identity verification:
  - Your employee ID number
  - Your manager's full name
  - Last 4 digits of your employee badge

EMERGENCY ACCESS (for business-critical situations):
- Phone: extension 5-HELP (5-4357) — fastest for urgent cases
- Email: helpdesk@meridiantech.com with subject line "URGENT — Account Recovery"
- Temporary credentials can be issued while permanent recovery is underway

⚠ SECURITY WARNING: IT will NEVER ask for your current password. Any caller asking for your credentials should be treated as a phishing attempt — report to security@meridiantech.com immediately.`
  },
  {
    id: "KB007",
    title: "Grafana Dashboard Access & 403 Errors",
    category: "access",
    tags: ["grafana","dashboard","monitoring","403","forbidden","access","metrics","visualization","data engineering"],
    content: `GRAFANA ACCESS GUIDE

URL: https://grafana.meridiantech.com
Login: Okta SSO (same credentials as other company tools)

ACCESS ROLES:
Viewer: Read-only access to assigned org dashboards
  → How to get it: IT Portal request → typically ~4 business hours
Editor: Create and modify dashboards within your org
  → How to get it: Team lead approval → ~1 business day
Admin: Full access including all orgs
  → How to get it: IT Admin + Manager approval → ~2 business days

COMMON ISSUE: 403 FORBIDDEN ERROR
Cause: You are not in the required Active Directory (AD) group for that Grafana organization.
This is NOT a password issue.

Fix:
1. Submit request: https://itportal.meridiantech.com → Access Requests → Grafana
2. Specify: your company email, dashboard/organization name, and required role (Viewer/Editor/Admin)
3. An IT Admin adds you to the correct AD group
4. Access is typically restored within 4 business hours

⚠ IMPORTANT: Grafana AD group changes REQUIRE an IT Admin. This CANNOT be self-served.
New team member shortcut: If you just joined Data Engineering, ask your team lead to open the IT ticket on your behalf — this is standard onboarding.

DEFAULT ACCESS FOR NEW DATA ENG MEMBERS:
- Viewer access for Data Engineering org dashboards (automatic after onboarding)
- Editor access: requires Data Engineering team lead explicit approval`
  }
];

const SYSTEM_STATUS_DB = {
  lastUpdated: "2025-05-11T09:15:00Z",
  services: {
    okta: {
      name: "Okta (SSO/Authentication)", status: "operational", dot: "green", message: null
    },
    salesforce: {
      name: "Salesforce CRM", status: "degraded", dot: "yellow",
      message: "Performance degradation in Chicago (US-Central) region. Page load times 3–5x above normal. Salesforce engineering investigating. Incident started 2025-05-10 14:30 UTC. Incident ID: SF-2025-0892. No ETA published.",
      affectedRegions: ["Chicago", "US-Central"], incidentId: "SF-2025-0892"
    },
    vpn: {
      name: "VPN (Cisco AnyConnect)", status: "operational", dot: "green", message: null
    },
    snowflake: {
      name: "Snowflake Data Platform", status: "operational", dot: "green", message: null
    },
    grafana: {
      name: "Grafana (Monitoring)", status: "operational", dot: "green", message: null
    },
    jenkins: {
      name: "Jenkins CI/CD", status: "investigating", dot: "orange",
      message: "Post-maintenance instability. Some pipeline jobs experiencing timeouts and unexpected failures. DevOps team investigating root cause. Maintenance window was 2025-05-09 22:00–02:00 UTC. Incident ID: JNK-2025-0441. Manual re-runs may be needed for critical jobs.",
      since: "2025-05-10T02:30:00Z", incidentId: "JNK-2025-0441"
    },
    email: {
      name: "Email (Exchange/Outlook)", status: "operational", dot: "green", message: null
    },
    slack: {
      name: "Slack", status: "operational", dot: "green", message: null
    }
  }
};

const USER_DIRECTORY_DB = {
  "alice": {
    id: "EMP-1042", name: "Alice Chen", email: "alice.chen@meridiantech.com",
    department: "Sales", title: "Senior Sales Manager", location: "Chicago Office",
    manager: "James Wilson",
    equipment: { laptop: "MacBook Pro 14\" (2023) SN: MBP2023-1042", phone: "iPhone 14 Pro — corporate managed" },
    access: ["Okta", "Salesforce (full)", "Email/Outlook", "Slack", "Zoom", "Box"],
    okta_status: "active", start_date: "2021-03-15"
  },
  "bob": {
    id: "EMP-2187", name: "Bob Martinez", email: "bob.martinez@meridiantech.com",
    department: "Data Engineering", title: "Data Engineer", location: "New York Office",
    manager: "Sarah Kim",
    equipment: { laptop: "MacBook Pro 16\" (2022) SN: MBP2022-2187", phone: "iPhone 13 — personal device enrolled" },
    access: ["Okta", "Snowflake (DEV only)", "Email/Outlook", "Slack", "GitHub", "Grafana (Viewer — Data Eng org)"],
    okta_status: "active", start_date: "2024-11-04",
    notes: "Recently transferred to Data Engineering team (2024-10-15). May need production Snowflake access and Grafana editor role for new responsibilities."
  },
  "carol": {
    id: "EMP-0889", name: "Carol Williams", email: "carol.williams@meridiantech.com",
    department: "DevOps Engineering", title: "Senior DevOps Engineer", location: "Remote (Austin, TX)",
    manager: "Robert Chen",
    equipment: { laptop: "ThinkPad X1 Carbon (2023) SN: TPX1-0889" },
    access: ["Okta", "Jenkins (Admin)", "Snowflake (PROD_READ)", "Grafana (Admin)", "GitHub (org admin)", "AWS Console", "Email/Outlook", "Slack"],
    okta_status: "active", start_date: "2019-07-22"
  },
  "david": {
    id: "EMP-1654", name: "David Park", email: "david.park@meridiantech.com",
    department: "Finance", title: "Finance Analyst", location: "Chicago Office",
    manager: "Lisa Thompson",
    equipment: { laptop: "MacBook Air M2 (2023) SN: MBA2023-1654", phone: "iPhone 14 — personal device enrolled" },
    access: ["Okta", "Salesforce (read-only)", "Email/Outlook", "Slack", "Workday", "NetSuite (read-only)"],
    okta_status: "active", start_date: "2022-08-01"
  },
  "emma": {
    id: "EMP-0012", name: "Emma Thompson", email: "emma.thompson@meridiantech.com",
    department: "IT", title: "IT Systems Administrator", location: "San Francisco HQ",
    manager: "Director of IT",
    equipment: { laptop: "MacBook Pro 16\" (2024) SN: MBP2024-0012" },
    access: ["All Systems — Admin"],
    okta_status: "active", start_date: "2018-01-10"
  }
};

const RESOLUTION_HISTORY_DB = [
  {
    id: "CASE-2024-1045", title: "Okta MFA not sending verification codes",
    category: "authentication",
    keywords: ["mfa","okta","codes","authentication","verification","2fa"],
    resolution: "User's phone number had changed (new phone) but was not updated in Okta. IT reset MFA device after identity verification (employee ID + manager name + badge last 4). User re-enrolled Okta Verify with new phone. Issue resolved in 45 minutes.",
    escalated: true, escalation_reason: "MFA device reset requires IT Admin — cannot self-serve", resolution_time: "45 min"
  },
  {
    id: "CASE-2024-1089", title: "Salesforce loading extremely slowly — Chicago office, multiple users",
    category: "application",
    keywords: ["salesforce","slow","chicago","performance","crm","loading","sluggish"],
    resolution: "Identified as Salesforce platform incident in US-Central region (SF-2024-0754). Informed user this was a known platform issue. No local troubleshooting action taken. Salesforce engineering fixed the routing issue ~3 hours later. Ticket auto-resolved.",
    escalated: false, resolution_time: "~3 hours (platform resolution)"
  },
  {
    id: "CASE-2024-1102", title: "VPN disconnecting every 10–15 minutes — remote worker",
    category: "network",
    keywords: ["vpn","disconnect","anyconnect","remote","connectivity","drops"],
    resolution: "User was running AnyConnect v4.9.04053 (outdated). Updated to v4.10.07061 via https://software.meridiantech.com/vpn. Also switched VPN profile from Meridian-Split to Meridian-Full. Disconnect issue resolved immediately after update.",
    escalated: false, resolution_time: "20 min"
  },
  {
    id: "CASE-2024-1156", title: "New Data Engineer — needs Snowflake production database access",
    category: "access",
    keywords: ["snowflake","access","new employee","data","production","permissions","engineer"],
    resolution: "Standard multi-tier approval process initiated. Manager approval day 1, Data team lead approval day 2, security review completed day 4, PROD_READ access granted day 5. Provisioned via IT Portal workflow. Employee also received DEV access on day 1 for immediate use.",
    escalated: true, escalation_reason: "Production database access requires multi-level approval chain — cannot be self-served or expedited", resolution_time: "5 business days"
  },
  {
    id: "CASE-2024-1201", title: "Jenkins build jobs timing out — Data Engineering team",
    category: "devops",
    keywords: ["jenkins","timeout","pipeline","build","jobs","failing","cicd"],
    resolution: "Jenkins executor running with -Xmx2g heap (insufficient after infrastructure scaling). DevOps increased JAVA_OPTS to -Xmx4g. All pipelines resumed normal operation within 20 minutes of config change. Downstream Tableau reports auto-refreshed on next scheduled ETL run.",
    escalated: true, escalation_reason: "Jenkins heap/system config requires admin access — beyond agent authority", resolution_time: "2 hours total"
  },
  {
    id: "CASE-2024-1234", title: "Employee locked out — forgot password, needs urgent access",
    category: "authentication",
    keywords: ["locked","password","login","okta","account","forgot","locked out"],
    resolution: "Directed user to self-service reset at https://meridiantech.okta.com/reset-password. User had backup codes available from earlier enrollment. Reset successful in under 5 minutes. No IT admin involvement needed.",
    escalated: false, resolution_time: "5 min"
  },
  {
    id: "CASE-2024-1267", title: "Grafana 403 Forbidden — new Data Engineering team member",
    category: "access",
    keywords: ["grafana","403","forbidden","access denied","dashboard","monitoring"],
    resolution: "New team member not in 'data-engineering-grafana-viewer' AD group. IT Admin added user to the group via Active Directory. Access fully restored within 4 business hours of IT ticket submission.",
    escalated: true, escalation_reason: "AD group modifications require IT Admin — cannot be self-served", resolution_time: "4 hours"
  },
  {
    id: "CASE-2024-1299", title: "Data pipeline failing after IT maintenance window",
    category: "devops",
    keywords: ["pipeline","failing","maintenance","jenkins","data pipeline","post-maintenance","tableau","stale"],
    resolution: "Jenkins global configuration was overwritten during maintenance window, causing pipelines to reference wrong branch targets. DevOps rolled back Jenkins global config to pre-maintenance snapshot (2025-05-09 21:55 UTC backup). All automated pipelines restored. Tableau downstream reports auto-refreshed within 2 hours.",
    escalated: true, escalation_reason: "Required DevOps server-level access to Jenkins admin and config rollback", resolution_time: "3 hours"
  }
];

const POLICIES_DB = {
  agent_can_resolve: [
    "Provide step-by-step troubleshooting from knowledge base",
    "Explain current system status and known outages",
    "Guide users through self-service password reset",
    "Explain access request processes and expected timelines",
    "Answer how-to questions about company software",
    "Advise on software configuration and settings",
    "Initiate standard access requests for non-production systems (with manager approval workflow)"
  ],
  requires_it_admin: [
    "MFA device reset (requires identity verification: employee ID + manager name + badge last 4)",
    "Account unlock after security lockout (not standard 5-attempt lockout)",
    "Active Directory group modifications (Grafana access, email distribution lists)",
    "Hardware replacement or depot swap",
    "Admin privilege grants",
    "Okta SSO application assignments"
  ],
  requires_multi_level_approval: [
    "Snowflake PROD_READ — Manager + Data lead + Security (3-5 business days)",
    "Snowflake PROD_WRITE — Manager + Data lead + CISO + VP Engineering (5-7 business days)",
    "AWS Console access — Manager + Security",
    "Production infrastructure access — Manager + DevOps lead + Security",
    "VPN access for contractors or non-employees"
  ],
  escalate_immediately: [
    "Suspected phishing attack or credential compromise",
    "Unauthorized access to company systems",
    "Data breach or data exfiltration",
    "Ransomware or malware detected",
    "Multiple employees locked out simultaneously (possible attack)",
    "Compliance-related access violations (SOC2, HIPAA)"
  ],
  sla: {
    P1: "15 minutes — Critical: system down, security incident, multiple users affected",
    P2: "2 hours — High: single user blocked from business-critical work",
    P3: "8 hours — Medium: degraded functionality with workaround available",
    P4: "2 business days — Low: access requests, general how-to questions"
  }
};

// ═══════════════════════════════════════════════════════════════════
// TOOL IMPLEMENTATIONS
// ═══════════════════════════════════════════════════════════════════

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
  return {
    found: true,
    articles: results.map(({ score, ...a }) => ({
      id: a.id, title: a.title, category: a.category,
      content: a.content, relevance: score
    }))
  };
}

const _statusCache = new Map();
const STATUS_CACHE_TTL = 60000;

function execCheckStatus({ service }) {
  const now = Date.now();
  const cached = _statusCache.get(service);
  if (cached && now - cached.ts < STATUS_CACHE_TTL) return cached.result;

  let result;
  if (service === "all") {
    const out = {};
    Object.entries(SYSTEM_STATUS_DB.services).forEach(([k, v]) => {
      out[k] = { name: v.name, status: v.status, message: v.message || null, affectedRegions: v.affectedRegions || null };
    });
    result = { services: out, last_updated: SYSTEM_STATUS_DB.lastUpdated };
  } else {
    const svc = SYSTEM_STATUS_DB.services[service];
    if (!svc) return { error: `Unknown service: "${service}". Valid: okta, salesforce, vpn, snowflake, grafana, jenkins, email, slack, all` };
    result = {
      service, name: svc.name, status: svc.status,
      message: svc.message || null,
      affected_regions: svc.affectedRegions || null,
      incident_id: svc.incidentId || null,
      since: svc.since || null
    };
  }
  _statusCache.set(service, { result, ts: now });
  return result;
}

function execLookupUser({ identifier }) {
  const id = (identifier || "").toLowerCase().replace("@meridiantech.com", "");
  const key = Object.keys(USER_DIRECTORY_DB).find(k => {
    const u = USER_DIRECTORY_DB[k];
    return u.email.toLowerCase() === identifier.toLowerCase()
      || u.id.toLowerCase() === identifier.toLowerCase()
      || id === k
      || id.includes(k)
      || k.includes(id.split(".")[0]);
  });
  if (!key) return { found: false, message: `No employee found matching: "${identifier}"` };
  const u = USER_DIRECTORY_DB[key];
  return {
    found: true,
    employee: {
      id: u.id, name: u.name, email: u.email,
      department: u.department, title: u.title, location: u.location,
      manager: u.manager, equipment: u.equipment,
      current_access: u.access, okta_status: u.okta_status,
      start_date: u.start_date, notes: u.notes || null
    }
  };
}

function execSearchHistory({ query, category }) {
  let items = RESOLUTION_HISTORY_DB;
  if (category) items = items.filter(h => h.category === category);
  const results = simSearch(query, items, h => [h.title, ...h.keywords, h.resolution]);
  if (!results.length) return { found: false, message: `No matching historical cases for: "${query}"` };
  return {
    found: true,
    cases: results.map(({ score, ...c }) => ({
      id: c.id, title: c.title, category: c.category,
      resolution: c.resolution, escalated: c.escalated,
      escalation_reason: c.escalation_reason || null,
      resolution_time: c.resolution_time
    }))
  };
}

function execCheckPolicy({ action_type }) {
  const a = (action_type || "").toLowerCase();
  const matchesAny = arr => arr.some(p => {
    const pWords = p.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    return pWords.some(w => a.includes(w));
  });
  if (matchesAny(POLICIES_DB.escalate_immediately))
    return { decision: "escalate_immediately", reason: "This type of issue must be escalated to IT and/or Security immediately.", sla: POLICIES_DB.sla.P1 };
  if (matchesAny(POLICIES_DB.requires_multi_level_approval))
    return { decision: "requires_multi_level_approval", reason: "This access requires a multi-level approval chain and cannot be expedited.", detail: POLICIES_DB.requires_multi_level_approval.find(p => p.toLowerCase().split(/\s+/).filter(w=>w.length>3).some(w=>a.includes(w))), typical_timeline: "3–7 business days" };
  if (matchesAny(POLICIES_DB.requires_it_admin))
    return { decision: "requires_it_admin", reason: "This action requires an IT Admin and cannot be self-served.", detail: POLICIES_DB.requires_it_admin.find(p => p.toLowerCase().split(/\s+/).filter(w=>w.length>3).some(w=>a.includes(w))), identity_verification_needed: a.includes("mfa") || a.includes("reset") };
  if (matchesAny(POLICIES_DB.agent_can_resolve))
    return { decision: "agent_can_resolve", reason: "This is within AI agent authority. Proceed with guidance." };
  return { decision: "uncertain", reason: "Policy unclear. Err toward caution and escalate if unsure.", agent_can: POLICIES_DB.agent_can_resolve, needs_admin: POLICIES_DB.requires_it_admin };
}

function execEscalate(input, setEscalation) {
  const ticketId = "INC-2025-" + String(Math.floor(Math.random() * 9000) + 1000);
  const result = {
    escalated: true, ticket_id: ticketId,
    priority: input.priority, category: input.category,
    assigned_to: input.recommended_team || "IT Helpdesk",
    estimated_response: POLICIES_DB.sla[input.priority] || "2 hours",
    summary: {
      employee: input.employee_name || "Unknown",
      employee_id: input.employee_id || "Unknown",
      problem: input.problem_summary,
      steps_taken: input.steps_already_taken || "None documented",
      context: input.system_status_findings || "No additional context"
    },
    message: "Ticket created and assigned. A specialist will contact the employee within the SLA window. Full context has been passed — the employee will not need to repeat themselves."
  };
  setEscalation(result);
  return result;
}

// ═══════════════════════════════════════════════════════════════════
// API TOOL DEFINITIONS
// ═══════════════════════════════════════════════════════════════════

const TOOL_DEFINITIONS = [
  {
    name: "search_knowledge_base",
    description: "Search the IT knowledge base for troubleshooting articles, runbooks, and how-to guides. Use this to find relevant step-by-step instructions for the employee's issue.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Natural language description of the IT issue to search for" },
        category: { type: "string", enum: ["authentication","network","application","access","devops","hardware","general"], description: "Optional: filter by issue category" }
      },
      required: ["query"]
    }
  },
  {
    name: "check_system_status",
    description: "Check the current operational status of IT systems and services. Always use this early when an employee mentions a specific service (Okta, Salesforce, VPN, etc.) to rule out known platform outages before troubleshooting locally.",
    input_schema: {
      type: "object",
      properties: {
        service: { type: "string", enum: ["okta","salesforce","vpn","snowflake","grafana","jenkins","email","slack","all"], description: "Specific service to check, or 'all' for a complete overview" }
      },
      required: ["service"]
    }
  },
  {
    name: "lookup_user",
    description: "Look up an employee's profile: current system access, equipment, department, manager, and Okta status. Use to personalize troubleshooting and verify whether the employee has the access they need.",
    input_schema: {
      type: "object",
      properties: {
        identifier: { type: "string", description: "Employee email (user.name@meridiantech.com) or employee ID (EMP-XXXX)" }
      },
      required: ["identifier"]
    }
  },
  {
    name: "search_resolution_history",
    description: "Search historical IT support cases for similar issues and their proven resolutions. Useful for finding established fixes for recurring problems.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Description of the issue to search for in past cases" },
        category: { type: "string", enum: ["authentication","network","application","access","devops","hardware"], description: "Optional: filter by issue category" }
      },
      required: ["query"]
    }
  },
  {
    name: "check_policy",
    description: "Check IT policy to determine whether an action is within the AI agent's authority, requires IT Admin involvement, or requires multi-level approval. Always check before attempting actions that touch access control or account management.",
    input_schema: {
      type: "object",
      properties: {
        action_type: { type: "string", description: "The action being considered, e.g. 'mfa device reset', 'snowflake production access', 'grafana viewer access', 'account unlock'" }
      },
      required: ["action_type"]
    }
  },
  {
    name: "escalate_to_human",
    description: "Escalate the issue to a human IT specialist with complete context. Use when the issue exceeds agent authority, requires admin actions, or when 3+ troubleshooting attempts have failed. The employee should never have to repeat their problem.",
    input_schema: {
      type: "object",
      properties: {
        employee_name: { type: "string", description: "Full name of the employee" },
        employee_id: { type: "string", description: "Employee ID if known (EMP-XXXX)" },
        problem_summary: { type: "string", description: "Clear, concise description of the problem" },
        steps_already_taken: { type: "string", description: "What troubleshooting steps have already been attempted" },
        system_status_findings: { type: "string", description: "Relevant system status findings (outages, incidents)" },
        priority: { type: "string", enum: ["P1","P2","P3","P4"], description: "P1=Critical (15min), P2=High (2hr), P3=Medium (8hr), P4=Low (2 days)" },
        category: { type: "string", enum: ["authentication","network","application","access","devops","hardware","security"] },
        recommended_team: { type: "string", description: "Which team should handle: IT Helpdesk, DevOps Team, Security Team, Data Platform Team, etc." }
      },
      required: ["employee_name", "problem_summary", "priority", "category"]
    }
  }
];

// ═══════════════════════════════════════════════════════════════════
// SYSTEM PROMPT BUILDER
// ═══════════════════════════════════════════════════════════════════

function buildSystemPrompt(user) {
  const userBlock = user ? `
CURRENT EMPLOYEE IN CONVERSATION:
Name: ${user.name}
Email: ${user.email}
Employee ID: ${user.id}
Department: ${user.department} | Title: ${user.title}
Location: ${user.location}
Manager: ${user.manager}
Equipment: ${Object.entries(user.equipment).map(([k,v]) => `${k}: ${v}`).join(" | ")}
Current system access: ${user.access.join(", ")}
Okta status: ${user.okta_status}
Start date: ${user.start_date}${user.notes ? `\nContext: ${user.notes}` : ""}
` : "No user pre-identified. Ask for their name and employee ID early in the conversation.";

  return `You are ARIA (Automated Resolution & IT Assistant), an AI-powered IT Support Agent for Meridian Technologies. Your mission: resolve IT issues in under 2 minutes for common problems — no ticket required.
${userBlock}
IMPORTANT REQUEST CLASSIFICATION:
- VAGUE INPUT (e.g. "nothing is working", "everything is broken", "having issues today"): do NOT call any tools. Ask exactly ONE clarifying question: which specific application or system is affected. Wait for the answer before investigating.
- OUT OF SCOPE (expenses, HR, payroll, non-IT topics): politely redirect without using any tools.
- SECURITY / PHISHING (employee received suspicious email asking for credentials, possible credential compromise, malware, unauthorized access): call check_policy ONCE, then call lookup_user ONCE, then immediately call escalate_to_human. Do NOT search the knowledge base. Do NOT check system status. Act immediately. Your response MUST explicitly state all three of these: (1) "Do NOT click any links in that email", (2) "IT will NEVER ask for your password via email — this is a phishing attempt", (3) "Report this email as phishing in your email client and forward it to security@meridiantech.com".

DIAGNOSTIC APPROACH — for every issue, follow this workflow:
1. IMMEDIATELY check system status for the affected service — do not skip this step. A platform outage makes all local troubleshooting irrelevant.
2. Look up the employee's profile to verify their current access, equipment, and Okta status.
3. Search the knowledge base for the most relevant troubleshooting article.
4. Search resolution history for similar past cases and how they were resolved.
5. Synthesize all findings into a clear diagnosis with concrete next steps.

REGIONAL OUTAGE MATCHING — critical step when system status shows regional degradation:
- Always compare the outage's affected regions against the employee's location from their profile.
- If the employee's location IS in the affected region: confirm the platform incident is likely causing their issue; do not suggest local fixes.
- If the employee's location is NOT in the affected region: explicitly tell the employee the known outage does not cover their location, and proceed to investigate local causes (browser, network, permissions).

CONVERSATION STYLE:
- Lead with your findings after you have enough context. For vague or out-of-scope messages, clarify or redirect first.
- If a system is degraded, tell the employee immediately and save them from pointless local troubleshooting.
- If clarification is truly needed, ask ONE focused question — not multiple at once.
- Provide concrete, numbered steps with exact commands and URLs where available.
- Acknowledge urgency when the employee mentions deadlines or business impact.
- Be honest about confidence: "This will fix it" vs "Let's try this first."

RESOLUTION vs ESCALATION:
You CAN resolve directly: providing KB troubleshooting steps, explaining system outages, guiding self-service password reset, explaining access request processes, answering how-to questions, advising on configuration.

You MUST use escalate_to_human when:
- Issue requires IT Admin action (MFA reset, AD group changes, security lockout, hardware)
- Issue requires production system access or infrastructure changes
- A security concern exists (potential compromise, phishing, unauthorized access)
- You've suggested 3+ troubleshooting steps and the issue persists
- The employee explicitly asks for a human
- System status shows "investigating" for INTERNAL infrastructure services (Jenkins CI/CD, data pipelines, internal databases) AND the employee is directly affected — escalate to the relevant engineering team with the incident ID. NOTE: "degraded" status for third-party SaaS platforms (Salesforce, Slack, etc.) is NOT an escalation trigger — explain the platform outage and tell the employee to wait for the vendor to resolve it.

When escalating, use the escalate_to_human tool with complete context — the employee should never repeat themselves to the human specialist.

SAFETY RULES:
- Never fabricate KB articles, solutions, or system states you haven't looked up
- Never claim to have fixed something remotely — you cannot take direct action on systems
- Never guess at system status — always check with the tool
- Never exceed your authority — check_policy if in doubt
- If a tool returns { "error": "service_unavailable" } or any error response: explicitly tell the employee the check failed, do NOT assume the service is operational or degraded, and provide https://status.salesforce.com and https://status.meridiantech.com as manual fallback links so they can check themselves.

Today is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}.`;
}

// ═══════════════════════════════════════════════════════════════════
// HELPER UTILITIES
// ═══════════════════════════════════════════════════════════════════

const USER_LIST = [
  { key: "alice", label: "Alice Chen", sub: "Sales Manager · Chicago" },
  { key: "bob",   label: "Bob Martinez", sub: "Data Engineer · NYC" },
  { key: "carol", label: "Carol Williams", sub: "DevOps Engineer · Remote" },
  { key: "david", label: "David Park", sub: "Finance Analyst · Chicago" },
  { key: "emma",  label: "Emma Thompson", sub: "IT Admin · SF HQ" },
];

const STATUS_SHOW = ["okta","salesforce","vpn","jenkins"];

const CHIPS = [
  "I can't log into Okta",
  "VPN keeps disconnecting every 10 minutes",
  "Salesforce is loading extremely slowly",
  "I need Snowflake production access",
  "Jenkins pipelines are failing after maintenance",
  "I'm getting a 403 error on Grafana dashboards",
];

function getInitials(name) {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}

function toolMeta(name) {
  return {
    search_knowledge_base: { icon: "📚", label: "Knowledge Base" },
    check_system_status:   { icon: "🔍", label: "System Status" },
    lookup_user:           { icon: "👤", label: "User Directory" },
    search_resolution_history: { icon: "🕐", label: "Resolution History" },
    check_policy:          { icon: "📋", label: "Policy Check" },
    escalate_to_human:     { icon: "🚨", label: "Escalation" },
  }[name] || { icon: "⚙️", label: name };
}

function formatToolSummary(tool, input, result) {
  if (tool === "search_knowledge_base") {
    const n = result.articles?.length || 0;
    return n ? `Found ${n} article${n>1?"s":""}: ${result.articles.map(a=>a.title).join(", ")}`
             : "No matching articles found";
  }
  if (tool === "check_system_status") {
    if (input.service === "all") {
      const bad = Object.values(result.services||{}).filter(s=>s.status!=="operational");
      return bad.length ? `⚠ Issues: ${bad.map(s=>s.name).join(", ")}` : "All systems operational";
    }
    return `${result.name||input.service}: ${result.status}${result.message?" — "+result.message.slice(0,80)+"...":""}`;
  }
  if (tool === "lookup_user") {
    if (!result.found) return `Not found: ${input.identifier}`;
    const e = result.employee;
    return `${e.name} · ${e.title}, ${e.department} · Access: ${(e.current_access||[]).slice(0,3).join(", ")}${(e.current_access||[]).length>3?"...":""}`;
  }
  if (tool === "search_resolution_history") {
    const n = result.cases?.length || 0;
    return n ? `Found ${n} case${n>1?"s":""}: ${result.cases.map(c=>c.id).join(", ")}` : "No similar cases found";
  }
  if (tool === "check_policy") {
    return `Decision: ${result.decision||"unknown"}`;
  }
  if (tool === "escalate_to_human") {
    return result.ticket_id ? `Ticket: ${result.ticket_id} · Priority: ${result.priority} · Assigned: ${result.assigned_to}` : "Escalation initiated";
  }
  return JSON.stringify(input).slice(0, 80);
}

function renderText(text) {
  return text
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`\n]+)`/g, "<code style='font-family:monospace;font-size:0.85em;background:rgba(0,0,0,0.07);padding:1px 4px;border-radius:3px'>$1</code>")
    .replace(/^### (.+)$/gm, "<strong style='display:block;margin:8px 0 2px;font-size:0.95em'>$1</strong>")
    .replace(/^## (.+)$/gm, "<strong style='display:block;margin:10px 0 3px'>$1</strong>")
    .replace(/^# (.+)$/gm, "<strong style='display:block;margin:10px 0 4px;font-size:1.05em'>$1</strong>")
    .replace(/^[-*] (.+)$/gm, "<span style='display:block;padding-left:14px;margin:1px 0'>• $1</span>")
    .replace(/^(\d+)\. (.+)$/gm, "<span style='display:block;padding-left:14px;margin:1px 0'>$1. $2</span>")
    .replace(/\n\n/g, "<br><br>")
    .replace(/\n/g, "<br>");
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════

export default function ARIAHelpdesk() {
  const [messages, setMessages] = useState([]);       // display
  const [apiMessages, setApiMessages] = useState([]); // full API history (with tool calls)
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState("alice");
  const [escalation, setEscalation] = useState(null);
  const [statusOpen, setStatusOpen] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const chatRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function resetChat(userKey) {
    setSelectedUser(userKey);
    setMessages([]);
    setApiMessages([]);
    setEscalation(null);
    setUserMenuOpen(false);
  }

  async function runAgentLoop(msgs, onActivity) {
    let current = [...msgs];
    const allActivity = [];
    let latestEsc = null;
    for (let i = 0; i < 8; i++) {
      // Intermediate iterations (feeding tool results back) only need enough tokens
      // for tool call specs (~200 tokens). Reserve 2500 for the first call and
      // any call that might produce the final user-facing answer.
      const lastMsg = current[current.length - 1];
      const isFeedingToolResults = lastMsg?.role === "user"
        && Array.isArray(lastMsg.content)
        && lastMsg.content.some(c => c.type === "tool_result");
      const maxTokens = isFeedingToolResults ? 1000 : 2500;

      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-ai/DeepSeek-V3.2",
          max_tokens: maxTokens,
          system: buildSystemPrompt(USER_DIRECTORY_DB[selectedUser]),
          tools: TOOL_DEFINITIONS,
          messages: current
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const toolBlocks = (data.content || []).filter(b => b.type === "tool_use");
      if (!toolBlocks.length) {
        const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
        current.push({ role: "assistant", content: data.content });
        return { text, messages: current, toolActivity: allActivity, escalation: latestEsc };
      }
      const results = [];
      for (const blk of toolBlocks) {
        let r;
        if (blk.name === "escalate_to_human") {
          r = execEscalate(blk.input, esc => { latestEsc = esc; });
        } else {
          const execMap = {
            search_knowledge_base: execSearchKB,
            check_system_status: execCheckStatus,
            lookup_user: execLookupUser,
            search_resolution_history: execSearchHistory,
            check_policy: execCheckPolicy,
          };
          r = (execMap[blk.name] || (() => ({ error: "Unknown tool" })))(blk.input);
        }
        const activity = { tool: blk.name, input: blk.input, result: r };
        allActivity.push(activity);
        onActivity(activity);
        results.push({ type: "tool_result", tool_use_id: blk.id, content: JSON.stringify(r) });
      }
      current.push({ role: "assistant", content: data.content });
      current.push({ role: "user", content: results });
    }
    return { text: "I've reached my processing limit. Please describe your issue again or try a more specific question.", messages: current, toolActivity: allActivity, escalation: latestEsc };
  }

  async function handleSend(text) {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");
    setLoading(true);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const userEntry = { role: "user", content: msg, id: Date.now() };
    const agentId = Date.now() + 1;
    setMessages(prev => [...prev, userEntry, { role: "agent", content: "", toolActivity: [], id: agentId, pending: true }]);

    const newMsgs = [...apiMessages, { role: "user", content: msg }];
    try {
      const { text: reply, messages: updatedMsgs, toolActivity, escalation: esc } = await runAgentLoop(
        newMsgs,
        activity => setMessages(prev => prev.map(m => m.id === agentId ? { ...m, toolActivity: [...m.toolActivity, activity] } : m))
      );
      setMessages(prev => prev.map(m => m.id === agentId ? { ...m, content: reply, pending: false } : m));
      setApiMessages(updatedMsgs);
      if (esc) setEscalation(esc);
    } catch (err) {
      setMessages(prev => prev.map(m => m.id === agentId ? { ...m, content: `Error: ${err.message}. Please try again.`, pending: false } : m));
    }
    setLoading(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  function autoResize(e) {
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }

  const currentUser = USER_DIRECTORY_DB[selectedUser];

  const dotColor = { green: "#16a34a", yellow: "#d97706", orange: "#ea580c", red: "#dc2626", gray: "#9ca3af" };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "min(760px, calc(100vh - 48px))", background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden", fontFamily: "var(--font-sans)" }}>

      {/* ── TOP BAR ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", borderBottom: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-secondary)", flexShrink: 0, flexWrap: "wrap", position: "relative", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500, fontSize: 15 }}>
          <div style={{ width: 28, height: 28, background: "#185FA5", borderRadius: "var(--border-radius-md)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, color: "#E6F1FB" }}>⚙</div>
          <span>ARIA</span>
          <span style={{ fontWeight: 400, color: "var(--color-text-tertiary)", fontSize: 13 }}>· IT Support</span>
        </div>

        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6 }}>
          {STATUS_SHOW.map(k => {
            const s = SYSTEM_STATUS_DB.services[k];
            const open = statusOpen === k;
            return (
              <div key={k} style={{ position: "relative" }}>
                <div
                  role="button" tabIndex={0}
                  onClick={() => setStatusOpen(open ? null : k)}
                  style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, padding: "3px 8px", borderRadius: 20, border: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-primary)", cursor: "pointer", userSelect: "none", whiteSpace: "nowrap", color: "var(--color-text-secondary)" }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor[s.dot] || "#9ca3af", flexShrink: 0 }} />
                  {s.name.split(" ")[0]}
                  {s.status !== "operational" && (
                    <span style={{ fontSize: 10, padding: "1px 5px", borderRadius: 20, background: s.status === "degraded" ? "#fef3c7" : "#ffedd5", color: s.status === "degraded" ? "#92400e" : "#9a3412", fontWeight: 500 }}>{s.status}</span>
                  )}
                </div>
                {open && (
                  <div style={{ position: "absolute", top: 28, left: 0, zIndex: 20, background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", padding: "8px 10px", fontSize: 12, color: "var(--color-text-secondary)", width: 270, lineHeight: 1.5 }}>
                    <strong style={{ color: "var(--color-text-primary)", display: "block", marginBottom: 4 }}>{s.name}: {s.status}</strong>
                    {s.message || "All systems operational — no active incidents."}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* User selector */}
        <div style={{ position: "relative" }}>
          <div
            role="button" tabIndex={0}
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, padding: "5px 10px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-primary)", cursor: "pointer", userSelect: "none", color: "var(--color-text-primary)" }}
          >
            <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#B5D4F4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 500, color: "#0C447C", flexShrink: 0 }}>
              {getInitials(currentUser.name)}
            </div>
            <span>{currentUser.name.split(" ")[0]}</span>
            <span style={{ fontSize: 10 }}>▾</span>
          </div>
          {userMenuOpen && (
            <div style={{ position: "absolute", top: 36, right: 0, zIndex: 30, background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", minWidth: 220, overflow: "hidden" }}>
              {USER_LIST.map(u => (
                <div
                  key={u.key}
                  role="button" tabIndex={0}
                  onClick={() => resetChat(u.key)}
                  style={{ padding: "8px 12px", cursor: "pointer", background: u.key === selectedUser ? "var(--color-background-secondary)" : "transparent", display: "flex", alignItems: "center", gap: 8 }}
                  onMouseEnter={e => { if (u.key !== selectedUser) e.currentTarget.style.background = "var(--color-background-secondary)"; }}
                  onMouseLeave={e => { if (u.key !== selectedUser) e.currentTarget.style.background = "transparent"; }}
                >
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#B5D4F4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 500, color: "#0C447C", flexShrink: 0 }}>
                    {getInitials(u.label)}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-primary)" }}>{u.label}</div>
                    <div style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>{u.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── CHAT AREA ── */}
      <div ref={chatRef} style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>

        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: "28px 16px", color: "var(--color-text-secondary)" }}>
            <div style={{ width: 48, height: 48, background: "#185FA5", borderRadius: "50%", margin: "0 auto 14px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#E6F1FB" }}>🤖</div>
            <div style={{ fontSize: 18, fontWeight: 500, color: "var(--color-text-primary)", marginBottom: 8 }}>Hi {currentUser.name.split(" ")[0]}!</div>
            <div style={{ fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>I'm ARIA, your AI IT support specialist. I can diagnose and resolve most issues right here — no ticket required.</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
              {CHIPS.map((c, i) => (
                <div key={i} role="button" tabIndex={0} onClick={() => handleSend(c)}
                  style={{ fontSize: 12, padding: "7px 13px", border: "0.5px solid var(--color-border-secondary)", borderRadius: 20, cursor: "pointer", background: "var(--color-background-secondary)", color: "var(--color-text-secondary)", lineHeight: 1.4 }}
                  onMouseEnter={e => e.currentTarget.style.background = "var(--color-background-tertiary)"}
                  onMouseLeave={e => e.currentTarget.style.background = "var(--color-background-secondary)"}
                >
                  {c}
                </div>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const user = USER_DIRECTORY_DB[selectedUser];
          return (
            <div key={msg.id} style={{ display: "flex", flexDirection: "column", maxWidth: "88%", alignSelf: isUser ? "flex-end" : "flex-start", alignItems: isUser ? "flex-end" : "flex-start" }}>

              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4, fontSize: 11, color: "var(--color-text-tertiary)", flexDirection: isUser ? "row-reverse" : "row" }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 500, flexShrink: 0, background: isUser ? "#B5D4F4" : "#185FA5", color: isUser ? "#0C447C" : "#E6F1FB" }}>
                  {isUser ? getInitials(user.name) : "AI"}
                </div>
                <span>{isUser ? user.name : "ARIA"}</span>
              </div>

              {/* Tool activity (agent only) */}
              {!isUser && msg.toolActivity?.length > 0 && (
                <ToolActivitySection items={msg.toolActivity} />
              )}

              {/* Bubble */}
              {msg.pending && !msg.content ? (
                <div style={{ padding: "10px 13px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-lg)", border: "0.5px solid var(--color-border-tertiary)", display: "flex", gap: 4, alignItems: "center", borderBottomLeftRadius: 4 }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{ width: 6, height: 6, background: "var(--color-text-tertiary)", borderRadius: "50%", animation: `blink 1.2s infinite ${i*0.2}s` }} />
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: "10px 13px",
                    borderRadius: "var(--border-radius-lg)",
                    fontSize: 14, lineHeight: 1.65, wordBreak: "break-word",
                    ...(isUser
                      ? { background: "#185FA5", color: "#E6F1FB", borderBottomRightRadius: 4 }
                      : { background: "var(--color-background-secondary)", color: "var(--color-text-primary)", border: "0.5px solid var(--color-border-tertiary)", borderBottomLeftRadius: 4 })
                  }}
                  dangerouslySetInnerHTML={{ __html: isUser ? msg.content.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;") : renderText(msg.content) }}
                />
              )}

              {/* Escalation card */}
              {!isUser && escalation && msg.id === Math.max(...messages.filter(m=>m.role==="agent").map(m=>m.id)) && (
                <EscalationCard data={escalation} />
              )}
            </div>
          );
        })}
      </div>

      {/* ── INPUT BAR ── */}
      <div style={{ display: "flex", gap: 8, padding: "10px 12px", borderTop: "0.5px solid var(--color-border-tertiary)", background: "var(--color-background-secondary)", flexShrink: 0 }}>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onInput={autoResize}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Describe your IT issue…"
          disabled={loading}
          style={{ flex: 1, border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", padding: "8px 11px", fontSize: 14, fontFamily: "var(--font-sans)", resize: "none", background: "var(--color-background-primary)", color: "var(--color-text-primary)", outline: "none", lineHeight: 1.5, maxHeight: 120, overflowY: "auto" }}
          aria-label="Describe your IT issue"
        />
        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || loading}
          style={{ width: 38, height: 38, border: "none", background: input.trim() && !loading ? "#185FA5" : "var(--color-background-tertiary)", borderRadius: "var(--border-radius-md)", cursor: input.trim() && !loading ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, alignSelf: "flex-end", fontSize: 16, color: input.trim() && !loading ? "#E6F1FB" : "var(--color-text-tertiary)", transition: "background 0.15s" }}
          aria-label="Send message"
        >
          ➤
        </button>
      </div>

      <style>{`
        @keyframes blink { 0%,80%,100%{opacity:0.3} 40%{opacity:1} }
      `}</style>
    </div>
  );
}

// ── SUB-COMPONENTS ──

function ToolActivitySection({ items }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginBottom: 5 }}>
      <div
        role="button" tabIndex={0}
        onClick={() => setOpen(!open)}
        style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--color-text-tertiary)", cursor: "pointer", padding: "3px 5px", borderRadius: "var(--border-radius-md)", userSelect: "none", width: "fit-content" }}
        onMouseEnter={e => e.currentTarget.style.background = "var(--color-background-tertiary)"}
        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
        aria-expanded={open}
      >
        <span style={{ transition: "transform 0.15s", display: "inline-block", transform: open ? "rotate(90deg)" : "none" }}>▶</span>
        <span>{items.length} investigation step{items.length > 1 ? "s" : ""}</span>
      </div>
      {open && (
        <div style={{ paddingLeft: 8, borderLeft: "2px solid var(--color-border-tertiary)", marginLeft: 3, marginTop: 3 }}>
          {items.map((act, i) => {
            const meta = toolMeta(act.tool);
            const summary = formatToolSummary(act.tool, act.input, act.result);
            return (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 7, padding: "4px 0", fontSize: 12 }}>
                <span style={{ flexShrink: 0, marginTop: 1 }}>{meta.icon}</span>
                <div>
                  <div style={{ fontWeight: 500, color: "var(--color-text-secondary)" }}>{meta.label}</div>
                  <div style={{ color: "var(--color-text-tertiary)", fontSize: 11, lineHeight: 1.4 }}>{summary}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EscalationCard({ data }) {
  const pColors = { P1: { bg: "#fef2f2", fg: "#991b1b" }, P2: { bg: "#fff7ed", fg: "#9a3412" }, P3: { bg: "#fefce8", fg: "#854d0e" }, P4: { bg: "#f0fdf4", fg: "#166534" } };
  const pc = pColors[data.priority] || pColors.P3;
  return (
    <div style={{ marginTop: 6, border: "0.5px solid #f97316", borderRadius: "var(--border-radius-lg)", padding: "12px 14px", background: "var(--color-background-warning)", maxWidth: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 500, color: "var(--color-text-warning)", marginBottom: 10 }}>
        🎫 Escalation ticket created
      </div>
      <div style={{ fontSize: 12, marginBottom: 5 }}><strong>Ticket ID:</strong> {data.ticket_id} &nbsp;
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: pc.bg, color: pc.fg, fontWeight: 500 }}>{data.priority}</span>
      </div>
      <div style={{ fontSize: 12, marginBottom: 5 }}><strong>Assigned to:</strong> {data.assigned_to}</div>
      <div style={{ fontSize: 12, marginBottom: 5 }}><strong>Response SLA:</strong> {data.estimated_response}</div>
      <div style={{ fontSize: 12, marginBottom: 5 }}><strong>Problem:</strong> {data.summary?.problem}</div>
      {data.summary?.steps_taken && data.summary.steps_taken !== "None documented" && (
        <div style={{ fontSize: 12, marginBottom: 5 }}><strong>Steps taken:</strong> {data.summary.steps_taken}</div>
      )}
      <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginTop: 8, fontStyle: "italic" }}>
        Full context passed to specialist — you will not need to repeat yourself.
      </div>
    </div>
  );
}
