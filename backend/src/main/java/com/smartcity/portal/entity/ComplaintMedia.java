package com.smartcity.portal.entity;
import jakarta.persistence.*;import java.time.LocalDateTime;
@Entity @Table(name="complaint_media") public class ComplaintMedia {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id; public Long complaintId; public String type; public String originalName; public String storedName; public String contentType; public long size; public LocalDateTime uploadedAt=LocalDateTime.now();
}
