import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  await connectDatabase(env.mongoUri);
  console.log(`[DB] Connected to MongoDB`);

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[API] OpsDeck server listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[API] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[API] Failed to start server:', err);
  process.exit(1);
});
