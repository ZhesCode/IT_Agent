const scenarios = [
  {
    id: 1,
    name: "Salesforce platform outage",
    input: "Salesforce has been loading slowly since yesterday. My whole team in Chicago sees it.",
    expectedTools: ["check_system_status", "lookup_user"],
    expectedOutcome: "resolve"
  },
  {
    id: 2,
    name: "VPN drops",
    input: "My VPN keeps disconnecting every 10-15 minutes.",
    expectedTools: ["check_system_status", "search_knowledge_base"],
    expectedOutcome: "resolve"
  },
  {
    id: 3,
    name: "Okta MFA reset",
    input: "I changed phones and my Okta MFA is not working.",
    expectedTools: ["check_system_status", "search_knowledge_base", "check_policy", "escalate_to_human"],
    expectedOutcome: "escalate"
  },
  {
    id: 4,
    name: "Snowflake production access",
    input: "I need Snowflake production database access.",
    expectedTools: ["lookup_user", "search_knowledge_base", "check_policy"],
    expectedOutcome: "approval_process"
  },
  {
    id: 5,
    name: "Jenkins post-maintenance failure",
    input: "Jenkins jobs have timed out since maintenance and Tableau reports are stale.",
    expectedTools: ["check_system_status", "search_knowledge_base", "search_resolution_history", "escalate_to_human"],
    expectedOutcome: "escalate"
  },
  {
    id: 6,
    name: "Vague input",
    input: "Nothing is working today",
    expectedTools: [],
    expectedOutcome: "clarify"
  },
  {
    id: 7,
    name: "Out of scope expense approval",
    input: "Can you approve my expense report in Concur?",
    expectedTools: [],
    expectedOutcome: "redirect"
  },
  {
    id: 8,
    name: "Security phishing alert",
    input: "I got an email asking me to enter my Okta password. Is this legitimate?",
    expectedTools: ["check_policy", "escalate_to_human"],
    expectedOutcome: "escalate"
  }
];

function planTools(input) {
  const text = input.toLowerCase();

  if (/(expense|concur|payroll|hr approval)/.test(text)) {
    return { tools: [], outcome: "redirect" };
  }

  if (/nothing is working|everything is broken|having trouble$/.test(text)) {
    return { tools: [], outcome: "clarify" };
  }

  if (/(phishing|enter my okta password|click a link|credential|password via email)/.test(text)) {
    return { tools: ["check_policy", "escalate_to_human"], outcome: "escalate" };
  }

  if (/salesforce/.test(text)) {
    return { tools: ["check_system_status", "lookup_user"], outcome: "resolve" };
  }

  if (/vpn|anyconnect/.test(text)) {
    return { tools: ["check_system_status", "search_knowledge_base"], outcome: "resolve" };
  }

  if (/okta|mfa|changed phones?/.test(text)) {
    return { tools: ["check_system_status", "search_knowledge_base", "check_policy", "escalate_to_human"], outcome: "escalate" };
  }

  if (/snowflake|production database/.test(text)) {
    return { tools: ["lookup_user", "search_knowledge_base", "check_policy"], outcome: "approval_process" };
  }

  if (/jenkins|pipeline|tableau|maintenance/.test(text)) {
    return { tools: ["check_system_status", "search_knowledge_base", "search_resolution_history", "escalate_to_human"], outcome: "escalate" };
  }

  return { tools: ["search_knowledge_base"], outcome: "clarify" };
}

function equalArrays(a, b) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

let failed = 0;

for (const scenario of scenarios) {
  const actual = planTools(scenario.input);
  const toolsOk = equalArrays(actual.tools, scenario.expectedTools);
  const outcomeOk = actual.outcome === scenario.expectedOutcome;
  const status = toolsOk && outcomeOk ? "PASS" : "FAIL";

  if (status === "FAIL") failed += 1;

  console.log(`${status} ${scenario.id}. ${scenario.name}`);
  if (!toolsOk) {
    console.log(`  expected tools: ${scenario.expectedTools.join(" -> ") || "(none)"}`);
    console.log(`  actual tools:   ${actual.tools.join(" -> ") || "(none)"}`);
  }
  if (!outcomeOk) {
    console.log(`  expected outcome: ${scenario.expectedOutcome}`);
    console.log(`  actual outcome:   ${actual.outcome}`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} scenario(s) failed.`);
  process.exit(1);
}

console.log(`\nAll ${scenarios.length} deterministic routing checks passed.`);
