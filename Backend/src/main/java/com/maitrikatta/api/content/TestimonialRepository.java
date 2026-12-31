package com.maitrikatta.api.content;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface TestimonialRepository extends JpaRepository<Testimonial, Long> {

    Page<Testimonial> findByVisibleTrue(Pageable pageable);

    List<Testimonial> findAllByOrderByDisplayOrderAscIdAsc();

    @Query("select coalesce(min(t.displayOrder), 0) from Testimonial t")
    int firstDisplayOrder();

    @Modifying
    @Query("delete from Testimonial t where t.reviewId = :reviewId")
    void deleteByReviewId(Long reviewId);
}
