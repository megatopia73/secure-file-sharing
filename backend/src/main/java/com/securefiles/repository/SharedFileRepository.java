package com.securefiles.repository;

import com.securefiles.entity.SharedFile;
import com.securefiles.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SharedFileRepository extends JpaRepository<SharedFile, Long> {
    Optional<SharedFile> findByShareToken(String shareToken);
    List<SharedFile> findBySharedBy(User sharedBy);
    List<SharedFile> findBySharedWith(User sharedWith);
    List<SharedFile> findByFileId(Long fileId);
    void deleteByFileId(Long fileId);
}
