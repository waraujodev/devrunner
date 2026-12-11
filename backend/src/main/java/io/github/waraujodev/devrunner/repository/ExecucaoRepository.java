package io.github.waraujodev.devrunner.repository;

import java.util.List;
import java.util.Optional;

import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import io.github.waraujodev.devrunner.model.StatusExecucao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface ExecucaoRepository extends JpaRepository<ExecucaoEntity, Long> {

    List<ExecucaoEntity> findByProjetoIdOrderByInicioDesc(Long projetoId);

    List<ExecucaoEntity> findByStatus(StatusExecucao status);

    Optional<ExecucaoEntity> findFirstByProjetoIdOrderByInicioDescIdDesc(Long projetoId);

    /** Execuções cujo início é o mais recente do seu projeto (pode haver empate). */
    @Query("SELECT e FROM ExecucaoEntity e WHERE e.inicio = "
            + "(SELECT MAX(e2.inicio) FROM ExecucaoEntity e2 WHERE e2.projeto = e.projeto)")
    List<ExecucaoEntity> findUltimasPorProjeto();
}
