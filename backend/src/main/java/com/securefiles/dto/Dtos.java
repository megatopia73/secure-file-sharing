package com.securefiles.dto;

import com.securefiles.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

// ===== AUTH DTOs =====

@Data
class RegisterRequest {
    @NotBlank @Size(min = 3, max = 50) public String username;
    @NotBlank @Email public String email;
    @NotBlank @Size(min = 6, max = 100) public String password;
    public String firstName;
    public String lastName;
}

@Data
class LoginRequest {
    @NotBlank public String usernameOrEmail;
    @NotBlank public String password;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class AuthResponse {
    public String token;
    public String tokenType = "Bearer";
    public String username;
    public String email;
    public String role;
    public String firstName;
    public String lastName;
}

// ===== FILE DTOs =====

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class FileResponse {
    public Long id;
    public String originalName;
    public String contentType;
    public Long size;
    public String sizeFormatted;
    public LocalDateTime uploadedAt;
    public LocalDateTime lastAccessed;
    public String ownerUsername;
    public boolean encrypted;
    public String status;
}

// ===== SHARE DTOs =====

@Data
class ShareRequest {
    public Long fileId;
    public String sharedEmail;
    public Integer expiryHours;
    public Integer maxDownloads;
    public boolean isPublic;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class ShareResponse {
    public Long id;
    public String shareToken;
    public String shareLink;
    public String sharedEmail;
    public LocalDateTime expiresAt;
    public Integer maxDownloads;
    public int downloadCount;
    public boolean isPublic;
    public boolean isActive;
    public LocalDateTime createdAt;
    public FileResponse file;
}

// ===== USER DTOs =====

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class UserResponse {
    public Long id;
    public String username;
    public String email;
    public String role;
    public String firstName;
    public String lastName;
    public boolean enabled;
    public LocalDateTime createdAt;
    public long fileCount;
    public Long totalStorageUsed;
}

@Data
class UpdateRoleRequest {
    public User.Role role;
}

@Data
class ApiResponse {
    public boolean success;
    public String message;
    public Object data;

    public ApiResponse(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    public ApiResponse(boolean success, String message, Object data) {
        this.success = success;
        this.message = message;
        this.data = data;
    }
}
