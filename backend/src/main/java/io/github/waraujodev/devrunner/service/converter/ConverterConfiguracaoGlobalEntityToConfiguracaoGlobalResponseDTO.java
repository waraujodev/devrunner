package io.github.waraujodev.devrunner.service.converter;

import io.github.waraujodev.devrunner.dto.response.ConfiguracaoGlobalResponseDTO;
import io.github.waraujodev.devrunner.model.ConfiguracaoGlobalEntity;
import org.springframework.stereotype.Component;

@Component
public class ConverterConfiguracaoGlobalEntityToConfiguracaoGlobalResponseDTO {

    public ConfiguracaoGlobalResponseDTO converter(ConfiguracaoGlobalEntity entity) {
        return ConfiguracaoGlobalResponseDTO.builder()
                .pastaMaven(entity.getPastaMaven())
                .settingsXml(entity.getSettingsXml())
                .jdkPadrao(entity.getJdkPadrao())
                .javaOptsPadrao(entity.getJavaOptsPadrao())
                .logsNaBarraStatus(entity.isLogsNaBarraStatus())
                .build();
    }
}
