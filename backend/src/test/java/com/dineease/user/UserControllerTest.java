package com.dineease.user;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class UserControllerTest extends ApiTestSupport {

    @Test
    void onlyManagersCanListUsers() throws Exception {
        mvc.perform(get("/api/v1/users").session(login(CASHIER))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/users").session(login(CUSTOMER))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/users?size=5").session(login(MANAGER))).andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(5)).andExpect(jsonPath("$.totalElements").isNumber());
    }

    @Test
    void filtersAndSortsUsers() throws Exception {
        MockHttpSession manager = login(MANAGER);
        mvc.perform(get("/api/v1/users?role=COOK&size=50").session(manager)).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].role").value(everyItem(is("COOK"))));
        mvc.perform(get("/api/v1/users?q=admin").session(manager)).andExpect(jsonPath("$.content[0].email").value(MANAGER));
        mvc.perform(get("/api/v1/users?status=DISABLED&hasPhone=true&createdFrom=2020-01-01&createdTo=2100-01-01&sort=role,desc")
                .session(manager)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users?sort=passwordHash,asc&size=1").session(manager)).andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));
    }

    @Test
    void profileUpdateAndPasswordChange() throws Exception {
        String email = uniqueEmail();
        mvc.perform(withJson(post("/api/v1/auth/register"),
                Map.of("fullName", "Profile Test", "email", email, "phone", "0911111111", "password", "Secret123"))).andExpect(status().isCreated());
        MockHttpSession session = login(email, "Secret123");
        mvc.perform(withJson(put("/api/v1/users/me"), Map.of("fullName", "Profile Changed", "phone", "0922222222", "address", "12 Le Loi"))
                .session(session)).andExpect(status().isOk()).andExpect(jsonPath("$.fullName").value("Profile Changed"));
        mvc.perform(withJson(put("/api/v1/users/me/password"), Map.of("currentPassword", "Nope12345", "newPassword", "Better123"))
                .session(session)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("currentPassword"));
        mvc.perform(withJson(put("/api/v1/users/me/password"), Map.of("currentPassword", "Secret123", "newPassword", "Better123"))
                .session(session)).andExpect(status().isNoContent());
        login(email, "Better123");
    }

    @Test
    void managerCreatesStaffChangesRoleAndDisables() throws Exception {
        MockHttpSession manager = login(MANAGER);
        String body = mvc.perform(withJson(post("/api/v1/users"),
                Map.of("fullName", "New Cook", "email", uniqueEmail(), "phone", "0933333333", "role", "COOK", "password", "Kitchen123"))
                .session(manager)).andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("COOK"))
                .andReturn().getResponse().getContentAsString();
        long id = json.readTree(body).get("id").asLong();
        mvc.perform(withJson(put("/api/v1/users/" + id), Map.of("role", "CASHIER")).session(manager)).andExpect(jsonPath("$.role").value("CASHIER"));
        mvc.perform(withJson(patch("/api/v1/users/" + id + "/status"), Map.of("active", false)).session(manager))
                .andExpect(jsonPath("$.active").value(false));
    }

    @Test
    void managerCannotDemoteOrDisableThemselves() throws Exception {
        MockHttpSession manager = login(MANAGER);
        long id = json.readTree(mvc.perform(get("/api/v1/users/me").session(manager)).andReturn().getResponse().getContentAsString())
                .get("id").asLong();
        mvc.perform(withJson(put("/api/v1/users/" + id), Map.of("role", "COOK")).session(manager)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SELF_ROLE"));
        mvc.perform(withJson(patch("/api/v1/users/" + id + "/status"), Map.of("active", false)).session(manager))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SELF_DISABLE"));
    }
}
