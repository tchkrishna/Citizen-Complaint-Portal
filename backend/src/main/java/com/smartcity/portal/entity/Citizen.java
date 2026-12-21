package com.smartcity.portal.entity;
import jakarta.persistence.*;import java.time.LocalDateTime;
@Entity @Table(name="citizens") public class Citizen {@Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;@Column(nullable=false) public String fullName;@Column(nullable=false,unique=true) public String email;public String phone;public String address;public String ward;@Column(nullable=false) public String password;public String role="CITIZEN";public boolean active=true;public LocalDateTime createdAt=LocalDateTime.now();}
