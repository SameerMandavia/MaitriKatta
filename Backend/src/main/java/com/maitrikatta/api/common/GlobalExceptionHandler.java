package com.maitrikatta.api.common;

import com.maitrikatta.api.problems.ProblemLog;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import java.util.TreeMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final ProblemLog problems;

    GlobalExceptionHandler(ProblemLog problems) {
        this.problems = problems;
    }

    @ExceptionHandler
    ResponseEntity<ApiError> handleApi(ApiException ex, HttpServletRequest request) {
        ResponseEntity.BodyBuilder response = ResponseEntity.status(ex.getStatus());
        if (ex instanceof RateLimitedException limited) {
            response.header(HttpHeaders.RETRY_AFTER, String.valueOf(limited.getRetryAfterSeconds()));
        }
        return response.body(ApiError.of(ex.getStatus(), ex.getCode(), ex.getMessage(),
                request.getRequestURI(), ex.getFieldErrors()));
    }

    @ExceptionHandler
    ResponseEntity<ApiError> handleUnknownSort(PropertyReferenceException ex, HttpServletRequest request) {
        return error(HttpStatus.BAD_REQUEST, "BAD_REQUEST", "Unknown sort field.", request);
    }

    @ExceptionHandler
    ResponseEntity<ApiError> handleIntegrity(DataIntegrityViolationException ex, HttpServletRequest request) {
        // The exception text can contain personal data (duplicate phone numbers), so it is not logged.
        log.warn("Data integrity violation on {} {}", request.getMethod(), request.getRequestURI());
        return error(HttpStatus.CONFLICT, "CONFLICT", "This conflicts with existing data.", request);
    }

    /** Stale versions, lock timeouts and deadlocks. */
    @ExceptionHandler
    ResponseEntity<ApiError> handleConcurrency(ConcurrencyFailureException ex, HttpServletRequest request) {
        return error(HttpStatus.CONFLICT, "STALE_DATA",
                "Someone else changed this at the same time. Please try again.", request);
    }

    @ExceptionHandler
    ResponseEntity<ApiError> handleDenied(AccessDeniedException ex, HttpServletRequest request) {
        return error(HttpStatus.FORBIDDEN, "FORBIDDEN", "You do not have access to this.", request);
    }

    @ExceptionHandler
    ResponseEntity<ApiError> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("Unhandled error on {} {}", request.getMethod(), request.getRequestURI(), ex);
        problems.server(ex, request.getMethod(), request.getRequestURI());
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
                "Something went wrong. Please try again.", request);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> fields = new TreeMap<>();
        ex.getBindingResult().getFieldErrors().forEach(f -> fields.putIfAbsent(f.getField(), f.getDefaultMessage()));
        ApiException validation = ApiException.validation(fields);
        return ResponseEntity.badRequest().body(ApiError.of(status, validation.getCode(), validation.getMessage(),
                path(request), fields));
    }

    /** Covers Spring's own errors: malformed JSON, unsupported methods, unknown URLs and so on. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        if (status.value() == 413) {
            return new ResponseEntity<>(ApiError.of(status, "FILE_TOO_LARGE", "Images can be at most 2 MB.",
                    path(request)), headers, status);
        }
        HttpStatus resolved = HttpStatus.valueOf(status.value());
        String message = resolved == HttpStatus.BAD_REQUEST
                ? "The request could not be understood." : resolved.getReasonPhrase() + ".";
        return new ResponseEntity<>(ApiError.of(status, resolved.name(), message, path(request)), headers, status);
    }

    private static ResponseEntity<ApiError> error(HttpStatus status, String code, String message,
                                                  HttpServletRequest request) {
        return ResponseEntity.status(status).body(ApiError.of(status, code, message, request.getRequestURI()));
    }

    private static String path(WebRequest request) {
        return ((ServletWebRequest) request).getRequest().getRequestURI();
    }
}
