package io.github.waraujodev.devrunner.controller;

import io.github.waraujodev.devrunner.dto.backup.BackupDTO;
import io.github.waraujodev.devrunner.dto.response.RestauracaoResponseDTO;
import io.github.waraujodev.devrunner.service.BackupService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/backup")
@RequiredArgsConstructor
public class BackupController {

    private final BackupService backupService;

    @GetMapping
    public BackupDTO exportar() {
        return backupService.exportar();
    }

    @PostMapping("/restaurar")
    public RestauracaoResponseDTO restaurar(@Valid @RequestBody BackupDTO backup) {
        return backupService.restaurar(backup);
    }
}
