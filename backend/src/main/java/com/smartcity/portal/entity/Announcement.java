package com.smartcity.portal.entity;
import jakarta.persistence.*;import java.time.LocalDateTime;
@Entity @Table(name="announcements") public class Announcement {@Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;public String title;@Column(length=2000) public String message;public LocalDateTime publishedDate=LocalDateTime.now();public boolean active=true;}
