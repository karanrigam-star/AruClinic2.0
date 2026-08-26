package com.aruclinic.service.impl;

import com.aruclinic.entity.*;
import com.aruclinic.repository.*;
import com.aruclinic.service.BillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class BillingServiceImpl implements BillingService {

    @Autowired
    private BillRepository billRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Override
    public List<Bill> findAll() { return billRepository.findAll(); }

    @Override
    public Optional<Bill> findById(Long id) { return billRepository.findById(id); }

    @Override
    public List<Bill> findByPatientId(Long patientId) { return billRepository.findByPatientId(patientId); }

    @Override
    public List<Bill> findByDoctorId(Long doctorId) { return billRepository.findByDoctorId(doctorId); }

    @Override
    @Transactional
    public Bill createBill(Long patientId, Long doctorId, BigDecimal tax, List<BillItem> items) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found"));
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new RuntimeException("Doctor not found"));

        BigDecimal subtotal = BigDecimal.ZERO;
        if (items != null) {
            for (BillItem item : items) {
                if (item.getAmount() != null) {
                    subtotal = subtotal.add(item.getAmount());
                }
            }
        }

        BigDecimal taxAmount = tax != null ? tax : BigDecimal.ZERO;
        BigDecimal total = subtotal.add(taxAmount);

        Bill bill = new Bill();
        bill.setPatient(patient);
        bill.setDoctor(doctor);
        bill.setAmount(subtotal);
        bill.setTax(taxAmount);
        bill.setTotal(total);
        bill.setInvoiceDate(LocalDate.now());
        bill.setStatus("UNPAID");

        if (items != null) {
            for (BillItem item : items) {
                item.setBill(bill);
            }
            bill.setItems(items);
        }

        return billRepository.save(bill);
    }

    @Override
    @Transactional
    public Bill markAsPaid(Long billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));
        bill.setStatus("PAID");
        return billRepository.save(bill);
    }

    @Override
    @Transactional
    public Bill updateStatus(Long billId, String status) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));
        bill.setStatus(status);
        return billRepository.save(bill);
    }
}
