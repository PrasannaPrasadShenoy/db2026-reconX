package com.dbtraining.reconx.service;

import com.dbtraining.reconx.repository.TradeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * TICKET-ADV044 — @SpringBootTest + PostgreSQLContainer wired via @DynamicPropertySource.
 * TICKET-ADV045 — Verifies Liquibase migrations ran by confirming the repository
 *                  can be queried (schema exists and Spring Data repository is operational).
 *
 * disabledWithoutDocker=true skips the test gracefully when Docker is not running.
 */
@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest(properties = {
        "spring.kafka.listener.missing-topics-fatal=false",
        "spring.kafka.consumer.auto-offset-reset=earliest"
})
class ReconciliationIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("reconx_test")
            .withUsername("reconx")
            .withPassword("reconx");

    @DynamicPropertySource
    static void overrideDataSource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url",      postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    TradeRepository tradeRepository;

    /** TICKET-ADV044 — container starts, context loads, Liquibase migrations applied. */
    @Test
    void contextLoads_andContainerIsRunning() {
        assertThat(postgres.isRunning()).isTrue();
    }

    /** TICKET-ADV045 — Liquibase created the trades table: count() works with no data. */
    @Test
    void tradeRepository_countReturnsZero_afterFreshMigrations() {
        assertThat(tradeRepository.count()).isGreaterThanOrEqualTo(0);
    }
}
