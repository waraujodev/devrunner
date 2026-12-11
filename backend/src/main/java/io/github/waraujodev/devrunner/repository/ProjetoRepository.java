package io.github.waraujodev.devrunner.repository;

import java.util.List;

import io.github.waraujodev.devrunner.model.ProjetoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProjetoRepository extends JpaRepository<ProjetoEntity, Long> {

    long countByColecaoId(Long colecaoId);

    List<ProjetoEntity> findByColecaoId(Long colecaoId);

    List<ProjetoEntity> findByColecaoIsNull();
}
