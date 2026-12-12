package com.dineease.voucher;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VoucherRepository extends JpaRepository<Voucher, Long> {

    Optional<Voucher> findByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Voucher v where v.code = :code")
    Optional<Voucher> lockByCode(@Param("code") String code);

    List<Voucher> findByActiveTrue();

    @Query(value = "select voucher_id, count(*) from orders where voucher_id is not null and status <> 'CANCELLED' group by voucher_id",
            nativeQuery = true)
    List<Object[]> countUses();
}
