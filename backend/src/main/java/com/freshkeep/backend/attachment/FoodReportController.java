package com.freshkeep.backend.attachment;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/foods/{foodId}/report")
public class FoodReportController {

    private final AttachmentPdfService attachmentPdfService;

    public FoodReportController(
            AttachmentPdfService attachmentPdfService
    ) {
        this.attachmentPdfService = attachmentPdfService;
    }

    // 식재료 PDF 리포트 다운로드
    @GetMapping
    public ResponseEntity<byte[]> downloadReport(
            @PathVariable Long foodId
    ) {
        byte[] pdf =
                attachmentPdfService.generateReport(foodId);

        ContentDisposition contentDisposition =
                ContentDisposition.attachment()
                        .filename("freshkeep-report.pdf")
                        .build();

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        contentDisposition.toString()
                )
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(pdf.length)
                .body(pdf);
    }
}
