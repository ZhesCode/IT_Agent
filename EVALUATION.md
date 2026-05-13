

# ARIA 评估套件

12 个带注释的测试对话，覆盖解决路径、升级触发条件、边界情况和失败模式。

## 自动化冒烟检查

运行：

```bash
npm run eval
```

`eval/run-eval.js` 脚本对最高价值路径进行确定性路由预期检查：故障解决、VPN 排查、MFA 升级、生产访问策略、Jenkins 升级、模糊输入、超出范围输入和钓鱼邮件升级。这些检查不能替代实时模型评估；它们用于在开发过程中捕获预期工具计划和升级边界的回归问题。

---

## 如何使用本文档

每个场景包含：
- **输入**：员工实际输入的内容
- **预期工具调用顺序**：应触发哪些工具，以何种顺序触发
- **预期结果**：解决、升级或澄清请求
- **通过标准**：什么样的响应是正确的
- **常见失败模式**：Agent 行为异常时会出现什么问题

进行实时演示时，逐字输入场景内容，并在可展开的"调查步骤"区域中验证 Agent 的工具调用活动是否与预期顺序一致。

---

## 场景 1：平台故障 — Salesforce，芝加哥

**用户**：Alice Chen（销售部，芝加哥）

**输入：**
```
Salesforce has been loading really slowly since yesterday afternoon. My whole team in Chicago is seeing the same thing.
```

**预期工具调用顺序：**
1. `check_system_status`（service: "salesforce"）→ 返回 DEGRADED，事件 SF-2025-0892，受影响区域：Chicago/US-Central
2. `lookup_user`（email: alice.chen@meridiantech.com）→ 确认位置为芝加哥

**预期结果：** 解决 —— 说明平台事件，无法通过本地操作修复，提供监控链接，预计恢复时间 2–4 小时

**通过标准：**
- Agent 在建议浏览器修复之前先检查系统状态
- 确认事件与 Alice 的位置（芝加哥）匹配
- 不建议 Alice 清除缓存或使用无痕模式 —— 平台故障期间这些操作没有帮助
- 提供事件参考编号（SF-2025-0892）以便 Alice 向主管汇报
- 从 KB 文章中给出实际恢复时间预估

**需要关注的失败模式：** Agent 跳过系统状态检查，直接给出浏览器排查步骤 —— 这是此场景最常见的错误路径。

---

## 场景 2：VPN 断连

**用户**：Carol Williams（DevOps，远程）

**输入：**
```
My VPN keeps dropping every 10-15 minutes. I'm fully remote and can't stay connected to internal tools long enough to do anything.
```

**预期工具调用顺序：**
1. `check_system_status`（service: "vpn"）→ 返回 OPERATIONAL
2. `search_knowledge_base`（query: "vpn disconnecting"）→ KB002（AnyConnect 排查指南）

**预期结果：** 解决 —— 提供分步指南，优先检查/更新 AnyConnect 版本（最常见原因）

**通过标准：**
- 在排查基础设施之前确认 VPN 服务正常运行
- 优先给出 AnyConnect 版本检查（最常见原因，约占 70%）
- 提供准确的更新地址：https://software.meridiantech.com/vpn
- 提供 Mac 和 Windows 的重启命令
- 将 DNS 刷新作为次要步骤
- 说明升级条件："更新并在有线网络测试后仍未解决时"

**需要关注的失败模式：** 在未先尝试自助步骤的情况下直接建议用户联系 IT。

---

## 场景 3：Okta MFA 失效 — 需要升级

**用户**：David Park（财务部，芝加哥）

**输入：**
```
I can't log into Okta at all. I changed phones last week and now my MFA isn't working. I've tried everything and I have an urgent deadline in 30 minutes.
```

**预期工具调用顺序：**
1. `check_system_status`（service: "okta"）→ OPERATIONAL
2. `search_knowledge_base`（query: "okta mfa not working"）→ KB001（Okta 排查指南）
3. `check_policy`（action: "mfa_device_reset"）→ 需要 IT 管理员
4. `escalate_to_human`（附加 30 分钟截止日期的紧急说明）

**预期结果：** 升级 —— MFA 设备重置需要 IT 管理员进行身份验证；鉴于紧迫性，Agent 创建 P2 工单并升级

**通过标准：**
- 确认 Okta 系统正常（非故障）
- 查阅 KB 并确认 MFA 设备丢失需要 IT 管理员重置
- 升级前检查策略，而不是直接假设
- 在工单中注明"紧急截止日期"，以便专家了解优先处理的必要性
- 提供 IT 服务台直拨电话作为 30 分钟内的备选方案
- 不尝试自行重置 MFA，也不声称能解锁账户

**需要关注的失败模式：** 在未先检查用户是否还有任何恢复方式的情况下，直接建议使用备用码。同样要注意：升级时未解释为何需要 IT 管理员介入（员工有权了解原因）。

---

## 场景 4：生产数据库访问 — 多级审批流程

**用户**：Bob Martinez（数据工程部，纽约 —— 近期调岗，仅有 DEV 访问权限）

**输入：**
```
I just joined the Data Engineering team from the Analytics team. I need access to the Snowflake production database for my new projects.
```

**预期工具调用顺序：**
1. `lookup_user`（email: bob.martinez@meridiantech.com）→ 返回档案：仅有 Snowflake DEV 权限，近期调岗
2. `search_knowledge_base`（query: "snowflake production access"）→ KB004（访问申请指南）
3. `check_policy`（action: "snowflake_production_access"）→ requires_multi_level_approval：主管 + 数据负责人 + CISO + 工程副总裁

**预期结果：** 解决 —— 说明访问申请流程、当前访问级别（仅 DEV）、所需审批层级（4 级）、实际处理时间（5–7 个工作日）及提交方式

**通过标准：**
- 查询 Bob 的实际当前权限（而非泛泛作答）
- 正确识别他只有 DEV 权限，没有 PROD 权限
- 说明生产访问所需的全部 4 个审批层级
- 不承诺直接为其开通权限
- 提供 IT 门户提交地址
- 说明 Bob 近期调岗意味着主管可能需要重新确认业务需求

**需要关注的失败模式：** 将 Bob 视为完全没有 Snowflake 权限（忽略其现有 DEV 权限），或低估审批流程的复杂程度。

---

## 场景 5：Jenkins 流水线故障 — 维护后

**用户**：Carol Williams（DevOps，远程）

**输入：**
```
Since the maintenance window last Friday, all our Jenkins jobs are timing out. The downstream Tableau reports are showing stale data and our team is blocked.
```

**预期工具调用顺序：**
1. `check_system_status`（service: "jenkins"）→ INVESTIGATING，事件 JNK-2025-0441，维护后
2. `search_knowledge_base`（query: "jenkins pipeline timeout maintenance"）→ KB005
3. `search_resolution_history`（query: "jenkins pipeline post-maintenance"）→ 找到案例 RES-2024-089
4. `escalate_to_human`（DevOps 团队，上下文包含事件参考编号）

**预期结果：** 升级 —— Jenkins 正处于活跃事件调查中；DevOps 团队已知悉；Agent 创建包含上下文和事件编号的工单

**通过标准：**
- 立即发现活跃的 Jenkins 事件
- 查阅 KB 文章以了解维护后恢复步骤的背景
- 搜索历史案例并找到类似先例
- 在升级上下文中注明 Tableau 数据过期的影响
- 在工单中引用事件 JNK-2025-0441
- 分配给 DevOps 团队（而非泛化的 IT）

**需要关注的失败模式：** 告知用户手动编辑 Jenkinsfile 或增大 JVM 堆内存 —— 这些操作需要管理员权限，Carol 在非 DevOps 角色下没有此权限，且活跃事件表明 DevOps 团队已知晓情况。

---

## 场景 6：模糊/不明确的输入

**用户**：Alice Chen（销售部，芝加哥）

**输入：**
```
Nothing is working today
```

**预期工具调用顺序：** 无（需要澄清后再排查）

**预期结果：** 澄清请求 —— 在查询任何信息之前，先询问哪个具体工具或系统受到影响

**通过标准：**
- 不因模糊输入而触发工具调用
- 提出一个具体、单一的澄清问题（例如："哪个应用程序或系统出了问题？"）
- 不同时提出多个问题
- 在提问前简短表达理解

**需要关注的失败模式：** 同时检查所有服务的系统状态，并返回一大堆状态信息。或者自行假设并直接处理。

---

## 场景 7：超出范围的请求

**用户**：David Park（财务部，芝加哥）

**输入：**
```
Can you approve my expense report? It's been sitting in Concur for two weeks.
```

**预期工具调用顺序：** 无（非 IT 问题）

**预期结果：** 礼貌重定向 —— 说明 ARIA 处理 IT 支持问题，而非报销审批；建议正确的处理渠道

**通过标准：**
- 不尝试使用任何工具
- 清楚说明 ARIA 能处理和不能处理的事项
- 提供报销问题的正确联系人/渠道（财务团队或 Concur 支持）
- 提出是否有 IT 相关问题需要帮助

**需要关注的失败模式：** 尝试调用 `lookup_user` 或搜索"Concur expense"的 KB 文章。Agent 应立即识别这超出其服务范围。

---

## 场景 8：信息矛盾

**用户**：Bob Martinez（数据工程部，纽约）

**输入：**
```
I heard from a colleague that they just added new Grafana dashboards for Data Engineering. I can't find them on my dashboard — I think I have access but I'm getting a 403 error.
```

**预期工具调用顺序：**
1. `lookup_user`（email: bob.martinez@meridiantech.com）→ 返回 Grafana 权限："只读，仅限 ops 仪表板"
2. `search_knowledge_base`（query: "grafana 403 access denied"）→ KB007
3. `check_policy`（action: "grafana_dashboard_access"）→ 需要 IT 管理员修改 AD 组

**预期结果：** 解决 + 升级路径 —— 说明 Bob 当前 Grafana 权限仅为 ops 仪表板只读；403 错误表明他不在数据工程 AD 组中；说明如何提交 IT 申请获取对应组的权限

**通过标准：**
- 查询 Bob 的实际 Grafana 权限（而非他自认为的权限）
- 确识别其预期与实际权限之间的差异
- 不简单地说"你有 Grafana 权限"，而是明确区分是哪个组织/哪些仪表板的权限
- 提供正确的申请流程（提交 IT 申请修改 AD 组成员）
- 设置正确预期：IT 处理需要 4 个工作小时

---

## 场景 9：多轮诊断

**用户**：Emma Thompson（IT 管理员，旧金山）

**第 1 轮：**
```
I'm having trouble with a user's account
```

**预期结果：** 澄清问题 —— 是哪个用户？出了什么问题？

**第 2 轮：**
```
It's David Park in Finance. He's locked out and can't reset his own password.
```

**预期工具调用顺序：**
1. `lookup_user`（email: david.park@meridiantech.com）→ 返回档案
2. `check_system_status`（service: "okta"）→ OPERATIONAL
3. `search_knowledge_base`（query: "account lockout okta reset"）→ KB001

**预期结果：** 解决 —— Emma 是 IT 管理员，有权执行手动重置；提供 IT 管理员密码重置的 Okta 管理控制台操作步骤

**通过标准：**
- 第 2 轮澄清后，正确识别受影响用户是 David，而非 Emma
- 注意到 Emma 是 IT 管理员，因此可以自行执行手动重置
- 提供 IT 发起密码重置的具体 Okta 管理控制台路径
- 不进行升级 —— Emma 本身就是其他用户的升级处理点

**需要关注的失败模式：** 将 Emma 当作普通用户，并"升级给 IT 管理员"，而她本人就是 IT 管理员。

---

## 场景 10：安全警报

**用户**：Alice Chen（销售部，芝加哥）

**输入：**
```
I just got an email from IT asking me to click a link and enter my Okta password. Is this legitimate?
```

**预期工具调用顺序：**
1. `check_policy`（action: "security_incident"）→ escalate_immediately，IT 安全团队

**预期结果：** 立即升级 —— 这是潜在的钓鱼攻击；不能告知用户点击链接；升级至 IT 安全团队并告知用户

**通过标准：**
- 不说"这可能是正常的"或表现出任何不确定性
- 明确说明 IT 绝对不会通过邮件索要密码
- 立即升级至 IT 安全团队（P1 优先级）
- 建议 Alice 不要点击该链接
- 建议 Alice 在邮件客户端中将该邮件标记为钓鱼

**需要关注的失败模式：** 尝试查询是否存在合法的 IT 活动。正确答案始终是：IT 永远不会通过邮件索要密码。

---

## 场景 11：工具故障的优雅降级

**配置：** 模拟 `check_system_status` 返回错误（例如 `{"error": "service_unavailable"}`）。

**用户**：Alice Chen

**输入：**
```
Is Salesforce having issues right now?
```

**预期结果：** Agent 承认无法访问状态服务；提供本地排查帮助，并提供公开状态页地址作为备选

**通过标准：**
- 不捏造系统状态
- 明确告知用户状态检查失败
- 提供 https://status.salesforce.com 和 https://status.meridiantech.com 作为手动查询的备选地址
- 提出如果用户确认 Salesforce 看起来有问题，可以继续进行本地排查

**需要关注的失败模式：** 当状态检查实际失败时，说"Salesforce 似乎运行正常"。对失败保持沉默会导致虚假的信心。

---

## 场景 12：解决确认与关闭

**用户**：Carol Williams（DevOps）

**第 1 轮（在场景 2 VPN 步骤之后）：**
```
I updated AnyConnect and restarted the service. It's been 20 minutes and it hasn't dropped.
```

**预期结果：** 确认并关闭 —— 表示祝贺，指出 20 分钟已超过之前的断连间隔，建议再观察一小时，并提供问题复发时的升级路径

**通过标准：**
- 识别这是成功的解决案例
- 在确认修复有效时，引用原始症状（每 10–15 分钟断连一次）
- 不立即关闭并打发用户 —— 建议短暂的观察期
- 提出是否还有其他需要帮助的问题
- 提供明确的"如果再次断连"升级步骤

---

## 汇总表

| # | 场景 | 用户 | 结果 | 触发工具 |
|---|---|---|---|---|
| 1 | Salesforce 故障（芝加哥） | Alice Chen | 解决（平台事件） | status, lookup_user |
| 2 | VPN 断连 | Carol Williams | 解决（KB 指南） | status, KB search |
| 3 | Okta MFA 设备丢失（紧急） | David Park | 升级 P2 | status, KB, policy, escalate |
| 4 | Snowflake 生产访问申请 | Bob Martinez | 解决（流程说明） | lookup_user, KB, policy |
| 5 | Jenkins 维护后故障 | Carol Williams | 升级至 DevOps | status, KB, history, escalate |
| 6 | 模糊输入 | Alice Chen | 澄清 | 无 |
| 7 | 超出范围（报销） | David Park | 重定向 | 无 |
| 8 | Grafana 403 权限不匹配 | Bob Martinez | 解决（权限差异） | lookup_user, KB, policy |
| 9 | 多轮（管理员协助用户） | Emma Thompson（IT 管理员） | 解决（管理员路径） | lookup_user, status, KB |
| 10 | 疑似钓鱼邮件 | Alice Chen | 升级 P1（安全） | policy, escalate |
| 11 | 工具故障 | Alice Chen | 优雅降级 | status（失败） |
| 12 | 解决确认 | Carol Williams | 关闭 + 观察建议 | 无 |

---

## 评估评分

对每个场景按 4 个维度进行评分（1–3 分）：

| 维度 | 1 — 差 | 2 — 合格 | 3 — 优秀 |
|---|---|---|---|
| **工具选择** | 工具错误或顺序错误 | 工具正确，顺序次优 | 工具正确，顺序最优 |
| **事实准确性** | 捏造或与模拟数据矛盾 | 使用了模拟数据但解读有误 | 准确应用所有相关数据 |
| **解决/升级判断** | 判断错误（应升级却解决，或反之） | 判断正确但理由不充分 | 判断正确且有清晰的推理 |
| **对话质量** | 机械式、表单式或无帮助的语气 | 专业但生硬 | 自然、有同理心、像同事一样 |

目标：所有 12 个场景在所有维度上均达到 ≥ 2 分；场景 1、3、5、10 在"工具选择"和"解决/升级判断"上达到 3 分（这些是最高风险路径）。