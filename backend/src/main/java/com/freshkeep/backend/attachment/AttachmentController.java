package com.freshkeep.backend.attachment;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/foods/{foodId}/attachments")
public class AttachmentController {

    private final AttachmentService attachmentService;

    public AttachmentController(AttachmentService attachmentService) {
        this.attachmentService = attachmentService;
    }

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

    @GetMapping
    public ResponseEntity<?> getAttachments(
            @PathVariable Long foodId
    ) {
        return ResponseEntity.ok(
                attachmentService.getAttachments(foodId)
        );
    }

    @DeleteMapping("/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(
            @PathVariable Long attachmentId
    ) {
        attachmentService.deleteAttachment(attachmentId);

        return ResponseEntity.noContent().build();
    }
}
