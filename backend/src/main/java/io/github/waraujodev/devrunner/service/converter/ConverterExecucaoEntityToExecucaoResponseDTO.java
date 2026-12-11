package io.github.waraujodev.devrunner.service.converter;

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
                .build();
    }
}
