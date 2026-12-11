package io.github.waraujodev.devrunner.repository;

import io.github.waraujodev.devrunner.model.ConfiguracaoGlobalEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ConfiguracaoGlobalRepository extends JpaRepository<ConfiguracaoGlobalEntity, Long> {
}
