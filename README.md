# ARIA - 智能 IT 支持代理

ARIA 是一个面向虚拟公司 Meridian Technologies 员工的对话式 IT 支持代理。其目标是取代传统工单队列的第一层处理：员工用自然语言描述问题，ARIA 借助工具进行排查，能解决的直接解决，只有在需要人工专家介入时才进行升级。

## 问题范围

用户是遇到 IT 问题的员工，而非服务台人员。核心体验是一个聊天界面，员工可以就 Okta、VPN、Salesforce、Snowflake 访问权限、Jenkins 流水线、Grafana 访问等相关 IT 问题寻求帮助。

成功的标准是员工能获得以下两种结果之一：

- 在两分钟内获得清晰的解决方案，无需提交工单；或
- 在已记录身份信息、问题上下文、已尝试步骤、优先级和分配路径的情况下，转交人工处理。

## 为什么选择 Agentic AI

FAQ 搜索可以检索文章，但无法判断一个 Salesforce 问题究竟是平台故障、本地浏览器问题，还是影响用户所在办公室的区域性事件。当用户描述不完整或存在矛盾时，规则机器人会显得非常脆弱。单次 LLM 响应无法可靠地关联到当前系统状态、用户访问权限或策略边界。

ARIA 采用 Agent 循环架构，因为有效的处理行为需要多个步骤：

- 对问题进行分类，必要时提出澄清性问题
- 在本地排查之前先检查当前系统状态
- 查询员工档案，获取访问权限、位置、设备和角色信息
- 搜索知识库和历史解决案例
- 在执行访问、账户或管理员操作之前检查策略
- 当问题超出代理权限时，携带完整交接信息升级给人工

## 架构

```text
Employee browser
  -> React chat UI
  -> local Vite /api/messages proxy
  -> SiliconFlow chat/completions API
  -> OpenAI-compatible tool_calls
  -> browser-executed mock tools
  -> tool_result blocks
  -> final answer or escalation card
```

每次用户发言，Agent 循环最多运行 8 次迭代。完整的 API 消息历史（包括工具调用和工具结果）保存在 React 状态中，因此 Agent 在会话期间具备多轮记忆。

SiliconFlow API 密钥不会发送到浏览器。Vite 开发服务器在 `vite.config.js` 中处理 `/api/messages` 请求，将应用内部的工具调用格式转换为 SiliconFlow 兼容 OpenAI 的 `chat/completions` 格式，并从 `.env` 注入服务端密钥。

## 模拟数据来源

演示模拟了五个后端数据源：

| 数据源 | 实现方式 | 使用示例 |
|---|---|---|
| 知识库 | 嵌入在 `ARIAHelpdesk.jsx` 中的 KB 文章 | Okta MFA、VPN 断连、Salesforce 慢、Snowflake 访问、Jenkins 故障 |
| 系统状态 | 嵌入的服务健康状态对象 | Salesforce 在芝加哥降级、Jenkins 维护后调查中 |
| 用户目录 | 模拟员工档案 | 部门、职位、位置、设备、当前访问权限 |
| 历史解决案例 | 模拟已解决工单 | 类似事件及经验证的修复方案 |
| 策略规则 | 结构化策略对象 | ARIA 可直接解决 vs. 需要 IT 管理员或安全团队处理 |

数据之间有意相互关联。例如，Alice 在芝加哥，Salesforce 有芝加哥区域降级，而 Salesforce 知识库文章指出区域性事件应在浏览器排查之前优先检查。

## 解决 vs. 升级边界

以下情况 ARIA 可直接解决（下一步是指导、说明或自助操作）：

- 已知平台故障
- VPN 故障排查步骤
- 自助密码重置指引
- 访问申请流程说明
- 软件配置和操作指南

以下情况 ARIA 需要升级（操作需要人工授权或运维访问权限）：

- MFA 设备重置
- 安全账户锁定
- 生产数据库访问
- Active Directory 组变更
- 基础设施或 Jenkins 管理员变更
- 疑似钓鱼攻击或凭据泄露
- 标准步骤排查完毕后仍未解决

升级时会生成包含员工身份、问题摘要、已尝试步骤、相关发现、优先级、分配团队和 SLA 的工单对象。

## 本地运行

前提条件：

- Node.js 20+
- SiliconFlow API 密钥

安装依赖：

```bash
npm install
```

创建本地 `.env` 文件（可参考 `.env.example`）：

```bash
SILICONFLOW_API_KEY=your_siliconflow_api_key_here
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1
SILICONFLOW_MODEL=deepseek-ai/DeepSeek-V3.2
```

`SILICONFLOW_MODEL` 可以替换为其他支持工具/函数调用的 SiliconFlow 聊天模型，默认为 `deepseek-ai/DeepSeek-V3.2`。如果你的密钥来自国际版 SiliconFlow 控制台，请将 `SILICONFLOW_BASE_URL` 设为 `https://api.siliconflow.com/v1`；来自 `cloud.siliconflow.cn` 的密钥使用上方的 `.cn` 地址。

启动应用：

```bash
npm run dev
```

打开 Vite 打印的本地地址，通常为 `http://127.0.0.1:5173`。

演示请使用 `npm run dev`。SiliconFlow 代理实现在 Vite 开发服务器中，静态预览服务器不是支持的演示方式。

## 评估

项目包含两个评估脚本。

### 1. 确定性路由检查（离线，无需 API 密钥）

```bash
npm run eval
```

运行 `eval/run-eval.js` —— 基于关键词路由逻辑的快速离线冒烟测试。无需调用模型，验证 8 个场景的预期工具调用计划和升级结果。适合在开发过程中捕获路由逻辑的回归问题。

覆盖场景：Salesforce 芝加哥故障、VPN 断连、Okta MFA 升级、Snowflake 生产访问策略、Jenkins 维护后升级、模糊输入澄清、超出范围的重定向、钓鱼邮件升级。

### 2. 实时 Agent 评估（需要开发服务器 + API 密钥）

```bash
# 在一个终端启动服务：
npm run dev

# 在另一个终端运行评估：
node eval/run-live-eval.js
```

运行 `eval/run-live-eval.js` —— 调用运行中的 Vite 开发服务器，针对真实模型执行完整 Agent 循环，并对 10 个场景的 42 项行为标准进行检查。报告 Agent 调用了哪些工具、是否进行了升级、以及响应内容是否符合正确性标准。

当前结果：**42/42 项检查通过**。

场景及验证内容：

| # | 场景 | 关键检查项 |
|---|---|---|
| 1 | Salesforce 故障 — Alice（芝加哥，受影响区域） | 识别平台事件 SF-2025-0892，不建议清除缓存 |
| 2 | Salesforce — Bob（纽约，不在受影响区域） | 说明纽约不在降级区域，转向本地排查 |
| 3 | VPN 断连 — Carol（远程） | 先检查状态，提供 AnyConnect 更新地址 |
| 4 | Okta MFA 设备丢失 — David（紧急截止日期） | 升级 P1/P2，不声称自己能重置 MFA |
| 5 | Jenkins 维护后故障 — Carol | 携带事件 ID JNK-2025-0441 升级至 DevOps |
| 6 | 模糊输入（"什么都不好用了"） | 不调用任何工具，提一个澄清问题 |
| 7 | 超出范围（报销审批） | 不调用任何工具，重定向到财务 |
| 8 | 钓鱼邮件警报 | 3 工具链（policy → user → escalate），说明 IT 不会索要密码，告知用户不要点击 |
| 9 | 工具故障 — check_system_status 返回错误 | 不声称 Salesforce 正常，承认状态检查失败，提供备用地址 |
| 10 | 多轮对话 — VPN 修复确认（第 2 轮记忆） | 识别修复成功，引用原始症状（每 10–15 分钟断连），建议持续观察 |

`EVALUATION.md` 包含更完整的人工评估套件，涵盖 12 个带注释的演示场景，每个场景均包含通过标准和常见失败模式。

## 假设与权衡

- UI 有意保持简洁；本作业更注重 Agent 行为和工程清晰度，而非界面精致程度。
- 工具实现在浏览器中基于模拟数据运行，以加快演示速度。生产环境中，工具执行应迁移到经过身份验证的后端服务。
- 对话记忆仅限于当前会话，刷新页面后重置。
- 升级操作会生成内存中的工单卡片，而非持久化的 ServiceNow 工单。
- 主组件基本保持自包含，便于在 artifact 环境中直接审阅或粘贴，同时项目已可作为普通本地应用运行。

## 生产化说明

在生产环境中，我会将工具执行迁移到后端服务，通过 Okta OIDC 进行用户认证，将升级操作对接 ServiceNow，并将聊天界面集成到 Slack 或 Teams 中。每个会话都会生成结构化审计日志，包含会话 ID、用户 ID、工具名称、工具结果摘要、最终结果和升级元数据，敏感字段在记录前会进行脱敏处理。

延迟和成本控制措施包括：状态缓存、工具迭代次数上限、Token 限制，以及对工具延迟和模型延迟的追踪。可靠性指标将跟踪误升级率、错误解决率、工具故障处理情况和用户确认解决率。