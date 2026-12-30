package com.aris.templateapp.comment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TemplateCommentRepository extends JpaRepository<TemplateComment, UUID> {

    List<TemplateComment> findByTemplateIdOrderByCreatedAtDesc(UUID templateId);

    Optional<TemplateComment> findByIdAndTemplateId(UUID id, UUID templateId);

    long countByTemplateId(UUID templateId);
}
