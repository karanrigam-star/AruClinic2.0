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

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadPrescription(#id, authentication)")
    @GetMapping("/{id}")
    public ResponseEntity<Prescription> getPrescriptionById(@PathVariable Long id) {
        return prescriptionService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadPatient(#patientId, authentication)")
    @GetMapping("/patient/{patientId}")
    public List<Prescription> getPrescriptionsByPatient(@PathVariable Long patientId) {
        return prescriptionService.findByPatientId(patientId);
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadDoctor(#doctorId, authentication)")
    @GetMapping("/doctor/{doctorId}")
    public List<Prescription> getPrescriptionsByDoctor(@PathVariable Long doctorId) {
        return prescriptionService.findByDoctorId(doctorId);
    }

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canCreatePrescription(#req, authentication)")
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

    @org.springframework.security.access.prepost.PreAuthorize("@accessGuard.canReadPrescription(#id, authentication)")
    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPrescriptionPdf(@PathVariable Long id) {
        return prescriptionService.findById(id).map(p -> {
            String patientName = (p.getPatient() != null && p.getPatient().getUser() != null) ?
                    (p.getPatient().getUser().getFirstName() + " " + p.getPatient().getUser().getLastName()) : "Patient";
            String doctorName = (p.getDoctor() != null && p.getDoctor().getUser() != null) ?
                    ("Dr. " + p.getDoctor().getUser().getFirstName() + " " + p.getDoctor().getUser().getLastName()) : "Doctor";
            
            StringBuilder medList = new StringBuilder();
            if (p.getItems() != null) {
                p.getItems().forEach(item -> medList.append(item.getMedicineName()).append(" (").append(item.getDosage() != null ? item.getDosage() : "").append(") - ").append(item.getDurationDays()).append(" Days; "));
            }

            java.io.ByteArrayInputStream bis = com.aruclinic.util.PdfHelper.generatePrescriptionPdf(
                    String.valueOf(p.getId()),
                    patientName,
                    doctorName,
                    p.getPrescriptionDate() != null ? p.getPrescriptionDate().toString() : LocalDate.now().toString(),
                    p.getDiagnosis() != null && !p.getDiagnosis().isBlank() ? p.getDiagnosis() : "Clinical Consultation",
                    medList.length() > 0 ? medList.toString() : "Prescribed Medication Advice"
            );

            byte[] pdfBytes;
            try {
                pdfBytes = bis.readAllBytes();
            } catch (Exception e) {
                pdfBytes = new byte[0];
            }

            return ResponseEntity.ok()
                    .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=AruClinic_Prescription_" + id + ".pdf")
                    .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                    .body(pdfBytes);
        }).orElse(ResponseEntity.notFound().build());
    }
}
