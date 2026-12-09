package com.freshkeep.backend.attachment;

import com.freshkeep.backend.attachment.dto.AttachmentResponse;
import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.logging.Level;
import java.util.logging.Logger;

@Service
@Transactional
public class AttachmentService {

    private final AttachmentRepository attachmentRepository;
    private final FoodRepository foodRepository;

    private static final String UPLOAD_DIR = "uploads";
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    private static final Logger logger =
            Logger.getLogger(AttachmentService.class.getName());

    public AttachmentService(
            AttachmentRepository attachmentRepository,
            FoodRepository foodRepository
    ) {
        this.attachmentRepository = attachmentRepository;
        this.foodRepository = foodRepository;
    }

    // 첨부파일 업로드
    public Attachment uploadAttachment(Long foodId, MultipartFile file) {

        Food food = foodRepository.findById(foodId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Food not found: " + foodId
                        ));

        validateFile(file);

        Path filePath = null;

        try {
            Path uploadPath = Paths.get(UPLOAD_DIR)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

            // 파일명에서 경로 정보를 제거
            String originalName = file.getOriginalFilename();

            if (originalName == null || originalName.isBlank()) {
                throw new IllegalArgumentException("Invalid file name");
            }

            originalName = originalName.replace('\\', '/');

            originalName = originalName.substring(
                    originalName.lastIndexOf('/') + 1
            );

            if (originalName.isBlank()) {
                throw new IllegalArgumentException("Invalid file name");
            }

            String extension = getExtension(originalName);

            // 실제 파일 내용 검증
            validateImageContent(file, extension);

            // 저장 파일명은 UUID로 생성
            String storedName = UUID.randomUUID() + extension;

            filePath = uploadPath.resolve(storedName);

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, filePath);
            }

            Attachment attachment = new Attachment(
                    food,
                    originalName,
                    storedName,
                    filePath.toString(),
                    file.getContentType(),
                    file.getSize()
            );

            // DB 저장 및 즉시 반영
            Attachment savedAttachment =
                    attachmentRepository.saveAndFlush(attachment);

            Path savedFilePath = filePath;

            // DB 트랜잭션이 롤백되면 실제 파일도 정리
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCompletion(int status) {
                            if (status != STATUS_COMMITTED) {
                                deleteFileQuietly(savedFilePath);
                            }
                        }
                    }
            );

            return savedAttachment;

        } catch (IOException | RuntimeException e) {

            // 파일 처리 또는 DB 저장 실패 시 파일 정리
            if (filePath != null) {
                deleteFileQuietly(filePath);
            }

            throw new RuntimeException("File upload failed", e);
        }
    }

    // 파일 기본 검증
    private void validateFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }

        String contentType = file.getContentType();

        if (contentType == null ||
                !(contentType.equals("image/jpeg") ||
                        contentType.equals("image/png"))) {
            throw new IllegalArgumentException(
                    "Only JPG and PNG files are allowed"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "File size must be 10MB or less"
            );
        }
    }

    // 파일 확장자 검증
    private String getExtension(String fileName) {

        if (fileName == null || !fileName.contains(".")) {
            throw new IllegalArgumentException("Invalid file name");
        }

        String extension = fileName.substring(
                fileName.lastIndexOf(".")
        ).toLowerCase();

        if (!extension.equals(".jpg") &&
                !extension.equals(".jpeg") &&
                !extension.equals(".png")) {
            throw new IllegalArgumentException(
                    "Only JPG and PNG files are allowed"
            );
        }

        return extension;
    }

    // 실제 파일 내용과 확장자 및 MIME 타입 검증
    private void validateImageContent(
            MultipartFile file,
            String extension
    ) throws IOException {

        String contentType = file.getContentType();

        boolean isJpeg = extension.equals(".jpg") ||
                extension.equals(".jpeg");

        if (isJpeg && !contentType.equals("image/jpeg")) {
            throw new IllegalArgumentException(
                    "File extension and content type do not match"
            );
        }

        if (extension.equals(".png") &&
                !contentType.equals("image/png")) {
            throw new IllegalArgumentException(
                    "File extension and content type do not match"
            );
        }

        byte[] header;

        try (InputStream inputStream = file.getInputStream()) {
            header = inputStream.readNBytes(8);
        }

        boolean validJpeg =
                header.length >= 3 &&
                        header[0] == (byte) 0xFF &&
                        header[1] == (byte) 0xD8 &&
                        header[2] == (byte) 0xFF;

        byte[] pngSignature = {
                (byte) 0x89, 0x50, 0x4E, 0x47,
                0x0D, 0x0A, 0x1A, 0x0A
        };

        boolean validPng =
                Arrays.equals(header, pngSignature);

        if (isJpeg && !validJpeg) {
            throw new IllegalArgumentException(
                    "Invalid JPEG file"
            );
        }

        if (extension.equals(".png") && !validPng) {
            throw new IllegalArgumentException(
                    "Invalid PNG file"
            );
        }
    }

    // 첨부파일 목록 조회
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

    // 첨부파일 삭제
    public void deleteAttachment(Long foodId, Long attachmentId) {

        Attachment attachment = attachmentRepository
                .findByIdAndFoodId(attachmentId, foodId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Attachment not found: " + attachmentId
                        ));

        Path filePath = Paths.get(attachment.getFilePath());

        // 먼저 DB 삭제를 처리
        attachmentRepository.delete(attachment);

        // DB 트랜잭션이 정상적으로 커밋된 후 실제 파일 삭제
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCompletion(int status) {
                        if (status == STATUS_COMMITTED) {
                            deleteFileQuietly(filePath);
                        }
                    }
                }
        );
    }

    // 파일 삭제 및 오류 기록
    private void deleteFileQuietly(Path filePath) {

        try {
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            logger.log(
                    Level.SEVERE,
                    "Failed to delete attachment file: " + filePath,
                    e
            );
        }
    }
}
