-- ============================================================
-- Gali'Pet — Test seed data for professional dashboard
-- Run once in Supabase SQL Editor (service role bypasses RLS)
-- ============================================================

DO $$
DECLARE
  pro_id         uuid;
  pro_user_id    uuid;
  owner_id       uuid;
  owner_auth_id  uuid;
  pet_id         uuid;

  -- booking IDs (need refs for reviews)
  b1_id  uuid := gen_random_uuid();
  b2_id  uuid := gen_random_uuid();
  b3_id  uuid := gen_random_uuid();
  b4_id  uuid := gen_random_uuid();
  b5_id  uuid := gen_random_uuid();
  b6_id  uuid := gen_random_uuid();
  b7_id  uuid := gen_random_uuid();
  b8_id  uuid := gen_random_uuid();
  b9_id  uuid := gen_random_uuid();
  b10_id uuid := gen_random_uuid();
BEGIN

  -- --------------------------------------------------------
  -- 1. Get first professional
  -- --------------------------------------------------------
  SELECT id, user_id INTO pro_id, pro_user_id
  FROM public.professionals
  LIMIT 1;

  IF pro_id IS NULL THEN
    RAISE EXCEPTION 'No professional found. Create a professional account first.';
  END IF;

  RAISE NOTICE 'Using professional: % (user: %)', pro_id, pro_user_id;

  -- --------------------------------------------------------
  -- 2. Get or create a test owner user
  -- --------------------------------------------------------
  SELECT id INTO owner_id
  FROM public.users
  WHERE role = 'owner'
    AND id != pro_user_id
  LIMIT 1;

  IF owner_id IS NULL THEN
    RAISE NOTICE 'No owner found — creating test owner...';

    -- Insert into auth.users first (service role required)
    owner_auth_id := gen_random_uuid();

    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      aud,
      role,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data
    ) VALUES (
      owner_auth_id,
      '00000000-0000-0000-0000-000000000000',
      'testowner@galipet.test',
      crypt('GaliPet2024!', gen_salt('bf')),
      now(),
      'authenticated',
      'authenticated',
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{}'
    );

    INSERT INTO public.users (id, email, role, full_name, phone)
    VALUES (
      owner_auth_id,
      'testowner@galipet.test',
      'owner',
      'Yasmine Benali',
      '+212 6 12 34 56 78'
    );

    owner_id := owner_auth_id;
    RAISE NOTICE 'Created test owner: %', owner_id;
  ELSE
    RAISE NOTICE 'Using existing owner: %', owner_id;
  END IF;

  -- --------------------------------------------------------
  -- 3. Create a test pet for the owner
  -- --------------------------------------------------------
  SELECT id INTO pet_id
  FROM public.pets
  WHERE owner_id = owner_id
  LIMIT 1;

  IF pet_id IS NULL THEN
    INSERT INTO public.pets (owner_id, name, species, breed, age, weight, medical_notes)
    VALUES (
      owner_id,
      'Luna',
      'Chien',
      'Berger Allemand',
      3.0,
      28.50,
      'Allergie légère aux acariens. Vaccins à jour.'
    )
    RETURNING id INTO pet_id;

    RAISE NOTICE 'Created pet: % (Luna)', pet_id;
  ELSE
    RAISE NOTICE 'Using existing pet: %', pet_id;
  END IF;

  -- --------------------------------------------------------
  -- 4. Insert 10 bookings with various statuses
  --    3 completed · 2 confirmed · 2 pending · 2 in_progress · 1 cancelled
  -- --------------------------------------------------------

  -- COMPLETED (3) — past dates, needed for reviews
  INSERT INTO public.bookings
    (id, owner_id, professional_id, pet_id, service_type, status, scheduled_at, duration_minutes, total_price, notes)
  VALUES
    (b1_id,  owner_id, pro_id, pet_id, 'Consultation vétérinaire', 'completed',
     now() - interval '28 days', 60, 350.00,
     'Bilan de santé annuel + vaccin rage'),

    (b2_id,  owner_id, pro_id, pet_id, 'Toilettage complet',       'completed',
     now() - interval '20 days', 90, 250.00,
     'Bain, coupe et soin des ongles'),

    (b3_id,  owner_id, pro_id, pet_id, 'Séance de dressage',       'completed',
     now() - interval '14 days', 60, 200.00,
     'Commandes de base : assis, couché, reste');

  -- CONFIRMED (2) — upcoming
  INSERT INTO public.bookings
    (id, owner_id, professional_id, pet_id, service_type, status, scheduled_at, duration_minutes, total_price, notes)
  VALUES
    (b4_id,  owner_id, pro_id, pet_id, 'Consultation vétérinaire', 'confirmed',
     now() + interval '3 days', 60, 350.00,
     'Suivi post-vaccination'),

    (b5_id,  owner_id, pro_id, pet_id, 'Garde à domicile',         'confirmed',
     now() + interval '7 days', 480, 500.00,
     'Weekend du 29 avril — 2 nuits');

  -- PENDING (2) — recent requests
  INSERT INTO public.bookings
    (id, owner_id, professional_id, pet_id, service_type, status, scheduled_at, duration_minutes, total_price, notes)
  VALUES
    (b6_id,  owner_id, pro_id, pet_id, 'Séance de dressage',       'pending',
     now() + interval '5 days', 60, 200.00,
     'Apprentissage de la laisse'),

    (b7_id,  owner_id, pro_id, pet_id, 'Toilettage complet',       'pending',
     now() + interval '10 days', 90, 250.00,
     NULL);

  -- IN_PROGRESS (2)
  INSERT INTO public.bookings
    (id, owner_id, professional_id, pet_id, service_type, status, scheduled_at, duration_minutes, total_price, notes)
  VALUES
    (b8_id,  owner_id, pro_id, pet_id, 'Consultation vétérinaire', 'in_progress',
     now() - interval '1 hour', 60, 350.00,
     'En cours — analyse sanguine'),

    (b9_id,  owner_id, pro_id, pet_id, 'Promenade',                'in_progress',
     now() - interval '30 minutes', 60, 150.00,
     'Parc Sindibad — 1h');

  -- CANCELLED (1)
  INSERT INTO public.bookings
    (id, owner_id, professional_id, pet_id, service_type, status, scheduled_at, duration_minutes, total_price, notes)
  VALUES
    (b10_id, owner_id, pro_id, pet_id, 'Garde à domicile',         'cancelled',
     now() - interval '5 days', 480, 500.00,
     'Annulé par le client — empêchement de dernière minute');

  RAISE NOTICE 'Inserted 10 bookings.';

  -- --------------------------------------------------------
  -- 5. Insert 3 reviews for completed bookings
  --    Trigger auto-updates professionals.rating / rating_count
  -- --------------------------------------------------------
  INSERT INTO public.reviews (booking_id, reviewer_id, rating, comment)
  VALUES
    (b1_id, owner_id, 5,
     'Excellent vétérinaire, très professionnel et attentionné. Luna était très à l''aise. Je recommande vivement !'),

    (b2_id, owner_id, 4,
     'Très bon toilettage, Luna est méconnaissable ! Un peu d''attente mais le résultat est au top.'),

    (b3_id, owner_id, 5,
     'Séance de dressage incroyable. Luna a déjà retenu les commandes de base en une seule session. Merci !');

  RAISE NOTICE 'Inserted 3 reviews.';
  RAISE NOTICE '----------------------------------------------';
  RAISE NOTICE 'Seed complete!';
  RAISE NOTICE '  professional_id : %', pro_id;
  RAISE NOTICE '  owner_id        : %', owner_id;
  RAISE NOTICE '  pet_id          : %', pet_id;
  RAISE NOTICE '  bookings        : 3 completed, 2 confirmed, 2 pending, 2 in_progress, 1 cancelled';
  RAISE NOTICE '  reviews         : 3 (ratings 5, 4, 5)';
  RAISE NOTICE '----------------------------------------------';

END $$;
