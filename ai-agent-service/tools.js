// The AI's tools. Each one calls a backend endpoint; the AI never touches the database directly.
const GATEWAY = process.env.GATEWAY_URL || 'http://localhost:3000';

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
      description: "Get the signed-in user's past buy/sell transactions.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_holdings',
      description: "Get the signed-in user's current holdings with live prices.",
      parameters: { type: 'object', properties: {} },
    },
  },
];

async function callGateway(path, token) {
  const res = await fetch(GATEWAY + path, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) return { error: `Request failed (HTTP ${res.status})` };
  return res.json();
}

// Runs a tool by name. `token` is the user's Supabase token, passed through from the request.
export async function runTool(name, args, token) {
  switch (name) {
    case 'get_quote':
      return callGateway(`/api/assets/live/${encodeURIComponent(String(args.symbol || ''))}`);
    case 'get_transactions':
      return callGateway('/api/transactions', token);
    case 'get_holdings':
      return callGateway('/api/holdings', token);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}