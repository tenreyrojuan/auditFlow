package com.auditflow;

import com.auditflow.identity.application.JwtProperties;
import com.auditflow.shared.infrastructure.security.RateLimitProperties;
import com.auditflow.shared.infrastructure.seed.DemoSeedProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@EnableConfigurationProperties({JwtProperties.class, RateLimitProperties.class, DemoSeedProperties.class})
public class AuditFlowApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuditFlowApplication.class, args);
    }
}
