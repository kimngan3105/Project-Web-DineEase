package com.dineease.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;

class OrderStreamTest extends ApiTestSupport {

    private MockHttpSession newCustomer() throws Exception {
        String email = uniqueEmail();
        mvc.perform(withJson(post("/api/v1/auth/register"),
                Map.of("fullName", "Stream Guest", "email", email, "phone", "0987654300", "password", "Secret123"))).andExpect(status().isCreated());
        return login(email, "Secret123");
    }

    private MockHttpServletResponse open(MockHttpSession session) throws Exception {
        return mvc.perform(get("/api/v1/orders/stream").session(session)).andExpect(request().asyncStarted()).andReturn().getResponse();
    }

    @Test
    void staffHearEveryOrderAndGuestsOnlyTheirOwn() throws Exception {
        MockHttpServletResponse kitchen = open(login(COOK));
        MockHttpSession owner = newCustomer();
        MockHttpServletResponse ownerStream = open(owner);
        MockHttpServletResponse otherGuest = open(newCustomer());
        assertThat(kitchen.getContentAsString()).contains("event:ready");

        String created = mvc.perform(withJson(post("/api/v1/orders"),
                Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 28, "quantity", 1)))).session(owner))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String code = json.readTree(created).get("orderCode").asText();

        assertThat(kitchen.getContentAsString()).contains("event:order").contains(code).contains("\"change\":\"CREATED\"");
        assertThat(ownerStream.getContentAsString()).contains(code);
        assertThat(otherGuest.getContentAsString()).doesNotContain(code);
    }

    @Test
    void streamNeedsSignIn() throws Exception {
        mvc.perform(get("/api/v1/orders/stream")).andExpect(status().isUnauthorized());
    }
}
