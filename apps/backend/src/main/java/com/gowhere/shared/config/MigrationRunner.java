package com.gowhere.shared.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Profile({"staging", "production"})
public class MigrationRunner implements ApplicationRunner {
    private final JdbcTemplate database;

    public MigrationRunner(JdbcTemplate database) {
        this.database = database;
    }

    @Override
    public void run(ApplicationArguments args) {
        Boolean migrated = database.queryForObject("""
                select exists (
                    select 1 from gowhere.flyway_schema_history
                    where version = '001' and success
                )
                """, Boolean.class);
        if (!Boolean.TRUE.equals(migrated)) {
            throw new IllegalStateException("Run the Flyway migration job before starting GoWhere");
        }
    }
}
