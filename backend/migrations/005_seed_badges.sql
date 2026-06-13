-- Seed the default 5-tier achievement catalog. Tiers correspond to the
-- "5 achievement levels" requirement in the business document.
-- Bronze < Silver < Gold < Platinum < Diamond
-- ON CONFLICT (name) DO NOTHING keeps the script idempotent.

INSERT INTO badges (name, description, icon_url, criteria_type, criteria_target) VALUES
    ('First Steps',           'Walked your first 10,000 steps.',                 NULL, 'TOTAL_STEPS',       10000),
    ('Stride Apprentice',     'Reached 100,000 cumulative steps.',                NULL, 'TOTAL_STEPS',      100000),
    ('Half-Million Walker',   'Reached 500,000 cumulative steps.',                NULL, 'TOTAL_STEPS',      500000),
    ('Million Step Club',     'Reached 1,000,000 cumulative steps.',              NULL, 'TOTAL_STEPS',     1000000),
    ('Step Legend',           'Reached 5,000,000 cumulative steps.',              NULL, 'TOTAL_STEPS',     5000000),

    ('5K Finisher',           'Covered 5 km cumulatively.',                       NULL, 'TOTAL_DISTANCE_M',     5000),
    ('Marathoner',            'Covered 50 km cumulatively.',                      NULL, 'TOTAL_DISTANCE_M',    50000),
    ('Long Distance Hero',    'Covered 250 km cumulatively.',                     NULL, 'TOTAL_DISTANCE_M',   250000),
    ('Ultra Runner',          'Covered 1,000 km cumulatively.',                   NULL, 'TOTAL_DISTANCE_M',  1000000),
    ('World Wanderer',        'Covered 5,000 km cumulatively.',                   NULL, 'TOTAL_DISTANCE_M',  5000000),

    ('First Workout',         'Completed your first workout.',                    NULL, 'WORKOUT_COUNT',         1),
    ('Consistent Athlete',    'Completed 10 workouts.',                           NULL, 'WORKOUT_COUNT',        10),
    ('Workout Warrior',       'Completed 50 workouts.',                           NULL, 'WORKOUT_COUNT',        50),
    ('Centurion',             'Completed 100 workouts.',                          NULL, 'WORKOUT_COUNT',       100),
    ('Year of Iron',          'Completed 365 workouts.',                          NULL, 'WORKOUT_COUNT',       365),

    ('Three Day Streak',      'Logged activity 3 days in a row.',                 NULL, 'STREAK_DAYS',           3),
    ('Week Streak',           'Logged activity 7 days in a row.',                 NULL, 'STREAK_DAYS',           7),
    ('Month of Discipline',   'Logged activity 30 days in a row.',                NULL, 'STREAK_DAYS',          30),
    ('Quarter Champion',      'Logged activity 90 days in a row.',                NULL, 'STREAK_DAYS',          90),
    ('Year of Habit',         'Logged activity 365 days in a row.',               NULL, 'STREAK_DAYS',         365),

    ('Social Starter',        'Made your first friend.',                          NULL, 'FRIEND_COUNT',          1),
    ('Friend Circle',         'Connected with 5 friends.',                        NULL, 'FRIEND_COUNT',          5),
    ('Community Member',      'Connected with 25 friends.',                       NULL, 'FRIEND_COUNT',         25),
    ('Hydration Habit',       'Hit 2L of water on 30 separate days.',             NULL, 'WATER_DAYS',           30),
    ('Challenger',            'Joined your first challenge.',                     NULL, 'CHALLENGES_JOINED',     1)
ON CONFLICT (name) DO NOTHING;
