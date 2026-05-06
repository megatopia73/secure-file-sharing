package com.securefiles.dto;

import com.securefiles.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class UserDtos {

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class UserResponse {
        private Long id;
        private String username;
        private String email;
        private String role;
        private String firstName;
        private String lastName;
        private boolean enabled;
        private LocalDateTime createdAt;
        private long fileCount;
        private Long totalStorageUsed;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class UpdateRoleRequest {
        private User.Role role;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class UpdateProfileRequest {
        private String firstName;
        private String lastName;
        private String email;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class ApiResponse {
        private boolean success;
        private String message;
        private Object data;
    }
}
