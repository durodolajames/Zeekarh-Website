import { Resend } from "resend";
import { SITE } from "@/data/site";

/**
 * Transactional email via Resend. Best-effort by design: a failed send never
 * breaks a booking. Until zeekarhcosmetics.com is verified in Resend (DKIM),
 * Resend only delivers to the account owner's own address — other recipients
 * return a 403 that is caught and ignored here.
 */
let client: Resend | null = null;

function mailer(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  if (!client) client = new Resend(key);
  return client;
}

const from = () => process.env.EMAIL_FROM?.trim() || "Zeekarh Cosmetics <onboarding@resend.dev>";

async function send(to: string, subject: string, html: string): Promise<boolean> {
  const c = mailer();
  if (!c || !to) return false;
  try {
    const { error } = await c.emails.send({
      from: from(),
      to,
      // Replies land in the clinic's existing IONOS mailbox.
      replyTo: SITE.email,
      subject,
      html,
    });
    return !error;
  } catch {
    return false;
  }
}

const shell = (heading: string, body: string) => `
  <div style="background:#F5DEC8;padding:32px 16px;font-family:Georgia,serif">
    <div style="max-width:520px;margin:0 auto;background:#fffdf8;border-radius:16px;overflow:hidden">
      <div style="background:#1a2e1c;padding:28px 28px 22px">
        <p style="margin:0;color:rgba(245,222,200,.5);font-size:11px;letter-spacing:.28em;text-transform:uppercase;font-family:Arial,sans-serif">Zeekarh Cosmetics</p>
        <h1 style="margin:10px 0 0;color:#F5DEC8;font-weight:400;font-style:italic;font-size:26px">${heading}</h1>
      </div>
      <div style="padding:26px 28px;color:#1a2e1c;font-size:14px;line-height:1.8;font-family:Arial,sans-serif">${body}</div>
      <div style="padding:0 28px 24px;color:rgba(26,46,28,.45);font-size:11px;line-height:1.7;font-family:Arial,sans-serif">
        Unit 2 Viaduct Street, Pudsey LS28 6AU, Stanningley, Leeds ·
        Need to change anything? Give at least 24 hours' notice.
      </div>
    </div>
  </div>`;

const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 0;color:rgba(26,46,28,.55);font-size:11px;letter-spacing:.14em;text-transform:uppercase">${label}</td>` +
  `<td style="padding:6px 0;text-align:right;font-weight:bold">${value}</td></tr>`;

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long",
    hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London",
  }).format(new Date(iso));

const money = (pence?: number) => `£${((pence ?? 0) / 100).toFixed((pence ?? 0) % 100 ? 2 : 0)}`;

export type BookingEmail = {
  email: string;
  reference: string;
  title: string;
  when: string;
  /** Reminders skip the money rows — these are optional for that template. */
  pricePence?: number;
  depositPence?: number;
  balancePence: number;
  checkoutUrl?: string | null;
};

export function bookingHeldEmail(b: BookingEmail) {
  return send(
    b.email,
    `Your slot is held — ${b.reference}`,
    shell(
      "Your slot is held.",
      `<p>Thanks for booking. Pay the deposit to confirm your appointment:</p>
       <table style="width:100%;border-collapse:collapse;margin:14px 0">
         ${row("Treatment", b.title)}
         ${row("When", fmt(b.when) + " (Leeds time)")}
         ${row("Reference", b.reference)}
         ${row("Treatment price", money(b.pricePence))}
         ${row("Deposit to confirm", money(b.depositPence))}
       </table>
       ${
         b.checkoutUrl
           ? `<p style="margin:18px 0"><a href="${b.checkoutUrl}" style="background:#3D7A45;color:#fff;padding:12px 26px;border-radius:100px;text-decoration:none;font-size:13px;letter-spacing:.14em;text-transform:uppercase;font-family:Arial,sans-serif">Pay deposit now</a></p>
              <p>Your slot is held for 30 minutes.</p>`
           : `<p>Your slot is on hold; the deposit link follows shortly. The hold releases automatically if it isn't confirmed.</p>`
       }`
    )
  );
}

export function bookingConfirmedEmail(b: BookingEmail) {
  return send(
    b.email,
    `Booking confirmed — ${b.reference}`,
    shell(
      "You're confirmed.",
      `<p>Your deposit is received and your appointment is locked in:</p>
       <table style="width:100%;border-collapse:collapse;margin:14px 0">
         ${row("Treatment", b.title)}
         ${row("When", fmt(b.when) + " (Leeds time)")}
         ${row("Reference", b.reference)}
         ${row("Balance due at appointment", money(b.balancePence))}
       </table>
       <p>Need to move or cancel? At least 24 hours' notice, please — manage it any time with your reference.</p>`
    )
  );
}

export function bookingUpdatedEmail(b: BookingEmail) {
  return send(
    b.email,
    `Booking moved — ${b.reference}`,
    shell(
      "All moved.",
      `<p>Your appointment has been rescheduled:</p>
       <table style="width:100%;border-collapse:collapse;margin:14px 0">
         ${row("Treatment", b.title)}
         ${row("New time", fmt(b.when) + " (Leeds time)")}
         ${row("Reference", b.reference)}
         ${row("Balance due at appointment", money(b.balancePence))}
       </table>
       <p>Your deposit carries over to the new time.</p>`
    )
  );
}

/** 24-hour appointment reminder (daily cron, once per booking). */
export function bookingReminderEmail(b: BookingEmail) {
  return send(
    b.email,
    `Tomorrow: your Zeekarh appointment — ${b.reference}`,
    shell(
      "See you tomorrow.",
      `<p>A friendly reminder about your appointment:</p>
       <table style="width:100%;border-collapse:collapse;margin:14px 0">
         ${row("Treatment", b.title)}
         ${row("When", fmt(b.when) + " (Leeds time)")}
         ${row("Reference", b.reference)}
         ${row("Balance due at appointment", money(b.balancePence))}
       </table>
       <p>Need to change something? At least 24 hours' notice, please — reply to this email or WhatsApp us.</p>`
    )
  );
}

/** Booking cancelled (by the client from the manage page, or by the owner). */
export function bookingCancelledEmail(b: BookingEmail) {
  return send(
    b.email,
    `Booking cancelled — ${b.reference}`,
    shell(
      "Booking cancelled.",
      `<p>This appointment has been cancelled:</p>
       <table style="width:100%;border-collapse:collapse;margin:14px 0">
         ${row("Treatment", b.title)}
         ${row("Was booked for", fmt(b.when) + " (Leeds time)")}
         ${row("Reference", b.reference)}
       </table>
       <p>If any deposit was paid it will be refunded per our cancellation policy. Want to rebook? We'd love to see you — choose a new time any time.</p>`
    )
  );
}

/** 14-day post-treatment check-in with a review request (daily cron, once). */
export function checkinReviewEmail(b: BookingEmail & { reviewUrl?: string | null }) {
  return send(
    b.email,
    `Two weeks on — how's your skin? — ${b.reference}`,
    shell(
      "Two weeks on.",
      `<p>It's been two weeks since your <strong>${b.title}</strong> (${fmt(b.when)}). Skin keeps improving for weeks after a treatment — keep following your routine and don't judge results too early.</p>
       <table style="width:100%;border-collapse:collapse;margin:14px 0">
         ${row("Reference", b.reference)}
         ${row("Balance due at appointment", money(b.balancePence))}
       </table>
       ${
         b.reviewUrl
           ? `<p style="margin:18px 0">If you loved your result, it would mean the world if you left us a review:</p>
              <p style="margin:18px 0"><a href="${b.reviewUrl}" style="background:#3D7A45;color:#fff;padding:12px 26px;border-radius:100px;text-decoration:none;font-size:13px;letter-spacing:.14em;text-transform:uppercase;font-family:Arial,sans-serif">Leave a Google review</a></p>`
           : ""
       }
       <p>Any unusual redness, irritation or questions? Reply to this email or WhatsApp us — send photos if you can.</p>`
    )
  );
}
