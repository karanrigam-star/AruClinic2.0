package com.aruclinic.repository;

import com.aruclinic.entity.Role;
import com.aruclinic.entity.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RoleRepository extends JpaRepository<Role, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select r from Role r where r.name = ?1")
    Optional<Role> lockByName(RoleName name);

    Optional<Role> findByName(RoleName name);
}
