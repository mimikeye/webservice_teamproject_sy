package com.freshkeep.backend.attachment;

import com.freshkeep.backend.food.Food;
import com.freshkeep.backend.food.FoodRepository;
import com.freshkeep.backend.food.StorageLocation;
import com.freshkeep.backend.member.Member;
import com.freshkeep.backend.member.MemberRepository;
import jakarta.persistence.EntityNotFoundException;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

import org.springframework.core.io.ClassPathResource;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class AttachmentPdfService {

    private final FoodRepository foodRepository;
    private final AttachmentRepository attachmentRepository;
    private final MemberRepository memberRepository;

    public AttachmentPdfService(
            FoodRepository foodRepository,
            AttachmentRepository attachmentRepository,
            MemberRepository memberRepository
    ) {
        this.foodRepository = foodRepository;
        this.attachmentRepository = attachmentRepository;
        this.memberRepository = memberRepository;
    }

    public byte[] generateReport(Long foodId) {

        Food food = findFood(foodId);

        List<Attachment> attachments =
                attachmentRepository.findByFoodId(foodId);

        try (
                PDDocument document = new PDDocument();
                ByteArrayOutputStream outputStream =
                        new ByteArrayOutputStream();
                InputStream fontStream =
                        new ClassPathResource(
                                "fonts/Pretendard-Regular.ttf"
                        ).getInputStream()
        ) {

            PDType0Font font =
                    PDType0Font.load(document, fontStream);

            addFoodInfoPage(document, food, font);

            for (Attachment attachment : attachments) {
                addImagePage(document, attachment, font);
            }

            document.save(outputStream);

            return outputStream.toByteArray();

        } catch (IOException e) {
            throw new RuntimeException(
                    "PDF report generation failed", e
            );
        }
    }

    private Food findFood(Long foodId) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String username = authentication.getName();

        Member member = memberRepository.findByUsername(username)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Member not found: " + username
                        )
                );

        return foodRepository.findByIdAndMemberId(
                foodId,
                member.getId()
        ).orElseThrow(() ->
                new EntityNotFoundException(
                        "Food not found: " + foodId
                )
        );
    }

    private void addFoodInfoPage(
            PDDocument document,
            Food food,
            PDType0Font font
    ) throws IOException {

        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content =
                     new PDPageContentStream(document, page)) {

            addText(content, font, 24,
                    50, 780, "FreshKeep");

            addText(content, font, 16,
                    50, 740, "식재료 정보 리포트");

            content.moveTo(50, 720);
            content.lineTo(545, 720);
            content.stroke();

            float y = 680;

            y = addInfoRow(content, font, y,
                    "식재료명", safeText(food.getName()));

            y = addInfoRow(content, font, y,
                    "카테고리",
                    food.getCategory() == null
                            ? "-"
                            : safeText(food.getCategory().getName()));

            y = addInfoRow(content, font, y,
                    "수량",
                    food.getQuantity() == null
                            ? "-"
                            : food.getQuantity().toPlainString());

            y = addInfoRow(content, font, y,
                    "구매일",
                    food.getPurchaseDate() == null
                            ? "-"
                            : food.getPurchaseDate().toString());

            y = addInfoRow(content, font, y,
                    "유통기한",
                    food.getExpirationDate() == null
                            ? "-"
                            : food.getExpirationDate().toString());

            addInfoRow(content, font, y,
                    "보관 장소",
                    food.getStorageLocation() == null
                            ? "-"
                            : getStorageLocationName(
                            food.getStorageLocation()
                    ));

            addText(content, font, 9,
                    50, 40, "FreshKeep - 식재료 관리 서비스");
        }
    }

    private float addInfoRow(
            PDPageContentStream content,
            PDType0Font font,
            float y,
            String label,
            String value
    ) throws IOException {

        addText(content, font, 12, 60, y, label);
        addText(content, font, 12, 180, y, value);

        content.moveTo(50, y - 15);
        content.lineTo(545, y - 15);
        content.stroke();

        return y - 55;
    }

    private void addImagePage(
            PDDocument document,
            Attachment attachment,
            PDType0Font font
    ) throws IOException {

        Path imagePath = Path.of(attachment.getFilePath());

        if (!Files.isRegularFile(imagePath)) {

            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            try (PDPageContentStream content =
                         new PDPageContentStream(document, page)) {

                addText(content, font, 16,
                        50, 780, "첨부 이미지");

                addText(content, font, 10,
                        50, 750,
                        safeText(attachment.getOriginalName()));

                addText(content, font, 12,
                        50, 700,
                        "이미지 파일을 찾을 수 없습니다.");
            }

            return;
        }

        File imageFile = imagePath.toFile();

        PDImageXObject image =
                PDImageXObject.createFromFileByContent(
                        imageFile, document
                );

        PDPage page = new PDPage(PDRectangle.A4);
        document.addPage(page);

        try (PDPageContentStream content =
                     new PDPageContentStream(document, page)) {

            addText(content, font, 16,
                    50, 780, "첨부 이미지");

            addText(content, font, 10,
                    50, 755,
                    safeText(attachment.getOriginalName()));

            float maxWidth = 495;
            float maxHeight = 650;

            float imageWidth = image.getWidth();
            float imageHeight = image.getHeight();

            float scale = Math.min(
                    maxWidth / imageWidth,
                    maxHeight / imageHeight
            );

            float drawWidth = imageWidth * scale;
            float drawHeight = imageHeight * scale;

            PDRectangle pageSize = page.getMediaBox();

            float pageWidth = pageSize.getWidth();
            float pageHeight = pageSize.getHeight();

            float x = (pageWidth - drawWidth) / 2;
            float y = pageHeight - 122 - drawHeight;

            content.drawImage(
                    image, x, y, drawWidth, drawHeight
            );
        }
    }

    private void addText(
            PDPageContentStream content,
            PDType0Font font,
            float fontSize,
            float x,
            float y,
            String text
    ) throws IOException {

        content.beginText();
        content.setFont(font, fontSize);
        content.newLineAtOffset(x, y);
        content.showText(safeText(text));
        content.endText();
    }

    private String safeText(String text) {
        return text == null ? "-" : text;
    }

    private String getStorageLocationName(
            StorageLocation location
    ) {

        return switch (location) {
            case REFRIGERATED -> "냉장";
            case FROZEN -> "냉동";
            case ROOM_TEMPERATURE -> "실온";
        };
    }
}
