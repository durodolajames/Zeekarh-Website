/**
 * The booking policy shown in the /book policy modal and referenced by the
 * agreement checkbox. The numbers mirror the live rules the booking engine
 * actually enforces (business_settings: deposit_mode=percent, deposit_percent=50,
 * cancellation_cutoff_hours=24) — if the owner changes those settings, update
 * this copy to match. DB-driven policy text is a future admin-kit item.
 */
export type PolicySection = { title: string; points: string[] };

export const BOOKING_POLICY: { title: string; sections: PolicySection[] } = {
  title: "Booking policy",
  sections: [
    {
      title: "Deposits",
      points: [
        "A 50% deposit is taken when you book. It holds your slot and comes off the treatment price — you pay the balance at your appointment.",
        "Deposits are taken by card through Stripe. We never see or store your card details.",
      ],
    },
    {
      title: "Changes and cancellations",
      points: [
        "Free to move or cancel up to 24 hours before your appointment — you can do it yourself from the link in your confirmation email.",
        "Inside 24 hours the slot is locked in: the booking can no longer be changed online and the deposit becomes non-refundable.",
        "Missing an appointment without notice forfeits the deposit.",
      ],
    },
    {
      title: "Running late",
      points: [
        "Slots are sized to your treatment, so arriving late may shorten what we can do in the time left — or mean rebooking, with the deposit rule above applying.",
      ],
    },
  ],
};
