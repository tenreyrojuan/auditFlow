package com.auditflow;

import com.auditflow.identity.application.JwtProperties;
import com.auditflow.shared.infrastructure.security.RateLimitProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({JwtProperties.class, RateLimitProperties.class})
public class AuditFlowApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuditFlowApplication.class, args);
    }
}
