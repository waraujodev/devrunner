package io.github.waraujodev.devrunner.controller;

import java.util.List;

import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.service.ExecucaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ExecucaoController {

    private final ExecucaoService execucaoService;

    @PostMapping("/execucoes/{id}/parar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void parar(@PathVariable Long id) {
        execucaoService.parar(id);
    }

    @GetMapping("/projetos/{id}/execucoes")
    public List<ExecucaoResponseDTO> listarPorProjeto(@PathVariable Long id) {
        return execucaoService.listarPorProjeto(id);
    }

    @GetMapping(value = "/execucoes/{id}/log", produces = "text/plain;charset=UTF-8")
    public String lerLog(@PathVariable Long id) {
        return execucaoService.lerLog(id);
    }
}
