
package com.smartcity.portal.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.smartcity.portal.entity.Complaint;
import com.smartcity.portal.entity.ComplaintMedia;
import com.smartcity.portal.entity.ComplaintVote;
import com.smartcity.portal.repo.ComplaintMediaRepository;
import com.smartcity.portal.repo.ComplaintRepository;
import com.smartcity.portal.repo.ComplaintVoteRepository;

@Service
public class ComplaintExtensionService {

    private final ComplaintRepository complaints;
    private final ComplaintMediaRepository media;
    private final ComplaintVoteRepository votes;

    @Value("${app.upload-dir:./uploads/complaints}")
    private String uploadDir;

    @Value("${app.duplicate.similarity-threshold:0.35}")
    private double threshold;

    public ComplaintExtensionService(
            ComplaintRepository complaints,
            ComplaintMediaRepository media,
            ComplaintVoteRepository votes) {

        this.complaints = complaints;
        this.media = media;
        this.votes = votes;
    }

    // ------------------------------------------------
    // 1. HAVERSINE DISTANCE
    // ------------------------------------------------

    public static double haversine(
            double lat1,
            double lon1,
            double lat2,
            double lon2) {

        double earthRadius = 6371000.0;

        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2)
                * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a)
        );

        return earthRadius * c;
    }

    // ------------------------------------------------
    // 2. TEXT SIMILARITY
    // ------------------------------------------------

    private static Set<String> tokens(String text) {

        Set<String> stopWords = Set.of(
                "the", "a", "an", "is", "are",
                "was", "were", "to", "of", "in",
                "on", "at", "for", "and", "near",
                "with", "this", "that", "my",
                "our", "there", "not"
        );

        return Arrays.stream(
                Objects.toString(text, "")
                        .toLowerCase(Locale.ROOT)
                        .replaceAll("[^a-z0-9\\s]", " ")
                        .split("\\s+")
        )
        .filter(word ->
                word.length() > 2 &&
                !stopWords.contains(word)
        )
        .collect(Collectors.toSet());
    }

    public static double similarity(String first, String second) {

        Set<String> x = tokens(first);
        Set<String> y = tokens(second);

        if (x.isEmpty() || y.isEmpty()) {
            return 0.0;
        }

        Set<String> intersection = new HashSet<>(x);
        intersection.retainAll(y);

        Set<String> union = new HashSet<>(x);
        union.addAll(y);

        return (double) intersection.size() / union.size();
    }

    // ------------------------------------------------
    // 3. DUPLICATE COMPLAINT DETECTION
    // ------------------------------------------------

    public List<Map<String, Object>> similar(
            Map<String, Object> request) {

        String category = Objects.toString(
                request.get("category"), ""
        );

        double latitude = parseDouble(request.get("latitude"));
        double longitude = parseDouble(request.get("longitude"));

        String complaintText =
                Objects.toString(request.get("title"), "")
                + " "
                + Objects.toString(request.get("description"), "");

        List<Map<String, Object>> result = new ArrayList<>();

        List<String> excludedStatuses = List.of(
                "RESOLVED",
                "REJECTED",
                "DUPLICATE"
        );

        LocalDateTime cutoff = LocalDateTime.now().minusDays(30);

        List<Complaint> existing = complaints
                .findByCategoryAndCreatedAtAfterAndStatusNotIn(
                        category,
                        cutoff,
                        excludedStatuses
                );

        for (Complaint complaint : existing) {

            if (complaint.latitude == null ||
                    complaint.longitude == null) {
                continue;
            }

            double distance = haversine(
                    latitude,
                    longitude,
                    complaint.latitude,
                    complaint.longitude
            );

            if (distance > 100) {
                continue;
            }

            String existingText =
                    Objects.toString(complaint.title, "")
                    + " "
                    + Objects.toString(complaint.description, "");

            double score = similarity(
                    complaintText,
                    existingText
            );

            if (score < threshold) {
                continue;
            }

            Map<String, Object> item = new LinkedHashMap<>();

            item.put("id", complaint.id);
            item.put("title", complaint.title);
            item.put("status", complaint.status);
            item.put("distance", Math.round(distance));
            item.put("similarity", score);

            long voteCount = votes.countByComplaintId(complaint.id);

            item.put("voteCount", voteCount);
            item.put("imageUrl", complaint.imageUrl);

            String thumbnail = media
                    .findByComplaintIdOrderByUploadedAtAsc(complaint.id)
                    .stream()
                    .filter(m -> "IMAGE".equals(m.type))
                    .findFirst()
                    .map(m -> "/api/media/" + m.id)
                    .orElse(complaint.imageUrl);

            item.put("thumbnailUrl", thumbnail);

            result.add(item);
        }

        return result;
    }

    private double parseDouble(Object value) {

        try {
            double number = Double.parseDouble(
                    Objects.toString(value, "0")
            );

            if (!Double.isFinite(number)) {
                throw new NumberFormatException();
            }

            return number;

        } catch (NumberFormatException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid location coordinates"
            );
        }
    }

    // ------------------------------------------------
    // 4. IMAGE AND VIDEO UPLOAD
    // ------------------------------------------------

    @Transactional
    public List<ComplaintMedia> upload(
            Long complaintId,
            List<MultipartFile> images,
            MultipartFile video) {

        complaints.findById(complaintId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Complaint not found"
                        )
                );

        if (images != null && images.size() > 5) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum 5 images allowed"
            );
        }

        List<ComplaintMedia> saved = new ArrayList<>();

        if (images != null) {

            for (MultipartFile image : images) {

                if (image != null && !image.isEmpty()) {
                    saved.add(save(complaintId, image, false));
                }
            }
        }

        if (video != null && !video.isEmpty()) {
            saved.add(save(complaintId, video, true));
        }

        return saved;
    }

    private ComplaintMedia save(
            Long complaintId,
            MultipartFile file,
            boolean isVideo) {

        long maxSize = isVideo
                ? 30L * 1024 * 1024
                : 5L * 1024 * 1024;

        if (file.getSize() > maxSize) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File size exceeds allowed limit"
            );
        }

        String contentType = Objects.toString(
                file.getContentType(), ""
        ).toLowerCase(Locale.ROOT);

        Set<String> allowedTypes = isVideo
                ? Set.of("video/mp4", "video/webm")
                : Set.of(
                        "image/jpeg",
                        "image/png",
                        "image/webp"
                );

        if (!allowedTypes.contains(contentType)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported file type"
            );
        }

        if (!hasValidSignature(file, contentType)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid file content"
            );
        }

        String extension = switch (contentType) {

            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "video/mp4" -> ".mp4";
            case "video/webm" -> ".webm";

            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported extension"
            );
        };

        String storedName = UUID.randomUUID() + extension;

        Path directory = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize()
                .resolve(String.valueOf(complaintId))
                .normalize();

        Path destination = directory
                .resolve(storedName)
                .normalize();

        if (!destination.startsWith(directory)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid file path"
            );
        }

        try {

            Files.createDirectories(directory);

            try (InputStream input = file.getInputStream()) {
                Files.copy(input, destination);
            }

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not store uploaded file"
            );
        }

        ComplaintMedia item = new ComplaintMedia();

        item.complaintId = complaintId;
        item.type = isVideo ? "VIDEO" : "IMAGE";
        item.originalName = Objects.toString(
                file.getOriginalFilename(), "upload"
        );
        item.storedName = storedName;
        item.contentType = contentType;
        item.size = file.getSize();

        return media.save(item);
    }

    // ------------------------------------------------
    // 5. FILE SIGNATURE VALIDATION
    // ------------------------------------------------

    private boolean hasValidSignature(
            MultipartFile file,
            String contentType) {

        try (InputStream input = file.getInputStream()) {

            byte[] bytes = input.readNBytes(16);

            if (contentType.equals("image/jpeg")) {

                return bytes.length >= 3
                        && (bytes[0] & 255) == 0xFF
                        && (bytes[1] & 255) == 0xD8
                        && (bytes[2] & 255) == 0xFF;
            }

            if (contentType.equals("image/png")) {

                return bytes.length >= 8
                        && (bytes[0] & 255) == 0x89
                        && bytes[1] == 'P'
                        && bytes[2] == 'N'
                        && bytes[3] == 'G';
            }

            if (contentType.equals("image/webp")) {

                return bytes.length >= 12
                        && new String(bytes, 0, 4)
                                .equals("RIFF")
                        && new String(bytes, 8, 4)
                                .equals("WEBP");
            }

            if (contentType.equals("video/mp4")) {

                return bytes.length >= 12
                        && new String(bytes, 4, 4)
                                .equals("ftyp");
            }

            if (contentType.equals("video/webm")) {

                return bytes.length >= 4
                        && (bytes[0] & 255) == 0x1A
                        && (bytes[1] & 255) == 0x45
                        && (bytes[2] & 255) == 0xDF
                        && (bytes[3] & 255) == 0xA3;
            }

            return false;

        } catch (IOException e) {
            return false;
        }
    }

    // ------------------------------------------------
    // 6. MEDIA FILE PATH
    // ------------------------------------------------

    public Path path(ComplaintMedia item) {

        Path directory = Paths.get(uploadDir)
                .toAbsolutePath()
                .normalize()
                .resolve(String.valueOf(item.complaintId))
                .normalize();

        Path file = directory
                .resolve(item.storedName)
                .normalize();

        if (!file.startsWith(directory)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid media path"
            );
        }

        return file;
    }

    // ------------------------------------------------
    // 7. CITIZEN VOTING
    // ------------------------------------------------

    @Transactional
    public long vote(Long complaintId, Long citizenId) {

        Complaint complaint = complaints.findById(complaintId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Complaint not found"
                        )
                );

        if (Objects.equals(complaint.citizenId, citizenId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You cannot vote for your own complaint"
            );
        }

        if (!votes.existsByComplaintIdAndCitizenId(
                complaintId, citizenId)) {

            ComplaintVote vote = new ComplaintVote();

            vote.complaintId = complaintId;
            vote.citizenId = citizenId;

            votes.save(vote);
        }

        long count = votes.countByComplaintId(complaintId);

        if (count >= 10
                && !"URGENT".equals(complaint.priority)
                && !"HIGH".equals(complaint.priority)) {

            complaint.priority = "HIGH";
        }

        complaints.save(complaint);

        return count;
    }

    // ------------------------------------------------
    // 8. REMOVE VOTE
    // ------------------------------------------------

    @Transactional
    public long removeVote(Long complaintId, Long citizenId) {

        votes.deleteByComplaintIdAndCitizenId(
                complaintId,
                citizenId
        );

        return votes.countByComplaintId(complaintId);
    }

    // ------------------------------------------------
    // 9. GET VOTE COUNT
    // ------------------------------------------------

    public long voteCount(Long complaintId) {

        return votes.countByComplaintId(complaintId);
    }
}
