package com.securefiles.repository;

import com.securefiles.entity.FileEntity;
import com.securefiles.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FileRepository extends JpaRepository<FileEntity, Long> {
    List<FileEntity> findByOwnerAndStatus(User owner, FileEntity.FileStatus status);
    Page<FileEntity> findByOwnerAndStatus(User owner, FileEntity.FileStatus status, Pageable pageable);
    Optional<FileEntity> findByStoredName(String storedName);

    @Query("SELECT f FROM FileEntity f WHERE f.owner = :owner AND f.status = 'ACTIVE' AND " +
           "(LOWER(f.originalName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(f.contentType) LIKE LOWER(CONCAT('%', :query, '%')))")
    Page<FileEntity> searchFiles(@Param("owner") User owner, @Param("query") String query, Pageable pageable);

    @Query("SELECT COUNT(f) FROM FileEntity f WHERE f.owner = :owner AND f.status = 'ACTIVE'")
    long countByOwner(@Param("owner") User owner);

    @Query("SELECT SUM(f.size) FROM FileEntity f WHERE f.owner = :owner AND f.status = 'ACTIVE'")
    Long sumSizeByOwner(@Param("owner") User owner);
}
