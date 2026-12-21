package com.smartcity.portal.service;

import org.springframework.stereotype.Service;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

@Service
public class RuleAssistantService implements AssistantService {

    @Override
    public Map<String, Object> answer(String question) {
        return answer(question, "en-IN");
    }

    @Override
    public Map<String, Object> answer(String question, String language) {
        String q = Objects.toString(question, "").toLowerCase(Locale.ROOT);
        boolean telugu = language != null && language.toLowerCase(Locale.ROOT).startsWith("te");
        boolean hindi = language != null && language.toLowerCase(Locale.ROOT).startsWith("hi");

        String intent;
        if (containsAny(q, "register", "sign up", "నమోదు", "రిజిస్టర్", "ఖాతా")) {
            intent = "REGISTER";
        } else if (containsAny(q, "status", "track", "స్థితి", "ఫిర్యాదు ఎక్కడ", "స్టేటస్", "स्थिति", "शिकायत की स्थिति")) {
            intent = "STATUS";
        } else if (containsAny(q, "complaint", "report", "ఫిర్యాదు", "సమస్య", "शिकायत", "समस्या")) {
            intent = "COMPLAINT";
        } else {
            intent = "GENERAL";
        }

        String answer;
        if (telugu) {
            answer = switch (intent) {
                case "REGISTER" -> "నమోదు చేసుకోవడానికి Register పై క్లిక్ చేసి, మీ వివరాలను నమోదు చేసి, పౌర ఖాతాను సృష్టించండి.";
                case "STATUS" -> "My Complaints పేజీని తెరిచి, View పై క్లిక్ చేయండి. అక్కడ మీ ఫిర్యాదు తాజా స్థితి మరియు వివరాలు కనిపిస్తాయి.";
                case "COMPLAINT" -> "Add Complaint పేజీని తెరిచి, సమస్య వివరాలు, వర్గం మరియు ప్రదేశాన్ని నమోదు చేసి Submit చేయండి.";
                default -> "నమస్కారం! నమోదు, ఫిర్యాదు నమోదు లేదా ఫిర్యాదు స్థితి గురించి నన్ను అడగండి.";
            };
        } else if (hindi) {
            answer = switch (intent) {
                case "REGISTER" -> "रजिस्टर पर क्लिक करें, अपनी जानकारी भरें और नागरिक खाता बनाएँ।";
                case "STATUS" -> "My Complaints पेज खोलें और View चुनें। वहाँ आपको शिकायत की वर्तमान स्थिति और विवरण मिलेंगे।";
                case "COMPLAINT" -> "Add Complaint पेज खोलें, समस्या, श्रेणी और स्थान भरें, फिर Submit करें।";
                default -> "नमस्ते! आप पंजीकरण, शिकायत दर्ज करने या शिकायत की स्थिति के बारे में पूछ सकते हैं।";
            };
        } else {
            answer = switch (intent) {
                case "REGISTER" -> "Choose Register, enter your details, and create your citizen account.";
                case "STATUS" -> "Open My Complaints and select View to see the latest status and timeline.";
                case "COMPLAINT" -> "Open Add Complaint, describe the issue, select its category and location, then submit.";
                default -> "Hello! I can help with registration, filing a complaint, and checking complaint status.";
            };
        }
        return Map.of("answer", answer, "intent", intent, "language", telugu ? "te-IN" : hindi ? "hi-IN" : "en-IN");
    }

    private boolean containsAny(String text, String... terms) {
        for (String term : terms) if (text.contains(term)) return true;
        return false;
    }
}
