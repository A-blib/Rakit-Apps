package com.aris.templateapp.comment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/**
 * Tabel {@code template_comments}: menyimpan komentar utama client ({@code parentId == null})
 * maupun balasan provider ({@code parentId != null}, {@code authorRole == PROVIDER}).
 */
@Entity
@Table(name = "template_comments")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TemplateComment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private UUID templateId;

    @Column(nullable = false)
    private UUID userId;

    private UUID parentId;

    @Column(nullable = false)
    private CommentAuthorRole authorRole;

    @Column(nullable = false, columnDefinition = "text")
    private String body;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public TemplateComment(UUID templateId, UUID userId, UUID parentId, CommentAuthorRole authorRole, String body) {
        this.templateId = templateId;
        this.userId = userId;
        this.parentId = parentId;
        this.authorRole = authorRole;
        this.body = body;
    }
}
