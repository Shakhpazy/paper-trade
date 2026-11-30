import express from 'express'
import assetRouter from './routes/asset.js'
import { requireServiceKey } from './middleware/serviceKey.js'
import cors from 'cors'

const app = express();
const port = process.env.PORT || 4001;
app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.send('Market Service is running');
});

app.listen(port, () => {
  console.log(`Market Service listening on port ${port}`);
});


app.use('/api', requireServiceKey);
app.use('/api', assetRouter);
