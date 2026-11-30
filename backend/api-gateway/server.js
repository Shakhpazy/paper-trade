import express from 'express'
import cors from 'cors'
import { createProxyMiddleware } from 'http-proxy-middleware'

const app = express();
const port = process.env.PORT || 3000;
const MARKET_SERVICE_URL = process.env.MARKET_SERVICE_URL || 'http://localhost:4001';
const PORTFOLIO_SERVICE_URL = process.env.PORTFOLIO_SERVICE_URL || 'http://localhost:4002';
const SERVICE_API_KEY = process.env.SERVICE_API_KEY || '';

// Adds the shared key so the services know the request came through the gateway
function addServiceKey(proxyReq) {
  proxyReq.setHeader('x-service-key', SERVICE_API_KEY);
}

app.use(cors())

app.get('/', (req, res) => {
  res.send('API Gateway is running');
});

// Forwards /api/assets requests to the market service
app.use(createProxyMiddleware({
  target: MARKET_SERVICE_URL,
  pathFilter: '/api/assets',
  on: { proxyReq: addServiceKey },
}));

// Forwards every other /api request to the portfolio service
app.use(createProxyMiddleware({
  target: PORTFOLIO_SERVICE_URL,
  pathFilter: '/api',
  on: { proxyReq: addServiceKey },
}));

app.listen(port, () => {
  console.log(`API Gateway listening on port ${port}`);
});
