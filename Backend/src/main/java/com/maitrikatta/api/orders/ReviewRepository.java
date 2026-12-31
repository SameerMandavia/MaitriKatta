package com.maitrikatta.api.orders;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ReviewRepository extends JpaRepository<Review, Long> {

    @EntityGraph(attributePaths = "order")
    @Query("select r from Review r where :status is null or r.status = :status")
    Page<Review> search(ReviewStatus status, Pageable pageable);

    /** {@code average} is null when there are no reviews. */
    @Query("select new com.maitrikatta.api.orders.ReviewSummary(avg(r.rating), count(r), "
            + "count(case when r.status = com.maitrikatta.api.orders.ReviewStatus.PENDING then 1 end)) from Review r")
    ReviewSummary summarize();

    /** Locks the review until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Review r where r.id = :id")
    Optional<Review> findForUpdate(Long id);

    /** Removes the quotes on the landing page that came from this customer's reviews. */
    @Modifying
    @Query(nativeQuery = true, value = "DELETE t FROM testimonials t JOIN reviews r ON r.id = t.review_id "
            + "WHERE r.user_id = :userId")
    void deleteTestimonialsOf(Long userId);

    /** Keeps the stars, which say nothing about the person. */
    @Modifying
    @Query("update Review r set r.comment = null where r.userId = :userId")
    void deleteCommentsOf(Long userId);
}
