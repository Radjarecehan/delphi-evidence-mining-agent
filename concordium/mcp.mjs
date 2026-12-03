// Shared MCP client for the Concordium Agent Registry service.
// The service speaks MCP Streamable HTTP: an `initialize` handshake MUST be
// sent before `tools/call` (without it, tools/call hangs / times out).
// Verified 4 Des 2026 ~00:01 WIB against
// https://agent-registry-mcp.concordium.com/mcp (plain JSON responses, no SSE).

const MCP_URL =
  process.env.DELPHI_MCP_URL ?? "https://agent-registry-mcp.concordium.com/mcp";

/**
 * Call one MCP tool. `args` are merged with `{ network: "testnet" }`
 * unless the caller already sets `network`.
 * Returns the tool's structured content (or the parsed text payload).
 */
export async function mcpCall(name, args = {}) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  const post = async (body) => {
    const res = await fetch(MCP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`MCP HTTP ${res.status} for ${name}`);
    return res.text();
  };

  // Handshake first — required by this server.
  await post({
    jsonrpc: "2.0",
    id: 0,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "delphi-concordium", version: "0.1.0" },
    },
  });

  const raw = await post({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name,
      arguments: { network: "testnet", ...args },
    },
  });
  // The server answers plain JSON (not SSE) once initialized.
  const body = JSON.parse(raw);
  if (body.error) throw new Error(`MCP ${name}: ${JSON.stringify(body.error)}`);
  const result = body.result;
  if (!result) throw new Error(`MCP ${name}: empty result`);
  if (result.isError) {
    throw new Error(`MCP ${name}: ${JSON.stringify(result.content)}`);
  }
  if (result.structuredContent !== undefined) return result.structuredContent;
  const text = result.content?.[0]?.text;
  return text ? JSON.parse(text) : result;
}
