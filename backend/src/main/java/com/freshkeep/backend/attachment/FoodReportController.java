package com.freshkeep.backend.attachment;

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

    @GetMapping
    public ResponseEntity<byte[]> downloadReport(
            @PathVariable Long foodId
    ) {
        byte[] pdf =
                attachmentPdfService.generateReport(foodId);

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"freshkeep-report.pdf\""
                )
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
