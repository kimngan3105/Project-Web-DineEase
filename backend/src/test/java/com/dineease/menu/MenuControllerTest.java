package com.dineease.menu;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;

class MenuControllerTest extends ApiTestSupport {

    private static String unique(String prefix) {
        return prefix + " " + UUID.randomUUID().toString().substring(0, 6);
    }

    private long createCategory(MockHttpSession manager) throws Exception {
        String body = mvc.perform(withJson(post("/api/v1/categories"), Map.of("name", unique("Category"), "sortOrder", 50)).session(manager))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asLong();
    }

    @Test
    void publicMenuWorksWithoutSigningIn() throws Exception {
        mvc.perform(get("/api/v1/categories")).andExpect(status().isOk()).andExpect(jsonPath("$[0].itemCount").isNumber());
        mvc.perform(get("/api/v1/menu-items")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(greaterThanOrEqualTo(30)))
                .andExpect(jsonPath("$[0].recipe[0].ingredientName").isString());
        mvc.perform(get("/api/v1/menu-items?q=pho")).andExpect(jsonPath("$.length()").value(greaterThanOrEqualTo(1)));
        mvc.perform(get("/api/v1/menu-items").param("q", "ph\u1edf")).andExpect(jsonPath("$.length()").value(greaterThanOrEqualTo(1)));
        mvc.perform(get("/api/v1/menu-items/1")).andExpect(status().isOk()).andExpect(jsonPath("$.nameVi").isString());
        mvc.perform(get("/api/v1/menu-items/manage")).andExpect(status().isUnauthorized());
    }

    @Test
    void managerCreatesDishWithRecipeAndSoldOutFollowsStock() throws Exception {
        MockHttpSession manager = login(MANAGER);
        long category = createCategory(manager);
        String ingredient = mvc.perform(withJson(post("/api/v1/ingredients"),
                Map.of("name", unique("Saffron"), "unit", "G", "stock", 1, "reorderLevel", 5)).session(manager))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.lowStock").value(true)).andReturn().getResponse().getContentAsString();
        long ingredientId = json.readTree(ingredient).get("id").asLong();

        Map<String, Object> dish = Map.of("name", unique("Saffron Rice"), "nameVi", "Com nghe", "categoryId", category, "price", 70000,
                "recipe", List.of(Map.of("ingredientId", ingredientId, "quantity", 2)));
        String created = mvc.perform(withJson(post("/api/v1/menu-items"), dish).session(manager)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.manuallyAvailable").value(true)).andExpect(jsonPath("$.available").value(false))
                .andReturn().getResponse().getContentAsString();
        long dishId = json.readTree(created).get("id").asLong();

        mvc.perform(withJson(post("/api/v1/ingredients/" + ingredientId + "/restock"), Map.of("quantity", 10)).session(login(COOK)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.stock").value(11));
        mvc.perform(get("/api/v1/menu-items/" + dishId)).andExpect(jsonPath("$.available").value(true));

        mvc.perform(withJson(patch("/api/v1/menu-items/" + dishId + "/availability"), Map.of("available", false)).session(login(COOK)))
                .andExpect(jsonPath("$.available").value(false));
        mvc.perform(delete("/api/v1/ingredients/" + ingredientId).session(manager).with(csrf())).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INGREDIENT_IN_USE"));
        mvc.perform(delete("/api/v1/categories/" + category).session(manager).with(csrf())).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_IN_USE"));

        mvc.perform(delete("/api/v1/menu-items/" + dishId).session(manager).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/menu-items/" + dishId)).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/menu-items/manage?status=DELETED&size=100").session(manager))
                .andExpect(jsonPath("$.content[*].active").value(everyItem(is(false))));
        mvc.perform(patch("/api/v1/menu-items/" + dishId + "/restore").session(manager).with(csrf())).andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void dishValidationAndDuplicates() throws Exception {
        MockHttpSession manager = login(MANAGER);
        mvc.perform(withJson(post("/api/v1/menu-items"), Map.of("name", "", "price", -1)).session(manager)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.length()").value(3));
        String existing = json.readTree(mvc.perform(get("/api/v1/menu-items/1")).andReturn().getResponse().getContentAsString()).get("name").asText();
        mvc.perform(withJson(post("/api/v1/menu-items"), Map.of("name", existing.toUpperCase(), "categoryId", 1, "price", 1000)).session(manager))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.fieldErrors[0].field").value("name"));
        mvc.perform(withJson(post("/api/v1/menu-items"), Map.of("name", unique("Ghost"), "categoryId", 1, "price", 1000,
                "recipe", List.of(Map.of("ingredientId", 99999, "quantity", 1)))).session(manager))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("recipe"));
    }

    @Test
    void manageListFiltersSortsAndPages() throws Exception {
        MockHttpSession manager = login(MANAGER);
        mvc.perform(get("/api/v1/menu-items/manage?size=5&sort=price,desc").session(manager)).andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(5)).andExpect(jsonPath("$.totalPages").value(greaterThanOrEqualTo(7)));
        mvc.perform(get("/api/v1/menu-items/manage?categoryId=1&minPrice=40000&maxPrice=60000&available=true").session(manager))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[*].categoryId").value(everyItem(is(1))));
        mvc.perform(get("/api/v1/menu-items/manage").session(login(CASHIER))).andExpect(status().isForbidden());

        String body = mvc.perform(get("/api/v1/menu-items/manage?size=100&sort=categoryName,asc&sort=price,desc").session(manager))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        tools.jackson.databind.JsonNode rows = json.readTree(body).get("content");
        for (int i = 1; i < rows.size(); i++) {
            String before = rows.get(i - 1).get("categoryName").asText();
            String now = rows.get(i).get("categoryName").asText();
            org.assertj.core.api.Assertions.assertThat(before.compareToIgnoreCase(now)).isLessThanOrEqualTo(0);
            if (before.equalsIgnoreCase(now)) {
                org.assertj.core.api.Assertions.assertThat(rows.get(i - 1).get("price").decimalValue())
                        .isGreaterThanOrEqualTo(rows.get(i).get("price").decimalValue());
            }
        }
    }

    @Test
    void categoriesCanBeRenamedHiddenAndKeepUniqueNames() throws Exception {
        MockHttpSession manager = login(MANAGER);
        long id = createCategory(manager);
        String name = unique("Renamed");
        mvc.perform(withJson(put("/api/v1/categories/" + id), Map.of("name", name, "active", false)).session(manager))
                .andExpect(jsonPath("$.active").value(false));
        mvc.perform(withJson(post("/api/v1/categories"), Map.of("name", name.toLowerCase())).session(manager)).andExpect(status().isConflict());
        mvc.perform(get("/api/v1/categories/manage").session(manager)).andExpect(jsonPath("$[?(@.id == " + id + ")].name").value(name));
    }
}
