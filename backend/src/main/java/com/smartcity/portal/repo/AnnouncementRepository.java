package com.smartcity.portal.repo;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.smartcity.portal.entity.Announcement;public interface AnnouncementRepository extends JpaRepository<Announcement,Long>{List<Announcement> findByActiveTrueOrderByPublishedDateDesc();}
