package io.github.waraujodev.devrunner.controller;

import java.util.List;

import io.github.waraujodev.devrunner.dto.request.ExecutarAcaoRequestDTO;
import io.github.waraujodev.devrunner.dto.response.AcaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.service.AcaoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projetos/{id}")
@RequiredArgsConstructor
public class AcaoController {

    private final AcaoService acaoService;

    @GetMapping("/acoes")
    public List<AcaoResponseDTO> listarAcoes(@PathVariable Long id) {
        return acaoService.listarAcoes(id);
    }

    @GetMapping("/scripts")
    public List<String> listarScripts(@PathVariable Long id) {
        return acaoService.listarScripts(id);
    }

    @GetMapping("/jars")
    public List<String> listarJars(@PathVariable Long id) {
        return acaoService.listarJars(id);
    }

    @GetMapping("/dists")
    public List<String> listarDists(@PathVariable Long id) {
        return acaoService.listarDists(id);
    }

    @PostMapping("/executar")
    @ResponseStatus(HttpStatus.CREATED)
    public ExecucaoResponseDTO executar(@PathVariable Long id, @Valid @RequestBody ExecutarAcaoRequestDTO request) {
        return acaoService.executar(id, request);
    }
}
