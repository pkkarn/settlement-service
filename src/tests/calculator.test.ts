import { calculateFinalCharge, SettlementEventPayload } from '../services/calculator';

describe('Calculator Service', () => {
  const basePayload: SettlementEventPayload = {
    event: 'BookingCompleted',
    bookingId: 'booking-1',
    userId: 'user-1',
    baseFareCents: 1000, // $10.00
    includedUnits: 100,
    actualUnits: 100,
    scheduledEnd: '2026-05-08T10:00:00Z',
    actualEnd: '2026-05-08T10:00:00Z',
    preAuthId: 'auth_xyz',
    preAuthAmountCents: 50000
  };

  test('should return only base fare if returned on time and within units', () => {
    const payload = { ...basePayload };
    expect(calculateFinalCharge(payload)).toBe(1000);
  });

  test('should add overage fee correctly ($0.25 per unit)', () => {
    const payload = {
      ...basePayload,
      actualUnits: 110 // 10 units over = 250 cents ($2.50)
    };
    // 1000 + 250 = 1250
    expect(calculateFinalCharge(payload)).toBe(1250);
  });

  test('should add late fee correctly ($15.00 per hour, pro-rated)', () => {
    const payload = {
      ...basePayload,
      // Returned 1.5 hours late (90 minutes)
      actualEnd: '2026-05-08T11:30:00Z'
    };
    // 90 mins * 25 cents = 2250 cents ($22.50)
    // 1000 + 2250 = 3250
    expect(calculateFinalCharge(payload)).toBe(3250);
  });

  test('should add both overage and late fees correctly', () => {
    const payload = {
      ...basePayload,
      actualUnits: 120, // 20 units over = 500 cents
      actualEnd: '2026-05-08T11:15:00Z' // 75 minutes late = 1875 cents
    };
    // 1000 + 500 + 1875 = 3375
    expect(calculateFinalCharge(payload)).toBe(3375);
  });

  test('should not charge late fee if returned early', () => {
    const payload = {
      ...basePayload,
      actualEnd: '2026-05-08T09:30:00Z' // 30 minutes early
    };
    expect(calculateFinalCharge(payload)).toBe(1000);
  });
});
