package com.smartcity.portal.entity;
import jakarta.persistence.*;
@Entity @Table(name="admins") public class Admin {@Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;public String name;@Column(nullable=false,unique=true) public String email;@Column(nullable=false) public String password;public String role="ADMIN";}
