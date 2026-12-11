package io.github.waraujodev.devrunner.controller;

import java.util.List;

import io.github.waraujodev.devrunner.dto.request.DeteccaoProjetoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.MavenRequestDTO;
import io.github.waraujodev.devrunner.dto.request.NpmRequestDTO;
import io.github.waraujodev.devrunner.dto.request.ProjetoAtualizacaoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.ProjetoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.ScriptRequestDTO;
import io.github.waraujodev.devrunner.dto.response.DeteccaoProjetoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ProjetoResponseDTO;
import io.github.waraujodev.devrunner.service.LimpezaExecucaoService;
import io.github.waraujodev.devrunner.service.ProjetoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projetos")
@RequiredArgsConstructor
public class ProjetoController {

    private final ProjetoService projetoService;
    private final LimpezaExecucaoService limpezaExecucaoService;

    @GetMapping
    public List<ProjetoResponseDTO> listar() {
        return projetoService.listar();
    }

    @GetMapping("/{id}")
    public ProjetoResponseDTO buscar(@PathVariable Long id) {
        return projetoService.buscar(id);
    }

    @PostMapping("/detectar")
    public DeteccaoProjetoResponseDTO detectar(@Valid @RequestBody DeteccaoProjetoRequestDTO request) {
        return projetoService.detectar(request);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjetoResponseDTO criar(@Valid @RequestBody ProjetoRequestDTO request) {
        return projetoService.criar(request);
    }

    @PutMapping("/{id}")
    public ProjetoResponseDTO atualizar(@PathVariable Long id,
                                        @Valid @RequestBody ProjetoAtualizacaoRequestDTO request) {
        return projetoService.atualizar(id, request);
    }

    @PutMapping("/{id}/maven")
    public ProjetoResponseDTO salvarMaven(@PathVariable Long id, @Valid @RequestBody MavenRequestDTO request) {
        return projetoService.salvarMaven(id, request);
    }

    @PutMapping("/{id}/npm")
    public ProjetoResponseDTO salvarNpm(@PathVariable Long id, @Valid @RequestBody NpmRequestDTO request) {
        return projetoService.salvarNpm(id, request);
    }

    @PutMapping("/{id}/script")
    public ProjetoResponseDTO salvarScript(@PathVariable Long id, @Valid @RequestBody ScriptRequestDTO request) {
        return projetoService.salvarScript(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id,
                        @RequestParam(defaultValue = "false") boolean apagarHistorico) {
        limpezaExecucaoService.excluirProjeto(id, apagarHistorico);
    }
}
