import express from 'express'
import cors from 'cors'
import { createProxyMiddleware } from 'http-proxy-middleware'
import swaggerUi from 'swagger-ui-express'
import YAML from 'yamljs'
import { fileURLToPath } from 'node:url'

const app = express();
const port = process.env.PORT || 3000;
const MARKET_SERVICE_URL = process.env.MARKET_SERVICE_URL || 'http://localhost:4001';
const PORTFOLIO_SERVICE_URL = process.env.PORTFOLIO_SERVICE_URL || 'http://localhost:4002';
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:3003';
const SERVICE_API_KEY = process.env.SERVICE_API_KEY || 'local-development-key';
const openapiDocument = YAML.load(fileURLToPath(new URL('./openapi.yaml', import.meta.url)));

// Set the internal key on the server-side request before proxying. This works
// consistently for requests with bodies while keeping the key out of React.
function attachServiceKey(req, res, next) {
  req.headers['x-api-key'] = SERVICE_API_KEY;
  next();
}

app.use(cors())

app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument, { explorer: true }));

app.get('/', (req, res) => {
  res.send('API Gateway is running');
});

async function checkService(url) {
  try {
    const response = await fetch(`${url}/health`, {
      headers: { 'x-api-key': SERVICE_API_KEY },
      signal: AbortSignal.timeout(2000),
    });
    return response.ok ? 'up' : 'down';
  } catch {
    return 'down';
  }
}

app.get('/api/health', async (req, res) => {
  const [market, portfolio, ai] = await Promise.all([
    checkService(MARKET_SERVICE_URL),
    checkService(PORTFOLIO_SERVICE_URL),
    checkService(AI_SERVICE_URL),
  ]);
  const services = { market, portfolio, ai };
  const allUp = Object.values(services).every((status) => status === 'up');

  res.status(allUp ? 200 : 503).json({
    status: allUp ? 'up' : 'degraded',
    services,
  });
});

app.use('/api', attachServiceKey);

function proxyError(serviceName) {
  return (error, req, res) => {
    console.error(`Could not reach ${serviceName} service:`, error.message);

    if (res.headersSent) return;
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: `The API Gateway could not reach the ${serviceName} service.`,
    }));
  };
}

// Forwards /api/assets requests to the market service
app.use(createProxyMiddleware({
  target: MARKET_SERVICE_URL,
  pathFilter: (path) => path === '/api/assets' || path.startsWith('/api/assets/'),
  proxyTimeout: 10000,
  on: {
    error: proxyError('market'),
  },
}));

// Forwards /api/ai requests to the AI Agent Service
app.use(createProxyMiddleware({
  target: AI_SERVICE_URL,
  pathFilter: (path) => path === '/api/ai' || path.startsWith('/api/ai/'),
  proxyTimeout: 30000,
  on: {
    error: proxyError('ai'),
  },
}));

// Forwards the account and trading routes to the portfolio service
app.use(createProxyMiddleware({
  target: PORTFOLIO_SERVICE_URL,
  pathFilter: (path) => ['/api/account', '/api/holdings', '/api/transactions', '/api/orders', '/api/watchlist'].some(
    (route) => path === route || path.startsWith(route + '/')
  ),
  proxyTimeout: 15000,
  on: {
    error: proxyError('portfolio'),
  },
}));

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(port, () => {
  console.log(`API Gateway listening on port ${port}`);
});
