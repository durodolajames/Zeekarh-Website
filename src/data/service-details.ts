/**
 * Per-treatment page content — the unique blocks on each /services/[slug]
 * page: what it treats, the decision facts (downtime, course, spacing, prep),
 * how a session runs, who it suits, FAQs (used until the owner adds DB FAQs)
 * and related treatments (internal links).
 *
 * Static fallbacks in the same spirit as tags/photos in services.ts: the DB
 * stays the source of truth for name/price/duration/description and FAQs;
 * nothing here invents prices or promises results. Copy is written UK-ASA
 * soft — support and gradual change, never guarantees.
 */

export type ServiceFacts = {
  downtime?: string;
  course?: string;
  spacing?: string;
  prep?: string;
};

export type ServiceStep = { title: string; text: string };

export type ServiceFaq = { question: string; answer: string };

export type ServiceDetail = {
  /** Short benefit fragment for the SEO title. */
  seoTitle: string;
  /** Hand-written meta description (~150 chars). */
  meta: string;
  treats: string[];
  facts?: ServiceFacts;
  steps?: ServiceStep[];
  who: string[];
  faqs: ServiceFaq[];
  related: string[];
  /** CTA leads with a consultation instead of direct booking. */
  consultFirst?: boolean;
};

export const SERVICE_DETAILS: Record<string, ServiceDetail> = {
  "skin-consultation": {
    seoTitle: "Virtual Skin Consultation — Your Plan, From Anywhere",
    meta: "A 30-minute virtual skin consultation with Zeekarh: analysis, an 8-month routine and product guidance — £20 comes back as credit on a treatment.",
    treats: ["Skin analysis", "Personalised routine", "Product guidance", "Budget planning"],
    facts: {
      course: "One session, plus a routine you keep",
      spacing: "Follow-ups welcome as your skin changes",
      prep: "Come with good lighting and no makeup if you can",
    },
    steps: [
      { title: "Tell me your skin story", text: "Concerns, what you have tried, and what you want to change — this shapes everything after." },
      { title: "The analysis", text: "We look at your skin together over video and map what is really going on." },
      { title: "Your plan", text: "You leave with an 8-month routine and product recommendations matched to your skin and budget." },
    ],
    who: [
      "For anyone who wants expert direction before spending another pound on products — especially if you are starting actives, fighting breakouts or pigmentation, or simply do not know where to begin.",
      "The £20 credit is our way of making the first step easy: book any in-clinic treatment within a month and the fee comes straight back off it.",
    ],
    faqs: [
      { question: "How does a virtual consultation work?", answer: "Over video, in good light — the same structured analysis we do in the room, ending with a written routine and product plan." },
      { question: "Do I have to buy products through you?", answer: "No. Recommendations are matched to your budget and include options you can source yourself." },
      { question: "What if I need a treatment instead?", answer: "That is what the £20 credit is for — any in-clinic treatment booked within a month takes the fee off the price." },
    ],
    related: ["new-client-consultation-treatment", "leave-it-to-zee", "total-skin-reset"],
  },

  "new-client-consultation-treatment": {
    seoTitle: "New Client Consultation & Facial — Your First Visit",
    meta: "New to Zeekarh? An in-person skin assessment and plan, then a 45-minute express facial the same day. £140 — the right first visit.",
    treats: ["Full skin assessment", "Your treatment plan", "Same-day express facial"],
    facts: {
      course: "One visit to start; your plan comes after",
      spacing: "Your first visit — future treatments are planned here",
      prep: "Arrive makeup-free if you can",
    },
    steps: [
      { title: "Skin assessment", text: "We look closely at your skin in person, talk through your goals and history, and agree what to work on first." },
      { title: "Your plan", text: "A simple, effective home routine — and which of our treatments will earn their place." },
      { title: "The express facial", text: "A 45-minute customised facial the same day, so you leave with the plan already in motion." },
    ],
    who: [
      "The right starting point for every new client: advanced treatments like microneedling and medium-depth peels are planned for later visits, once your skin is prepped and we know it better.",
      "If you already know exactly what you want, you can book that treatment directly — this visit is for everyone else.",
    ],
    faqs: [
      { question: "Why do I need a consultation first?", answer: "Because good treatment plans start with skin that has been properly assessed — and because some treatments need prep before they are safe or effective." },
      { question: "What is included on the day?", answer: "The assessment, your plan, and a 45-minute express facial customised to what your skin needs right then." },
      { question: "Can I book an advanced treatment instead?", answer: "Microneedling and medium-depth peels are planned for future visits after this one — that is how we keep results safe and real." },
    ],
    related: ["skin-consultation", "leave-it-to-zee", "hydroderm-facial"],
  },

  "leave-it-to-zee": {
    seoTitle: "Leave It To Zee — The Bespoke Facial",
    meta: "A facial blended on the day: deep hydration, clearing, smoothing or barrier healing, targeted to your exact concerns. £95 — 1 hour in Pudsey, Leeds.",
    treats: ["Deep hydration", "Congestion", "Dullness", "Barrier repair", "Glow"],
    facts: {
      downtime: "None — you leave ready for the day",
      course: "As often as monthly; it changes with your skin",
      spacing: "Every 4–6 weeks keeps the momentum",
    },
    steps: [
      { title: "Read the skin", text: "We assess what your skin is asking for today — no fixed protocol." },
      { title: "Blend the treatment", text: "Modalities are combined on the day: deep hydration, clearing, smoothing or barrier healing." },
      { title: "Finish & advise", text: "We close with what your skin should do next, in the room and at home." },
    ],
    who: [
      "For anyone who would rather have an expert decide on the day. If your skin swings between dry, congested and sensitive — or you simply want the best possible facial for what it needs right now — this is it.",
      "It is also the ideal first in-room treatment: everything about it adapts to what we find.",
    ],
    faqs: [
      { question: "How is this different from the other facials?", answer: "The others have a fixed focus; this one is composed on the day from different modalities to target exactly what we find." },
      { question: "Is there any downtime?", answer: "No — you leave with calm, treated skin, ready for the rest of your day." },
      { question: "How often should I come?", answer: "Most clients settle into every 4–6 weeks; your skin's needs set the rhythm." },
    ],
    related: ["new-client-consultation-treatment", "hydroderm-facial", "no-makeup-glow"],
  },

  "hydroderm-facial": {
    seoTitle: "Hydroderm Facial — Deep-Cleanse & Hydrate",
    meta: "The hydro facial in Pudsey, Leeds: vacuum-assisted cleansing and water-infused serums that clear pores and flood the skin. £80, 1 hour.",
    treats: ["Clogged pores", "Dry, dull skin", "Congestion", "Sensitive skin"],
    facts: {
      downtime: "None — a red-carpet clean",
      course: "Best on a rhythm, not once",
      spacing: "Every 4–6 weeks",
    },
    steps: [
      { title: "Vacuum cleanse", text: "A specialised vacuum lifts dead skin cells and clears out pores, painlessly." },
      { title: "Serum infusion", text: "Water-infused serums flood the fresh skin with hydration." },
      { title: "Seal & glow", text: "Moisturiser and SPF lock the result in — skin looks clearer and plumper immediately." },
    ],
    who: [
      "For dry, dull or congested skin — and for sensitive skins that cannot tolerate harsh scrubs but still want a proper deep cleanse.",
      "It is also a reliable pre-event facial: clearer pores and a hydrated glow with zero recovery.",
    ],
    faqs: [
      { question: "Does the vacuum hurt?", answer: "No — it feels like a cool, wet suction gliding over the skin. Most clients find it relaxing." },
      { question: "Will it help my blackheads?", answer: "Yes — clearing congestion out of pores is exactly what it is built for, gently." },
      { question: "How often should I book?", answer: "Every 4–6 weeks keeps pores clear and hydration topped up." },
    ],
    related: ["leave-it-to-zee", "acne-fix", "deep-cleanse-sculpt-facial"],
  },

  "acne-fix": {
    seoTitle: "Acne Fix Facial — Extractions & LED",
    meta: "Breakout-busting facial in Leeds: extractions, enzyme masks and LED light therapy to target surface bacteria. £95 — not for roaccutane users.",
    treats: ["Active breakouts", "Congestion", "Surface bacteria", "Post-spot redness"],
    facts: {
      downtime: "Mild pinkness for a few hours",
      course: "A short series works best for stubborn acne",
      spacing: "Every 2–4 weeks while clearing",
      prep: "Not suitable while on roaccutane",
    },
    steps: [
      { title: "Extractions", text: "Congestion is cleared properly and gently — the part most people cannot do safely at home." },
      { title: "Enzyme mask", text: "An enzyme mask dissolves dead build-up without scrubbing inflamed skin." },
      { title: "LED light therapy", text: "LED targets surface bacteria and calms the redness left behind." },
    ],
    who: [
      "For skin in an active breakout cycle — spots that keep coming, congestion that will not clear, and the redness that follows.",
      "It pairs with your home routine rather than replacing it; we will tell you honestly what acne care at home needs to include.",
    ],
    faqs: [
      { question: "I am on roaccutane — can I book?", answer: "No — this facial is not suitable while on roaccutane. Once your course has finished and your skin has settled, we can plan together." },
      { question: "Will one session clear my skin?", answer: "One session clears what is there and calms things down; stubborn acne usually needs a short series plus a good home routine." },
      { question: "Does LED hurt?", answer: "No — it is a warm, coloured light over the skin. Most people find it the most relaxing part." },
    ],
    related: ["leave-it-to-zee", "hydroderm-facial", "scar-revision-therapy"],
  },

  "deep-cleanse-sculpt-facial": {
    seoTitle: "Deep Cleanse & Sculpt Facial — 45 Minutes",
    meta: "A results-driven 45-minute facial in Leeds: deep cleanse, decongest and sculpt facial contours for a clearer, more refined complexion. £70.",
    treats: ["Congestion", "Dullness", "Puffiness", "Facial contours"],
    facts: {
      downtime: "None",
      course: "Perfect on its own or as a monthly reset",
      spacing: "Every 3–4 weeks",
    },
    steps: [
      { title: "Deep cleanse", text: "Impurities are removed and pores unclogged without stripping the skin." },
      { title: "Sculpting massage", text: "Facial massage boosts circulation and defines the contours." },
      { title: "Refresh", text: "We finish cool and calm — clearer, more refined skin, straight back to your day." },
    ],
    who: [
      "For skin that feels clogged, dull or puffy — and for anyone who wants a proper tidy-up in under an hour.",
      "Good first treatment for teens and men: simple, effective, no fuss.",
    ],
    faqs: [
      { question: "Is this the same as a hydro facial?", answer: "Similar deep-cleansing goal, different tools — this one adds sculpting massage for contours and circulation." },
      { question: "Will the sculpting change my face shape?", answer: "It boosts circulation and eases puffiness, so skin looks fresher and more defined — think visible refresh, not reshaping." },
      { question: "Can I book this before an event?", answer: "Yes — 45 minutes, no downtime, skin left clear and rested." },
    ],
    related: ["hydroderm-facial", "dermaplaning-facial", "leave-it-to-zee"],
  },

  "dermaplaning-facial": {
    seoTitle: "Dermaplaning Facial — Instantly Smooth Skin",
    meta: "Gentle scalpel exfoliation in Leeds: removes dead skin and peach fuzz for smoother skin and a flawless makeup base. £85 — 50 minutes.",
    treats: ["Peach fuzz", "Dead skin build-up", "Dull, rough texture", "Makeup grip"],
    facts: {
      downtime: "None",
      course: "Repeatable every few weeks",
      spacing: "Every 3–4 weeks",
      prep: "Not suitable for inflamed acne or an impaired skin barrier",
    },
    steps: [
      { title: "Prep", text: "The skin is cleansed and degreased so the blade glides safely." },
      { title: "The exfoliation", text: "A sterile scalpel gently removes dead cells and fine vellus hair, section by section." },
      { title: "Soothe & hydrate", text: "Calming, hydrating products go on straight after — skin drinks them in better now." },
    ],
    who: [
      "For anyone chasing that smooth, light-reflecting finish — makeup sits flawlessly, skincare absorbs properly, and the skin feels glass-smooth to touch.",
      "Not for inflamed acne or a damaged barrier; we will check and suggest the right alternative if that is you.",
    ],
    faqs: [
      { question: "Does the hair grow back thicker?", answer: "No — vellus hair grows back exactly as it was. That is a myth; the blade cannot change the follicle." },
      { question: "Is it safe with a scalpel?", answer: "Yes — it is a trained, controlled technique on prepared skin, and it cannot cut living skin when done correctly." },
      { question: "Can I combine it with a peel?", answer: "Yes — BioRePeel & Dermaplaning combines both in one sitting for smooth plus deep renewal." },
    ],
    related: ["biorepeel-dermaplaning", "deep-cleanse-sculpt-facial", "no-makeup-glow"],
  },

  "no-makeup-glow": {
    seoTitle: "No-Makeup Glow — The Pre-Event Facial",
    meta: "A gentle brightening facial with no downtime — made for events or a naturally radiant look. £98, 45 minutes, in Pudsey, Leeds.",
    treats: ["Dullness", "Dehydrated skin", "Tired complexion"],
    facts: {
      downtime: "None — that is the point",
      course: "One visit before the occasion",
      spacing: "Book 2–3 days before your event",
    },
    steps: [
      { title: "Gentle peel", text: "A light peel application lifts the dull, dead layer for instant brightness." },
      { title: "Hydration boost", text: "The skin is plumped and nourished so the glow reads as health, not shimmer." },
      { title: "Event-ready finish", text: "Calm, hydrated, radiant — makeup optional." },
    ],
    who: [
      "For weddings, parties, photo days — or anyone who wants to look rested without makeup.",
      "It is deliberately gentle: brightness without peeling or recovery, safe right up to a few days before the occasion.",
    ],
    faqs: [
      { question: "How is this different from a hydro facial?", answer: "Both give glow with no downtime — this one leans on a gentle brightening peel rather than vacuum cleansing, for a more luminous finish." },
      { question: "When should I book before my event?", answer: "2–3 days before is ideal — glow at its peak, any transient pinkness long gone." },
      { question: "Can it be repeated for maintenance?", answer: "Absolutely — many clients keep a monthly glow appointment." },
    ],
    related: ["leave-it-to-zee", "hydroderm-facial", "dermaplaning-facial"],
  },

  "biorepeel-dermaplaning": {
    seoTitle: "BioRePeel & Dermaplaning — Smooth Plus Renew",
    meta: "Dermaplaning smooths the surface while BioRePeel works deeper on lines, pigmentation and acne. £105, 1 hour, in Leeds. Immediate and lasting.",
    treats: ["Rough texture", "Fine lines", "Pigmentation", "Acne", "Dullness"],
    facts: {
      downtime: "Minimal — maybe light flaking",
      course: "A short series deepens the result",
      spacing: "Every 3–4 weeks",
      prep: "Not suitable for inflamed acne or an impaired skin barrier",
    },
    steps: [
      { title: "Dermaplane first", text: "Dead cells and peach fuzz are removed so the peel reaches fresh skin directly." },
      { title: "BioRePeel", text: "The biphasic peel works on fine lines, pigmentation, acne and texture with minimal downtime." },
      { title: "Aftercare", text: "Soothing serums, SPF, and simple instructions for the next few days." },
    ],
    who: [
      "For skin that wants two jobs done in one chair: the instant smoothness of dermaplaning and the longer-term renewal of a next-generation peel.",
      "A smart upgrade from either treatment alone once your skin knows them.",
    ],
    faqs: [
      { question: "Why combine the two?", answer: "Dermaplaning clears the surface so the peel works deeper and more evenly — the results of both, in one appointment." },
      { question: "Will I peel visibly?", answer: "BioRePeel is designed for minimal downtime; some light flaking is possible, but most people carry on as normal." },
      { question: "How many sessions do I need?", answer: "One gives a strong start; texture and pigmentation goals usually take a short series, spaced 3–4 weeks." },
    ],
    related: ["dermaplaning-facial", "biorepeel-ci3-face", "ultimate-glass-skin"],
  },

  "total-skin-reset": {
    seoTitle: "Total Skin Reset — The Gentle Resurfacing Peel",
    meta: "A gentle peel that lifts dull, dead skin: fine lines soften, tone evens out, collagen renewal is boosted. From £110 — consult and prep first.",
    treats: ["Dull, dead skin", "Fine lines", "Uneven tone", "Acne marks", "Redness"],
    facts: {
      downtime: "Light flaking for a few days",
      course: "Sessions every 3 weeks",
      spacing: "One session every 3 weeks",
      prep: "Consultation and skin prep required before booking",
    },
    steps: [
      { title: "Consult & prep", text: "Your skin is assessed and prepped first — prepped skin lets the peel work evenly and safely." },
      { title: "The peel", text: "A gentle solution lifts away dull, dead cells and wakes up collagen renewal." },
      { title: "The days after", text: "Light flaking as fresh skin surfaces — keep it simple, keep the SPF on." },
    ],
    who: [
      "For skin that has gone dull, uneven or breakout-marked and needs a proper reset rather than a glow-up.",
      "Acne, hyperpigmentation and redness all respond well when the skin is prepped properly — which is why the consultation comes first.",
    ],
    faqs: [
      { question: "Why is a consultation required?", answer: "Prep determines how evenly and safely the peel works — we assess your skin and set up the prep routine before your first session." },
      { question: "What does the flaking look like?", answer: "Light, dry flaking for a few days rather than a visible peel — most people manage it with moisturiser and SPF." },
      { question: "How many sessions for a full reset?", answer: "We plan it around your skin; tone and texture build session by session, typically spaced three weeks." },
    ],
    related: ["biorepeel-ci3-face", "ultimate-glass-skin", "cosmelan-method"],
    consultFirst: true,
  },

  "ultimate-glass-skin": {
    seoTitle: "The Ultimate Glass Skin — Microneedling + BioRePeel",
    meta: "Microneedling and BioRePeel combined: micro-channels let the peel work deeper for the glass-skin finish. £115, 1 h 5 min, Leeds.",
    treats: ["Fine lines", "Pigmentation", "Texture", "Clarity"],
    facts: {
      downtime: "Redness for 24–48 hours",
      course: "One session every 3 weeks",
      spacing: "Every 3 weeks",
      prep: "A consultation first keeps it safe and effective",
    },
    steps: [
      { title: "Microneedling", text: "Controlled micro-channels prime the skin to receive the peel deeply." },
      { title: "BioRePeel over the top", text: "The peel travels through the channels, working on lines, pigmentation and clarity." },
      { title: "Calm & care", text: "Soothing actives, hydration and SPF — then 24–48 hours of easy downtime." },
    ],
    who: [
      "For intensive rejuvenation: skin that wants the coveted smooth, translucent glass-skin look and is ready for the strongest combination we offer outside a programme.",
      "Not for active acne or roaccutane use — the consultation sorts the right route.",
    ],
    faqs: [
      { question: "What does glass skin actually mean?", answer: "Smooth, hydrated, light-reflecting skin with even tone — poreless-looking rather than filtered-looking. Sessions build toward it." },
      { question: "Is it stronger than BioRePeel alone?", answer: "Yes — the micro-channels let the peel act deeper, which is why downtime is a bit longer too." },
      { question: "How often can I have it?", answer: "Every 3 weeks, so the skin fully rebuilds between sessions." },
    ],
    related: ["biorepeel-ci3-face", "microneedling-face-neck", "celestial-glow"],
  },

  "biorepeel-ci3-face": {
    seoTitle: "BioRePeel CI3 — The No-Downtime Peel",
    meta: "The maintenance peel: BioRePeel CI3 exfoliates, stimulates collagen and nourishes with amino acids and vitamins. £95, 45 min, Leeds.",
    treats: ["Fine lines", "Acne", "Pigmentation", "Uneven texture"],
    facts: {
      downtime: "Minimal — back to your day",
      course: "4–6 sessions for lasting results",
      spacing: "Every 2–3 weeks",
    },
    steps: [
      { title: "Cleanse & prep", text: "The skin is cleansed and primed for even peel penetration." },
      { title: "The peel", text: "BioRePeel's biphasic formula exfoliates gently while delivering amino acids and vitamins." },
      { title: "Straight on with life", text: "SPF on, no visible peeling for most people, and no recovery window." },
    ],
    who: [
      "The workhorse peel: skin that wants steady improvement without downtime — first-time peel clients, busy diaries, and maintenance between stronger treatments.",
      "Also ideal as an add-on to other treatments and as a standalone course of 4–6.",
    ],
    faqs: [
      { question: "Why is it called no-downtime?", answer: "Its biphasic formula peels from within — most people see no visible shedding and return to work straight after." },
      { question: "How many sessions for real change?", answer: "A course of 4–6 builds the result; single sessions work well as maintenance." },
      { question: "Can it be combined with other treatments?", answer: "Yes — it pairs beautifully after dermaplaning, and it is half of The Ultimate Glass Skin." },
    ],
    related: ["ultimate-glass-skin", "biorepeel-dermaplaning", "total-skin-reset"],
  },

  "cosmelan-method": {
    seoTitle: "Cosmelan Method — The Depigmentation Programme",
    meta: "The strongest depigmenting programme: Cosmelan targets moderate to severe pigmentation over 2 fully managed months. £990 — consultation first.",
    treats: ["Moderate to severe pigmentation", "Melasma", "Freckles", "Post-acne marks"],
    facts: {
      downtime: "Redness and visible peeling in the first weeks",
      course: "A 2-month programme",
      spacing: "One in-clinic peel, then home care",
      prep: "Detailed consultation required first",
    },
    steps: [
      { title: "Consultation", text: "Your pigmentation is assessed in detail and the programme is explained end to end before anything starts." },
      { title: "Prep & the peel", text: "A 4-week prep kit readies your skin, then the in-clinic Cosmelan peel is applied." },
      { title: "The home phase", text: "Six weeks of home care with full aftercare support — this is a programme we walk through together." },
    ],
    who: [
      "For moderate to severe hyperpigmentation and freckles that lighter treatments have not shifted — the strongest depigmenting method available and a genuine commitment.",
      "You will need to follow the home phase properly; we will make sure you are ready for that before you start.",
    ],
    faqs: [
      { question: "Why does it cost £990?", answer: "It is not one appointment — the price includes the 4-week prep kit, the in-clinic peel and 6 weeks of home care with full aftercare." },
      { question: "Is there downtime?", answer: "The first weeks bring redness and visible peeling as the pigment lifts — plan social downtime for that window." },
      { question: "Will the pigmentation stay away?", answer: "The programme lifts existing pigment; keeping sun exposure managed with SPF protects the result. We set expectations honestly at consultation." },
    ],
    related: ["total-skin-reset", "biorepeel-ci3-face", "ultimate-glass-skin"],
    consultFirst: true,
  },

  "microneedling-face-neck": {
    seoTitle: "Microneedling Face & Neck — Collagen Induction",
    meta: "Microneedling in Leeds: controlled micro-channels rebuild collagen for texture, scars, firmness and tone. From £100, courses of 3–6 sessions.",
    treats: ["Texture", "Acne scarring", "Fine lines", "Enlarged pores", "Firmness"],
    facts: {
      downtime: "Redness for 24–48 hours, like mild sunburn",
      course: "Usually 3–6 sessions",
      spacing: "One session every 4–5 weeks",
      prep: "Skin is assessed first; active acne waits",
    },
    steps: [
      { title: "Cleanse & numb", text: "A double cleanse, then topical numbing cream so the treatment stays comfortable." },
      { title: "The needling", text: "A medical microneedling pen creates controlled micro-channels across the face and neck." },
      { title: "Calm & protect", text: "A soothing serum settles the skin; we finish with SPF and simple aftercare." },
    ],
    who: [
      "For anyone working on texture rather than one single concern: scarring that left marks, pores that look enlarged, the first fine lines, or firmness and tone that have drifted.",
      "It works with your skin's own healing response, so change builds over the weeks after each session — gradual and real, not overnight.",
    ],
    faqs: [
      { question: "Does microneedling hurt?", answer: "The skin is numbed first — most people feel pressure and light buzzing rather than pain. Deeper passes feel spicier; we adjust." },
      { question: "How many sessions will I need?", answer: "Texture shifts after two or three; scarring usually takes the full course of three to six. We measure progress from day one." },
      { question: "What is the downtime?", answer: "Redness for 24–48 hours, like mild sunburn, with some dry flaking as skin turns over. Mineral makeup the next day is fine." },
    ],
    related: ["micro-needling-exosomes-face", "scar-revision-therapy", "ultimate-glass-skin"],
  },

  "micro-needling-exosomes-face": {
    seoTitle: "Microneedling + Exosomes — Amplified Renewal",
    meta: "Microneedling amplified with exosomes for enhanced recovery and renewal. Face only. £125, 45 minutes, at Zeekarh in Pudsey, Leeds.",
    treats: ["Texture", "Fine lines", "Recovery time", "Radiance"],
    facts: {
      downtime: "Redness for 24–48 hours",
      course: "Sessions spaced like standard microneedling",
      spacing: "Every 4–5 weeks",
      prep: "A consultation first, as with all needling",
    },
    steps: [
      { title: "Cleanse & numb", text: "The same comfortable setup as standard microneedling." },
      { title: "Needling + exosomes", text: "Micro-channels are created, then exosome serum is applied while the skin is most receptive." },
      { title: "Calm & protect", text: "Soothing finish and SPF; you leave with simple aftercare." },
    ],
    who: [
      "For clients who already know microneedling and want the same collagen work with the most supportive finish we offer — face only.",
      "Good before a busy stretch of life, when you want the skin's renewal phase supported as much as possible.",
    ],
    faqs: [
      { question: "What do exosomes add?", answer: "Exosome serum is applied over fresh micro-channels to support the skin's natural repair phase — think of it as the recovery upgrade." },
      { question: "Is it better than standard microneedling?", answer: "It is the same collagen induction with an amplified after-phase; which one suits you depends on goals and budget — we will talk it through." },
      { question: "Face only — why?", answer: "The protocol and pricing are set for the face; body areas like stretch marks have their own treatment." },
    ],
    related: ["microneedling-face-neck", "scar-revision-therapy", "stretch-mark-revision-therapy"],
  },

  "scar-revision-therapy": {
    seoTitle: "Scar Revision Therapy — Acne Scars, Gradually",
    meta: "Microneedling combined with a peel to work on atrophic acne scars — tone and texture even out over a course. From £180, consult first.",
    treats: ["Atrophic acne scars", "Uneven tone", "Rough texture"],
    facts: {
      downtime: "Redness and swelling for 24–72 hours",
      course: "A course, measured session by session",
      spacing: "One session every 3 weeks",
      prep: "Consultation required; active acne waits",
    },
    steps: [
      { title: "Consultation", text: "Your scarring is assessed, the plan and realistic expectations are agreed, and the skin is prepared." },
      { title: "Needling + peel", text: "Microneedling is combined with a peel to stimulate collagen where the scars sit." },
      { title: "The course", text: "Sessions every 3 weeks; we photograph from the start so change is measured, not guessed." },
    ],
    who: [
      "For atrophic (indented) acne scars that have settled but left texture behind — the gradual, clinical route rather than a single-session promise.",
      "Not suitable while acne is active; we treat the breakouts first and come back to the scars.",
    ],
    faqs: [
      { question: "Can scars really improve?", answer: "Atrophic scars respond to collagen induction over a measured course — improvement is typically visible and gradual, and we set the expectation honestly before you start." },
      { question: "Why is a consultation required?", answer: "Scar type, skin tone and acne history change the plan — and active acne has to be calm before we treat the marks it leaves." },
      { question: "How does it differ from standard microneedling?", answer: "A peel is combined with the needling and the protocol is worked harder, which is why it is an advanced treatment at a higher price." },
    ],
    related: ["microneedling-face-neck", "micro-needling-exosomes-face", "acne-fix"],
    consultFirst: true,
  },

  "stretch-mark-revision-therapy": {
    seoTitle: "Stretch Mark Revision — Microneedling Course",
    meta: "Microneedling for stretch marks: gradual remodelling for smoother, firmer, more even skin. £180 per 50-minute session, Leeds.",
    treats: ["Stretch marks", "Skin texture", "Firmness"],
    facts: {
      downtime: "Redness for 24–48 hours on the area",
      course: "Sessions every 3 weeks",
      spacing: "One session every 3 weeks",
      prep: "A consultation first sets the plan and price by area",
    },
    steps: [
      { title: "Consultation", text: "The area is assessed and the course plan agreed — pricing depends on the area treated." },
      { title: "The needling", text: "Microneedling works with the skin's healing response across the area." },
      { title: "Between sessions", text: "The skin remodels over the following weeks; hydration and SPF support it." },
    ],
    who: [
      "For stretch marks anywhere on the body that you would like smoother and less visible — older, settled marks respond as well as newer ones.",
      "Change is gradual across a course; we agree what realistic progress looks like before you commit.",
    ],
    faqs: [
      { question: "Can stretch marks really fade?", answer: "Microneedling remodels the tissue so marks typically become smoother and less visible over a course — we agree on expectations at consultation." },
      { question: "Why £180 flat?", answer: "Sessions are priced per 50-minute appointment; how many you need depends on the area, which the consultation settles." },
      { question: "Does it hurt?", answer: "The area is numbed first — it feels like pressure and buzzing rather than pain." },
    ],
    related: ["micro-needling-exosomes-face", "microneedling-face-neck", "scar-revision-therapy"],
  },

  "skin-tag-removal-1-20": {
    seoTitle: "Skin Tag Removal (1–20) — Safe & Numbed",
    meta: "Safe removal of 1–20 benign skin tags or DPN in Pudsey, Leeds — the skin is properly numbed first. From £90, 1 hour. Free consultation first.",
    treats: ["Skin tags", "DPN (dermatosis papulosa nigra)"],
    facts: {
      downtime: "Small crusts for a few days, kept dry",
      course: "One visit for the count you book",
      spacing: "Additional areas can be booked after healing",
      prep: "Free consultation first to check the tags",
    },
    steps: [
      { title: "Free consultation", text: "The tags are checked first — benign tags and DPN only, and we confirm the count together." },
      { title: "Numbing", text: "The area is properly numbed before anything happens." },
      { title: "Removal & aftercare", text: "The tags are removed, the skin is dressed, and you leave with simple care instructions." },
    ],
    who: [
      "For benign skin tags and DPN — the common, harmless brown marks many of us have on the face and neck. Removal is straightforward once they are checked.",
      "Anything that looks uncertain is referred, not removed: health first, always.",
    ],
    faqs: [
      { question: "Is the consultation really free?", answer: "Yes — the consultation to check the tags and agree the count is free; you only pay for the removal." },
      { question: "Does removal hurt?", answer: "The area is properly numbed first. You may feel pressure; most people are surprised how easy it is." },
      { question: "How do I look after the skin after?", answer: "Small crusts form and drop away over a few days — keep the area clean and dry and follow the aftercare sheet." },
    ],
    related: ["skin-tag-removal-20-50", "new-client-consultation-treatment", "leave-it-to-zee"],
  },

  "skin-tag-removal-20-50": {
    seoTitle: "Skin Tag Removal (20–50) — Larger Areas",
    meta: "Removal of 20–50 benign skin tags or DPN in one sitting, properly numbed. From £130, 1 h 30 min, Leeds. Free consultation first.",
    treats: ["Skin tags", "DPN — larger areas"],
    facts: {
      downtime: "Small crusts for a few days, kept dry",
      course: "One longer visit",
      spacing: "Heal fully before booking further areas",
      prep: "Free consultation first to check and count",
    },
    steps: [
      { title: "Free consultation", text: "We check and count the tags together — 20 to 50 fits this appointment." },
      { title: "Numbing", text: "Larger areas get thorough numbing time before removal starts." },
      { title: "Removal & aftercare", text: "Everything is removed in one sitting where safe, with clear aftercare for the healing week." },
    ],
    who: [
      "For anyone with a larger count of benign tags or DPN — often hereditary marks on the face, neck and body that you would rather be without.",
      "We will tell you honestly at the free consult if your count needs splitting across two sittings instead.",
    ],
    faqs: [
      { question: "Why is this appointment longer?", answer: "More tags simply takes more time, with thorough numbing — so everything is removed comfortably in one sitting." },
      { question: "What if I have more than 50?", answer: "We plan two sittings — the free consultation sorts the count and the plan." },
      { question: "Will there be marks afterwards?", answer: "The treated points form small crusts that settle over days; once healed, the spots are where the tags used to be." },
    ],
    related: ["skin-tag-removal-1-20", "new-client-consultation-treatment", "deep-cleanse-sculpt-facial"],
  },

  "celestial-glow": {
    seoTitle: "Celestial Glow — The Signature Programme Treatment",
    meta: "Zeekarh's signature treatment: microneedling, a chemical peel and a peel booster in one sitting, within a structured skin programme. £220.",
    treats: ["Uneven texture", "Pigmentation", "Post-acne marks", "Fine lines"],
    facts: {
      downtime: "Redness for 24–48 hours",
      course: "Within a structured skin programme",
      spacing: "Planned at your consultation",
      prep: "Bookable only after a skin assessment",
    },
    steps: [
      { title: "The assessment", text: "Your skin is assessed in a consultation first — Celestial Glow is planned, never walked into." },
      { title: "The trio", text: "Microneedling, a chemical peel and a peel booster in one carefully sequenced sitting." },
      { title: "Programme aftercare", text: "Recovery guidance and the next steps of your programme are agreed before you leave." },
    ],
    who: [
      "For clients on a structured programme working on texture, pigmentation, post-acne marks and fine lines at the deepest level we offer.",
      "Because it is powerful, it is never a first treatment or a walk-in — your skin has to be assessed and ready. That is what makes it work.",
    ],
    faqs: [
      { question: "Why can't I book it straight away?", answer: "It is the strongest combination we offer — safe and effective only once your skin has been assessed and prepared in a consultation." },
      { question: "What exactly is in the treatment?", answer: "Microneedling, a chemical peel and a peel booster, sequenced in one 75-minute sitting so each layer supports the next." },
      { question: "How often does it feature in my programme?", answer: "That depends on your plan — it is scheduled where it does the most work, with simpler sessions around it." },
    ],
    related: ["ultimate-glass-skin", "scar-revision-therapy", "total-skin-reset"],
    consultFirst: true,
  },
};
