DO $migration$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') THEN
        RAISE EXCEPTION 'PostGIS must be provisioned before running application migrations';
    END IF;
    IF current_user = 'gowhere_migrate' THEN
        GRANT SELECT ON gowhere.flyway_schema_history TO gowhere_app;
    END IF;
END;
$migration$;
