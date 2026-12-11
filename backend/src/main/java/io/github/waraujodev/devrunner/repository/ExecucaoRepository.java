package io.github.waraujodev.devrunner.repository;

import java.util.List;

import io.github.waraujodev.devrunner.model.ExecucaoEntity;
import io.github.waraujodev.devrunner.model.StatusExecucao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExecucaoRepository extends JpaRepository<ExecucaoEntity, Long> {

    List<ExecucaoEntity> findByProjetoIdOrderByInicioDesc(Long projetoId);

    List<ExecucaoEntity> findByStatus(StatusExecucao status);
}
