package io.github.waraujodev.devrunner.dto.backup;

import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Arquivo de backup (versão 1): Configurações gerais, collections e projetos, sem histórico nem logs.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BackupDTO {

    /** Versão do formato do arquivo. */
    private int versao;

    private LocalDateTime geradoEm;

    @Valid
    @NotNull(message = "O backup não tem as Configurações gerais")
    private ConfiguracaoBackupDTO configuracao;

    @Valid
    @NotNull(message = "O backup não tem collections")
    @Size(max = 500, message = "O backup tem collections demais")
    private List<ColecaoBackupDTO> colecoes;
}
