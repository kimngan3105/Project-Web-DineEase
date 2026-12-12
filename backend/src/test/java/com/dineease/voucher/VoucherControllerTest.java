package com.dineease.voucher;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.in;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class VoucherControllerTest extends ApiTestSupport {

    private Map<String, Object> voucher(String code) {
        Map<String, Object> body = new HashMap<>();
        body.put("code", code);
        body.put("title", "Test offer");
        body.put("type", "PERCENT");
        body.put("value", 15);
        body.put("maxDiscount", null);
        body.put("minSubtotal", 0);
        body.put("orderType", null);
        body.put("validFrom", "2026-01-01T00:00:00");
        body.put("validTo", "2030-12-31T23:59:59");
        return body;
    }

    @Test
    void publicListOnlyShowsRunningOrUpcomingCodes() throws Exception {
        mvc.perform(get("/api/v1/vouchers")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].status").value(everyItem(in(List.of("ACTIVE", "UPCOMING")))));
    }

    @Test
    void managerCreatesAndEditsCodes() throws Exception {
        MockHttpSession manager = login(MANAGER);
        String code = "T" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
        String created = mvc.perform(withJson(post("/api/v1/vouchers"), voucher(code.toLowerCase())).session(manager))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value(code)).andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.validFrom").value("2025-12-31T17:00:00Z")).andReturn().getResponse().getContentAsString();
        long id = json.readTree(created).get("id").asLong();

        mvc.perform(withJson(post("/api/v1/vouchers"), voucher(code)).session(manager)).andExpect(status().isConflict());
        Map<String, Object> bad = voucher(code);
        bad.put("value", 120);
        mvc.perform(withJson(put("/api/v1/vouchers/" + id), bad).session(manager)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("value"));
        Map<String, Object> backwards = voucher(code);
        backwards.put("validTo", "2025-01-01T00:00:00");
        mvc.perform(withJson(put("/api/v1/vouchers/" + id), backwards).session(manager)).andExpect(jsonPath("$.fieldErrors[0].field").value("validTo"));

        mvc.perform(get("/api/v1/vouchers/manage?q=" + code + "&status=ACTIVE&sort=used,desc").session(manager))
                .andExpect(jsonPath("$.content[0].code").value(code)).andExpect(jsonPath("$.content[0].used").value(0));
        mvc.perform(get("/api/v1/vouchers/manage").session(login(CASHIER))).andExpect(status().isForbidden());
    }
}
