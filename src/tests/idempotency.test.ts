import request from 'supertest';
import app from '../index';
import db from '../db/database';

// Mock the global fetch so we don't actually make network calls during the test
global.fetch = jest.fn();

describe('Idempotency Under Retry', () => {
  const testPayload = {
    event: 'BookingCompleted',
    bookingId: 'idem_test_123',
    userId: 'user-789',
    baseFareCents: 500,
    includedUnits: 10,
    actualUnits: 10,
    scheduledEnd: '2026-05-10T10:00:00Z',
    actualEnd: '2026-05-10T10:00:00Z',
    preAuthId: 'auth_abc',
    preAuthAmountCents: 1000
  };

  beforeAll(() => {
    // Ensure the table exists before testing
    db.exec(`
      CREATE TABLE IF NOT EXISTS settlements (
        bookingId TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        finalAmountCents INTEGER NOT NULL,
        status TEXT NOT NULL
      );
    `);
  });

  beforeEach(() => {
    // Clear out the test booking ID before running the test
    db.prepare('DELETE FROM settlements WHERE bookingId = ?').run(testPayload.bookingId);
    jest.clearAllMocks(); // Reset fetch call counts
  });

  afterAll(() => {
    // Clean up
    db.prepare('DELETE FROM settlements WHERE bookingId = ?').run(testPayload.bookingId);
  });

  test('the same event retried multiple times charges the card exactly once', async () => {
    // Setup the mock fetch to simulate a successful payment capture
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: 'success' })
    });

    // --- ATTEMPT 1: The First Request ---
    const firstResponse = await request(app)
      .post('/events/booking-completed')
      .send(testPayload)
      .set('Content-Type', 'application/json');

    expect(firstResponse.status).toBe(200);
    expect(firstResponse.body.status).toBe('CAPTURED');

    // Prove that the payment gateway was called exactly once on the first try
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // --- ATTEMPT 2: The Retry Request (Upstream system timed out and retried) ---
    const secondResponse = await request(app)
      .post('/events/booking-completed')
      .send(testPayload)
      .set('Content-Type', 'application/json');

    // It should still return a 200 OK success status...
    expect(secondResponse.status).toBe(200);
    // ...but the message should indicate it was caught by idempotency
    expect(secondResponse.body.message).toBe('Already processed');

    // CRITICAL ASSERTION:
    // Prove that the payment gateway was STILL only called 1 time overall!
    // This proves the credit card was charged exactly once despite 2 events arriving.
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
