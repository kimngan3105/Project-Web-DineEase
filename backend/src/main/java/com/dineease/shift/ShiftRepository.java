package com.dineease.shift;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ShiftRepository extends JpaRepository<Shift, Long> {

    @Query("""
            select s from Shift s
            where s.active = true and s.startAt >= :from and s.startAt < :to and (:userId is null or s.userId = :userId)
            order by s.startAt, s.userId
            """)
    List<Shift> findInRange(@Param("from") Instant from, @Param("to") Instant to, @Param("userId") Long userId);

    @Query("""
            select s from Shift s
            where s.active = true and s.userId = :userId and s.id <> :excludeId and s.startAt < :endAt and s.endAt > :startAt
            order by s.startAt
            """)
    List<Shift> findOverlapping(@Param("userId") Long userId, @Param("startAt") Instant startAt, @Param("endAt") Instant endAt,
            @Param("excludeId") Long excludeId);

    Optional<Shift> findByIdAndActiveTrue(Long id);
}
