package com.aruclinic.service;

import com.aruclinic.entity.Bill;
import com.aruclinic.entity.BillItem;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BillingService {
    List<Bill> findAll();
    Optional<Bill> findById(Long id);
    List<Bill> findByPatientId(Long patientId);
    List<Bill> findByDoctorId(Long doctorId);
    Bill createBill(Long patientId, Long doctorId, BigDecimal tax, List<BillItem> items);
    Bill createBillWithAppointment(Long patientId, Long doctorId, Long appointmentId, BigDecimal tax, List<BillItem> items);
    Bill markAsPaid(Long billId);
    Bill payWithMethod(Long billId, String paymentMethod, String transactionRef);
    Bill verifyCashPayment(Long billId);
    Bill updateStatus(Long billId, String status);
}
