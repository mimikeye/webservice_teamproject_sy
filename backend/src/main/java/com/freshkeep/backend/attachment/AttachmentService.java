package com.freshkeep.backend.attachment;

import com.freshkeep.backend.attachment.dto.AttachmentResponse;
import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import com.freshkeep.backend.member.Member;
import com.freshkeep.backend.member.MemberRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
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
    private final MemberRepository memberRepository;

    private static final String UPLOAD_DIR = "uploads";
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    private static final Logger logger =
            Logger.getLogger(AttachmentService.class.getName());

    public AttachmentService(
            AttachmentRepository attachmentRepository,
            FoodRepository foodRepository,
            MemberRepository memberRepository
    ) {
        this.attachmentRepository = attachmentRepository;
        this.foodRepository = foodRepository;
        this.memberRepository = memberRepository;
    }

    public Attachment uploadAttachment(Long foodId, MultipartFile file) {

        Food food = findFood(foodId);

        validateFile(file);

        Path filePath = null;

        try {
            Path uploadPath = Paths.get(UPLOAD_DIR)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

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

            validateImageContent(file, extension);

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

            Attachment savedAttachment =
                    attachmentRepository.saveAndFlush(attachment);

            Path savedFilePath = filePath;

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

        } catch (IOException e) {

            if (filePath != null) {
                deleteFileQuietly(filePath);
            }

            throw new RuntimeException("File upload failed", e);

        } catch (RuntimeException e) {

            if (filePath != null) {
                deleteFileQuietly(filePath);
            }

            throw e;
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

    @Transactional(readOnly = true)
    public List<AttachmentResponse> getAttachments(Long foodId) {

        findFood(foodId);

        return attachmentRepository.findByFoodId(foodId)
                .stream()
                .map(AttachmentResponse::new)
                .toList();
    }

    public void deleteAttachment(Long foodId, Long attachmentId) {

        findFood(foodId);

        Attachment attachment = attachmentRepository
                .findByIdAndFoodId(attachmentId, foodId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Attachment not found: " + attachmentId
                        ));

        Path filePath = Paths.get(attachment.getFilePath());

        attachmentRepository.delete(attachment);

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

    private Member findCurrentMember() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String username = authentication.getName();

        return memberRepository.findByUsername(username)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Member not found: " + username
                        )
                );
    }

    private Food findFood(Long foodId) {

        Long memberId = findCurrentMember().getId();

        return foodRepository.findByIdAndMemberId(foodId, memberId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Food not found: " + foodId
                        )
                );
    }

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
