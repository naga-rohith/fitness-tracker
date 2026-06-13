-- Seed a small starter exercise library so the workout module is usable
-- out of the box. Idempotent via ON CONFLICT clause that uses (name).

INSERT INTO exercises (name, category, target_muscle_group) VALUES
    ('Push Up',            'Strength',      'Chest'),
    ('Bench Press',        'Strength',      'Chest'),
    ('Incline Dumbbell Press', 'Strength',  'Chest'),
    ('Pull Up',            'Strength',      'Back'),
    ('Deadlift',           'Strength',      'Back'),
    ('Bent Over Row',      'Strength',      'Back'),
    ('Barbell Squat',      'Strength',      'Legs'),
    ('Lunge',              'Strength',      'Legs'),
    ('Leg Press',          'Strength',      'Legs'),
    ('Overhead Press',     'Strength',      'Shoulders'),
    ('Lateral Raise',      'Strength',      'Shoulders'),
    ('Bicep Curl',         'Strength',      'Arms'),
    ('Tricep Extension',   'Strength',      'Arms'),
    ('Plank',              'Core',          'Core'),
    ('Crunches',           'Core',          'Core'),
    ('Russian Twist',      'Core',          'Core'),
    ('Burpee',             'HIIT',          'Full Body'),
    ('Mountain Climber',   'HIIT',          'Full Body'),
    ('Jump Squat',         'HIIT',          'Legs'),
    ('Treadmill Run',      'Cardio',        'Cardio'),
    ('Stationary Bike',    'Cardio',        'Cardio'),
    ('Rowing Machine',     'Cardio',        'Full Body'),
    ('Sun Salutation',     'Yoga',          'Full Body'),
    ('Downward Dog',       'Yoga',          'Full Body'),
    ('Warrior Pose',       'Yoga',          'Legs')
ON CONFLICT DO NOTHING;
