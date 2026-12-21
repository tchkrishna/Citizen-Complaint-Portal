package com.smartcity.portal.entity;
import jakarta.persistence.*;import java.time.LocalDateTime;
@Entity @Table(name="status_history") public class StatusHistory {@Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;public Long complaintId;public String status;public String remark;public String updatedBy;public LocalDateTime updatedAt=LocalDateTime.now();}
