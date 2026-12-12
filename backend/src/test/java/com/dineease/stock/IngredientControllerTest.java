package com.dineease.stock;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.util.Map;
import org.junit.jupiter.api.Test;

class IngredientControllerTest extends ApiTestSupport {

    @Test
    void seededStockIsListedAndFiltered() throws Exception {
        mvc.perform(get("/api/v1/ingredients?all=true").session(login(COOK))).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(greaterThanOrEqualTo(30)));
        mvc.perform(get("/api/v1/ingredients?lowStock=true&unit=KG&size=50&sort=stock,asc").session(login(MANAGER)))
                .andExpect(jsonPath("$.content[*].lowStock").value(everyItem(is(true))))
                .andExpect(jsonPath("$.content[*].unit").value(everyItem(is("KG"))));
        mvc.perform(get("/api/v1/ingredients").session(login(CASHIER))).andExpect(status().isForbidden());
    }

    @Test
    void restockNeedsAPositiveAmountAndCookCannotCreate() throws Exception {
        mvc.perform(withJson(post("/api/v1/ingredients/1/restock"), Map.of("quantity", 0)).session(login(COOK)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("quantity"));
        mvc.perform(withJson(post("/api/v1/ingredients"), Map.of("name", "Cook Made", "unit", "KG")).session(login(COOK)))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(post("/api/v1/ingredients"), Map.of("name", "Beef", "unit", "KG")).session(login(MANAGER)))
                .andExpect(status().isConflict());
    }
}
