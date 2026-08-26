package com.aruclinic.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LocationService {

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final Map<String, LocationDetails> cache = new ConcurrentHashMap<>();

    public LocationService() {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .build();
        this.objectMapper = new ObjectMapper();
    }

    public static class LocationDetails {
        public List<String> cities = new ArrayList<>();
        public String district = "";
        public String state = "";
    }

    private static final Map<String, LocationDetails> AP_PINCODES = new HashMap<>();
    static {
        addAP("791111", List.of("Itanagar", "Arunachal Pradesh Secretariat"), "Papum Pare");
        addAP("791110", List.of("Yupia"), "Papum Pare");
        addAP("791113", List.of("Naharlagun"), "Papum Pare");
        addAP("791102", List.of("Bomdila"), "West Kameng");
        addAP("791104", List.of("Dirang"), "West Kameng");
        addAP("791101", List.of("Bhalukpong"), "West Kameng");
        addAP("791103", List.of("Tawang"), "Tawang");
        addAP("791120", List.of("Pasighat"), "East Siang");
        addAP("791121", List.of("Mebo"), "East Siang");
        addAP("791122", List.of("Yingkiong"), "Upper Siang");
        addAP("791105", List.of("Seppa"), "East Kameng");
        addAP("791112", List.of("Ziro"), "Lower Subansiri");
        addAP("791118", List.of("Palin"), "Kra Daadi");
        addAP("791119", List.of("Koloriang"), "Kurung Kumey");
        addAP("791123", List.of("Along"), "West Siang");
        addAP("791124", List.of("Basar"), "Lepa Rada");
        addAP("791117", List.of("Daporijo"), "Upper Subansiri");
        addAP("791115", List.of("Sagalee"), "Papum Pare");
        addAP("791114", List.of("Doimukh"), "Papum Pare");
        addAP("792001", List.of("Changlang"), "Changlang");
        addAP("792056", List.of("Miao"), "Changlang");
        addAP("792055", List.of("Jairampur"), "Changlang");
        addAP("792110", List.of("Tezu"), "Lohit");
        addAP("792102", List.of("Khonsa"), "Tirap");
        addAP("792103", List.of("Longding"), "Longding");
        addAP("792104", List.of("Roing"), "Lower Dibang Valley");
        addAP("792105", List.of("Anini"), "Dibang Valley");
        addAP("792120", List.of("Namsai"), "Namsai");
        addAP("792101", List.of("Mahadevpur"), "Namsai");
        addAP("792130", List.of("Hayuliang"), "Anjaw");
    }

    private static void addAP(String pin, List<String> cities, String district) {
        LocationDetails det = new LocationDetails();
        det.cities = new ArrayList<>(cities);
        det.district = district;
        det.state = "Arunachal Pradesh";
        AP_PINCODES.put(pin, det);
    }

    public LocationDetails lookupPincode(String pincode) {
        LocationDetails details = new LocationDetails();
        if (pincode == null) return details;

        String pinClean = pincode.trim();
        if (!pinClean.matches("^\\d{6}$")) return details;

        if (cache.containsKey(pinClean)) {
            return cache.get(pinClean);
        }

        if (AP_PINCODES.containsKey(pinClean)) {
            LocationDetails ld = AP_PINCODES.get(pinClean);
            cache.put(pinClean, ld);
            return ld;
        }

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.postalpincode.in/pincode/" + pinClean))
                    .header("User-Agent", "Mozilla/5.0")
                    .timeout(Duration.ofSeconds(5))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(response.body());
                if (root.isArray() && root.size() > 0) {
                    JsonNode node = root.get(0);
                    if ("Success".equalsIgnoreCase(node.path("Status").asText())) {
                        JsonNode postOffice = node.path("PostOffice");
                        if (postOffice.isArray() && postOffice.size() > 0) {
                            JsonNode firstPO = postOffice.get(0);
                            details.district = firstPO.path("District").asText("");
                            details.state = firstPO.path("State").asText("");

                            for (JsonNode po : postOffice) {
                                String name = po.path("Name").asText("");
                                if (!name.isBlank() && !details.cities.contains(name)) {
                                    details.cities.add(name);
                                }
                            }
                            cache.put(pinClean, details);
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("Pincode API lookup error for " + pinClean + ": " + e.getMessage());
        }

        return details;
    }
}
