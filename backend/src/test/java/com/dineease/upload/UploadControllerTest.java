package com.dineease.upload;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockHttpSession;

class UploadControllerTest extends ApiTestSupport {

    @Test
    void acceptsRealImagesOnly() throws Exception {
        MockHttpSession manager = login(MANAGER);
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        String body = mvc.perform(multipart("/api/v1/uploads/images").file(new MockMultipartFile("file", "dish.png", "image/png", png))
                .session(manager).with(csrf())).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String url = json.readTree(body).get("url").asText();
        mvc.perform(get(url)).andExpect(status().isOk());

        mvc.perform(multipart("/api/v1/uploads/images").file(new MockMultipartFile("file", "evil.png", "image/png", "<script>".getBytes()))
                .session(manager).with(csrf())).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("file"));
        mvc.perform(multipart("/api/v1/uploads/images").file(new MockMultipartFile("file", "dish.png", "image/png", png))
                .session(login(CASHIER)).with(csrf())).andExpect(status().isForbidden());
    }
}
