package com.dineease.shift;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class ShiftControllerTest extends ApiTestSupport {

    private long userId(MockHttpSession session) throws Exception {
        return json.readTree(mvc.perform(get("/api/v1/auth/me").session(session)).andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private Map<String, Object> shift(long userId, String start, String end) {
        return Map.of("userId", userId, "startAt", start, "endAt", end);
    }

    @Test
    void overlappingShiftIsRejectedAndDeleteFreesTheSlot() throws Exception {
        MockHttpSession manager = login(MANAGER);
        long cook = userId(login(COOK));
        String created = mvc.perform(withJson(post("/api/v1/shifts"), shift(cook, "2030-03-02T01:00:00Z", "2030-03-02T09:00:00Z")).session(manager))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.userRole").value("COOK")).andReturn().getResponse().getContentAsString();
        long id = json.readTree(created).get("id").asLong();

        mvc.perform(withJson(post("/api/v1/shifts"), shift(cook, "2030-03-02T08:00:00Z", "2030-03-02T12:00:00Z")).session(manager))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SHIFT_OVERLAP"));
        mvc.perform(delete("/api/v1/shifts/" + id).session(manager).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(withJson(post("/api/v1/shifts"), shift(cook, "2030-03-02T08:00:00Z", "2030-03-02T12:00:00Z")).session(manager))
                .andExpect(status().isCreated());
    }

    @Test
    void rejectsBadTimesAndCustomers() throws Exception {
        MockHttpSession manager = login(MANAGER);
        long cook = userId(login(COOK));
        long customer = userId(login(CUSTOMER));
        mvc.perform(withJson(post("/api/v1/shifts"), shift(cook, "2030-04-01T09:00:00Z", "2030-04-01T08:00:00Z")).session(manager))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("endAt"));
        mvc.perform(withJson(post("/api/v1/shifts"), shift(cook, "2030-04-01T00:00:00Z", "2030-04-01T13:00:00Z")).session(manager))
                .andExpect(status().isBadRequest());
        mvc.perform(withJson(post("/api/v1/shifts"), shift(customer, "2030-04-01T01:00:00Z", "2030-04-01T05:00:00Z")).session(manager))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("userId"));
    }

    @Test
    void staffSeeOnlyTheirOwnShiftsAndCannotCreate() throws Exception {
        MockHttpSession cook = login(COOK);
        long cookId = userId(cook);
        mvc.perform(get("/api/v1/shifts?from=2030-03-01&to=2030-03-31").session(cook)).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].userId").value(everyItem(is((int) cookId))));
        mvc.perform(withJson(post("/api/v1/shifts"), shift(cookId, "2030-05-01T01:00:00Z", "2030-05-01T05:00:00Z")).session(cook))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/shifts").session(login(CUSTOMER))).andExpect(status().isForbidden());
    }
}
