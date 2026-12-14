package com.freshkeep.backend.attachment.dto;

import com.freshkeep.backend.attachment.Attachment;

import java.time.LocalDateTime;

public class AttachmentResponse {

    private Long id;
    private String originalName;
    private String contentType;
    private Long fileSize;
    private LocalDateTime createdAt;
    private String imageUrl;

    public AttachmentResponse(Attachment attachment) {
        this.id = attachment.getId();
        this.originalName = attachment.getOriginalName();
        this.contentType = attachment.getContentType();
        this.fileSize = attachment.getFileSize();
        this.createdAt = attachment.getCreatedAt();
        this.imageUrl = "/uploads/" + attachment.getStoredName();
    }

    public Long getId() {
        return id;
    }

    public String getOriginalName() {
        return originalName;
    }

    public String getContentType() {
        return contentType;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getImageUrl() {
        return imageUrl;
    }
}