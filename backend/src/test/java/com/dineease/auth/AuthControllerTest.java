package com.dineease.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;

class AuthControllerTest extends ApiTestSupport {

    @Test
    void meIsUnauthorizedWhenSignedOut() throws Exception {
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void seededAccountsSignInWithTheirRole() throws Exception {
        mvc.perform(get("/api/v1/auth/me").session(login(MANAGER))).andExpect(status().isOk()).andExpect(jsonPath("$.role").value("MANAGER"));
        mvc.perform(get("/api/v1/auth/me").session(login(COOK))).andExpect(jsonPath("$.role").value("COOK"));
        mvc.perform(get("/api/v1/auth/me").session(login(CASHIER))).andExpect(jsonPath("$.role").value("CASHIER"));
        mvc.perform(get("/api/v1/auth/me").session(login(CUSTOMER))).andExpect(jsonPath("$.role").value("CUSTOMER"));
    }

    @Test
    void registerCreatesCustomerAndRejectsDuplicates() throws Exception {
        String email = uniqueEmail();
        Map<String, String> body = Map.of("fullName", "Linh Pham", "email", email, "phone", "0912345678", "password", "Secret123");
        mvc.perform(withJson(post("/api/v1/auth/register"), body)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("CUSTOMER")).andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(withJson(post("/api/v1/auth/register"), body)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("email"));
        login(email, "Secret123");
    }

    @Test
    void registerValidatesFields() throws Exception {
        Map<String, String> body = Map.of("fullName", "L", "email", "bad", "phone", "123", "password", "short");
        mvc.perform(withJson(post("/api/v1/auth/register"), body)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED")).andExpect(jsonPath("$.fieldErrors.length()").value(4));
    }

    @Test
    void wrongPasswordFiveTimesLocksTheAccount() throws Exception {
        String email = uniqueEmail();
        mvc.perform(withJson(post("/api/v1/auth/register"),
                Map.of("fullName", "Lock Test", "email", email, "phone", "0912345679", "password", "Secret123"))).andExpect(status().isCreated());
        for (int i = 0; i < 5; i++) {
            mvc.perform(withJson(post("/api/v1/auth/login"), new Login(email, "Wrong1234"))).andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));
        }
        mvc.perform(withJson(post("/api/v1/auth/login"), new Login(email, "Secret123"))).andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    void unknownEmailGetsTheSameAnswerAsAWrongPassword() throws Exception {
        mvc.perform(withJson(post("/api/v1/auth/login"), new Login("nobody-" + uniqueEmail(), "Wrong1234"))).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));
    }

    @Test
    void postWithoutCsrfTokenIsRejected() throws Exception {
        mvc.perform(post("/api/v1/auth/logout").session(login(CUSTOMER)).contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_INVALID"));
    }

    @Test
    void logoutEndsTheSession() throws Exception {
        MockHttpSession session = login(CUSTOMER);
        mvc.perform(withJson(post("/api/v1/auth/logout"), Map.of()).session(session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/auth/me").session(session)).andExpect(status().isUnauthorized());
    }
}
