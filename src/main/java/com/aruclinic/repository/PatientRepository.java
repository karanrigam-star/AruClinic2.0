package com.aruclinic.repository;

import com.aruclinic.entity.Patient;
import com.aruclinic.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    Optional<Patient> findByUser(User user);
    Optional<Patient> findByUserId(Long userId);

    @Query("SELECT p FROM Patient p LEFT JOIN p.user u WHERE LOWER(p.guestFirstName) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(p.guestLastName) LIKE LOWER(CONCAT('%', :query, '%')) OR p.guestPhone LIKE CONCAT('%', :query, '%') OR LOWER(u.firstName) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(u.lastName) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%')) OR u.mobileNumber LIKE CONCAT('%', :query, '%')")
    List<Patient> searchPatients(@Param("query") String query);
}
