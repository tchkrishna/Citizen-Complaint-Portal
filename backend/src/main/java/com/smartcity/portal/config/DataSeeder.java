package com.smartcity.portal.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.smartcity.portal.entity.Admin;
import com.smartcity.portal.repo.AdminRepository;

@Configuration
public class DataSeeder {

    private static final Logger log =
            LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    @SuppressWarnings("unused")
    CommandLineRunner seed(
            AdminRepository admins,
            PasswordEncoder enc) {

        return args -> {

            String adminEmail = System.getenv()
                    .getOrDefault("ADMIN_EMAIL", "admin@smartcity.in");

            String adminPass = System.getenv()
                    .getOrDefault("ADMIN_PASSWORD", "Admin@123");

            // Keep only the one fixed admin account
            admins.findAll().stream()
                    .filter(x -> !x.email.equalsIgnoreCase(adminEmail))
                    .forEach(admins::delete);

            if (admins.findByEmailIgnoreCase(adminEmail).isEmpty()) {

                Admin a = new Admin();
                a.name = "Portal Administrator";
                a.email = adminEmail;
                a.password = enc.encode(adminPass);

                admins.save(a);
            }

            log.info("Admin account ready. No demo data created.");
        };
    }
}