package com.maitrikatta.api.customers;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.DatabaseTime;
import com.maitrikatta.api.common.LikePattern;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.sms.PhoneCodes;
import com.maitrikatta.api.sms.PhoneCodes.Purpose;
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
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/** People with an account. Deleted accounts are not among them. */
@Service
public class AdminCustomerService {

    private static final String SELECT = """
            SELECT u.id, u.name, u.phone, u.created_at, u.enabled, u.blocked_reason,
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
    private final PhoneCodes phoneCodes;
    private final AuditService audit;
    private final TransactionTemplate transaction;

    AdminCustomerService(JdbcClient jdbc, UserRepository users, PhoneCodes phoneCodes, AuditService audit,
                         PlatformTransactionManager transactionManager) {
        this.jdbc = jdbc;
        this.users = users;
        this.phoneCodes = phoneCodes;
        this.audit = audit;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    /** {@code text} matches part of the name, or the last digits (at least 4) of the phone number. */
    @Transactional(readOnly = true)
    public PageResponse<CustomerResponse> search(String text, boolean blocked, CustomerSort sort, Pageable pageable) {
        Map<String, Object> params = new HashMap<>();
        String where = CUSTOMERS + (blocked ? "AND NOT u.enabled " : "");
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
        User customer = find(id);
        audit.record(AuditAction.CUSTOMER_PHONE_REVEALED, "Customer", id, null, null);
        return new CustomerPhoneResponse(customer.getPhone());
    }

    /** Logs them out at once. Orders that are under way go on. Doing it again changes the reason. */
    @Transactional
    public CustomerResponse block(Long id, CustomerRequests.Block request) {
        String reason = TextSanitizer.singleLine(request.reason());
        if (reason.isEmpty()) {
            throw ApiException.validation(Map.of("reason", "Say why you block this customer."));
        }
        User customer = lock(id);
        customer.block(reason);
        phoneCodes.forget(customer.getPhone());
        audit.record(AuditAction.CUSTOMER_BLOCKED, "Customer", id, null, reason);
        users.flush(); // the answer is read with SQL
        return get(id);
    }

    @Transactional
    public CustomerResponse unblock(Long id) {
        User customer = lock(id);
        if (!customer.isActive()) {
            customer.unblock();
            audit.record(AuditAction.CUSTOMER_UNBLOCKED, "Customer", id, null, null);
            users.flush();
        }
        return get(id);
    }

    /**
     * A code with which a customer who forgot the password chooses a new one. It goes to their phone when text
     * messages are on. Otherwise staff read it out, after calling the number of the account. Each one is logged.
     */
    public LoginCodeResponse loginCode(Long id) {
        String phone = transaction.execute(tx -> {
            User customer = find(id);
            if (!customer.isActive()) {
                throw new ApiException(HttpStatus.CONFLICT, "ACCOUNT_DISABLED", "Unblock this customer first.");
            }
            audit.record(AuditAction.CUSTOMER_LOGIN_CODE, "Customer", id, null, null);
            return customer.getPhone();
        });
        if (!phoneCodes.isOn()) {
            return new LoginCodeResponse(phoneCodes.create(phone, Purpose.PASSWORD_RESET));
        }
        phoneCodes.checkLimits(phone);
        phoneCodes.send(phone, Purpose.PASSWORD_RESET);
        return new LoginCodeResponse(null);
    }

    private User find(Long id) {
        return users.findById(id)
                .filter(user -> user.getRoleName() == RoleName.CUSTOMER && user.getPhone() != null)
                .orElseThrow(AdminCustomerService::notFound);
    }

    private User lock(Long id) {
        return users.lockById(id).map(this::find).orElseThrow(AdminCustomerService::notFound);
    }

    private static CustomerResponse read(ResultSet row, int index) throws SQLException {
        return new CustomerResponse(row.getLong("id"), row.getString("name"),
                PhoneNumbers.mask(row.getString("phone")), DatabaseTime.read(row, "created_at"),
                row.getLong("orders"), row.getLong("cancelled_orders"), row.getLong("spent_paise"),
                DatabaseTime.read(row, "last_order_at"), !row.getBoolean("enabled"), row.getString("blocked_reason"));
    }

    private static ApiException notFound() {
        return ApiException.notFound("This customer does not exist.");
    }
}
