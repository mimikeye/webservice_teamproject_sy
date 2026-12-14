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
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class AttachmentService {

    private final AttachmentRepository attachmentRepository;
    private final FoodRepository foodRepository;
    private final MemberRepository memberRepository;

    private static final String UPLOAD_DIR =
            System.getenv().getOrDefault("UPLOAD_DIR", "uploads");    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    public AttachmentService(
            AttachmentRepository attachmentRepository,
            FoodRepository foodRepository,
            MemberRepository memberRepository
    ) {
        this.attachmentRepository = attachmentRepository;
        this.foodRepository = foodRepository;
        this.memberRepository = memberRepository;
    }

    // 첨부파일 업로드 및 기존 사진 교체
    public Attachment uploadAttachment(Long foodId, MultipartFile file) {

        Food food = findFood(foodId);

        validateFile(file);

        // 기존 첨부파일 조회
        List<Attachment> existingAttachments =
                attachmentRepository.findByFoodId(foodId);

        Path filePath = null;

        try {

            Path uploadPath = Paths.get(UPLOAD_DIR)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(uploadPath);

            String originalName = file.getOriginalFilename();

            if (originalName == null || originalName.isBlank()) {
                throw new IllegalArgumentException(
                        "파일 이름이 올바르지 않습니다."
                );
            }

            // 파일명에서 경로 정보 제거
            originalName = Paths.get(originalName)
                    .getFileName()
                    .toString();

            String extension = getExtension(originalName);

            // 실제 이미지 내용 검증
            validateImageContent(file, extension);

            // 중복되지 않는 파일명 생성
            String storedName = UUID.randomUUID() + extension;

            filePath = uploadPath.resolve(storedName);

            // 실제 파일 저장
            file.transferTo(filePath.toFile());

            // 새 첨부파일 엔티티 생성
            Attachment attachment = new Attachment(
                    food,
                    originalName,
                    storedName,
                    filePath.toString(),
                    file.getContentType(),
                    file.getSize()
            );

            // DB에 새 첨부파일 저장
            Attachment savedAttachment =
                    attachmentRepository.saveAndFlush(attachment);

            // DB 트랜잭션이 롤백되면 새 파일도 삭제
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

            // 기존 첨부파일 DB 삭제
            for (Attachment existing : existingAttachments) {
                attachmentRepository.delete(existing);
            }

            // DB 커밋이 완료된 경우에만 기존 파일 삭제
            if (!existingAttachments.isEmpty()) {

                TransactionSynchronizationManager.registerSynchronization(
                        new TransactionSynchronization() {

                            @Override
                            public void afterCompletion(int status) {

                                if (status == STATUS_COMMITTED) {

                                    for (Attachment existing : existingAttachments) {

                                        Path oldFilePath = Paths.get(
                                                existing.getFilePath()
                                        );

                                        deleteFileQuietly(oldFilePath);
                                    }
                                }
                            }
                        }
                );
            }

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

    // 파일 기본 검증
    private void validateFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "업로드할 파일을 선택해주세요."
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "파일 크기는 10MB를 초과할 수 없습니다."
            );
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException(
                    "파일 이름이 올바르지 않습니다."
            );
        }

        String extension = getExtension(originalName);

        if (!extension.equals(".jpg")
                && !extension.equals(".jpeg")
                && !extension.equals(".png")) {

            throw new IllegalArgumentException(
                    "JPG, JPEG, PNG 파일만 업로드할 수 있습니다."
            );
        }

        String contentType = file.getContentType();

        if (contentType == null
                || (!contentType.equals("image/jpeg")
                && !contentType.equals("image/png"))) {

            throw new IllegalArgumentException(
                    "이미지 파일만 업로드할 수 있습니다."
            );
        }
    }

    // 파일 확장자 검증
    private String getExtension(String fileName) {

        if (fileName == null || !fileName.contains(".")) {
            throw new IllegalArgumentException(
                    "파일 확장자가 올바르지 않습니다."
            );
        }

        String extension = fileName.substring(
                fileName.lastIndexOf(".")
        ).toLowerCase();

        return extension;
    }

    // 실제 파일 내용과 확장자 및 MIME 타입 검증
    private void validateImageContent(
            MultipartFile file,
            String extension
    ) {

        try {

            byte[] bytes = file.getBytes();

            if (bytes.length < 8) {
                throw new IllegalArgumentException(
                        "올바른 이미지 파일이 아닙니다."
                );
            }

            boolean isJpg =
                    (bytes[0] & 0xFF) == 0xFF
                            && (bytes[1] & 0xFF) == 0xD8
                            && (bytes[2] & 0xFF) == 0xFF;

            boolean isPng =
                    (bytes[0] & 0xFF) == 0x89
                            && (bytes[1] & 0xFF) == 0x50
                            && (bytes[2] & 0xFF) == 0x4E
                            && (bytes[3] & 0xFF) == 0x47
                            && (bytes[4] & 0xFF) == 0x0D
                            && (bytes[5] & 0xFF) == 0x0A
                            && (bytes[6] & 0xFF) == 0x1A
                            && (bytes[7] & 0xFF) == 0x0A;

            if (extension.equals(".jpg")
                    || extension.equals(".jpeg")) {

                if (!isJpg) {
                    throw new IllegalArgumentException(
                            "JPG 파일 내용이 올바르지 않습니다."
                    );
                }

            } else if (extension.equals(".png")) {

                if (!isPng) {
                    throw new IllegalArgumentException(
                            "PNG 파일 내용이 올바르지 않습니다."
                    );
                }
            }

        } catch (IOException e) {

            throw new RuntimeException(
                    "이미지 파일을 확인하는 중 오류가 발생했습니다.",
                    e
            );
        }
    }

    // 첨부파일 목록 조회
    @Transactional(readOnly = true)
    public List<AttachmentResponse> getAttachments(Long foodId) {

        findFood(foodId);

        return attachmentRepository.findByFoodId(foodId)
                .stream()
                .map(AttachmentResponse::new)
                .toList();
    }

    // 첨부파일 삭제
    public void deleteAttachment(Long foodId, Long attachmentId) {

        findFood(foodId);

        Attachment attachment = attachmentRepository
                .findByIdAndFoodId(attachmentId, foodId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Attachment not found: " + attachmentId
                        )
                );

        Path filePath = Paths.get(attachment.getFilePath());

        // DB에서 첨부파일 삭제
        attachmentRepository.delete(attachment);

        // DB 커밋이 완료된 후 실제 파일 삭제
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

    // 현재 로그인한 회원 조회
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

    // 현재 회원이 소유한 식재료인지 확인
    private Food findFood(Long foodId) {

        Long memberId = findCurrentMember().getId();

        return foodRepository.findByIdAndMemberId(foodId, memberId)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Food not found: " + foodId
                        )
                );
    }

    // 파일 삭제 및 오류 기록
    private void deleteFileQuietly(Path filePath) {

        try {

            Files.deleteIfExists(filePath);

        } catch (IOException e) {

            System.err.println(
                    "파일 삭제 실패: " + filePath
            );

            e.printStackTrace();
        }
    }

    // 식재료 삭제 시 연결된 첨부파일도 함께 삭제
    public void deleteAttachmentsByFoodId(Long foodId) {

        List<Attachment> attachments =
                attachmentRepository.findByFoodId(foodId);

        if (attachments.isEmpty()) {
            return;
        }

        // DB에서 첨부파일 정보 삭제
        attachmentRepository.deleteAll(attachments);

        // 실제 파일 삭제 전에 DB 삭제를 먼저 반영
        attachmentRepository.flush();

        // 실제 파일 경로 저장
        List<Path> filePaths = attachments.stream()
                .map(attachment -> Paths.get(attachment.getFilePath()))
                .toList();

        // DB 트랜잭션이 정상적으로 커밋된 경우에만 실제 파일 삭제
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_COMMITTED) {
                            for (Path filePath : filePaths) {
                                deleteFileQuietly(filePath);
                            }
                        }
                    }
                }
        );
    }
}