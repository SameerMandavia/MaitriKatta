package com.maitrikatta.api.user;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByPhone(String phone);

    Optional<User> findByEmail(String email);

    /** Locks the row until the transaction ends. Empty when the account has been deleted. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u.id from User u where u.id = :id and u.deletedAt is null")
    Optional<Long> lockById(Long id);

    List<User> findByRole_NameNotAndDeletedAtIsNullOrderById(RoleName role);

    /** Locks everybody with another role than this one until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.role.name <> :role and u.deletedAt is null order by u.id")
    List<User> lockByRoleNot(RoleName role);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndEnabledFalse(String phone);

    boolean existsByRole_NameAndDeletedAtIsNull(RoleName role);
}
