
package com.smartcity.portal.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http)
            throws Exception {

        http
            .csrf(csrf -> csrf.disable())

            .authorizeHttpRequests(auth -> auth

                // Public pages and authentication
                .requestMatchers(
                    "/",
                    "/index.html",
                    "/style.css",
                    "/app.js",
                    "/i18n/**",
                    "/api/auth/**",
                    "/api/public/**",
                    "/h2-console/**"
                ).permitAll()

                // Public assistant endpoint
                .requestMatchers("/api/assistant/ask")
                .permitAll()

                // Admin-only operations
                .requestMatchers(
                    "/api/complaints/*/status",
                    "/api/complaints/*/merge",
                    "/api/citizens/**",
                    "/api/announcements",
                    "/api/reports/**"
                ).hasRole("ADMIN")

                // Authenticated operations
                .requestMatchers(
                    "/api/complaints/**",
                    "/api/media/**",
                    "/api/community/**",
                    "/api/assistant/**",
                    "/api/dashboard/**"
                ).authenticated()

                .anyRequest().authenticated()
            )

            .headers(headers ->
                headers.frameOptions(frame ->
                    frame.sameOrigin()
                )
            );

        return http.build();
    }
}
