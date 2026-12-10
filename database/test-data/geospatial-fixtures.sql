CREATE TEMP TABLE place_fixture (id integer PRIMARY KEY, position geography(Point, 4326));
INSERT INTO place_fixture VALUES
    (1, ST_SetSRID(ST_MakePoint(106.7010, 10.7765), 4326)),
    (2, ST_SetSRID(ST_MakePoint(106.8010, 10.7765), 4326));
CREATE INDEX place_fixture_position_gist ON place_fixture USING gist (position);
