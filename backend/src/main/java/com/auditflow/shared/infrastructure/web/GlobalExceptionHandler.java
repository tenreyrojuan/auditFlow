package com.auditflow.shared.infrastructure.web;

import com.auditflow.shared.domain.DomainException;
import jakarta.persistence.OptimisticLockException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Centralized RFC 7807 ProblemDetail exception handler.
 * Never exposes stack traces, SQL statements, or internal table names to clients.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final ProblemDetailFactory problemDetailFactory;

    public GlobalExceptionHandler(ProblemDetailFactory problemDetailFactory) {
        this.problemDetailFactory = problemDetailFactory;
    }

    @ExceptionHandler(DomainException.class)
    public ProblemDetail handleDomainException(DomainException ex) {
        return problemDetailFactory.create(
                ex.getStatus(),
                ex.getCode().toLowerCase(Locale.ROOT),
                "Error de regla de negocio",
                ex.getMessage(),
                ex.getCode()
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidationException(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        FieldError::getField,
                        error -> error.getDefaultMessage() != null ? error.getDefaultMessage() : "Valor inválido",
                        (first, second) -> first
                ));

        return problemDetailFactory.create(
                HttpStatus.BAD_REQUEST,
                "validation-error",
                "Error de validación",
                "La solicitud contiene campos inválidos.",
                "VALIDATION_ERROR",
                null,
                Map.of("errors", fieldErrors)
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleUnreadableBody(HttpMessageNotReadableException ex) {
        return problemDetailFactory.create(
                HttpStatus.BAD_REQUEST,
                "invalid-request-body",
                "Solicitud inválida",
                "El cuerpo de la solicitud JSON no tiene un formato válido.",
                "INVALID_REQUEST_BODY"
        );
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return problemDetailFactory.create(
                HttpStatus.BAD_REQUEST,
                "invalid-parameter",
                "Parámetro inválido",
                "El parámetro '" + ex.getName() + "' tiene un formato o valor inválido.",
                "INVALID_PARAMETER"
        );
    }

    @ExceptionHandler({MissingServletRequestParameterException.class, MissingServletRequestPartException.class})
    public ProblemDetail handleMissingParameter(Exception ex) {
        return problemDetailFactory.create(
                HttpStatus.BAD_REQUEST,
                "missing-parameter",
                "Parámetro obligatorio faltante",
                "Falta un parámetro o archivo obligatorio en la solicitud.",
                "MISSING_PARAMETER"
        );
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ProblemDetail handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        return problemDetailFactory.create(
                HttpStatus.METHOD_NOT_ALLOWED,
                "method-not-allowed",
                "Método HTTP no permitido",
                "El método HTTP utilizado no está permitido para este recurso.",
                "METHOD_NOT_ALLOWED"
        );
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ProblemDetail handleUnsupportedMediaType(HttpMediaTypeNotSupportedException ex) {
        return problemDetailFactory.create(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "unsupported-media-type",
                "Tipo de contenido no soportado",
                "El tipo de contenido enviado en la solicitud no es compatible.",
                "UNSUPPORTED_MEDIA_TYPE"
        );
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ProblemDetail handleNoResourceFound(NoResourceFoundException ex) {
        return problemDetailFactory.create(
                HttpStatus.NOT_FOUND,
                "resource-not-found",
                "Recurso no encontrado",
                "El recurso solicitado no existe.",
                "RESOURCE_NOT_FOUND"
        );
    }

    @ExceptionHandler({ObjectOptimisticLockingFailureException.class, OptimisticLockException.class})
    public ProblemDetail handleOptimisticLock(Exception ex) {
        return problemDetailFactory.create(
                HttpStatus.CONFLICT,
                "concurrent-modification",
                "Conflicto de concurrencia",
                "El registro fue modificado por otro usuario. Actualizá la vista e intentá nuevamente.",
                "CONCURRENT_MODIFICATION"
        );
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ProblemDetail handleMaxUploadSizeExceeded(MaxUploadSizeExceededException ex) {
        log.warn("Rejected multipart upload exceeding size limit: {}", ex.getMessage());
        return problemDetailFactory.create(
                HttpStatus.PAYLOAD_TOO_LARGE,
                "payload-too-large",
                "Archivo demasiado grande",
                "El archivo supera el tamaño máximo permitido (10MB).",
                "PAYLOAD_TOO_LARGE"
        );
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ProblemDetail handleAccessDenied(AccessDeniedException ex) {
        return problemDetailFactory.create(
                HttpStatus.FORBIDDEN,
                "access-denied",
                "Acceso denegado",
                "No tiene permisos suficientes para ejecutar esta operación.",
                "ACCESS_DENIED"
        );
    }

    @ExceptionHandler(DataAccessException.class)
    public ProblemDetail handleDataAccess(DataAccessException ex) {
        log.error("Database access error intercepted by GlobalExceptionHandler", ex);
        return problemDetailFactory.create(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "internal-error",
                "Error interno del servidor",
                "Se produjo un error interno al procesar los datos.",
                "INTERNAL_ERROR"
        );
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpected(Exception ex) {
        log.error("Unexpected server error intercepted by GlobalExceptionHandler", ex);
        return problemDetailFactory.create(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "internal-error",
                "Error interno del servidor",
                "Se produjo un error interno inesperado.",
                "INTERNAL_ERROR"
        );
    }
}
