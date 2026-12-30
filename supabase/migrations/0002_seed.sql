-- =============================================================================
-- Zeekarh Cosmetics — starter data
-- File 2 of 2. Run after 0001_schema.sql, in the same Supabase project.
--
-- The service catalogue mirrors the clinic's live Fresha menu (all 20
-- treatments with their published prices and per-session durations), read on
-- 2026-12-30. Courses are booked as repeated single sessions; the recommended
-- protocol is part of each description. "from £X" services are seeded at X.
-- A consultation is required before: Total Skin Reset, Cosmelan Method,
-- Scar/Stretch Mark Revision, Celestial Glow, Skin Tag Removal.
--
-- Rows are inserted with ON CONFLICT DO NOTHING, so re-running never overwrites
-- edits made later in the admin area.
--
-- After running — make yourself the owner (once):
--   1. Supabase Dashboard → Authentication → Providers → turn OFF
--      "Allow new users to sign up" (nobody but the owner logs in).
--   2. Authentication → Users → "Add user" → create the owner's email + password.
--   3. Copy that user's uuid and run, replacing <OWNER_UUID>:
--        update public.profiles set role = 'admin' where id = '<OWNER_UUID>';
-- =============================================================================

insert into public.business_settings (key, value) values
  ('timezone', '"Europe/London"'::jsonb),
  ('currency', '"GBP"'::jsonb),
  ('business_name', '"Zeekarh Cosmetics"'::jsonb),
  ('email', '"info@zeekarhcosmetics.com"'::jsonb),
  ('phone', '"+442045423996"'::jsonb),
  ('phone_display', '"+44 20 4542 3996"'::jsonb),
  ('whatsapp', '"https://wa.me/442045423996"'::jsonb),
  ('instagram_url', '"https://www.instagram.com/zeekarhcosmetics?igsh=MTI1Y2E1MTFzemxjMg=="'::jsonb),
  ('address', '{"line1":"Unit 2 Viaduct Street","line2":"Pudsey LS28 6AU","line3":"Stanningley, Leeds","locality":"Leeds","postalCode":"LS28 6AU","country":"GB","mapsUrl":"https://maps.app.goo.gl/zcZRg7XQmcptAKHL6"}'::jsonb),
  ('hours', '[{"day":"Mon – Fri","hours":"6:00 pm – 7:30 pm","opens":"18:00","closes":"19:30"},{"day":"Saturday","hours":"12:00 pm – 6:00 pm","opens":"12:00","closes":"18:00"},{"day":"Sunday","hours":"1:00 pm – 6:00 pm","opens":"13:00","closes":"18:00"}]'::jsonb),
  ('deposit_mode', '"percent"'::jsonb),
  ('deposit_percent', '50'::jsonb),
  ('deposit_flat_pence', '2000'::jsonb),
  ('cancellation_cutoff_hours', '24'::jsonb),
  ('min_lead_hours', '24'::jsonb),
  ('pending_payment_ttl_minutes', '30'::jsonb),
  ('clinical_record_retention_years', '8'::jsonb),
  ('booking_source', '"Prices and durations transcribed from the clinic''s Fresha menu on 2026-12-30; Fresha remains the source of truth until the in-house wizard replaces it."'::jsonb)
on conflict (key) do nothing;

insert into public.service_categories (slug, name, sort_order) values
  ('consultation', 'Consultation', 0),
  ('facials', 'Facials', 1),
  ('peels', 'Chemical Peels', 2),
  ('microneedling', 'Micro Needling', 3),
  ('skin-tag-removal', 'Skin Tag Removal', 4),
  ('customized', 'Customized Peel & Microneedling', 5)
on conflict (slug) do nothing;

-- deposit_pence 0 = use the deposit rule from business_settings (50%).
insert into public.services (category_id, slug, name, description, price_pence, deposit_pence, duration_minutes, sort_order)
select c.id, v.slug, v.name, v.description, v.price_pence, 0, v.duration_minutes, v.sort_order
from (values
  ('consultation', 'skin-consultation', 'Skin Consultation', 'Virtual skincare consultation in a quiet space with good lighting. Includes a comprehensive skin analysis, an 8-month personalised skincare routine/guide, product recommendations tailored to your skin type, concerns and budget, and guidance on where to purchase the right products. GBP 85 / USD 112. If you book an in-clinic treatment within one month of your consultation, 20 pounds of the consultation fee is credited towards the treatment.', 8500, 30, 1),
  ('consultation', 'new-client-consultation-treatment', 'New Client Consultation & Treatment', 'The perfect starting point for your skin journey. We look closely at your skin in person, discuss your goals, and build a simple, effective home skincare routine just for you. Afterwards you get a 45-minute express facial on the same day, customised to what your skin needs right then - clearing out pores (extractions), smoothing, or repairing and strengthening your skin barrier. Note: this first visit does not include advanced treatments like microneedling or medium-depth chemical peels; we plan those for future visits once we know your skin better.', 14000, 80, 2),
  ('facials', 'leave-it-to-zee', 'Leave it to Zee', 'Not sure what your skin needs? This treatment is 100% customised on the day of your visit. We assess your skin and blend different modalities to target your exact concerns - deep hydration, clearing, smoothing, or barrier healing. Ideal for anyone looking for a truly personalised, multi-benefit skin treatment.', 9500, 60, 3),
  ('facials', 'hydroderm-facial', 'Hydroderm Facial (Hydro Facial)', 'A deeply hydrating treatment that uses a specialised vacuum and water-infused serums to gently clear out pores, remove dead skin cells, and flood the skin with deep hydration. Refreshing and perfect for all skin types, especially dry, dull, or sensitive skin. For best results, book every 4 to 6 weeks.', 8000, 60, 4),
  ('facials', 'acne-fix', 'Acne Fix', 'A blend of extractions, enzyme masks, and LED light therapy. Oxygenates the skin and targets surface bacteria, helping to dry out pimples and prevent future breakouts. Perfect for acne-prone skin. Not suitable for those currently using roaccutane.', 9500, 60, 5),
  ('facials', 'deep-cleanse-sculpt-facial', 'Deep Cleanse & Sculpt Facial', 'A results-driven facial designed to deeply cleanse, decongest, and refresh the skin while sculpting facial contours. Removes impurities, unclogs pores, and boosts circulation for a clearer, more refined complexion.', 7000, 45, 6),
  ('facials', 'dermaplaning-facial', 'Dermaplaning Facial', 'A gentle scalpel exfoliation that removes dead skin cells and fine vellus hair (peach fuzz), instantly revealing smoother, brighter skin and enhancing product absorption. Leaves a soft, radiant complexion and a flawless base for makeup. Not suitable for clients with inflamed acne or an impaired skin barrier.', 8500, 50, 7),
  ('facials', 'no-makeup-glow', 'No-Makeup Glow', 'Revives dull, dehydrated complexions - ideal before a special event or for keeping a naturally radiant, no-makeup glow. A gentle peel application boosts brightness with no downtime required.', 9800, 45, 8),
  ('facials', 'biorepeel-dermaplaning', 'BioRePeel & Dermaplaning', 'Combines the deep exfoliation of dermaplaning with the skin-renewing power of BioRePeel. Dermaplaning removes dead skin cells and peach fuzz for an instantly smoother surface, while BioRePeel penetrates deeper to improve fine lines, pigmentation, acne, and uneven texture. Not suitable for clients with inflamed acne or an impaired skin barrier.', 10500, 60, 9),
  ('peels', 'total-skin-reset', 'Total Skin Reset', 'A gentle peel that lifts away dull, dead skin cells. Fine lines soften, skin tone appears more even, and collagen renewal is boosted. Suitable for acne, hyperpigmentation, and redness. Not suitable for walk-in clients - a consultation and skin prep are required. For optimal results, a session every 3 weeks is recommended.', 11000, 45, 10),
  ('peels', 'ultimate-glass-skin', 'The Ultimate Glass Skin', 'Combines the collagen-boosting effects of microneedling with the renewing power of BioRePeel: fine lines smooth out, pigmentation and texture improve, and clarity returns for the coveted glass skin look. Best for intensive rejuvenation - ageing, acne scars, pigmentation, and dullness. Protocol: one session every 3 weeks for longer-lasting results.', 11500, 65, 11),
  ('peels', 'biorepeel-ci3-face', 'BioRePeel CI3 Face', 'A next-generation biphasic chemical peel with minimal downtime: gently exfoliates, stimulates collagen, and nourishes the skin with amino acids and vitamins. Helps reduce fine lines, acne, pigmentation, and uneven texture. Also ideal as an add-on to facials or a maintenance plan. Protocol: one session every 3 weeks, with a course of 4-6 sessions for lasting improvement.', 9500, 45, 12),
  ('peels', 'cosmelan-method', 'Cosmelan Method', 'The strongest depigmenting treatment - a 2-month programme for moderate to severe hyperpigmentation and freckles. Includes a 4-week skincare prep kit, a professional in-clinic Cosmelan peel, plus 6 weeks of home care products with full aftercare. A detailed skin consultation and assessment is required prior to booking.', 99000, 70, 13),
  ('microneedling', 'microneedling-face-neck', 'Microneedling - Face & Neck', 'Controlled micro-channels stimulate the skin''s natural healing process, boosting collagen and elastin: better texture, firmness, and radiance; fewer fine lines, enlarged pores, acne scars, and uneven tone; better product absorption. Protocol: a course of one session every 4-5 weeks (usually 3-6 sessions depending on the concern).', 10000, 60, 14),
  ('microneedling', 'scar-revision-therapy', 'Scar Revision Therapy', 'Microneedling combined with a peel to stimulate collagen production and smooth the appearance of atrophic acne scars - more even tone and texture, with a visible reduction in scarring over time. Not suitable for clients with active acne; a consultation is required. Protocol: one session every 3 weeks.', 18000, 60, 15),
  ('microneedling', 'stretch-mark-revision-therapy', 'Stretch Mark Revision Therapy', 'Microneedling that works with the skin''s natural healing response to reduce the appearance of stretch marks: gradual remodelling, smoother and firmer skin. Protocol: one session every 3 weeks. Price depends on the area and size to be treated.', 18000, 50, 16),
  ('microneedling', 'micro-needling-exosomes-face', 'Micro Needling + Exosomes (Face Only)', 'Microneedling enhanced with exosomes for amplified recovery and renewal. Face only.', 12500, 45, 17),
  ('customized', 'celestial-glow', 'Celestial Glow', 'Signature combination treatment pairing microneedling with a chemical peel and peel booster to refine skin texture, brighten tone, and restore radiance. For uneven texture, hyperpigmentation, post-acne marks, select acne scarring, and fine lines. Not available as a walk-in or standalone treatment: it forms part of a structured skin programme and may only be booked once your skin has been assessed during or after a consultation.', 22000, 75, 18),
  ('skin-tag-removal', 'skin-tag-removal-1-20', 'Skin Tag Removal (1-20 lesions)', 'Removes 1-20 benign skin tags / DPN (dermatosis papulosa nigra). The skin is properly numbed before the procedure. A consultation is required first - the consultation is free.', 9000, 60, 19),
  ('skin-tag-removal', 'skin-tag-removal-20-50', 'Skin Tag Removal (20-50 lesions)', 'Removes 20-50 benign skin tags / DPN (dermatosis papulosa nigra). The skin is properly numbed before the procedure. A consultation is required first - the consultation is free.', 13000, 90, 20)
) as v(category_slug, slug, name, description, price_pence, duration_minutes, sort_order)
join public.service_categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

-- Opening hours exactly as published on the site (Europe/London). The Mon–Fri
-- window is 90 minutes, so 90-minute sessions just fit; the owner may want to
-- widen it to leave a closing buffer.
insert into public.availability_rules (day_of_week, open_time, close_time) values
  (1, '18:00:00', '19:30:00'),
  (2, '18:00:00', '19:30:00'),
  (3, '18:00:00', '19:30:00'),
  (4, '18:00:00', '19:30:00'),
  (5, '18:00:00', '19:30:00'),
  (6, '12:00:00', '18:00:00'),
  (0, '13:00:00', '18:00:00')
on conflict (day_of_week) do nothing;
