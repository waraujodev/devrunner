package io.github.waraujodev.devrunner.controller;

import io.github.waraujodev.devrunner.dto.response.StatusResponseDTO;
import io.github.waraujodev.devrunner.service.StatusService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/status")
@RequiredArgsConstructor
public class StatusController {

    private final StatusService statusService;

    @GetMapping
    public StatusResponseDTO obterStatus() {
        return statusService.obterStatus();
    }
}
