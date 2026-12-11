package io.github.waraujodev.devrunner.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.waraujodev.devrunner.exception.NegocioException;
import io.github.waraujodev.devrunner.model.ProjetoEntity;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Leitura dos scripts do package.json de um projeto Angular.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PackageJsonService {

    private static final String PACKAGE_JSON = "package.json";
    /** Nome aceito para "npm run": sem espaços nem caracteres especiais do cmd. */
    private static final String NOME_SCRIPT = "[A-Za-z0-9:._@/-]+";

    private final ObjectMapper objectMapper;

    /** Nomes dos scripts do package.json, na ordem do arquivo; vazio se não houver o arquivo ou a seção. */
    public List<String> listarScripts(ProjetoEntity projeto) {
        log.info("INICIO listarScripts projetoId: {}", projeto.getId());

        Path arquivo = Path.of(projeto.getPasta(), PACKAGE_JSON);
        List<String> scripts = new ArrayList<>();
        if (Files.isRegularFile(arquivo)) {
            try {
                JsonNode secao = objectMapper.readTree(arquivo.toFile()).path("scripts");
                secao.fieldNames().forEachRemaining(scripts::add);
            } catch (IOException ex) {
                throw new NegocioException("Não foi possível ler o package.json: " + ex.getMessage());
            }
        }

        log.info("FIM listarScripts projetoId: {}, quantidade retornada: {}", projeto.getId(), scripts.size());
        return scripts;
    }

    /** Script obrigatório, com nome seguro para o cmd e existente no package.json; devolve sem espaços. */
    public String validarScript(ProjetoEntity projeto, String script) {
        String limpo = script == null ? "" : script.trim();
        if (limpo.isEmpty()) {
            throw new NegocioException("Selecione o script a executar.");
        }
        if (!limpo.matches(NOME_SCRIPT)) {
            throw new NegocioException("Nome de script inválido: " + limpo);
        }
        if (!listarScripts(projeto).contains(limpo)) {
            throw new NegocioException("O script \"" + limpo + "\" não existe no package.json.");
        }
        return limpo;
    }
}
