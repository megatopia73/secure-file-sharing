package com.securefiles.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class FileDtos {

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class FileResponse {
        private Long id;
        private String originalName;
        private String contentType;
        private Long size;
        private String sizeFormatted;
        private LocalDateTime uploadedAt;
        private LocalDateTime lastAccessed;
        private String ownerUsername;
        private boolean encrypted;
        private String status;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class ShareRequest {
        private Long fileId;
        private String sharedEmail;
        private Integer expiryHours;
        private Integer maxDownloads;
        private boolean isPublic;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class ShareResponse {
        private Long id;
        private String shareToken;
        private String shareLink;
        private String sharedEmail;
        private LocalDateTime expiresAt;
        private Integer maxDownloads;
        private int downloadCount;
        private boolean isPublic;
        private boolean isActive;
        private LocalDateTime createdAt;
        private FileResponse file;
    }
}
