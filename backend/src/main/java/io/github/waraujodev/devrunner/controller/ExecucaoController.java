package io.github.waraujodev.devrunner.controller;

import java.util.List;

import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ExecucaoRodandoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.LimpezaResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ResumoLogsResponseDTO;
import io.github.waraujodev.devrunner.service.ExecucaoService;
import io.github.waraujodev.devrunner.service.LimpezaExecucaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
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
    private final LimpezaExecucaoService limpezaExecucaoService;

    @PostMapping("/execucoes/{id}/parar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void parar(@PathVariable Long id) {
        execucaoService.parar(id);
    }

    @GetMapping("/execucoes/rodando")
    public List<ExecucaoRodandoResponseDTO> listarRodando() {
        return execucaoService.listarRodando();
    }

    @PostMapping("/execucoes/parar-todas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pararTodas() {
        execucaoService.pararTodas();
    }

    @GetMapping("/projetos/{id}/execucoes")
    public List<ExecucaoResponseDTO> listarPorProjeto(@PathVariable Long id) {
        return execucaoService.listarPorProjeto(id);
    }

    @GetMapping(value = "/execucoes/{id}/log", produces = "text/plain;charset=UTF-8")
    public String lerLog(@PathVariable Long id) {
        return execucaoService.lerLog(id);
    }

    @DeleteMapping("/projetos/{id}/execucoes")
    public LimpezaResponseDTO limparProjeto(@PathVariable Long id) {
        return limpezaExecucaoService.limparProjeto(id);
    }

    @GetMapping("/execucoes/resumo")
    public ResumoLogsResponseDTO resumo() {
        return limpezaExecucaoService.resumoGeral();
    }

    @DeleteMapping("/execucoes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        limpezaExecucaoService.excluirExecucao(id);
    }

    @DeleteMapping("/execucoes")
    public LimpezaResponseDTO limparTudo() {
        return limpezaExecucaoService.limparTudo();
    }
}
