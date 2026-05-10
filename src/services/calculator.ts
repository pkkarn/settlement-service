export interface SettlementEventPayload {
  event?: string;
  bookingId: string;
  userId: string;
  baseFareCents: number;
  includedUnits: number;
  actualUnits: number;
  scheduledEnd: string; // ISO date string
  actualEnd: string; // ISO date string
  preAuthId: string;
  preAuthAmountCents: number;
}

/**
 * Pure function to calculate the final charge based on base fare, overage units, and late return.
 * @param payload The event payload containing booking details
 * @returns Final total in cents
 */
export function calculateFinalCharge(payload: SettlementEventPayload): number {
  let finalTotalCents = payload.baseFareCents;

  // Calculate overage fee: 25 cents per unit over includedUnits
  if (payload.actualUnits > payload.includedUnits) {
    const overageUnits = payload.actualUnits - payload.includedUnits;
    finalTotalCents += overageUnits * 25;
  }

  // Calculate late fee
  const scheduledEndTime = new Date(payload.scheduledEnd).getTime();
  const actualEndTime = new Date(payload.actualEnd).getTime();

  // If actual end time is past the scheduled end time, we charge a late fee
  if (actualEndTime > scheduledEndTime) {
    // Difference in milliseconds
    const diffMs = actualEndTime - scheduledEndTime;
    
    // Difference in minutes (round up to nearest minute or exact prorated? The prompt says "pro-rated minutes", 1.5 hours = $22.50)
    // 1 hour = 60 minutes. 1500 cents per hour = 25 cents per minute.
    const diffMinutes = Math.ceil(diffMs / (1000 * 60)); 
    
    // Using EXACT prorated minutes (could be fractional if we didn't round, but standard is per minute or exact)
    // Actually, "pro-rated minutes" usually means using fractions of an hour or exact minutes. 
    // Let's use exact minutes:
    const diffMinutesExact = diffMs / (1000 * 60);
    
    // 1500 cents per 60 minutes = 25 cents per minute.
    const lateFeeCents = Math.round(diffMinutesExact * 25);
    
    finalTotalCents += lateFeeCents;
  }

  return finalTotalCents;
}
