package com.dineease.upload;

import com.dineease.audit.AuditService;
import com.dineease.common.ApiException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/uploads")
@Tag(name = "Uploads")
public class UploadController {

    private static final Logger log = LoggerFactory.getLogger(UploadController.class);
    private static final long MAX_BYTES = 2 * 1024 * 1024;

    private final Path root;
    private final AuditService audit;

    public UploadController(@Value("${dineease.upload-dir:uploads}") String uploadDir, AuditService audit) {
        this.root = Path.of(uploadDir).toAbsolutePath().normalize();
        this.audit = audit;
    }

    public record UploadResult(String url) {
    }

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('MANAGER')")
    @Operation(summary = "Upload a dish or promo picture (JPEG, PNG or WebP, at most 2 MB)")
    public UploadResult image(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw ApiException.invalidField("file", "Choose a picture");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.invalidField("file", "The picture must be 2 MB or smaller");
        }
        String extension;
        try (InputStream in = file.getInputStream()) {
            extension = detect(in.readNBytes(12));
        }
        if (extension == null) {
            throw ApiException.invalidField("file", "Use a JPEG, PNG or WebP picture");
        }
        Path folder = root.resolve("menu");
        Files.createDirectories(folder);
        String name = UUID.randomUUID() + "." + extension;
        Path target = folder.resolve(name).normalize();
        if (!target.startsWith(folder)) {
            throw ApiException.invalidField("file", "Invalid file name");
        }
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target);
        }
        audit.record("UPLOAD_IMAGE", "FILE", null, Map.of("file", name, "bytes", file.getSize()));
        log.info("stored upload {} ({} bytes)", name, file.getSize());
        return new UploadResult("/uploads/menu/" + name);
    }

    static String detect(byte[] head) {
        if (head.length >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) return "jpg";
        if (head.length >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') return "png";
        if (head.length >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F' && head[8] == 'W' && head[9] == 'E'
                && head[10] == 'B' && head[11] == 'P') return "webp";
        return null;
    }
}
