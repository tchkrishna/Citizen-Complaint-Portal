package com.smartcity.portal.repo;
import com.smartcity.portal.entity.Complaint;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;import java.time.LocalDateTime;
public interface ComplaintRepository extends JpaRepository<Complaint,Long>{List<Complaint> findByCitizenIdOrderByCreatedAtDesc(Long id);Optional<Complaint> findByComplaintCode(String code);long countByStatus(String status);List<Complaint> findByCategoryAndCreatedAtAfterAndStatusNotIn(String category, LocalDateTime since, Collection<String> statuses);}
