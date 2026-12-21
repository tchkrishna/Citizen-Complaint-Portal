
package com.smartcity.portal.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.smartcity.portal.entity.Admin;
import com.smartcity.portal.entity.Citizen;
import com.smartcity.portal.repo.AdminRepository;
import com.smartcity.portal.repo.CitizenRepository;
import com.smartcity.portal.service.PortalService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final PortalService s;
    private final CitizenRepository citizens;
    private final AdminRepository admins;

    public AuthController(
            PortalService s,
            CitizenRepository citizens,
            AdminRepository admins) {

        this.s = s;
        this.citizens = citizens;
        this.admins = admins;
    }

    // Citizen Registration
    @PostMapping("/register/citizen")
    public Map<String, Object> citizen(
            @RequestBody Map<String, String> m) {

        return s.register(m, false);
    }

    // Admin Registration
    @PostMapping("/register/admin")
    public Map<String, Object> admin(
            @RequestBody Map<String, String> m) {

        return s.register(m, true);
    }

    // User Login
    @PostMapping("/login")
    public Map<String, Object> login(
            @RequestBody Map<String, String> m,
            HttpServletRequest req) {

        Map<String, Object> u = s.login(m);

        if (u == null || u.get("id") == null
                || u.get("email") == null
                || u.get("role") == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid login credentials"
            );
        }

        String email = String.valueOf(u.get("email"));
        String role = String.valueOf(u.get("role"));

        if (!role.equals("ADMIN") && !role.equals("CITIZEN")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Invalid user role"
            );
        }

        // Create authentication
        var auth = new UsernamePasswordAuthenticationToken(
                email,
                null,
                List.of(
                        new SimpleGrantedAuthority("ROLE_" + role)
                )
        );

        // Create security context
        SecurityContext context =
                SecurityContextHolder.createEmptyContext();

        context.setAuthentication(auth);

        SecurityContextHolder.setContext(context);

        // Store authentication in session
        HttpSession session = req.getSession(true);

        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                context
        );

        session.setAttribute("userId", u.get("id"));
        session.setAttribute("role", role);

        return u;
    }

    // Restore Logged-in User
    @GetMapping("/me")
    public Map<String, Object> me(HttpSession session) {

        Object id = session.getAttribute("userId");
        Object role = session.getAttribute("role");

        if (id == null || role == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User is not logged in"
            );
        }

        Long userId;

        try {
            userId = Long.valueOf(id.toString());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid session"
            );
        }

        // Admin Details
        if ("ADMIN".equals(role.toString())) {

            Admin a = admins.findById(userId)
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Admin not found"
                            )
                    );

            return Map.of(
                    "id", a.id,
                    "name", a.name,
                    "email", a.email,
                    "role", "ADMIN"
            );
        }

        // Citizen Details
        if ("CITIZEN".equals(role.toString())) {

            Citizen c = citizens.findById(userId)
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.NOT_FOUND,
                                    "Citizen not found"
                            )
                    );

            return PortalService.citizenView(c);
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Invalid user role"
        );
    }

    // User Logout
    @PostMapping("/logout")
    public Map<String, String> logout(
            HttpServletRequest request) {

        HttpSession session = request.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        SecurityContextHolder.clearContext();

        return Map.of(
                "message",
                "Logged out successfully"
        );
    }
}
