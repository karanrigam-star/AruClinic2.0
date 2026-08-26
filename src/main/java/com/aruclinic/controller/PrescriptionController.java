package com.aruclinic.controller;

import com.aruclinic.entity.Prescription;
import com.aruclinic.entity.PrescriptionItem;
import com.aruclinic.service.PrescriptionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionService prescriptionService;

    @GetMapping
    public List<Prescription> getAllPrescriptions() {
        return prescriptionService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Prescription> getPrescriptionById(@PathVariable Long id) {
        return prescriptionService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/patient/{patientId}")
    public List<Prescription> getPrescriptionsByPatient(@PathVariable Long patientId) {
        return prescriptionService.findByPatientId(patientId);
    }

    @GetMapping("/doctor/{doctorId}")
    public List<Prescription> getPrescriptionsByDoctor(@PathVariable Long doctorId) {
        return prescriptionService.findByDoctorId(doctorId);
    }

    @PostMapping
    public ResponseEntity<Prescription> createPrescription(@RequestBody Map<String, Object> req) {
        Long patientId = Long.valueOf(req.get("patientId").toString());
        Long doctorId = Long.valueOf(req.get("doctorId").toString());
        LocalDate prescriptionDate = req.containsKey("prescriptionDate") && req.get("prescriptionDate") != null ?
                LocalDate.parse(req.get("prescriptionDate").toString()) : LocalDate.now();

        String symptoms = req.containsKey("symptoms") ? (String) req.get("symptoms") : "";
        String diagnosis = req.containsKey("diagnosis") ? (String) req.get("diagnosis") : "";
        String advice = req.containsKey("advice") ? (String) req.get("advice") : "";
        LocalDate followUpDate = req.containsKey("followUpDate") && req.get("followUpDate") != null ?
                LocalDate.parse(req.get("followUpDate").toString()) : null;

        List<PrescriptionItem> items = new ArrayList<>();
        if (req.containsKey("items") && req.get("items") instanceof List) {
            List<Map<String, Object>> itemMaps = (List<Map<String, Object>>) req.get("items");
            for (Map<String, Object> map : itemMaps) {
                items.add(PrescriptionItem.builder()
                        .medicineName(map.get("medicineName").toString())
                        .dosage(map.containsKey("dosage") ? map.get("dosage").toString() : "")
                        .durationDays(map.containsKey("durationDays") ? Integer.valueOf(map.get("durationDays").toString()) : 5)
                        .build());
            }
        }

        Prescription prescription = prescriptionService.createPrescription(
                patientId, doctorId, prescriptionDate, symptoms, diagnosis, advice, followUpDate, items
        );

        return ResponseEntity.ok(prescription);
    }
}
