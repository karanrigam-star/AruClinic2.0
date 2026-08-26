package com.aruclinic.controller;

import com.aruclinic.entity.Bill;
import com.aruclinic.entity.BillItem;
import com.aruclinic.service.BillingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    @Autowired
    private BillingService billingService;

    @GetMapping
    public List<Bill> getAllBills() {
        return billingService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Bill> getBillById(@PathVariable Long id) {
        return billingService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/patient/{patientId}")
    public List<Bill> getBillsByPatient(@PathVariable Long patientId) {
        return billingService.findByPatientId(patientId);
    }

    @GetMapping("/doctor/{doctorId}")
    public List<Bill> getBillsByDoctor(@PathVariable Long doctorId) {
        return billingService.findByDoctorId(doctorId);
    }

    @PostMapping
    public ResponseEntity<Bill> createBill(@RequestBody Map<String, Object> req) {
        Long patientId = Long.valueOf(req.get("patientId").toString());
        Long doctorId = Long.valueOf(req.get("doctorId").toString());
        BigDecimal tax = req.containsKey("tax") ? new BigDecimal(req.get("tax").toString()) : BigDecimal.ZERO;

        List<BillItem> items = new ArrayList<>();
        if (req.containsKey("items") && req.get("items") instanceof List) {
            List<Map<String, Object>> itemMaps = (List<Map<String, Object>>) req.get("items");
            for (Map<String, Object> map : itemMaps) {
                items.add(BillItem.builder()
                        .description(map.get("description").toString())
                        .amount(new BigDecimal(map.get("amount").toString()))
                        .build());
            }
        }

        Bill bill = billingService.createBill(patientId, doctorId, tax, items);
        return ResponseEntity.ok(bill);
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<Bill> markAsPaid(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.markAsPaid(id));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Bill> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> req) {
        return ResponseEntity.ok(billingService.updateStatus(id, req.get("status")));
    }
}
