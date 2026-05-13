import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import dns from "node:dns";
import https from "node:https";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

function convertTools(tools = []) {
  return tools.map(tool => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description || "",
      parameters: tool.input_schema || { type: "object", properties: {} }
    }
  }));
}

function parseJsonObject(value) {
  if (!value) return {};
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function normalizeApiKey(value = "") {
  return value
    .trim()
    .replace(/^[`"'“”‘’]+/, "")
    .replace(/[`"'“”‘’]+$/, "")
    .trim();
}

function normalizeBaseUrl(value = "") {
  const fallback = "https://api.siliconflow.cn/v1";
  const baseUrl = (value || fallback).trim().replace(/\/+$/, "");
  return baseUrl || fallback;
}

function lookupWithPublicDns(hostname, options, callback) {
  dns.resolve4(hostname, (error, addresses) => {
    if (error || !addresses?.length) {
      dns.lookup(hostname, options, callback);
      return;
    }
    if (options?.all) {
      callback(null, addresses.map(address => ({ address, family: 4 })));
      return;
    }
    callback(null, addresses[0], 4);
  });
}

function postJson(url, headers, body) {
  const target = new URL(url);
  const payload = JSON.stringify(body);

  return new Promise((resolve, reject) => {
    const req = https.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || 443,
      path: `${target.pathname}${target.search}`,
      method: "POST",
      headers: {
        ...headers,
        "content-length": Buffer.byteLength(payload)
      },
      lookup: lookupWithPublicDns,
      timeout: 60000
    }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => {
        resolve({
          ok: response.statusCode >= 200 && response.statusCode < 300,
          status: response.statusCode,
          text: Buffer.concat(chunks).toString("utf8")
        });
      });
    });

    req.on("timeout", () => req.destroy(new Error("SiliconFlow request timed out after 60 seconds")));
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

function convertMessages(system, messages = []) {
  const converted = [];

  if (system) {
    converted.push({ role: "system", content: system });
  }

  for (const message of messages) {
    if (message.role === "user" && typeof message.content === "string") {
      converted.push({ role: "user", content: message.content });
      continue;
    }

    if (message.role === "user" && Array.isArray(message.content)) {
      for (const item of message.content) {
        if (item.type === "tool_result") {
          converted.push({
            role: "tool",
            tool_call_id: item.tool_use_id,
            content: typeof item.content === "string" ? item.content : JSON.stringify(item.content)
          });
        }
      }
      continue;
    }

    if (message.role === "assistant" && Array.isArray(message.content)) {
      const text = message.content
        .filter(block => block.type === "text")
        .map(block => block.text || "")
        .join("");
      const reasoningContent = message.content
        .filter(block => block.type === "reasoning_content")
        .map(block => block.text || "")
        .join("");

      const toolCalls = message.content
        .filter(block => block.type === "tool_use")
        .map(block => ({
          id: block.id,
          type: "function",
          function: {
            name: block.name,
            arguments: JSON.stringify(block.input || {})
          }
        }));

      const next = { role: "assistant", content: text || "" };
      if (reasoningContent) next.reasoning_content = reasoningContent;
      if (toolCalls.length) next.tool_calls = toolCalls;
      converted.push(next);
      continue;
    }

    if (message.role === "assistant" && typeof message.content === "string") {
      converted.push({ role: "assistant", content: message.content });
    }
  }

  // SiliconFlow documents a short messages limit for chat/completions. Keep the
  // latest compact history and avoid starting with dangling tool results.
  const systemMessage = converted[0]?.role === "system" ? converted[0] : null;
  let history = systemMessage ? converted.slice(1) : converted;
  if (history.length > 30) history = history.slice(-30);
  while (history[0]?.role === "tool") history.shift();

  return systemMessage ? [systemMessage, ...history] : history;
}

function toAppToolResponse(data) {
  const choice = data.choices?.[0];
  const message = choice?.message || {};
  const toolCalls = message.tool_calls || [];

  if (toolCalls.length) {
    const content = [];
    if (message.reasoning_content) {
      content.push({ type: "reasoning_content", text: message.reasoning_content });
    }
    if (message.content) {
      content.push({ type: "text", text: message.content });
    }

    for (const call of toolCalls) {
      content.push({
        type: "tool_use",
        id: call.id,
        name: call.function?.name,
        input: parseJsonObject(call.function?.arguments)
      });
    }

    return {
      id: data.id,
      type: "message",
      role: "assistant",
      model: data.model,
      content,
      stop_reason: "tool_use",
      usage: {
        input_tokens: data.usage?.prompt_tokens || 0,
        output_tokens: data.usage?.completion_tokens || 0
      }
    };
  }

  const finalText = typeof message.content === "string" && message.content.trim()
    ? message.content
    : "SiliconFlow returned an empty assistant message. Please retry, or set SILICONFLOW_MODEL to a chat model that supports tool/function calling.";

  return {
    id: data.id,
    type: "message",
    role: "assistant",
    model: data.model,
    content: [
      ...(message.reasoning_content ? [{ type: "reasoning_content", text: message.reasoning_content }] : []),
      { type: "text", text: finalText }
    ],
    stop_reason: choice?.finish_reason || "end_turn",
    usage: {
      input_tokens: data.usage?.prompt_tokens || 0,
      output_tokens: data.usage?.completion_tokens || 0
    }
  };
}

function siliconFlowProxy() {
  let env = {};

  return {
    name: "siliconflow-proxy",
    configResolved(config) {
      env = loadEnv(config.mode, process.cwd(), "");
    },
    configureServer(server) {
      server.middlewares.use("/api/messages", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: { message: "Method not allowed" } }));
          return;
        }

        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const rawBody = Buffer.concat(chunks).toString("utf8");
          const body = JSON.parse(rawBody || "{}");
          const apiKey = normalizeApiKey(env.SILICONFLOW_API_KEY);

          if (!apiKey) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
              error: {
                message: "SILICONFLOW_API_KEY is missing. Create a .env file and set your SiliconFlow key."
              }
            }));
            return;
          }

          if (!/^[\x21-\x7e]+$/.test(apiKey)) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({
              error: {
                message: "SILICONFLOW_API_KEY contains invalid characters. Paste the raw key only, without Chinese quotes, spaces, or extra text."
              }
            }));
            return;
          }

          const upstreamBody = {
            model: env.SILICONFLOW_MODEL || "deepseek-ai/DeepSeek-V3.2",
            messages: convertMessages(body.system, body.messages),
            tools: convertTools(body.tools),
            tool_choice: "auto",
            stream: false,
            max_tokens: body.max_tokens || 1000,
            temperature: 0.2
          };
          const baseUrl = normalizeBaseUrl(env.SILICONFLOW_BASE_URL);

          const upstream = await postJson(`${baseUrl}/chat/completions`, {
              "content-type": "application/json",
              authorization: `Bearer ${apiKey}`
            },
            upstreamBody
          );

          const text = upstream.text;
          res.setHeader("Content-Type", "application/json");

          if (!upstream.ok) {
            let message = text;
            try {
              const parsed = JSON.parse(text);
              message = parsed?.error?.message || parsed?.message || text;
            } catch {
              message = text.replace(/^"|"$/g, "");
            }
            res.statusCode = upstream.status;
            res.end(JSON.stringify({ error: { message: `SiliconFlow API error (${upstream.status}): ${message}` } }));
            return;
          }

          res.statusCode = 200;
          res.end(JSON.stringify(toAppToolResponse(JSON.parse(text))));
        } catch (error) {
          res.statusCode = 502;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: { message: `SiliconFlow proxy failed: ${error.message}` } }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), siliconFlowProxy()]
});
