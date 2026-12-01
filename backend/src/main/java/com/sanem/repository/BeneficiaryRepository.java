package com.sanem.repository;

import com.sanem.model.entity.Beneficiary;
import jakarta.persistence.QueryHint;
import org.hibernate.jpa.HibernateHints;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.stereotype.Repository;

@Repository
public interface BeneficiaryRepository extends JpaRepository<Beneficiary, Long>, JpaSpecificationExecutor<Beneficiary> {
    @Query("SELECT b FROM Beneficiary b WHERE b.beneficiaryId = :id AND b.deletedAt IS NULL")
    java.util.Optional<Beneficiary> findById(@org.springframework.data.repository.query.Param("id") Long id);

    /**
     * RNF12: busca pelo índice cego do documento (inclui excluídos, como a antiga restrição UNIQUE).
     * Flush COMMIT: a verificação de CPF duplicado roda antes de gravar a entidade alterada; sem isso o
     * Hibernate faria auto-flush e a restrição do banco estouraria antes da mensagem amigável.
     */
    @QueryHints(@QueryHint(name = HibernateHints.HINT_FLUSH_MODE, value = "COMMIT"))
    java.util.Optional<Beneficiary> findFirstByCpfHash(String cpfHash);
}
