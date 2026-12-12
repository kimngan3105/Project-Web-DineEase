package com.dineease.dashboard;

import static org.hamcrest.Matchers.greaterThan;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import org.junit.jupiter.api.Test;

class DashboardControllerTest extends ApiTestSupport {

    @Test
    void summaryCoversTheRequestedDaysForManagersOnly() throws Exception {
        mvc.perform(get("/api/v1/dashboard/summary?days=30").session(login(MANAGER))).andExpect(status().isOk())
                .andExpect(jsonPath("$.revenueByDay.length()").value(30)).andExpect(jsonPath("$.revenueRange").value(greaterThan(0.0)))
                .andExpect(jsonPath("$.topItems.length()").value(5)).andExpect(jsonPath("$.ordersByStatus.PAID").isNumber())
                .andExpect(jsonPath("$.revenueByDay[0].date").isString());
        mvc.perform(get("/api/v1/dashboard/summary").session(login(CASHIER))).andExpect(status().isForbidden());
    }
}
