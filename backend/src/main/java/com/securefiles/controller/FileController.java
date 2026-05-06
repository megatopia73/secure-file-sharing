package com.securefiles.controller;

import com.securefiles.dto.FileDtos.*;
import com.securefiles.entity.FileEntity;
import com.securefiles.entity.User;
import com.securefiles.service.FileService;
import com.securefiles.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.MalformedURLException;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/files")
@RequiredArgsConstructor
public class FileController {

    private final FileService fileService;
    private final UserService userService;

    @PostMapping("/upload")
    public ResponseEntity<FileResponse> uploadFile(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(fileService.uploadFile(file, user));
    }

    @GetMapping
    public ResponseEntity<Page<FileResponse>> getMyFiles(
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        PageRequest pageable = PageRequest.of(page, size, Sort.by("uploadedAt").descending());
        return ResponseEntity.ok(fileService.getUserFiles(user, query, pageable));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadFile(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) throws MalformedURLException {
        User user = userService.getCurrentUser(userDetails.getUsername());
        Path filePath = fileService.getFilePath(id, user);
        FileEntity fileEntity = fileService.getFileEntityById(id);

        Resource resource = new UrlResource(filePath.toUri());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(fileEntity.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + fileEntity.getOriginalName() + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/preview")
    public ResponseEntity<Resource> previewFile(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) throws MalformedURLException {
        User user = userService.getCurrentUser(userDetails.getUsername());
        Path filePath = fileService.getFilePath(id, user);
        FileEntity fileEntity = fileService.getFileEntityById(id);

        Resource resource = new UrlResource(filePath.toUri());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(fileEntity.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + fileEntity.getOriginalName() + "\"")
                .body(resource);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFile(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        fileService.deleteFile(id, user);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/share")
    public ResponseEntity<ShareResponse> shareFile(
            @RequestBody ShareRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(fileService.createShareLink(request, user));
    }

    @GetMapping("/{id}/shares")
    public ResponseEntity<List<ShareResponse>> getFileShares(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        return ResponseEntity.ok(fileService.getFileShares(id, user));
    }

    @DeleteMapping("/share/{shareId}")
    public ResponseEntity<Void> revokeShare(
            @PathVariable Long shareId,
            @AuthenticationPrincipal UserDetails userDetails) {
        User user = userService.getCurrentUser(userDetails.getUsername());
        fileService.revokeShare(shareId, user);
        return ResponseEntity.noContent().build();
    }

    // Public shared file endpoints
    @GetMapping("/shared/{token}/download")
    public ResponseEntity<Resource> downloadShared(@PathVariable String token) throws MalformedURLException {
        Path filePath = fileService.getFilePathByToken(token);
        FileEntity fileEntity = fileService.getFileEntityByToken(token);

        Resource resource = new UrlResource(filePath.toUri());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(fileEntity.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + fileEntity.getOriginalName() + "\"")
                .body(resource);
    }

    @GetMapping("/shared/{token}/info")
    public ResponseEntity<FileResponse> getSharedFileInfo(@PathVariable String token) {
        FileEntity fileEntity = fileService.getFileEntityByToken(token);
        return ResponseEntity.ok(FileResponse.builder()
                .id(fileEntity.getId())
                .originalName(fileEntity.getOriginalName())
                .contentType(fileEntity.getContentType())
                .size(fileEntity.getSize())
                .build());
    }
}
