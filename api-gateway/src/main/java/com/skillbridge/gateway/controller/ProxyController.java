package com.skillbridge.gateway.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.util.StreamUtils;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.io.IOException;
import java.net.URI;
import java.util.Enumeration;
import java.util.Locale;
import java.util.Set;

@RestController
public class ProxyController {

    private static final Set<String> HOP_BY_HOP_HEADERS = Set.of(
        "host", "connection", "keep-alive", "proxy-authenticate",
        "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade", "content-length"
    );

    private final RestClient restClient;
    private final String authServiceUrl;
    private final String courseServiceUrl;
    private final String notifServiceUrl;

    public ProxyController(
            @Value("${gateway.services.auth-url}") String authServiceUrl,
            @Value("${gateway.services.course-url}") String courseServiceUrl,
            @Value("${gateway.services.notif-url}") String notifServiceUrl) {
        this.restClient = RestClient.create();
        this.authServiceUrl = stripTrailingSlash(authServiceUrl);
        this.courseServiceUrl = stripTrailingSlash(courseServiceUrl);
        this.notifServiceUrl = stripTrailingSlash(notifServiceUrl);
    }

    @RequestMapping({"/api/auth/**", "/api/users/**", "/api/courses/**", "/api/notifications/**"})
    public ResponseEntity<byte[]> forward(HttpServletRequest request) throws IOException {
        String path = request.getRequestURI();
        String targetBase = resolveTargetBase(path);
        if (targetBase == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }

        String query = request.getQueryString();
        String fullUrl = targetBase + path + (query != null && !query.isBlank() ? "?" + query : "");
        URI uri = URI.create(fullUrl);

        HttpMethod method = HttpMethod.valueOf(request.getMethod());
        byte[] body = StreamUtils.copyToByteArray(request.getInputStream());

        HttpHeaders forwardHeaders = new HttpHeaders();
        Enumeration<String> headerNames = request.getHeaderNames();
        while (headerNames != null && headerNames.hasMoreElements()) {
            String name = headerNames.nextElement();
            if (!HOP_BY_HOP_HEADERS.contains(name.toLowerCase(Locale.ROOT))) {
                forwardHeaders.addAll(name, java.util.Collections.list(request.getHeaders(name)));
            }
        }

        try {
            ResponseEntity<byte[]> upstream = restClient.method(method)
                .uri(uri)
                .headers(h -> h.addAll(forwardHeaders))
                .body(body)
                .retrieve()
                .toEntity(byte[].class);

            HttpHeaders responseHeaders = copySafeResponseHeaders(upstream.getHeaders());
            return new ResponseEntity<>(upstream.getBody(), responseHeaders, upstream.getStatusCode());
        } catch (RestClientResponseException ex) {
            HttpHeaders responseHeaders = copySafeResponseHeaders(ex.getResponseHeaders());
            return new ResponseEntity<>(ex.getResponseBodyAsByteArray(), responseHeaders, ex.getStatusCode());
        } catch (Exception ex) {
            String msg = "{\"error\":\"Bad Gateway\",\"message\":\"Upstream service unavailable\"}";
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .contentType(MediaType.APPLICATION_JSON)
                .body(msg.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
    }

    private String resolveTargetBase(String path) {
        if (path.startsWith("/api/auth") || path.startsWith("/api/users")) {
            return authServiceUrl;
        }
        if (path.startsWith("/api/courses")) {
            return courseServiceUrl;
        }
        if (path.startsWith("/api/notifications")) {
            return notifServiceUrl;
        }
        return null;
    }

    private HttpHeaders copySafeResponseHeaders(HttpHeaders source) {
        HttpHeaders out = new HttpHeaders();
        if (source == null) {
            return out;
        }
        source.forEach((key, values) -> {
            if (!HOP_BY_HOP_HEADERS.contains(key.toLowerCase(Locale.ROOT))) {
                out.addAll(key, values);
            }
        });
        return out;
    }

    private String stripTrailingSlash(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }
}