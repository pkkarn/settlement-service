import { Router, Request, Response } from 'express';
import db from '../db/database';
import { calculateFinalCharge, SettlementEventPayload } from '../services/calculator';

const router = Router();
// In a real app, this would be an environment variable
const PORT = process.env.PORT || 3000;
const CAPTURE_URL = `http://localhost:${PORT}/capture`;

/**
 * POST /events/booking-completed
 * The core event handler.
 */
router.post('/booking-completed', async (req: Request, res: Response) => {
  const payload: SettlementEventPayload = req.body;
  const { bookingId, userId, preAuthId } = payload;

  if (!bookingId || !userId || !preAuthId) {
    req.logger.warn('Received invalid payload: missing required fields');
    return res.status(400).json({ error: 'Missing required fields' });
  }

  req.logger.info(`Processing booking-completed event for bookingId: ${bookingId}`);

  try {
    // 1. Idempotency Check
    // Query the database to see if we already processed this booking
    const existingSettlement = db.prepare('SELECT * FROM settlements WHERE bookingId = ?').get(bookingId);
    
    if (existingSettlement) {
      req.logger.info(`[Idempotency] Booking ${bookingId} already settled. Skipping processing.`);
      return res.status(200).json({ 
        message: 'Already processed',
        settlement: existingSettlement 
      });
    }

    // 2. Calculate Final Charge
    const finalAmountCents = calculateFinalCharge(payload);
    req.logger.info(`Calculated final charge: ${finalAmountCents} cents for booking ${bookingId}`);

    // 3. Retry Loop to flaky payment gateway
    const MAX_RETRIES = 5;
    let attempt = 0;
    let captureSuccess = false;

    while (attempt < MAX_RETRIES && !captureSuccess) {
      attempt++;
      req.logger.info(`Capture attempt ${attempt}/${MAX_RETRIES} for booking ${bookingId}`);

      try {
        // Native fetch is available in Node.js 18+
        // In order to not wait forever for the 10-second flaky timeout, we use an AbortController
        // We give it 3 seconds to respond, otherwise we force a timeout on our end too.
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const response = await fetch(CAPTURE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            preAuthId: preAuthId,
            amountCents: finalAmountCents,
            idempotencyKey: `idem_${bookingId}`
          }),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Gateway returned status ${response.status}`);
        }

        const data = await response.json();
        req.logger.info(`Capture successful on attempt ${attempt}: ${JSON.stringify(data)}`);
        captureSuccess = true;

      } catch (error: any) {
        req.logger.warn(`Capture attempt ${attempt} failed: ${error.message}`);
        
        if (attempt >= MAX_RETRIES) {
          req.logger.error(`All ${MAX_RETRIES} capture attempts failed for booking ${bookingId}`);
          return res.status(502).json({ error: 'Failed to capture payment after max retries' });
        }

        // Wait 500ms before retrying
        req.logger.info(`Waiting 500ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    if (captureSuccess) {
      // 4. Persist to SQLite
      // Now that payment is captured, we save the record
      const insertStmt = db.prepare(`
        INSERT INTO settlements (bookingId, userId, finalAmountCents, status) 
        VALUES (?, ?, ?, ?)
      `);
      
      insertStmt.run(bookingId, userId, finalAmountCents, 'CAPTURED');
      req.logger.info(`Successfully persisted settlement for booking ${bookingId} to database.`);

      // 5. Return 200 OK
      return res.status(200).json({
        message: 'Booking settled successfully',
        bookingId,
        finalAmountCents,
        status: 'CAPTURED'
      });
    }

  } catch (error: any) {
    req.logger.error(`Unexpected error processing event: ${error.message}`);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
