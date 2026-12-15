package io.github.waraujodev.devrunner.service.converter;

import io.github.waraujodev.devrunner.dto.response.ExecucaoResponseDTO;
import io.github.waraujodev.devrunner.dto.response.ProjetoResponseDTO;
import io.github.waraujodev.devrunner.model.MavenObjetivo;
import io.github.waraujodev.devrunner.model.NpmPasso;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import org.springframework.stereotype.Component;

@Component
public class ConverterProjetoEntityToProjetoResponseDTO {

    public ProjetoResponseDTO converter(ProjetoEntity entity, ExecucaoResponseDTO ultimaExecucao) {
        return ProjetoResponseDTO.builder()
                .id(entity.getId())
                .nome(entity.getNome())
                .tipo(entity.getTipo())
                .colecaoId(entity.getColecao() == null ? null : entity.getColecao().getId())
                .ordem(entity.getOrdem())
                .pasta(entity.getPasta())
                .arquivoBat(entity.getArquivoBat())
                .argumentosBat(entity.getArgumentosBat())
                .jdk(entity.getJdk())
                .javaOpts(entity.getJavaOpts())
                .pastaMaven(entity.getPastaMaven())
                .settingsXml(entity.getSettingsXml())
                .installMaxsockets(entity.getInstallMaxsockets())
                .installOpts(entity.getInstallOpts())
                .buildOpts(entity.getBuildOpts())
                .servePort(entity.getServePort())
                .serveOpts(entity.getServeOpts())
                .mavenObjetivos(MavenObjetivo.deTexto(entity.getMavenObjetivos()).stream()
                        .map(MavenObjetivo::name)
                        .toList())
                .mavenPularTestes(entity.isMavenPularTestes())
                .npmPassos(NpmPasso.deTexto(entity.getNpmPassos()).stream()
                        .map(NpmPasso::name)
                        .toList())
                .npmScript(entity.getNpmScript())
                .npmScriptPorta(entity.getNpmScriptPorta())
                .dataCadastro(entity.getDataCadastro())
                .ultimaExecucao(ultimaExecucao)
                .build();
    }
}
