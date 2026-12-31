package com.maitrikatta.api.content;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The audit log names a message by its id only, because the log outlives the message. */
@Service
public class AdminContactMessageService {

    private final ContactMessageRepository messages;
    private final UserRepository users;
    private final AuditService audit;
    private final Clock clock;

    AdminContactMessageService(ContactMessageRepository messages, UserRepository users, AuditService audit,
                               Clock clock) {
        this.messages = messages;
        this.users = users;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminContactMessageResponse> search(Boolean handled, Pageable pageable) {
        Page<ContactMessage> page = messages.search(handled, SafeSort.restrict(pageable, Set.of("id", "createdAt")));
        List<Long> adminIds = page.stream().map(ContactMessage::getHandledBy).filter(Objects::nonNull).distinct()
                .toList();
        Map<Long, String> names = users.findAllById(adminIds).stream()
                .collect(Collectors.toMap(User::getId, User::getName));
        return PageResponse.of(page, message -> new AdminContactMessageResponse(message.getId(), message.getName(),
                message.getPhone(), message.getMessage(), message.getCreatedAt(), message.getHandledAt(),
                names.get(message.getHandledBy())));
    }

    @Transactional
    public void setHandled(Long id, boolean handled, Long adminId) {
        if (lock(id).setHandled(handled, adminId, clock.instant())) {
            audit.record(handled ? AuditAction.CONTACT_MESSAGE_HANDLED : AuditAction.CONTACT_MESSAGE_REOPENED,
                    "ContactMessage", id, null, null);
        }
    }

    @Transactional
    public void delete(Long id) {
        messages.delete(lock(id));
        audit.record(AuditAction.CONTACT_MESSAGE_DELETED, "ContactMessage", id, null, null);
    }

    private ContactMessage lock(Long id) {
        return messages.findForUpdate(id).orElseThrow(() -> ApiException.notFound("This message does not exist."));
    }
}
