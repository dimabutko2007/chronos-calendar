import http from 'http';
import app from './app.js';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';
import { initSocket } from './config/socket.js';
import { startReminderCron } from './services/reminder.service.js';

async function bootstrap() {
  await connectDatabase();

  const httpServer = http.createServer(app);
  initSocket(httpServer);
  startReminderCron();

  httpServer.listen(env.port, () => {
    console.log(`[Chronos Server] Listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Chronos Server] Fatal startup error:', err);
  process.exit(1);
});
