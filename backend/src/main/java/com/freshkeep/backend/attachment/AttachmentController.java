package com.freshkeep.backend.attachment;

import com.freshkeep.backend.attachment.dto.AttachmentResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/foods/{foodId}/attachments")
public class AttachmentController {

    private final AttachmentService attachmentService;

    public AttachmentController(AttachmentService attachmentService) {
        this.attachmentService = attachmentService;
    }

    // 첨부파일 업로드
    @PostMapping
    public ResponseEntity<Long> uploadAttachment(
            @PathVariable Long foodId,
            @RequestParam("file") MultipartFile file
    ) {
        Attachment attachment =
                attachmentService.uploadAttachment(foodId, file);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(attachment.getId());
    }

    // 첨부파일 목록 조회
    @GetMapping
    public ResponseEntity<List<AttachmentResponse>> getAttachments(
            @PathVariable Long foodId
    ) {
        return ResponseEntity.ok(
                attachmentService.getAttachments(foodId)
        );
    }

    // 첨부파일 삭제
    @DeleteMapping("/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(
            @PathVariable Long foodId,
            @PathVariable Long attachmentId
    ) {
        attachmentService.deleteAttachment(foodId, attachmentId);

        return ResponseEntity.noContent().build();
    }
}
