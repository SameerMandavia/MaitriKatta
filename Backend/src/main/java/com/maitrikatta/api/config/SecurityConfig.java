package com.maitrikatta.api.config;

import com.maitrikatta.api.common.ApiError;
import com.maitrikatta.api.security.JwtCookieFilter;
import com.maitrikatta.api.security.JwtService;
import com.maitrikatta.api.security.SessionCookies;
import com.maitrikatta.api.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class SecurityConfig {

    private static final String[] STAFF = {"ADMIN", "MANAGER", "KITCHEN", "DELIVERY"};

    private final AppProperties properties;
    private final JsonMapper jsonMapper;

    public SecurityConfig(AppProperties properties, JsonMapper jsonMapper) {
        this.properties = properties;
        this.jsonMapper = jsonMapper;
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService, SessionCookies cookies,
                                            UserRepository users) throws Exception {
        return http
                // CSRF tokens are not needed: the session cookie is SameSite, and the CORS filter rejects
                // any request whose Origin header is not one of ours. SecurityIT covers this.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .headers(h -> h
                        .contentSecurityPolicy(c -> c.policyDirectives(properties.contentSecurityPolicy()))
                        .referrerPolicy(r -> r.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN)))
                .authorizeHttpRequests(a -> a
                        // Everybody looks after their own login. StaffService keeps the rest for owners.
                        .requestMatchers(HttpMethod.GET, "/api/admin/staff").hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.PUT, "/api/admin/staff/*/password").hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.POST, "/api/admin/staff/*/two-step",
                                "/api/admin/staff/*/two-step/*").hasAnyRole(STAFF)
                        .requestMatchers("/api/admin/staff/**", "/api/admin/audit-logs/**", "/api/admin/problems/**",
                                "/api/admin/backups/**", "/api/admin/settings/history/**").hasRole("ADMIN")
                        // What the kitchen and riders see of orders, and which steps are theirs, is in OrderAccess
                        .requestMatchers(HttpMethod.GET, "/api/admin/orders", "/api/admin/orders/*").hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.PATCH, "/api/admin/orders/*/status").hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.POST, "/api/admin/orders/*/undo", "/api/admin/orders/*/notes")
                        .hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.PUT, "/api/admin/orders/*/cash")
                        .hasAnyRole("ADMIN", "MANAGER", "DELIVERY")
                        .requestMatchers(HttpMethod.GET, "/api/admin/dishes", "/api/admin/categories")
                        .hasAnyRole("ADMIN", "MANAGER", "KITCHEN")
                        .requestMatchers(HttpMethod.PATCH, "/api/admin/dishes/*/active")
                        .hasAnyRole("ADMIN", "MANAGER", "KITCHEN")
                        .requestMatchers(HttpMethod.POST, "/api/admin/dishes/*/stock")
                        .hasAnyRole("ADMIN", "MANAGER", "KITCHEN")
                        .requestMatchers("/api/admin/push/**").hasAnyRole("ADMIN", "MANAGER", "KITCHEN")
                        .requestMatchers("/api/admin/**").hasAnyRole("ADMIN", "MANAGER")
                        .requestMatchers("/api/checkout/**", "/api/orders/**", "/api/account/**").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/register", "/api/auth/login", "/api/auth/logout",
                                "/api/auth/codes", "/api/auth/password-reset",
                                "/api/contact-messages", "/api/problems").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/settings", "/api/policies", "/api/policies/*",
                                "/api/restaurant/*", "/api/offers", "/api/testimonials",
                                "/api/categories", "/api/dishes", "/api/dishes/*", "/uploads/*").permitAll()
                        .requestMatchers("/actuator/health", "/error").permitAll()
                        // springdoc is only enabled in the dev profile
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((request, response, ex) -> writeError(request, response,
                                HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Please log in to continue."))
                        .accessDeniedHandler((request, response, ex) -> writeError(request, response,
                                HttpStatus.FORBIDDEN, "FORBIDDEN", "You do not have access to this.")))
                .addFilterBefore(new JwtCookieFilter(jwtService, cookies, users),
                        UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(properties.cors().allowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
        config.setAllowedHeaders(List.of("Content-Type", "Idempotency-Key"));
        config.setAllowCredentials(true);
        config.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    private void writeError(HttpServletRequest request, HttpServletResponse response, HttpStatus status,
                            String code, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(jsonMapper.writeValueAsString(
                ApiError.of(status, code, message, request.getRequestURI())));
    }
}
