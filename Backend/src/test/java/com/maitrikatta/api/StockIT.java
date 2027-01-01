package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

class StockIT extends IntegrationTest {

    private Cookie admin;
    private String name;
    private long dish;

    @BeforeEach
    void createDishWithFivePortions() throws Exception {
        admin = adminSession();
        name = "Stock " + UUID.randomUUID();
        String body = mvc.perform(json(HttpMethod.POST, "/api/admin/dishes",
                        MenuIT.dish(1, name, 5000, ",\"initialStock\":5")).cookie(admin))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        dish = JsonPath.<Number>read(body, "$.id").longValue();
    }

    @Test
    void everyChangeIsLoggedWithWhoAndWhy() throws Exception {
        change("RESTOCK", 10, "").andExpect(status().isOk()).andExpect(jsonPath("$.stockQuantity").value(15));
        change("ADJUSTMENT", -3, "Spilled").andExpect(jsonPath("$.stockQuantity").value(12));

        mvc.perform(get("/api/admin/stock-movements").param("dishId", "" + dish).cookie(admin))
                .andExpect(jsonPath("$.items[*].quantityChange", contains(-3, 10, 5)))
                .andExpect(jsonPath("$.items[*].quantityAfter", contains(12, 15, 5)))
                .andExpect(jsonPath("$.items[0].changedBy").value("Test Admin"))
                .andExpect(jsonPath("$.items[0].note").value("Spilled"));
        mvc.perform(get("/api/admin/stock-movements").param("dishId", "" + dish).param("reason", "RESTOCK")
                .cookie(admin)).andExpect(jsonPath("$.items", hasSize(1)));
        mvc.perform(get("/api/admin/audit-logs").param("q", name).param("action", "STOCK_CHANGED").cookie(admin))
                .andExpect(jsonPath("$.items", hasSize(2)));
    }

    @Test
    void impossibleChangesAreRejected() throws Exception {
        change("ADJUSTMENT", -6, "Lost").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.change").value("Only 5 in stock."));
        change("RESTOCK", -1, "").andExpect(status().isBadRequest());
        change("ADJUSTMENT", 0, "Nothing").andExpect(status().isBadRequest());
        change("ADJUSTMENT", -1, " ").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.note").exists());
        assertThat(stock()).isEqualTo(5);
    }

    @Test
    void sellingOutKeepsTheDishVisibleButUnavailable() throws Exception {
        mvc.perform(get("/api/admin/dishes").param("lowStock", "true").param("q", name).cookie(admin))
                .andExpect(jsonPath("$.items", hasSize(0)));
        change("ADJUSTMENT", -5, "Sold out");
        mvc.perform(get("/api/dishes/" + dish)).andExpect(status().isOk())
                .andExpect(jsonPath("$.inStock").value(false));
        mvc.perform(get("/api/admin/dishes").param("lowStock", "true").param("q", name).cookie(admin))
                .andExpect(jsonPath("$.items", hasSize(1)));
    }

    @Test
    void customersSeeHowManyAreLeftOnlyWhenItRunsLow() throws Exception {
        jdbc.update("UPDATE dishes SET low_stock_threshold = 3 WHERE id = ?", dish);
        mvc.perform(get("/api/dishes/" + dish)).andExpect(jsonPath("$.left").doesNotExist());
        change("ADJUSTMENT", -3, "Spilled");
        mvc.perform(get("/api/dishes/" + dish)).andExpect(jsonPath("$.left").value(2));
        change("ADJUSTMENT", -2, "Spilled");
        mvc.perform(get("/api/dishes/" + dish)).andExpect(jsonPath("$.left").doesNotExist());

        // A high threshold does not tell everybody how large the stock is
        jdbc.update("UPDATE dishes SET low_stock_threshold = 100 WHERE id = ?", dish);
        change("RESTOCK", 50, "");
        mvc.perform(get("/api/dishes/" + dish)).andExpect(jsonPath("$.left").doesNotExist());
    }

    @Test
    void simultaneousChangesNeverLoseStockOrGoBelowZero() throws Exception {
        List<Callable<Integer>> work = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            work.add(() -> change("ADJUSTMENT", -1, "Race").andReturn().getResponse().getStatus());
        }
        // A menu edit at the same moment must not write back an old stock level
        work.add(4, () -> mvc.perform(json(HttpMethod.PUT, "/api/admin/dishes/" + dish,
                MenuIT.dish(1, name, 6000, "")).cookie(admin)).andReturn().getResponse().getStatus());

        List<Integer> statuses = new ArrayList<>();
        var pool = Executors.newFixedThreadPool(work.size());
        try {
            for (Future<Integer> result : pool.invokeAll(work)) {
                statuses.add(result.get());
            }
        } finally {
            pool.shutdown();
        }
        assertThat(statuses.stream().filter(s -> s == 200)).hasSize(6); // five portions and the edit
        assertThat(statuses.stream().filter(s -> s == 400)).hasSize(3);
        assertThat(stock()).isZero();
        assertThat(jdbc.queryForObject("SELECT SUM(quantity_change) FROM stock_movements WHERE dish_id = ?",
                Integer.class, dish)).isZero();
    }

    private ResultActions change(String type, int change, String note) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/admin/dishes/" + dish + "/stock", """
                {"type":"%s","change":%d,"note":"%s"}""".formatted(type, change, note)).cookie(admin));
    }

    private int stock() {
        return jdbc.queryForObject("SELECT stock_quantity FROM dishes WHERE id = ?", Integer.class, dish);
    }
}
