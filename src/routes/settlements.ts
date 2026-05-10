import { Router, Request, Response } from 'express';
import db from '../db/database';

const router = Router();

/**
 * GET /settlements/:bookingId
 * Verification endpoint to fetch a saved settlement.
 */
router.get('/:bookingId', (req: Request, res: Response) => {
  const { bookingId } = req.params;

  try {
    req.logger.info(`Fetching settlement for bookingId: ${bookingId}`);
    
    // 1. Query the SQLite database for the provided bookingId
    const row = db.prepare('SELECT * FROM settlements WHERE bookingId = ?').get(bookingId);

    // 2. If found, return as JSON
    if (row) {
      return res.status(200).json(row);
    }

    // 3. If not found, return 404
    req.logger.warn(`Settlement not found for bookingId: ${bookingId}`);
    return res.status(404).json({ error: 'Not Found' });

  } catch (error: any) {
    req.logger.error(`Error fetching settlement: ${error.message}`);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
