package com.dineease.config;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import org.junit.jupiter.api.Test;

class WebAppConfigTest extends ApiTestSupport {

    @Test
    void pageRoutesServeTheAppWithoutSigningIn() throws Exception {
        mvc.perform(get("/")).andExpect(status().isOk());
        mvc.perform(get("/staff/kitchen")).andExpect(status().isOk()).andExpect(content().string(containsString("DineEase test page")))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'self'")));
        mvc.perform(get("/orders/42")).andExpect(status().isOk());
    }

    @Test
    void apiAndMissingFilesAreNotSwallowedByTheApp() throws Exception {
        mvc.perform(get("/api/v1/users")).andExpect(status().isUnauthorized());
        mvc.perform(get("/assets/missing.js")).andExpect(status().isNotFound());
        mvc.perform(get("/missing.png")).andExpect(status().isNotFound());
    }
}
