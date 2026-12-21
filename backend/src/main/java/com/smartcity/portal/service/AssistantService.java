package com.smartcity.portal.service;

import java.util.Map;

public interface AssistantService {
    Map<String, Object> answer(String message);

    default Map<String, Object> answer(String message, String language) {
        return answer(message);
    }
}
