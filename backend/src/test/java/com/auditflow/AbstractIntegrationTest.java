package com.auditflow;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.containers.MySQLContainer;

/**
 * Base class for integration tests backed by a singleton MySQL 8.4 LTS Testcontainer.
 * Using a static JVM-wide container (stopped by Ryuk on exit) prevents Spring TestContext
 * caching from pointing HikariCP at a stopped container port between test classes.
 * H2 is prohibited across the project to guarantee SQL/Flyway/DECIMAL(19,4) parity.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    @ServiceConnection
    static final MySQLContainer<?> MYSQL = new MySQLContainer<>("mysql:8.4")
            .withDatabaseName("auditflow_test")
            .withUsername("auditflow_test")
            .withPassword("auditflow_test")
            .withCommand(
                    "--character-set-server=utf8mb4",
                    "--collation-server=utf8mb4_unicode_ci",
                    "--default-time-zone=+00:00"
            );

    static {
        MYSQL.start();
    }
}
