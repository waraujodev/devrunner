package io.github.waraujodev.devrunner.dto.backup;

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
 * Collection e os seus projetos no arquivo de backup.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ColecaoBackupDTO {

    @Size(max = 200, message = "O nome da collection deve ter no máximo 200 caracteres")
    private String nome;

    private int ordem;

    private boolean recolhida;

    @Valid
    @NotNull(message = "Collection do backup sem a lista de projetos")
    @Size(max = 1000, message = "O backup tem projetos demais em uma collection")
    private List<ProjetoBackupDTO> projetos;
}
