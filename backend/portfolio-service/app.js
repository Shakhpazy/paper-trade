import express from 'express'
import userRouter from './routes/users.js'
import accountRouter from './routes/account.js'
import orderRouter from './routes/orders.js'
import { requireServiceKey } from './middleware/serviceKey.js'
import cors from 'cors'
import swaggerUi from 'swagger-ui-express'
import { readFile } from 'node:fs/promises'
import YAML from 'yaml'

const app = express();
const port = process.env.PORT || 4002;
app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.send('Hello World!');
});

// Swagger UI for the internal API at /docs
const openapiDoc = YAML.parse(
  await readFile(new URL('./openapi.yaml', import.meta.url), 'utf-8')
);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc));

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});


app.use('/api', requireServiceKey);
app.use('/api', userRouter);
app.use('/api', accountRouter);
app.use('/api', orderRouter);
