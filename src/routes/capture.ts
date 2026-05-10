import { Router, Request, Response } from 'express';

const router = Router();

/**
 * POST /capture
 * Mock payment gateway endpoint with engineered flakiness.
 * Accepts: { preAuthId, amountCents, idempotencyKey }
 */
router.post('/', async (req: Request, res: Response) => {
  const { preAuthId, amountCents, idempotencyKey } = req.body;
  
  req.logger.info({
    msg: 'Received capture request',
    preAuthId,
    amountCents,
    idempotencyKey
  });

  // Generate a random number between 0 and 1
  const rand = Math.random();

  // 15% chance of failure (rand < 0.15)
  if (rand < 0.15) {
    // Let's split the flakiness into two types:
    // 50% of the failures are 500 errors, 50% are timeouts
    const isTimeout = Math.random() < 0.5;

    if (isTimeout) {
      req.logger.warn('Mock Gateway Flakiness: Triggering a long timeout');
      // Hold the connection open for 10 seconds to simulate a timeout
      // In a real scenario, the client will likely time out before we respond
      await new Promise(resolve => setTimeout(resolve, 10000));
      // In case client is still waiting
      res.status(504).json({ error: 'Gateway Timeout' });
    } else {
      req.logger.error('Mock Gateway Flakiness: Triggering a 500 Internal Server Error');
      res.status(500).json({ error: 'Internal Server Error in Payment Gateway' });
    }
  } else {
    // 85% chance of success
    req.logger.info('Mock Gateway Success: Payment captured');
    res.status(200).json({
      status: 'success',
      message: 'Payment captured successfully',
      capturedAmount: amountCents,
      transactionId: `txn_${Math.random().toString(36).substring(7)}`
    });
  }
});

export default router;
