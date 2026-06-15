-- ============================================================================
-- Sprint 3 — Activity type expansion
--
-- The original `activities.type` column was created as a Postgres enum with
-- only the Sprint 1 types (RUN/WALK/CYCLE). Sprint 3 added six more types in
-- the frontend (HIKE/SWIM/STRENGTH/YOGA/HIIT/OTHER); inserting any of them
-- against the existing enum throws `invalid input value for enum`.
--
-- This migration introspects the enum used by `activities.type` (the
-- original setup script never lived in `migrations/`, so we can't assume the
-- enum's name) and ALTER TYPE … ADD VALUE for each missing variant.
--
-- ALTER TYPE … ADD VALUE … IF NOT EXISTS is available on Postgres 12+ and
-- Neon ships PG 15+, so it is safe to run inside the migration transaction.
-- ============================================================================

DO $$
DECLARE
    enum_type_oid    oid;
    enum_type_name   name;
    enum_schema_name name;
    new_value        text;
    new_values       text[] := ARRAY[
        'RUN','WALK','CYCLE','HIKE','SWIM','STRENGTH','YOGA','HIIT','OTHER'
    ];
BEGIN
    -- Resolve the enum bound to activities.type, if any.
    SELECT t.oid, t.typname, n.nspname
      INTO enum_type_oid, enum_type_name, enum_schema_name
      FROM pg_attribute a
      JOIN pg_type      t ON a.atttypid = t.oid
      JOIN pg_namespace n ON t.typnamespace = n.oid
     WHERE a.attrelid = 'activities'::regclass
       AND a.attname  = 'type'
       AND t.typtype  = 'e';

    IF enum_type_oid IS NULL THEN
        RAISE NOTICE
            'activities.type is not an enum type — no migration needed.';
    ELSE
        RAISE NOTICE
            'Expanding enum %.% with Sprint 3 activity types…',
            enum_schema_name, enum_type_name;

        FOREACH new_value IN ARRAY new_values LOOP
            EXECUTE format(
                'ALTER TYPE %I.%I ADD VALUE IF NOT EXISTS %L',
                enum_schema_name, enum_type_name, new_value
            );
        END LOOP;
    END IF;
END $$;
