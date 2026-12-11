package io.github.waraujodev.devrunner.service.converter;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDateTime;

import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import org.springframework.stereotype.Component;

@Component
public class ConverterExecucaoEntityToExecucaoResponseDTO {

    public ExecucaoResponseDTO converter(ExecucaoEntity entity) {
        LocalDateTime referencia = entity.getFim() != null ? entity.getFim() : LocalDateTime.now();
        return ExecucaoResponseDTO.builder()
                .id(entity.getId())
                .projetoId(entity.getProjeto().getId())
                .acao(entity.getAcao())
                .comando(entity.getComando())
                .pasta(entity.getPasta())
                .inicio(entity.getInicio())
                .fim(entity.getFim())
                .codigoSaida(entity.getCodigoSaida())
                .status(entity.getStatus())
                .duracaoSegundos(Math.max(0, Duration.between(entity.getInicio(), referencia).getSeconds()))
                .tamanhoLog(tamanhoDoArquivo(entity.getCaminhoLog()))
                .build();
    }

    /** Tamanho do arquivo em bytes; 0 se o caminho for vazio, não existir ou não puder ser lido. */
    public long tamanhoDoArquivo(String caminho) {
        if (caminho == null || caminho.isBlank()) {
            return 0;
        }
        try {
            Path arquivo = Path.of(caminho);
            return Files.isRegularFile(arquivo) ? Files.size(arquivo) : 0;
        } catch (IOException | InvalidPathException ex) {
            return 0;
        }
    }
}
