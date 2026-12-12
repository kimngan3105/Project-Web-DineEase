package com.dineease.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI dineEaseApi() {
        return new OpenAPI().info(new Info()
                .title("DineEase API")
                .version("v1")
                .description("Restaurant ordering and management. Sign in through POST /api/v1/auth/login; the session cookie "
                        + "and the XSRF-TOKEN cookie are used for every following request.")
                .license(new License().name("MIT")));
    }
}
