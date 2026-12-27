import http from 'http';
import app from './app';
import { config } from './config/env';
import { connectDatabase, prisma } from './config/database';
import { SocketService } from './services/socket.service';
import { Server } from 'socket.io';
import { StorageService } from './services/storage.service';

export let io: Server;

// Give open requests this long to finish when the server is asked to stop
// (less than the 10 seconds Docker waits before it force-stops a container)
const SHUTDOWN_TIMEOUT_MS = 8_000;

/**
 * Stops the server cleanly when Docker (or Ctrl+C) asks it to: no new
 * connections are accepted, open requests can finish, then the database
 * connection is closed.
 */
const handleShutdown = (signal: NodeJS.Signals): void => {
  console.log(`${signal} received, shutting down...`);

  // Closing Socket.io also closes the HTTP server
  io.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Shutdown took too long, forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();
};

const startServer = async (): Promise<void> => {
  try {
    // Await database connection
    await connectDatabase();

    const server = http.createServer(app);

    // Initialize Socket.io using the advanced SocketService
    io = SocketService.init(server);

    server.listen(config.PORT, () => {
      console.log(`Server is running in ${config.NODE_ENV} mode on port ${config.PORT}`);
      console.log(
        StorageService.driver === 's3'
          ? 'Attachment storage: AWS S3'
          : `Attachment storage: local disk (${config.UPLOAD_DIR})`
      );
    });

    process.once('SIGTERM', handleShutdown);
    process.once('SIGINT', handleShutdown);
  } catch (error) {
    console.error('Error starting the server:', error);
    process.exit(1);
  }
};

startServer();

