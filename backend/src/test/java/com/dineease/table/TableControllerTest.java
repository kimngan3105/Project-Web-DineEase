package com.dineease.table;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class TableControllerTest extends ApiTestSupport {

    @Test
    void managerManagesTablesAndCashierOnlyChangesStatus() throws Exception {
        mvc.perform(get("/api/v1/tables")).andExpect(status().isOk()).andExpect(jsonPath("$[0].code").value("A01"));
        MockHttpSession manager = login(MANAGER);
        String body = mvc.perform(withJson(post("/api/v1/tables"), Map.of("code", "z9", "capacity", 6)).session(manager))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("Z9")).andReturn().getResponse().getContentAsString();
        long id = json.readTree(body).get("id").asLong();
        mvc.perform(withJson(post("/api/v1/tables"), Map.of("code", "Z9", "capacity", 2)).session(manager)).andExpect(status().isConflict());
        mvc.perform(withJson(post("/api/v1/tables"), Map.of("code", "Z10", "capacity", 40)).session(manager)).andExpect(status().isBadRequest());

        MockHttpSession cashier = login(CASHIER);
        mvc.perform(withJson(put("/api/v1/tables/" + id), Map.of("capacity", 12, "status", "RESERVED")).session(cashier))
                .andExpect(jsonPath("$.capacity").value(6)).andExpect(jsonPath("$.status").value("RESERVED"));
        mvc.perform(withJson(post("/api/v1/tables"), Map.of("code", "Z11", "capacity", 2)).session(cashier)).andExpect(status().isForbidden());

        mvc.perform(delete("/api/v1/tables/" + id).session(manager).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(withJson(post("/api/v1/tables"), Map.of("code", "Z9", "capacity", 2)).session(manager)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id));
    }
}
