import pino from 'pino';

// Create a central logger instance
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  // In a real production app, we would stream this to a file or stdout and parse with an agent
  transport: {
    target: 'pino-pretty', // You can remove this in production for pure JSON
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
    },
  },
});
