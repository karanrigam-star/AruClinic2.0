package com.aruclinic.service.impl;

import com.aruclinic.entity.Receptionist;
import com.aruclinic.repository.ReceptionistRepository;
import com.aruclinic.service.ReceptionistService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ReceptionistServiceImpl implements ReceptionistService {

    @Autowired
    private ReceptionistRepository receptionistRepository;

    @Override
    public List<Receptionist> findAll() { return receptionistRepository.findAll(); }

    @Override
    public Optional<Receptionist> findById(Long id) { return receptionistRepository.findById(id); }

    @Override
    public Optional<Receptionist> findByUserId(Long userId) { return receptionistRepository.findByUserId(userId); }

    @Override
    public Receptionist save(Receptionist receptionist) { return receptionistRepository.save(receptionist); }
}
