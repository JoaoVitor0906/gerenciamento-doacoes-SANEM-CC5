package com.sanem.repository;

import com.sanem.model.entity.AppUser;
import com.sanem.model.enums.Status;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface AppUserRepository extends JpaRepository<AppUser, Long>, JpaSpecificationExecutor<AppUser> {
    Optional<AppUser> findByLogin(String login);

    Optional<AppUser> findByLoginIgnoreCase(String login);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    Optional<AppUser> findByLoginAndDeletedAtIsNull(String login);

    Optional<AppUser> findByLoginIgnoreCaseAndDeletedAtIsNull(String login);

    Optional<AppUser> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    /** Usuários ativos e não excluídos cujo perfil (case-insensitive) está na lista informada (em minúsculas). */
    @Query("SELECT u FROM AppUser u WHERE u.status = :status AND u.deletedAt IS NULL " +
           "AND u.profile.deletedAt IS NULL AND LOWER(u.profile.name) IN :profileNames")
    List<AppUser> findActiveByProfileNames(@Param("status") Status status,
                                           @Param("profileNames") Collection<String> profileNames);
}
