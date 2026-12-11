package io.github.waraujodev.devrunner.service;

import java.nio.file.Path;

import io.github.waraujodev.devrunner.config.DevRunnerProperties;
import io.github.waraujodev.devrunner.dto.response.StatusResponseDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.info.BuildProperties;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class StatusService {

    private static final String VERSAO_DEV = "dev";

    private final DevRunnerProperties devRunnerProperties;
    private final ObjectProvider<BuildProperties> buildProperties;

    public StatusResponseDTO obterStatus() {
        log.info("INICIO obterStatus");

        BuildProperties build = buildProperties.getIfAvailable();
        StatusResponseDTO status = StatusResponseDTO.builder()
                .versao(build != null ? build.getVersion() : VERSAO_DEV)
                .pastaDados(Path.of(devRunnerProperties.getPastaDados()).toAbsolutePath().normalize().toString())
                .build();

        log.info("FIM obterStatus versao retornada: {}", status.getVersao());
        return status;
    }
}
