// The AI's tools. Each one is READ-ONLY and calls the API Gateway; the AI never
// touches a database directly and can never place orders.
const GATEWAY = () => process.env.GATEWAY_URL || 'http://localhost:3000';

// Tool definitions the model can see
export const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'get_quote',
      description: 'Get the latest live price for a stock or crypto symbol (e.g. AAPL, BTC, ETH).',
      parameters: {
        type: 'object',
        properties: { symbol: { type: 'string', description: 'Ticker symbol, e.g. AAPL or BTC' } },
        required: ['symbol'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_transactions',
      description: "Get the demo user's past buy/sell transactions, newest first.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_holdings',
      description: "Get the demo user's current holdings with live prices.",
      parameters: { type: 'object', properties: {} },
    },
  },
];

export const TOOL_NAMES = toolDefinitions.map((t) => t.function.name);

// Guardrail: Only plain ticker-like symbols are allowed through to the gateway.
const SYMBOL_RE = /^[A-Za-z0-9.\-]{1,10}$/;

async function callGateway(path) {
  try {
    const res = await fetch(GATEWAY() + path, { signal: AbortSignal.timeout(5000) });
    if (res.status === 404) return { error: 'Not found' };
    if (!res.ok) return { error: `Request failed (HTTP ${res.status})` };
    return await res.json();
  } catch {
    return { error: 'The API Gateway could not be reached.' };
  }
}

// Runs a tool by name. Unknown tools and bad arguments return an error object
// since the model reads it and can explain, so they never throw.
export async function runTool(name, args = {}) {
  switch (name) {
    case 'get_quote': {
      const symbol = String(args.symbol || '').trim();
      if (!SYMBOL_RE.test(symbol)) return { error: 'Invalid symbol' };
      return callGateway(`/api/assets/live/${encodeURIComponent(symbol.toUpperCase())}`);
    }
    case 'get_transactions':
      return callGateway('/api/transactions');
    case 'get_holdings':
      return callGateway('/api/holdings');
    default:
      return { error: `Unknown tool: ${name}` };
  }
}