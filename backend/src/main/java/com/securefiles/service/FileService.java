package com.securefiles.service;

import com.securefiles.dto.FileDtos.*;
import com.securefiles.entity.FileEntity;
import com.securefiles.entity.SharedFile;
import com.securefiles.entity.User;
import com.securefiles.exception.BadRequestException;
import com.securefiles.exception.FileStorageException;
import com.securefiles.exception.ResourceNotFoundException;
import com.securefiles.exception.UnauthorizedException;
import com.securefiles.repository.FileRepository;
import com.securefiles.repository.SharedFileRepository;
import com.securefiles.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class FileService {

    private final FileRepository fileRepository;
    private final SharedFileRepository sharedFileRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    @Value("${file.upload.dir}")
    private String uploadDir;

    @Value("${file.allowed-types}")
    private String allowedTypes;

    @Value("${file.max-size}")
    private long maxFileSize;

    @Value("${app.base-url}")
    private String baseUrl;

    @Value("${jwt.share-token-expiration}")
    private long shareTokenExpiration;

    @Transactional
    public FileResponse uploadFile(MultipartFile file, User owner) {
        validateFile(file);
        try {
            Path uploadPath = Paths.get(uploadDir, owner.getUsername());
            Files.createDirectories(uploadPath);

            String originalFilename = StringUtils.cleanPath(Objects.requireNonNull(file.getOriginalFilename()));
            String extension = getFileExtension(originalFilename);
            String storedName = UUID.randomUUID() + (extension.isEmpty() ? "" : "." + extension);
            Path targetPath = uploadPath.resolve(storedName);

            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            String fileHash = computeHash(file.getInputStream());

            FileEntity fileEntity = FileEntity.builder()
                    .originalName(originalFilename)
                    .storedName(storedName)
                    .filePath(targetPath.toString())
                    .contentType(file.getContentType())
                    .size(file.getSize())
                    .fileHash(fileHash)
                    .owner(owner)
                    .status(FileEntity.FileStatus.ACTIVE)
                    .build();

            fileRepository.save(fileEntity);
            log.info("File uploaded: {} by {}", originalFilename, owner.getUsername());
            activityLogService.log(owner, "FILE_UPLOAD", "File", fileEntity.getId().toString(),
                    null, null, "Uploaded: " + originalFilename, true);

            return mapToResponse(fileEntity);
        } catch (IOException e) {
            throw new FileStorageException("Failed to store file: " + e.getMessage(), e);
        }
    }

    public Page<FileResponse> getUserFiles(User owner, String query, Pageable pageable) {
        if (query != null && !query.isBlank()) {
            return fileRepository.searchFiles(owner, query, pageable).map(this::mapToResponse);
        }
        return fileRepository.findByOwnerAndStatus(owner, FileEntity.FileStatus.ACTIVE, pageable).map(this::mapToResponse);
    }

    public Path getFilePath(Long fileId, User requestingUser) {
        FileEntity file = fileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File not found with id: " + fileId));

        if (!file.getOwner().getId().equals(requestingUser.getId())) {
            // Check if shared with this user
            boolean hasAccess = sharedFileRepository.findByFileId(fileId).stream()
                    .anyMatch(sf -> sf.isActive() && !sf.isExpired() &&
                            sf.getSharedWith() != null &&
                            sf.getSharedWith().getId().equals(requestingUser.getId()));
            if (!hasAccess) {
                throw new UnauthorizedException("You don't have access to this file");
            }
        }

        file.setLastAccessed(LocalDateTime.now());
        fileRepository.save(file);
        activityLogService.log(requestingUser, "FILE_DOWNLOAD", "File", fileId.toString(),
                null, null, "Downloaded: " + file.getOriginalName(), true);

        return Paths.get(file.getFilePath());
    }

    public Path getFilePathByToken(String token) {
        SharedFile share = sharedFileRepository.findByShareToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Share link not found or expired"));

        if (!share.isActive() || share.isExpired()) {
            throw new BadRequestException("This share link has expired");
        }
        if (share.isDownloadLimitReached()) {
            throw new BadRequestException("Download limit reached for this share link");
        }

        share.setDownloadCount(share.getDownloadCount() + 1);
        sharedFileRepository.save(share);

        FileEntity file = share.getFile();
        file.setLastAccessed(LocalDateTime.now());
        fileRepository.save(file);

        return Paths.get(file.getFilePath());
    }

    public FileEntity getFileEntityById(Long fileId) {
        return fileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));
    }

    public FileEntity getFileEntityByToken(String token) {
        SharedFile share = sharedFileRepository.findByShareToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Share not found"));
        if (!share.isActive() || share.isExpired()) {
            throw new BadRequestException("Share link expired");
        }
        return share.getFile();
    }

    @Transactional
    public void deleteFile(Long fileId, User requestingUser) {
        FileEntity file = fileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));

        if (!file.getOwner().getId().equals(requestingUser.getId()) &&
                requestingUser.getRole() != User.Role.ADMIN) {
            throw new UnauthorizedException("You cannot delete this file");
        }

        file.setStatus(FileEntity.FileStatus.DELETED);
        fileRepository.save(file);

        try {
            Files.deleteIfExists(Paths.get(file.getFilePath()));
        } catch (IOException e) {
            log.warn("Could not delete physical file: {}", file.getFilePath());
        }

        activityLogService.log(requestingUser, "FILE_DELETE", "File", fileId.toString(),
                null, null, "Deleted: " + file.getOriginalName(), true);
    }

    @Transactional
    public ShareResponse createShareLink(ShareRequest request, User sharedBy) {
        FileEntity file = fileRepository.findById(request.getFileId())
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));

        if (!file.getOwner().getId().equals(sharedBy.getId())) {
            throw new UnauthorizedException("You can only share your own files");
        }

        String token = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        LocalDateTime expiresAt = request.getExpiryHours() != null
                ? LocalDateTime.now().plusHours(request.getExpiryHours()) : null;

        User sharedWithUser = null;
        if (request.getSharedEmail() != null && !request.getSharedEmail().isBlank()) {
            sharedWithUser = userRepository.findByEmail(request.getSharedEmail()).orElse(null);
        }

        SharedFile share = SharedFile.builder()
                .file(file)
                .sharedBy(sharedBy)
                .sharedWith(sharedWithUser)
                .shareToken(token)
                .sharedEmail(request.getSharedEmail())
                .expiresAt(expiresAt)
                .maxDownloads(request.getMaxDownloads())
                .isPublic(request.isPublic())
                .isActive(true)
                .build();

        sharedFileRepository.save(share);
        activityLogService.log(sharedBy, "FILE_SHARE", "File", file.getId().toString(),
                null, null, "Shared with: " + request.getSharedEmail(), true);

        return mapShareToResponse(share);
    }

    public List<ShareResponse> getFileShares(Long fileId, User requestingUser) {
        FileEntity file = fileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));
        if (!file.getOwner().getId().equals(requestingUser.getId())) {
            throw new UnauthorizedException("Not your file");
        }
        return sharedFileRepository.findByFileId(fileId).stream().map(this::mapShareToResponse).toList();
    }

    @Transactional
    public void revokeShare(Long shareId, User requestingUser) {
        SharedFile share = sharedFileRepository.findById(shareId)
                .orElseThrow(() -> new ResourceNotFoundException("Share not found"));
        if (!share.getSharedBy().getId().equals(requestingUser.getId())) {
            throw new UnauthorizedException("You cannot revoke this share");
        }
        share.setActive(false);
        sharedFileRepository.save(share);
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) throw new BadRequestException("File is empty");
        if (file.getSize() > maxFileSize) throw new BadRequestException("File size exceeds 50MB limit");
        String contentType = file.getContentType();
        if (contentType == null || Arrays.stream(allowedTypes.split(","))
                .noneMatch(t -> t.trim().equals(contentType))) {
            throw new BadRequestException("File type not allowed: " + contentType);
        }
    }

    private String getFileExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        return dotIndex >= 0 ? filename.substring(dotIndex + 1) : "";
    }

    private String computeHash(InputStream inputStream) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[8192];
            int read;
            while ((read = inputStream.read(buffer)) != -1) {
                digest.update(buffer, 0, read);
            }
            StringBuilder sb = new StringBuilder();
            for (byte b : digest.digest()) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            return "unknown";
        }
    }

    private FileResponse mapToResponse(FileEntity f) {
        return FileResponse.builder()
                .id(f.getId())
                .originalName(f.getOriginalName())
                .contentType(f.getContentType())
                .size(f.getSize())
                .sizeFormatted(formatSize(f.getSize()))
                .uploadedAt(f.getUploadedAt())
                .lastAccessed(f.getLastAccessed())
                .ownerUsername(f.getOwner().getUsername())
                .encrypted(f.isEncrypted())
                .status(f.getStatus().name())
                .build();
    }

    private ShareResponse mapShareToResponse(SharedFile s) {
        return ShareResponse.builder()
                .id(s.getId())
                .shareToken(s.getShareToken())
                .shareLink(baseUrl + "/files/shared/" + s.getShareToken())
                .sharedEmail(s.getSharedEmail())
                .expiresAt(s.getExpiresAt())
                .maxDownloads(s.getMaxDownloads())
                .downloadCount(s.getDownloadCount())
                .isPublic(s.isPublic())
                .isActive(s.isActive())
                .createdAt(s.getCreatedAt())
                .file(mapToResponse(s.getFile()))
                .build();
    }

    private String formatSize(Long bytes) {
        if (bytes == null) return "0 B";
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return String.format("%.1f KB", bytes / 1024.0);
        if (bytes < 1024 * 1024 * 1024) return String.format("%.1f MB", bytes / (1024.0 * 1024));
        return String.format("%.1f GB", bytes / (1024.0 * 1024 * 1024));
    }
}
