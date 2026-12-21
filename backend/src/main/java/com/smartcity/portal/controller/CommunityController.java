package com.smartcity.portal.controller;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.smartcity.portal.repo.ComplaintRepository;
import com.smartcity.portal.service.ComplaintExtensionService;
@RestController @RequestMapping("/api/community") public class CommunityController{private final ComplaintRepository complaints;private final ComplaintExtensionService ext;public CommunityController(ComplaintRepository c,ComplaintExtensionService e){complaints=c;ext=e;}@GetMapping("/complaints") public List<Map<String,Object>> list(@RequestParam(required=false) String category,@RequestParam(required=false) String ward){return complaints.findAll().stream().filter(c->!List.of("RESOLVED","REJECTED","DUPLICATE").contains(c.status)).filter(c->category==null||category.equals(c.category)).filter(c->ward==null||ward.equalsIgnoreCase(c.ward)).sorted(Comparator.comparingLong((com.smartcity.portal.entity.Complaint c)->ext.voteCount(c.id)).reversed()).map(c->{Map<String,Object> m=new LinkedHashMap<>();m.put("id",c.id);m.put("title",c.title);m.put("category",c.category);m.put("status",c.status);m.put("ward",c.ward);m.put("voteCount",ext.voteCount(c.id));m.put("latitude",c.latitude);m.put("longitude",c.longitude);return m;}).toList();}}
