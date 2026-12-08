package com.freshkeep.backend.attachment;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.freshkeep.backend.attachment.dto.AttachmentResponse;
import java.util.List;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
@Transactional
public class AttachmentService {

    private final AttachmentRepository attachmentRepository;
    private final FoodRepository foodRepository;

    private static final String UPLOAD_DIR = "uploads";

    public AttachmentService(
            AttachmentRepository attachmentRepository,
            FoodRepository foodRepository
    ) {
        this.attachmentRepository = attachmentRepository;
        this.foodRepository = foodRepository;
    }

    public Attachment uploadAttachment(Long foodId, MultipartFile file) {

        Food food = foodRepository.findById(foodId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Food not found: " + foodId));

        validateFile(file);

        try {
            Path uploadPath = Paths.get(UPLOAD_DIR)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

            String originalName = file.getOriginalFilename();
            String extension = getExtension(originalName);
            String storedName = UUID.randomUUID() + extension;

            Path filePath = uploadPath.resolve(storedName);
            Files.copy(file.getInputStream(), filePath);

            Attachment attachment = new Attachment(
                    food,
                    originalName,
                    storedName,
                    filePath.toString(),
                    file.getContentType(),
                    file.getSize()
            );

            return attachmentRepository.save(attachment);

        } catch (IOException e) {
            throw new RuntimeException("File upload failed", e);
        }
    }

    private void validateFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }

        String contentType = file.getContentType();

        if (contentType == null ||
                !(contentType.equals("image/jpeg") ||
                        contentType.equals("image/png"))) {
            throw new IllegalArgumentException("Only JPG and PNG files are allowed");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException("File size must be 10MB or less");
        }
    }

    private String getExtension(String fileName) {

        if (fileName == null || !fileName.contains(".")) {
            throw new IllegalArgumentException("Invalid file name");
        }

        return fileName.substring(fileName.lastIndexOf("."));
    }

    @Transactional(readOnly = true)
    public List<AttachmentResponse> getAttachments(Long foodId) {

        if (!foodRepository.existsById(foodId)) {
            throw new EntityNotFoundException(
                    "Food not found: " + foodId
            );
        }

        return attachmentRepository.findByFoodId(foodId)
                .stream()
                .map(AttachmentResponse::new)
                .toList();
    }

    public void deleteAttachment(Long attachmentId) {

        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Attachment not found: " + attachmentId
                        ));

        try {
            Path filePath = Paths.get(attachment.getFilePath());
            Files.deleteIfExists(filePath);

            attachmentRepository.delete(attachment);

        } catch (IOException e) {
            throw new RuntimeException("File deletion failed", e);
        }
    }
}

