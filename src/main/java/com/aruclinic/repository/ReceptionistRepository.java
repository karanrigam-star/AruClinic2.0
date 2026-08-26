package com.aruclinic.repository;

import com.aruclinic.entity.Receptionist;
import com.aruclinic.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ReceptionistRepository extends JpaRepository<Receptionist, Long> {
    Optional<Receptionist> findByUser(User user);
    Optional<Receptionist> findByUserId(Long userId);
}
