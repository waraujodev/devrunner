package io.github.waraujodev.devrunner.controller;

import io.github.waraujodev.devrunner.dto.request.ConfiguracaoGlobalRequestDTO;
import io.github.waraujodev.devrunner.dto.response.ConfiguracaoGlobalResponseDTO;
import io.github.waraujodev.devrunner.service.ConfiguracaoGlobalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/configuracao")
@RequiredArgsConstructor
public class ConfiguracaoGlobalController {

    private final ConfiguracaoGlobalService configuracaoGlobalService;

    @GetMapping
    public ConfiguracaoGlobalResponseDTO buscar() {
        return configuracaoGlobalService.buscar();
    }

    @PutMapping
    public ConfiguracaoGlobalResponseDTO atualizar(@Valid @RequestBody ConfiguracaoGlobalRequestDTO request) {
        return configuracaoGlobalService.atualizar(request);
    }
}
