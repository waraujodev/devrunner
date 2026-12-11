package io.github.waraujodev.devrunner.service;

import io.github.waraujodev.devrunner.dto.request.ConfiguracaoGlobalRequestDTO;
import io.github.waraujodev.devrunner.dto.response.ConfiguracaoGlobalResponseDTO;
import io.github.waraujodev.devrunner.model.ConfiguracaoGlobalEntity;
import io.github.waraujodev.devrunner.repository.ConfiguracaoGlobalRepository;
import io.github.waraujodev.devrunner.service.converter.ConverterConfiguracaoGlobalEntityToConfiguracaoGlobalResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class ConfiguracaoGlobalService {

    private final ConfiguracaoGlobalRepository configuracaoGlobalRepository;
    private final ConverterConfiguracaoGlobalEntityToConfiguracaoGlobalResponseDTO converterConfiguracaoGlobal;

    /**
     * Devolve a entidade da configuração global, criando-a vazia se ainda não existir.
     * Uso interno do backend (ex.: motor de execução).
     */
    @Transactional
    public ConfiguracaoGlobalEntity obter() {
        log.info("INICIO obter");

        ConfiguracaoGlobalEntity configuracao = configuracaoGlobalRepository.findById(ConfiguracaoGlobalEntity.ID_UNICO)
                .orElseGet(() -> configuracaoGlobalRepository.save(new ConfiguracaoGlobalEntity()));

        log.info("FIM obter id retornado: {}", configuracao.getId());
        return configuracao;
    }

    /** Devolve a configuração global para a API. */
    public ConfiguracaoGlobalResponseDTO buscar() {
        log.info("INICIO buscar");

        ConfiguracaoGlobalResponseDTO response = converterConfiguracaoGlobal.converter(obter());

        log.info("FIM buscar");
        return response;
    }

    /** Valida (RN-04), normaliza e grava a configuração global. */
    @Transactional
    public ConfiguracaoGlobalResponseDTO atualizar(ConfiguracaoGlobalRequestDTO request) {
        log.info("INICIO atualizar pastaMaven: {}, settingsXml: {}, jdkPadrao: {}",
                request.getPastaMaven(), request.getSettingsXml(), request.getJdkPadrao());

        String pastaMaven = CaminhoUtil.validarMaven(request.getPastaMaven());
        String settingsXml = CaminhoUtil.validarSettingsXml(request.getSettingsXml());
        String jdkPadrao = CaminhoUtil.validarJdk(request.getJdkPadrao());
        String javaOptsPadrao = request.getJavaOptsPadrao() == null ? "" : request.getJavaOptsPadrao().trim();

        ConfiguracaoGlobalEntity configuracao = obter();
        configuracao.setPastaMaven(pastaMaven);
        configuracao.setSettingsXml(settingsXml);
        configuracao.setJdkPadrao(jdkPadrao);
        configuracao.setJavaOptsPadrao(javaOptsPadrao);
        if (request.getLogsNaBarraStatus() != null) {
            configuracao.setLogsNaBarraStatus(request.getLogsNaBarraStatus());
        }
        ConfiguracaoGlobalResponseDTO response = converterConfiguracaoGlobal.converter(
                configuracaoGlobalRepository.save(configuracao));

        log.info("FIM atualizar pastaMaven: {}, settingsXml: {}, jdkPadrao: {}",
                request.getPastaMaven(), request.getSettingsXml(), request.getJdkPadrao());
        return response;
    }
}
