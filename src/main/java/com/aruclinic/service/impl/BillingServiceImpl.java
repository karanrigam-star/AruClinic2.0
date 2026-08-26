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

    @Autowired
    @org.springframework.context.annotation.Lazy
    private AppointmentRepository appointmentRepository;

    @Autowired
    private com.aruclinic.service.NotificationService notificationService;

    @Autowired
    private UserRepository userRepository;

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
        return createBillWithAppointment(patientId, doctorId, null, tax, items);
    }

    @Override
    @Transactional
    public Bill createBillWithAppointment(Long patientId, Long doctorId, Long appointmentId, BigDecimal tax, List<BillItem> items) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new RuntimeException("Patient not found"));
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new RuntimeException("Doctor not found"));

        Appointment appointment = null;
        if (appointmentId != null) {
            appointment = appointmentRepository.findById(appointmentId).orElse(null);
            
            // Prevent duplicate invoice creation for the same visit slot
            boolean invoiceExists = billRepository.findAll().stream().anyMatch(b ->
                    b.getAppointment() != null && b.getAppointment().getId().equals(appointmentId) &&
                    !"CANCELLED".equalsIgnoreCase(b.getStatus())
            );
            if (invoiceExists) {
                throw new RuntimeException("An invoice has already been generated for this visit slot. Duplicate invoice creation is blocked.");
            }
        }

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
        bill.setAppointment(appointment);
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
        return payWithMethod(billId, "ONLINE", "DIRECT_PAY");
    }

    @Override
    @Transactional
    public Bill payWithMethod(Long billId, String paymentMethod, String transactionRef) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        if ("PAID".equalsIgnoreCase(bill.getStatus())) {
            throw new RuntimeException("This invoice has already been paid and cleared.");
        }

        bill.setPaymentMethod(paymentMethod);
        bill.setPaymentTransactionRef(transactionRef);

        if ("CASH".equalsIgnoreCase(paymentMethod)) {
            bill.setStatus("CASH_PENDING_VERIFICATION");
            billRepository.save(bill);

            // Notify staff about cash payment verification request
            String ptName = (bill.getPatient() != null && bill.getPatient().getUser() != null) ?
                    (bill.getPatient().getUser().getFirstName() + " " + bill.getPatient().getUser().getLastName()) : "Patient";
            String staffMsg = "Cash Payment Action Required: Patient " + ptName + " submitted ₹" + bill.getTotal() + " cash for Invoice #" + bill.getId() + ". Please verify receipt.";

            try {
                userRepository.findAll().forEach(u -> {
                    if (u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName().name().equals("ROLE_ADMIN") || r.getName().name().equals("ROLE_RECEPTIONIST"))) {
                        try { notificationService.sendNotification(u.getId(), staffMsg); } catch (Exception ignored) {}
                    }
                });
            } catch (Exception ignored) {}
        } else {
            // UPI / Instant Payment
            bill.setStatus("PAID");
            billRepository.save(bill);

            String ptName = (bill.getPatient() != null && bill.getPatient().getUser() != null) ?
                    (bill.getPatient().getUser().getFirstName() + " " + bill.getPatient().getUser().getLastName()) : "Patient";
            String msg = "Payment Confirmed! Patient " + ptName + " cleared Invoice #" + bill.getId() + " (₹" + bill.getTotal() + ") via UPI.";

            if (bill.getPatient() != null && bill.getPatient().getUser() != null) {
                try { notificationService.sendNotification(bill.getPatient().getUser().getId(), "Payment Successful! Your invoice #" + bill.getId() + " (₹" + bill.getTotal() + ") has been paid via UPI."); } catch (Exception ignored) {}
            }
            try {
                userRepository.findAll().forEach(u -> {
                    if (u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getName().name().equals("ROLE_ADMIN") || r.getName().name().equals("ROLE_RECEPTIONIST"))) {
                        try { notificationService.sendNotification(u.getId(), msg); } catch (Exception ignored) {}
                    }
                });
            } catch (Exception ignored) {}
        }

        return bill;
    }

    @Override
    @Transactional
    public Bill verifyCashPayment(Long billId) {
        Bill bill = billRepository.findById(billId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        bill.setStatus("PAID");
        if (bill.getPaymentTransactionRef() == null || bill.getPaymentTransactionRef().isBlank()) {
            bill.setPaymentTransactionRef("CASH_VERIFIED_BY_RECEPTIONIST");
        }
        Bill saved = billRepository.save(bill);

        String ptName = (bill.getPatient() != null && bill.getPatient().getUser() != null) ?
                (bill.getPatient().getUser().getFirstName() + " " + bill.getPatient().getUser().getLastName()) : "Patient";

        if (bill.getPatient() != null && bill.getPatient().getUser() != null) {
            try { notificationService.sendNotification(bill.getPatient().getUser().getId(), "Payment Verified! Your cash payment of ₹" + bill.getTotal() + " for Invoice #" + bill.getId() + " has been verified by Front Desk."); } catch (Exception ignored) {}
        }

        return saved;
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
