package com.aruclinic.service;

import com.aruclinic.entity.Receptionist;
import java.util.List;
import java.util.Optional;

public interface ReceptionistService {
    List<Receptionist> findAll();
    Optional<Receptionist> findById(Long id);
    Optional<Receptionist> findByUserId(Long userId);
    Receptionist save(Receptionist receptionist);
}
