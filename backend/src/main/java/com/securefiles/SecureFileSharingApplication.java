package com.securefiles;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Secure File Sharing & Document Management System
 * Created by: Ronit Sharma, Vivek Jaglan, Vidhan Tyagi
 */
@SpringBootApplication
@EnableScheduling
public class SecureFileSharingApplication {
    public static void main(String[] args) {
        SpringApplication.run(SecureFileSharingApplication.class, args);
    }
}
