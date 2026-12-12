package com.dineease.audit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import org.junit.jupiter.api.Test;

class AuditControllerTest extends ApiTestSupport {

    @Test
    void loginsAreRecordedAndOnlyManagersCanRead() throws Exception {
        mvc.perform(get("/api/v1/audit-logs").session(login(CASHIER))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/audit-logs?action=LOGIN&entityType=USER&size=5").session(login(MANAGER))).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].action").value("LOGIN"));
    }
}
