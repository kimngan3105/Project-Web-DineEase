package com.dineease.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.dineease.ApiTestSupport;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import tools.jackson.databind.JsonNode;

class OrderFlowTest extends ApiTestSupport {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private OrderService orderService;

    private MockHttpSession newCustomer() throws Exception {
        String email = uniqueEmail();
        mvc.perform(withJson(post("/api/v1/auth/register"),
                Map.of("fullName", "Guest " + email.substring(5, 13), "email", email, "phone", "0987654321", "password", "Secret123")))
                .andExpect(status().isCreated());
        return login(email, "Secret123");
    }

    private long newTable() throws Exception {
        String code = "T" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String body = mvc.perform(withJson(post("/api/v1/tables"), Map.of("code", code, "capacity", 4)).session(login(MANAGER)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asLong();
    }

    private BigDecimal stockOf(long ingredientId) {
        return jdbc.queryForObject("select stock_quantity from ingredients where id = ?", BigDecimal.class, ingredientId);
    }

    private long firstIngredientOf(long menuItemId) {
        return jdbc.queryForObject("select min(ingredient_id) from menu_item_ingredients where menu_item_id = ?", Long.class, menuItemId);
    }

    private BigDecimal recipeAmount(long menuItemId, long ingredientId) {
        return jdbc.queryForObject("select quantity from menu_item_ingredients where menu_item_id = ? and ingredient_id = ?", BigDecimal.class,
                menuItemId, ingredientId);
    }

    private JsonNode place(MockHttpSession guest, Map<String, Object> body) throws Exception {
        String result = mvc.perform(withJson(post("/api/v1/orders"), body).session(guest)).andExpect(status().isCreated()).andReturn()
                .getResponse().getContentAsString();
        return json.readTree(result);
    }

    private void move(long orderId, String next, MockHttpSession who) throws Exception {
        mvc.perform(withJson(patch("/api/v1/orders/" + orderId + "/status"), Map.of("status", next)).session(who)).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(next));
    }

    @Test
    void fullDineInFlowTakesStockPricesWithVatAndFreesTheTable() throws Exception {
        MockHttpSession guest = newCustomer();
        long table = newTable();
        long ingredient = firstIngredientOf(6);
        BigDecimal before = stockOf(ingredient);

        JsonNode order = place(guest, Map.of("orderType", "DINE_IN", "tableId", table, "paymentMethod", "CASH", "note", "No onions",
                "items", List.of(Map.of("menuItemId", 6, "quantity", 1), Map.of("menuItemId", 6, "quantity", 1), Map.of("menuItemId", 28, "quantity", 1))));
        long id = order.get("id").asLong();
        assertThat(order.get("orderCode").asText()).matches("DE-\\d{8}-\\d{4}");
        assertThat(order.get("items").size()).isEqualTo(2);
        assertThat(order.get("subtotal").decimalValue()).isEqualByComparingTo("159000");
        assertThat(order.get("vat").decimalValue()).isEqualByComparingTo("15900");
        assertThat(order.get("total").decimalValue()).isEqualByComparingTo("174900");
        assertThat(stockOf(ingredient)).isEqualByComparingTo(before.subtract(recipeAmount(6, ingredient).multiply(BigDecimal.valueOf(2))));
        mvc.perform(get("/api/v1/tables")).andExpect(jsonPath("$[?(@.id == " + table + ")].status").value("OCCUPIED"));

        MockHttpSession cashier = login(CASHIER);
        MockHttpSession cook = login(COOK);
        mvc.perform(withJson(patch("/api/v1/orders/" + id + "/status"), Map.of("status", "PREPARING")).session(cook))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TRANSITION"));
        mvc.perform(withJson(patch("/api/v1/orders/" + id + "/status"), Map.of("status", "CONFIRMED")).session(cook))
                .andExpect(status().isForbidden());
        move(id, "CONFIRMED", cashier);
        mvc.perform(get("/api/v1/orders/kitchen").session(cook)).andExpect(jsonPath("$[?(@.id == " + id + ")].status").value("CONFIRMED"));
        move(id, "PREPARING", cook);
        move(id, "READY", cook);
        move(id, "SERVED", cashier);

        mvc.perform(withJson(post("/api/v1/orders/" + id + "/payment"), Map.of("method", "CASH", "receivedAmount", 100000)).session(cashier))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("receivedAmount"));
        mvc.perform(withJson(post("/api/v1/orders/" + id + "/payment"), Map.of("method", "CASH", "receivedAmount", 200000)).session(cashier))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID")).andExpect(jsonPath("$.payment.changeAmount").value(25100.0));
        mvc.perform(get("/api/v1/tables")).andExpect(jsonPath("$[?(@.id == " + table + ")].status").value("AVAILABLE"));
        mvc.perform(get("/api/v1/orders/my?scope=past").session(guest)).andExpect(jsonPath("$[0].id").value(id));
    }

    @Test
    void cancellingGivesStockBackAndGuestsOnlySeeTheirOwnOrders() throws Exception {
        MockHttpSession guest = newCustomer();
        long ingredient = firstIngredientOf(11);
        BigDecimal before = stockOf(ingredient);
        long id = place(guest, Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 11, "quantity", 2)))).get("id").asLong();
        assertThat(stockOf(ingredient)).isLessThan(before);

        mvc.perform(get("/api/v1/orders/" + id).session(newCustomer())).andExpect(status().isNotFound());
        mvc.perform(withJson(patch("/api/v1/orders/" + id + "/status"), Map.of("status", "CONFIRMED")).session(guest))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(patch("/api/v1/orders/" + id + "/status"), Map.of("status", "CANCELLED")).session(guest))
                .andExpect(jsonPath("$.cancelReason").value("Cancelled by customer"));
        assertThat(stockOf(ingredient)).isEqualByComparingTo(before);
        mvc.perform(withJson(patch("/api/v1/orders/" + id + "/status"), Map.of("status", "CANCELLED")).session(guest))
                .andExpect(status().isConflict());
    }

    @Test
    void cannotOrderMoreThanTheStockAllows() throws Exception {
        long ingredient = firstIngredientOf(12);
        BigDecimal before = stockOf(ingredient);
        jdbc.update("update ingredients set stock_quantity = ? where id = ?", recipeAmount(12, ingredient), ingredient);
        try {
            MockHttpSession guest = newCustomer();
            mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 12, "quantity", 2))))
                    .session(guest)).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("OUT_OF_STOCK"));
            place(guest, Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 12, "quantity", 1))));
            mvc.perform(get("/api/v1/menu-items/12")).andExpect(jsonPath("$.available").value(false));
            mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 12, "quantity", 1))))
                    .session(newCustomer())).andExpect(status().isConflict());
        } finally {
            jdbc.update("update ingredients set stock_quantity = ? where id = ?", before, ingredient);
        }
    }

    @Test
    void takenTablesAndBadInputAreRejected() throws Exception {
        long table = newTable();
        MockHttpSession first = newCustomer();
        place(first, Map.of("orderType", "DINE_IN", "tableId", table, "items", List.of(Map.of("menuItemId", 28, "quantity", 1))));
        place(first, Map.of("orderType", "DINE_IN", "tableId", table, "items", List.of(Map.of("menuItemId", 29, "quantity", 1))));
        mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "DINE_IN", "tableId", table, "items", List.of(Map.of("menuItemId", 28, "quantity", 1))))
                .session(newCustomer())).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("TABLE_TAKEN"));
        mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "DINE_IN", "items", List.of(Map.of("menuItemId", 28, "quantity", 1))))
                .session(first)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors[0].field").value("tableId"));
        mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "TAKEAWAY", "items", List.of())).session(first))
                .andExpect(status().isBadRequest());
        mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 28, "quantity", 1))))
                .session(login(CASHIER))).andExpect(status().isForbidden());
        mvc.perform(withJson(post("/api/v1/orders"), Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 28, "quantity", 1)))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void promoCodesFollowTheirRules() throws Exception {
        MockHttpSession guest = newCustomer();
        mvc.perform(withJson(post("/api/v1/vouchers/validate"), Map.of("code", "nope", "subtotal", 100000, "orderType", "TAKEAWAY")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VOUCHER_NOT_FOUND"));
        mvc.perform(withJson(post("/api/v1/vouchers/validate"), Map.of("code", "welcome10", "subtotal", 200000, "orderType", "TAKEAWAY")).session(guest))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").value("WELCOME10"));
        mvc.perform(withJson(post("/api/v1/vouchers/validate"), Map.of("code", "TET2027", "subtotal", 900000, "orderType", "DINE_IN")))
                .andExpect(jsonPath("$.code").value("VOUCHER_NOT_STARTED"));

        Map<String, Object> body = new HashMap<>(Map.of("orderType", "TAKEAWAY", "voucherCode", "WELCOME10",
                "items", List.of(Map.of("menuItemId", 14, "quantity", 2), Map.of("menuItemId", 28, "quantity", 1))));
        JsonNode order = place(guest, body);
        BigDecimal subtotal = order.get("subtotal").decimalValue();
        BigDecimal discount = order.get("discount").decimalValue();
        assertThat(order.get("voucherCode").asText()).isEqualTo("WELCOME10");
        assertThat(discount).isPositive();
        assertThat(order.get("total").decimalValue()).isEqualByComparingTo(subtotal.subtract(discount).add(order.get("vat").decimalValue()));
        mvc.perform(withJson(post("/api/v1/orders"), body).session(guest)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(org.hamcrest.Matchers.startsWith("VOUCHER_")));
    }

    @Test
    void pendingOrdersAreCancelledAfterThirtyMinutes() throws Exception {
        MockHttpSession guest = newCustomer();
        long id = place(guest, Map.of("orderType", "TAKEAWAY", "items", List.of(Map.of("menuItemId", 29, "quantity", 1)))).get("id").asLong();
        jdbc.update("update orders set created_at = now() - interval '31 minutes' where id = ?", id);
        assertThat(orderService.expireStalePending()).isGreaterThanOrEqualTo(1);
        mvc.perform(get("/api/v1/orders/" + id).session(guest)).andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.cancelReason").value("Not confirmed within 30 minutes"));
    }

    @Test
    void staffSearchFiltersAndPages() throws Exception {
        MockHttpSession cashier = login(CASHIER);
        mvc.perform(get("/api/v1/orders?status=PAID,CANCELLED&size=5&sort=total,desc").session(cashier)).andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(5))
                .andExpect(jsonPath("$.content[*].status").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.in(List.of("PAID", "CANCELLED")))));
        mvc.perform(get("/api/v1/orders?orderType=DINE_IN&paymentMethod=CARD&from=2020-01-01&to=2100-01-01&q=a").session(cashier))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/orders?status=NOPE").session(cashier)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/orders").session(newCustomer())).andExpect(status().isForbidden());
    }
}
