package com.maitrikatta.api.content;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ContactMessageRepository extends JpaRepository<ContactMessage, Long> {

    /** All of them when {@code handled} is null. */
    @Query("select m from ContactMessage m where :handled is null or (:handled = true and m.handledAt is not null) "
            + "or (:handled = false and m.handledAt is null)")
    Page<ContactMessage> search(Boolean handled, Pageable pageable);

    /** Locks the message until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from ContactMessage m where m.id = :id")
    Optional<ContactMessage> findForUpdate(Long id);

    @Modifying
    @Query("delete from ContactMessage m where m.phone = :phone")
    void deleteAllFrom(String phone);
}
