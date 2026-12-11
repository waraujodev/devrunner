package io.github.waraujodev.devrunner.repository;

import java.util.List;

import io.github.waraujodev.devrunner.model.ColecaoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ColecaoRepository extends JpaRepository<ColecaoEntity, Long> {

    List<ColecaoEntity> findAllByOrderByOrdemAscIdAsc();
}
