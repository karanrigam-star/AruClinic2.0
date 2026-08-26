package com.aruclinic.util;

import org.springframework.stereotype.Component;

@Component
public class SmsUtil {

    public void sendSms(String mobileNumber, String message) {
        System.out.println("====== [REAL-TIME SMS DISPATCH] ======");
        System.out.println("Recipient Mobile: " + mobileNumber);
        System.out.println("Content: " + message);
        System.out.println("=======================================");
    }
}
