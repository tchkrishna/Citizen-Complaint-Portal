package com.smartcity.portal.repo;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.smartcity.portal.entity.Admin;
public interface AdminRepository extends JpaRepository<Admin,Long>{Optional<Admin> findByEmailIgnoreCase(String email);}
