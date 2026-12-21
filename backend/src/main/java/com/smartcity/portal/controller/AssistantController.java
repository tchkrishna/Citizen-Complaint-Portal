package com.smartcity.portal.controller;

import com.smartcity.portal.service.AssistantService;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {
    private final AssistantService assistant;

    public AssistantController(AssistantService assistant) {
        this.assistant = assistant;
    }

    @PostMapping("/ask")
    public Map<String, Object> ask(@RequestBody Map<String, String> body) {
        return assistant.answer(body.get("message"), body.getOrDefault("language", "en-IN"));
    }
}
