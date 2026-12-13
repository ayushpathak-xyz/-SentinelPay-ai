import 'dotenv/config';
import http from 'http';
import cors from 'cors';
import express from 'express';
import routes from './routes/index.js';
import { initSocket } from './socket.js';

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'sentinelpay-ai-server' });
});

app.use('/api', routes);

const httpServer = http.createServer(app);
initSocket(httpServer, CLIENT_ORIGIN);

httpServer.listen(PORT, () => {
  console.log(`[SentinelPay AI] Server listening on http://localhost:${PORT}`);
});
