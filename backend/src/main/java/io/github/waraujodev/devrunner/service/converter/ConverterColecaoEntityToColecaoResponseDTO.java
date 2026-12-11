package io.github.waraujodev.devrunner.service.converter;

import io.github.waraujodev.devrunner.dto.response.ColecaoResponseDTO;
import io.github.waraujodev.devrunner.model.ColecaoEntity;
import org.springframework.stereotype.Component;

@Component
public class ConverterColecaoEntityToColecaoResponseDTO {

    public ColecaoResponseDTO converter(ColecaoEntity entity) {
        return ColecaoResponseDTO.builder()
                .id(entity.getId())
                .nome(entity.getNome())
                .ordem(entity.getOrdem())
                .recolhida(entity.isRecolhida())
                .build();
    }
}
