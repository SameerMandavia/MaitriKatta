package com.maitrikatta.api.orders;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface OrderRepository extends JpaRepository<CustomerOrder, Long>, JpaSpecificationExecutor<CustomerOrder> {

    Optional<CustomerOrder> findByUserIdAndIdempotencyKey(Long userId, String idempotencyKey);

    Optional<CustomerOrder> findByTakenByAndIdempotencyKey(Long takenBy, String idempotencyKey);

    Optional<CustomerOrder> findFirstByCustomerPhoneOrderByIdDesc(String customerPhone);

    Optional<CustomerOrder> findByOrderNumberAndUserId(String orderNumber, Long userId);

    Optional<CustomerOrder> findByOrderNumber(String orderNumber);

    /** Locks the order until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CustomerOrder o where o.orderNumber = :orderNumber")
    Optional<CustomerOrder> findForUpdate(String orderNumber);

    boolean existsByUserIdAndStatusIn(Long userId, Collection<OrderStatus> statuses);

    @Modifying
    @Query("update CustomerOrder o set o.customerName = :name, o.customerPhone = '', o.deliveryAddress = '', "
            + "o.deliveryLatitude = null, o.deliveryLongitude = null, o.notes = null where o.userId = :userId")
    void removePersonalDetails(Long userId, String name);

    /** Staff may have written about the customer. */
    @Modifying
    @Query("delete from OrderNote n where n.order.id in (select o.id from CustomerOrder o where o.userId = :userId)")
    void deleteStaffNotesAbout(Long userId);

    Page<CustomerOrder> findByUserId(Long userId, Pageable pageable);

    boolean existsByOrderNumber(String orderNumber);
}
