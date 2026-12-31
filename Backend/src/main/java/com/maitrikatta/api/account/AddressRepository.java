package com.maitrikatta.api.account;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface AddressRepository extends JpaRepository<Address, Long> {

    List<Address> findByUserIdOrderById(Long userId);

    @Modifying
    @Query("delete from Address a where a.userId = :userId")
    void deleteAllOf(Long userId);
}
