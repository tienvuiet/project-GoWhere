\set ON_ERROR_STOP on
BEGIN;
CREATE TEMP TABLE sample_places (name text, location geography(Point, 4326)) ON COMMIT DROP;
INSERT INTO sample_places VALUES
    ('Cà phê mẫu', ST_SetSRID(ST_MakePoint(106.7009, 10.7765), 4326)::geography),
    ('Nhà hàng mẫu', ST_SetSRID(ST_MakePoint(106.7084, 10.7786), 4326)::geography);
SELECT name FROM sample_places
WHERE ST_DWithin(location, ST_SetSRID(ST_MakePoint(106.7009, 10.7765), 4326)::geography, 1000)
ORDER BY name;
COMMIT;
