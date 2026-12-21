
package com.smartcity.portal.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.smartcity.portal.entity.Admin;
import com.smartcity.portal.entity.Announcement;
import com.smartcity.portal.entity.Citizen;
import com.smartcity.portal.entity.Complaint;
import com.smartcity.portal.entity.ComplaintMedia;
import com.smartcity.portal.entity.ComplaintVote;
import com.smartcity.portal.repo.AdminRepository;
import com.smartcity.portal.repo.AnnouncementRepository;
import com.smartcity.portal.repo.CitizenRepository;
import com.smartcity.portal.repo.ComplaintMediaRepository;
import com.smartcity.portal.repo.ComplaintRepository;
import com.smartcity.portal.repo.ComplaintVoteRepository;

@Configuration
public class DataSeeder {

    private static final Logger log =
            LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    @SuppressWarnings("unused")
    CommandLineRunner seed(
            CitizenRepository citizens,
            AdminRepository admins,
            ComplaintRepository complaints,
            AnnouncementRepository announcements,
            ComplaintVoteRepository votes,
            ComplaintMediaRepository media,
            PasswordEncoder enc) {

        return args -> {

            // 1. Create demo citizen
            if (citizens.findByEmailIgnoreCase(
                    "citizen@smartcity.in").isEmpty()) {

                Citizen c = new Citizen();
                c.fullName = "Demo Citizen";
                c.email = "citizen@smartcity.in";
                c.phone = "9876543210";
                c.address = "Gandhi Nagar";
                c.ward = "Ward 04";
                c.password = enc.encode("Citizen@123");
                c.active = true;

                citizens.save(c);
            }

            // 2. Create sample resident
            if (citizens.findByEmailIgnoreCase(
                    "resident@smartcity.in").isEmpty()) {

                Citizen sample = new Citizen();
                sample.fullName = "Sample Resident";
                sample.email = "resident@smartcity.in";
                sample.ward = "Ward 04";
                sample.password = enc.encode("Resident@123");
                sample.active = true;

                citizens.save(sample);
            }

            // 3. Create demo admin
            if (admins.count() == 0) {

                Admin a = new Admin();
                a.name = "Portal Administrator";
                a.email = "admin@smartcity.in";
                a.password = enc.encode("Admin@123");

                admins.save(a);
            }

            // 4. Create sample complaints
            if (complaints.count() == 0) {

                Optional<Citizen> citizenOptional =
                        citizens.findByEmailIgnoreCase(
                                "citizen@smartcity.in");

                if (citizenOptional.isPresent()) {

                    Citizen citizen = citizenOptional.get();

                    String[] titles = {
                        "Streetlight not working",
                        "Pothole near main road",
                        "Garbage not collected",
                        "Low water pressure",
                        "Blocked storm drain",
                        "Damaged footpath",
                        "Streetlight flickering",
                        "Overflowing public bin",
                        "Road surface damaged"
                    };

                    String[] categories = {
                        "Streetlight Issues",
                        "Road Damage",
                        "Garbage Collection",
                        "Water Supply",
                        "Drainage",
                        "Road Damage",
                        "Streetlight Issues",
                        "Garbage Collection",
                        "Road Damage"
                    };

                    String[] statuses = {
                        "PENDING",
                        "PENDING",
                        "IN_PROGRESS",
                        "PENDING",
                        "UNDER_REVIEW",
                        "PENDING",
                        "PENDING",
                        "PENDING",
                        "PENDING"
                    };

                    Complaint primaryComplaint = null;

                    for (int i = 0; i < titles.length; i++) {

                        Complaint c = new Complaint();

                        c.complaintCode =
                                "SCG-DEMO-" + (1001 + i);

                        c.title = titles[i];
                        c.category = categories[i];

                        c.description = titles[i]
                                + " reported by residents. Please inspect and take appropriate action.";

                        c.location =
                                "Guntur Municipal Ward " + (i % 4 + 1);

                        c.ward = String.format(
                                "Ward %02d", (i % 4 + 1));

                        c.latitude = 16.3067 + (i * 0.0011);
                        c.longitude = 80.4365 + (i * 0.0009);

                        c.locationAccuracy = 12.0;

                        c.priority = (i == 1) ? "HIGH" : "MEDIUM";

                        c.status = (i == 8)
                                ? "DUPLICATE"
                                : statuses[i];

                        if (i == 8 && primaryComplaint != null) {
                            c.primaryComplaintId =
                                    primaryComplaint.id;
                        }

                        c.citizenId = citizen.id;
                        c.citizenName = citizen.fullName;
                        c.citizenEmail = citizen.email;

                        Complaint saved = complaints.save(c);

                        if (i == 0) {
                            primaryComplaint = saved;
                        }
                    }
                }
            }

            // 5. Create sample votes
            if (votes.count() == 0) {

                Optional<Citizen> residentOptional =
                        citizens.findByEmailIgnoreCase(
                                "resident@smartcity.in");

                if (residentOptional.isPresent()) {

                    Citizen resident = residentOptional.get();

                    for (Complaint c :
                            complaints.findAll().stream()
                                    .limit(3)
                                    .toList()) {

                        ComplaintVote v = new ComplaintVote();

                        v.complaintId = c.id;
                        v.citizenId = resident.id;

                        votes.save(v);
                    }
                }
            }

            // 6. Create sample complaint media
            if (media.count() == 0) {

                Complaint c = complaints.findAll()
                        .stream()
                        .findFirst()
                        .orElse(null);

                if (c != null) {

                    try {

                        Path dir = Paths.get(
                                "./uploads/complaints",
                                String.valueOf(c.id));

                        Files.createDirectories(dir);

                        String fileName = "demo-sample.png";

                        byte[] png = Base64.getDecoder().decode(
                                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII="
                        );

                        Files.write(
                                dir.resolve(fileName), png);

                        ComplaintMedia m = new ComplaintMedia();

                        m.complaintId = c.id;
                        m.type = "IMAGE";
                        m.originalName = "sample-civic-issue.png";
                        m.storedName = fileName;
                        m.contentType = "image/png";
                        m.size = png.length;

                        media.save(m);

                    } catch (IOException e) {

                        log.error(
                                "Could not create demo complaint media",
                                e);
                    }
                }
            }

            // 7. Create sample announcement
            if (announcements.count() == 0) {

                Announcement a = new Announcement();

                a.title = "Smart City Citizen Service Portal";

                a.message =
                        "Submit civic issues online and follow every update from your dashboard.";

                a.publishedDate = LocalDateTime.now();
                a.active = true;

                announcements.save(a);
            }

            log.info("Smart City demo data seeding completed.");
        };
    }
}
