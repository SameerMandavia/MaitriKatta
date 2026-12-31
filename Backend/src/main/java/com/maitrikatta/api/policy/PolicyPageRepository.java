package com.maitrikatta.api.policy;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface PolicyPageRepository extends JpaRepository<PolicyPage, Long> {

    Optional<PolicyPage> findBySlug(String slug);
}
