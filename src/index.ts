import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from './logger';
import { initDatabase } from './db/database';
import captureRouter from './routes/capture';
import eventsRouter from './routes/events';
import settlementsRouter from './routes/settlements';

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware to parse JSON bodies
app.use(express.json());

// Augment the Express Request type to include our custom logger
declare global {
  namespace Express {
    interface Request {
      traceId: string;
      logger: typeof logger;
    }
  }
}

// Middleware: Generate Trace ID and attach a child logger to every request
app.use((req: Request, res: Response, next: NextFunction) => {
  const traceId = uuidv4();
  req.traceId = traceId;
  // Attach a child logger that will include the traceId in every log message it outputs
  req.logger = logger.child({ traceId });

  // Log incoming request
  req.logger.info(`Incoming ${req.method} ${req.url}`);

  // Also attach it to the response headers for client visibility
  res.setHeader('X-Trace-Id', traceId);
  next();
});

// Basic health check endpoint
app.get('/health', (req: Request, res: Response) => {
  req.logger.info('Health check requested');
  res.json({ status: 'ok', traceId: req.traceId });
});

// Register Routes
app.use('/capture', captureRouter);
app.use('/events', eventsRouter);
app.use('/settlements', settlementsRouter);

// Start the server only if this file is run directly (not imported for tests)
if (require.main === module) {
  // Initialize Database
  initDatabase();

  app.listen(PORT, () => {
    logger.info(`Server is running on port ${PORT}`);
  });
}

export default app;
