package com.maitrikatta.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import com.maitrikatta.api.config.ClockConfig;
import jakarta.servlet.http.Cookie;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.mysql.MySQLContainer;

/**
 * Runs against a real MySQL. Testcontainers starts one, unless TEST_DB_URL, TEST_DB_USERNAME and
 * TEST_DB_PASSWORD point at an empty throwaway database (for machines without Docker).
 */
@SpringBootTest(properties = {
        "spring.config.import=",
        "app.jwt.secret=" + IntegrationTest.JWT_SECRET,
        "app.jwt.ttl=1h",
        "app.cors.allowed-origins=" + IntegrationTest.FRONTEND,
        "app.uploads.dir=target/test-uploads",
        "app.uploads.public-url=http://api.test/uploads",
        "app.geocoding.provider=fake",
        "app.push.public-key=",
        "app.push.private-key=",
        "app.sms.provider=off",
        "app.robots.site-key=",
        "app.robots.secret-key=",
        "app.admin-seed.name=Test Admin",
        "app.admin-seed.email=" + IntegrationTest.ADMIN_EMAIL,
        "app.admin-seed.password=" + IntegrationTest.ADMIN_PASSWORD})
@AutoConfigureMockMvc
@Import(IntegrationTest.TestClockConfig.class)
public abstract class IntegrationTest {

    protected static final String JWT_SECRET = "integration-test-secret-integration-test-secret";
    protected static final String FRONTEND = "http://localhost:5173";
    protected static final String ADMIN_EMAIL = "admin@test.example";
    protected static final String ADMIN_PASSWORD = "admin-test-password";
    protected static final String PASSWORD = "customer-password";

    private static Cookie adminSession;
    private static final AtomicInteger NEXT_IP = new AtomicInteger(1);

    /** Set this to freeze the application's clock. It goes back to real time after each test. */
    protected static volatile Instant frozenTime;

    @TestConfiguration
    static class TestClockConfig {
        @Bean
        @Primary
        Clock testClock() {
            return new Clock() {
                @Override
                public Instant instant() {
                    return frozenTime == null ? Instant.now() : frozenTime;
                }

                @Override
                public ZoneId getZone() {
                    return ClockConfig.INDIA;
                }

                @Override
                public Clock withZone(ZoneId zone) {
                    throw new UnsupportedOperationException();
                }
            };
        }
    }

    @AfterEach
    void unfreezeTime() {
        frozenTime = null;
    }

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        String externalUrl = System.getenv("TEST_DB_URL");
        if (externalUrl != null) {
            registry.add("spring.datasource.url", () -> externalUrl);
            registry.add("spring.datasource.username", () -> System.getenv("TEST_DB_USERNAME"));
            registry.add("spring.datasource.password", () -> System.getenv("TEST_DB_PASSWORD"));
        } else {
            registry.add("spring.datasource.url", () -> Container.MYSQL.getJdbcUrl());
            registry.add("spring.datasource.username", () -> Container.MYSQL.getUsername());
            registry.add("spring.datasource.password", () -> Container.MYSQL.getPassword());
        }
    }

    /** Started on first use and shared by all integration tests; Testcontainers removes it at exit. */
    private static final class Container {
        static final MySQLContainer MYSQL = new MySQLContainer("mysql:8.4")
                .withUrlParam("connectionTimeZone", "UTC")
                .withUrlParam("forceConnectionTimeZoneToSession", "true");

        static {
            MYSQL.start();
        }
    }

    /** Each call uses its own client address, so rate limits do not leak between tests. */
    protected static MockHttpServletRequestBuilder fromNewClient(MockHttpServletRequestBuilder builder) {
        int n = NEXT_IP.getAndIncrement();
        return builder.with(r -> {
            r.setRemoteAddr("10.9." + (n / 250) + "." + (n % 250 + 1));
            return r;
        });
    }

    protected static MockHttpServletRequestBuilder json(HttpMethod method, String url, String body) {
        return request(method, url).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    protected static String randomPhone() {
        return "9" + ThreadLocalRandom.current().nextLong(100_000_000L, 1_000_000_000L);
    }

    protected ResultActions register(String phone) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/register", """
                {"name":"Asha","phone":"%s","password":"%s","consent":true}""".formatted(phone, PASSWORD))));
    }

    protected ResultActions login(String login, String password) throws Exception {
        return mvc.perform(fromNewClient(post("/api/auth/login")).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"login":"%s","password":"%s"}""".formatted(login, password)));
    }

    protected Cookie customerSession() throws Exception {
        return register(randomPhone()).andReturn().getResponse().getCookie("mk_session");
    }

    /** Logs in once and reuses the session, because repeated logins would hit the per-account limit. */
    protected Cookie adminSession() throws Exception {
        synchronized (IntegrationTest.class) {
            if (adminSession == null) {
                adminSession = login(ADMIN_EMAIL, ADMIN_PASSWORD).andReturn().getResponse().getCookie("mk_session");
            }
            return adminSession;
        }
    }
}
