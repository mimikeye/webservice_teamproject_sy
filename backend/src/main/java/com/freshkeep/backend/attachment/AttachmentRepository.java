package com.freshkeep.backend.attachment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {

    List<Attachment> findByFoodId(Long foodId);

    Optional<Attachment> findByIdAndFoodId(Long attachmentId, Long foodId);
}
