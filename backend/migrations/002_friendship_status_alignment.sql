-- The friendships.status column is currently a varchar with a CHECK constraint
-- that allows ('PENDING','ACCEPTED','REJECTED'), while the friendship_status_enum
-- type defines ('PENDING','ACCEPTED','BLOCKED'). Application code uses 'REJECTED',
-- so we keep that vocabulary but extend the CHECK to also allow 'BLOCKED'.

ALTER TABLE friendships DROP CONSTRAINT IF EXISTS friendships_status_check;

ALTER TABLE friendships
    ADD CONSTRAINT friendships_status_check
    CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'BLOCKED'));
