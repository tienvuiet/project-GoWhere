package com.gowhere.integration;

import java.sql.DriverManager;
import java.nio.charset.StandardCharsets;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers
class PostgisMigrationIT {
    @Container
    static final PostgreSQLContainer<?> database = new PostgreSQLContainer<>(
            DockerImageName.parse("postgis/postgis@sha256:1ac10b2551ba84ae05db8e7da477afcd0a3fede99bcb7705da2ee157390cb095")
                    .asCompatibleSubstituteFor("postgres")).withInitScript("fixtures/identity-existing-schema.sql");

    @Test
    void appliesThePackagedMigrationAndFindsOnlyNearbyPlaces() throws Exception {
        var flyway = Flyway.configure()
                .dataSource(database.getJdbcUrl(), database.getUsername(), database.getPassword())
                .defaultSchema("gowhere").load();
        assertThat(flyway.migrate().migrationsExecuted).isEqualTo(2);
        assertThat(flyway.migrate().migrationsExecuted).isZero();
        flyway.validate();

        try (var conn = DriverManager.getConnection(database.getJdbcUrl(), database.getUsername(), database.getPassword());
                var statement = conn.createStatement();
                var fixtures = getClass().getResourceAsStream("/fixtures/geospatial-fixtures.sql")) {
            assertThat(fixtures).isNotNull();
            statement.execute(new String(fixtures.readAllBytes(), StandardCharsets.UTF_8));

            try (var results = statement.executeQuery("""
                    SELECT id FROM place_fixture
                    WHERE ST_DWithin(position, ST_SetSRID(ST_MakePoint(106.7009, 10.7765), 4326)::geography, 1000)
                    ORDER BY id
                    """)) {
                assertThat(results.next()).isTrue();
                assertThat(results.getInt("id")).isEqualTo(1);
                assertThat(results.next()).isFalse();
            }
        }
    }
}
