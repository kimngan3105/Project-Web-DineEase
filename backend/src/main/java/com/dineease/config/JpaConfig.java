package com.dineease.config;

import com.dineease.auth.AuthUser;
import com.dineease.auth.CurrentUser;
import java.util.Optional;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditor")
public class JpaConfig {

    @Bean
    public AuditorAware<Long> auditor() {
        return () -> CurrentUser.find().map(AuthUser::getId).or(Optional::empty);
    }
}
