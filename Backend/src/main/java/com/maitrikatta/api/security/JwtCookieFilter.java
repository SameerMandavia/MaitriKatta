package com.maitrikatta.api.security;

import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates the request from the session cookie. The user is loaded each time, so disabling an
 * account or changing its role takes effect immediately instead of when the token expires.
 */
public class JwtCookieFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final SessionCookies cookies;
    private final UserRepository users;

    public JwtCookieFilter(JwtService jwtService, SessionCookies cookies, UserRepository users) {
        this.jwtService = jwtService;
        this.cookies = cookies;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        cookies.read(request)
                .flatMap(jwtService::verify)
                .flatMap(claims -> users.findById(claims.userId())
                        .filter(User::isActive)
                        .filter(user -> user.getTokenVersion() == claims.tokenVersion()))
                .ifPresent(JwtCookieFilter::authenticate);
        chain.doFilter(request, response);
    }

    private static void authenticate(User user) {
        AuthUser principal = new AuthUser(user.getId(), user.getName(), user.getRoleName());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null,
                List.of(new SimpleGrantedAuthority("ROLE_" + principal.role()))));
        SecurityContextHolder.setContext(context);
    }
}
