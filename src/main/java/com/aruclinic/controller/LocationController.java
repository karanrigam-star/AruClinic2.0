package com.aruclinic.controller;

import com.aruclinic.service.LocationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/location")
@CrossOrigin(origins = "*")
public class LocationController {

    @Autowired
    private LocationService locationService;

    @GetMapping("/pincode/{pincode}")
    public ResponseEntity<?> getPincodeDetails(@PathVariable String pincode) {
        LocationService.LocationDetails details = locationService.lookupPincode(pincode);
        return ResponseEntity.ok(details);
    }
}
