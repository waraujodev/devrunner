package io.github.waraujodev.devrunner.repository;

import java.util.List;

import io.github.waraujodev.devrunner.model.ProjetoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public interface ProjetoRepository extends JpaRepository<ProjetoEntity, Long> {

    @Modifying
    @Transactional
    @Query("update ProjetoEntity p set p.argumentosBat = :argumentos where p.id = :id")
    void atualizarArgumentosBat(@Param("id") Long id, @Param("argumentos") String argumentos);

    long countByColecaoId(Long colecaoId);

    List<ProjetoEntity> findByColecaoId(Long colecaoId);

    List<ProjetoEntity> findByColecaoIsNull();
}
