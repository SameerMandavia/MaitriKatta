package com.maitrikatta.api.customers;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.DatabaseTime;
import com.maitrikatta.api.common.LikePattern;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.user.RoleName;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** People with an account. Deleted accounts are not among them. */
@Service
public class AdminCustomerService {

    private static final String SELECT = """
            SELECT u.id, u.name, u.phone, u.created_at,
                   COALESCE(SUM(o.status <> 'CANCELLED'), 0) AS orders,
                   COALESCE(SUM(o.status = 'CANCELLED'), 0) AS cancelled_orders,
                   COALESCE(SUM(IF(o.status = 'DELIVERED', o.total_paise, 0)), 0) AS spent_paise,
                   MAX(o.placed_at) AS last_order_at
              FROM users u LEFT JOIN orders o ON o.user_id = u.id
            """;
    private static final String CUSTOMERS =
            " WHERE u.deleted_at IS NULL AND u.role_id = (SELECT id FROM roles WHERE name = 'CUSTOMER') ";

    private final JdbcClient jdbc;
    private final UserRepository users;
    private final AuditService audit;

    AdminCustomerService(JdbcClient jdbc, UserRepository users, AuditService audit) {
        this.jdbc = jdbc;
        this.users = users;
        this.audit = audit;
    }

    /** {@code text} matches part of the name, or the last digits (at least 4) of the phone number. */
    @Transactional(readOnly = true)
    public PageResponse<CustomerResponse> search(String text, CustomerSort sort, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        String where = CUSTOMERS;
        if (text != null && !text.isBlank()) {
            String matches = "LOWER(u.name) LIKE :name ESCAPE '" + LikePattern.ESCAPE + "'";
            params.put("name", LikePattern.contains(text));
            if (text.strip().matches("\\d{4,}")) {
                matches += " OR u.phone LIKE :digits";
                params.put("digits", "%" + text.strip());
            }
            where += "AND (" + matches + ") ";
        }
        long total = jdbc.sql("SELECT COUNT(*) FROM users u" + where).params(params).query(Long.class).single();
        params.put("size", pageable.getPageSize());
        params.put("offset", pageable.getOffset());
        var page = jdbc.sql(SELECT + where + "GROUP BY u.id ORDER BY " + sort.sql() + " LIMIT :size OFFSET :offset")
                .params(params).query(AdminCustomerService::read).list();
        return PageResponse.of(new PageImpl<>(page, pageable, total), customer -> customer);
    }

    @Transactional(readOnly = true)
    public CustomerResponse get(Long id) {
        return jdbc.sql(SELECT + CUSTOMERS + "AND u.id = :id GROUP BY u.id").param("id", id)
                .query(AdminCustomerService::read).optional().orElseThrow(AdminCustomerService::notFound);
    }

    /** Every look at a number is written to the audit log. */
    @Transactional
    public CustomerPhoneResponse revealPhone(Long id) {
        User customer = users.findById(id)
                .filter(user -> user.getRoleName() == RoleName.CUSTOMER && user.getPhone() != null)
                .orElseThrow(AdminCustomerService::notFound);
        audit.record(AuditAction.CUSTOMER_PHONE_REVEALED, "Customer", id, null, null);
        return new CustomerPhoneResponse(customer.getPhone());
    }

    private static CustomerResponse read(ResultSet row, int index) throws SQLException {
        return new CustomerResponse(row.getLong("id"), row.getString("name"),
                PhoneNumbers.mask(row.getString("phone")), DatabaseTime.read(row, "created_at"),
                row.getLong("orders"), row.getLong("cancelled_orders"), row.getLong("spent_paise"),
                DatabaseTime.read(row, "last_order_at"));
    }

    private static ApiException notFound() {
        return ApiException.notFound("This customer does not exist.");
    }
}
