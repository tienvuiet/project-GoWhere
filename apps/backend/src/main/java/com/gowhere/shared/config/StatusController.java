package com.gowhere.shared.config;

import com.gowhere.shared.response.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StatusController {
    @GetMapping("/api/v1/status")
    ApiResponse<Status> status() {
        return ApiResponse.success(new Status("UP"));
    }

    record Status(String status) {}
}
