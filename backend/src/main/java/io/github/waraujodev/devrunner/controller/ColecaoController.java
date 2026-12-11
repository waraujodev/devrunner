package io.github.waraujodev.devrunner.controller;

import java.util.List;

import io.github.waraujodev.devrunner.dto.request.ColecaoRequestDTO;
import io.github.waraujodev.devrunner.dto.request.OrdemRequestDTO;
import io.github.waraujodev.devrunner.dto.request.RecolhidaRequestDTO;
import io.github.waraujodev.devrunner.dto.response.ColecaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ProjetoResponseDTO;
import io.github.waraujodev.devrunner.service.ColecaoService;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/colecoes")
@RequiredArgsConstructor
public class ColecaoController {

    private final ColecaoService colecaoService;

    @GetMapping
    public List<ColecaoResponseDTO> listar() {
        return colecaoService.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ColecaoResponseDTO criar(@Valid @RequestBody ColecaoRequestDTO request) {
        return colecaoService.criar(request.getNome());
    }

    @PutMapping("/{id}")
    public ColecaoResponseDTO renomear(@PathVariable Long id, @Valid @RequestBody ColecaoRequestDTO request) {
        return colecaoService.renomear(id, request.getNome());
    }

    @PutMapping("/{id}/recolhida")
    public ColecaoResponseDTO alterarRecolhida(@PathVariable Long id, @RequestBody RecolhidaRequestDTO request) {
        return colecaoService.alterarRecolhida(id, request.isRecolhida());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        colecaoService.excluir(id);
    }

    @PutMapping("/ordem")
    public List<ColecaoResponseDTO> reordenar(@Valid @RequestBody OrdemRequestDTO request) {
        return colecaoService.reordenar(request.getIds());
    }

    @PutMapping("/{id}/projetos")
    public List<ProjetoResponseDTO> definirProjetos(@PathVariable Long id, @Valid @RequestBody OrdemRequestDTO request) {
        return colecaoService.definirProjetos(id, request.getIds());
    }
}
