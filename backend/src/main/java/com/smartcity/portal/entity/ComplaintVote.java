package com.smartcity.portal.entity;
import jakarta.persistence.*;import java.time.LocalDateTime;
@Entity @Table(name="complaint_votes",uniqueConstraints=@UniqueConstraint(columnNames={"complaint_id","citizen_id"})) public class ComplaintVote {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id; @Column(name="complaint_id") public Long complaintId; @Column(name="citizen_id") public Long citizenId; public LocalDateTime createdAt=LocalDateTime.now();
}
