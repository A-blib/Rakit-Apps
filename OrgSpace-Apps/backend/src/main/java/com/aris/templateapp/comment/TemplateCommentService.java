package com.aris.templateapp.comment;

import com.aris.templateapp.comment.dto.CommentReplyResponse;
import com.aris.templateapp.comment.dto.CommentSettingsResponse;
import com.aris.templateapp.comment.dto.TemplateCommentItemResponse;
import com.aris.templateapp.comment.dto.TemplateCommentsResponse;
import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.gallery.TemplatePackageService;
import com.aris.templateapp.provider.ProviderAccess;
import com.aris.templateapp.provider.ProviderProfile;
import com.aris.templateapp.provider.ProviderProfileRepository;
import com.aris.templateapp.template.Template;
import com.aris.templateapp.template.TemplateRepository;
import com.aris.templateapp.user.User;
import com.aris.templateapp.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Layanan komentar template dan balasan provider. Semua pengecekan otorisasi, status komentar aktif,
 * dan validasi panjang berbasis {@code codePointCount} (1 emoji = 1 karakter) dilakukan di sini.
 */
@Service
@RequiredArgsConstructor
public class TemplateCommentService {

    public static final int MAX_COMMENT_LENGTH = 2000;

    private final TemplateCommentRepository commentRepository;
    private final TemplateRepository templateRepository;
    private final TemplatePackageService templatePackageService;
    private final ProviderAccess providerAccess;
    private final ProviderProfileRepository providerProfileRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public TemplateCommentsResponse listPublic(UUID templateId, UUID viewerId) {
        Template template = templatePackageService.visible(templateId);
        return buildCommentsResponse(template, viewerId);
    }

    @Transactional(readOnly = true)
    public TemplateCommentsResponse listForProvider(UUID providerUserId, UUID templateId) {
        providerAccess.requireActive(providerUserId);
        Template template = ownedTemplate(providerUserId, templateId);
        return buildCommentsResponse(template, providerUserId);
    }

    @Transactional
    public TemplateCommentItemResponse createClientComment(UUID userId, UUID templateId, String rawBody) {
        User author = userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        Template template = templatePackageService.visible(templateId);
        if (!template.isCommentsEnabled()) {
            throw new ApiException(ErrorCode.COMMENTS_DISABLED);
        }
        String body = validateAndNormalizeBody(rawBody);
        TemplateComment saved = commentRepository.save(
                new TemplateComment(templateId, userId, null, CommentAuthorRole.CLIENT, body));
        return new TemplateCommentItemResponse(
                saved.getId(),
                author.getId(),
                author.getDisplayName(),
                author.getAvatarUrl(),
                CommentAuthorRole.CLIENT,
                saved.getBody(),
                saved.getCreatedAt(),
                true,
                List.of());
    }

    @Transactional
    public CommentReplyResponse replyAsProvider(UUID providerUserId, UUID templateId, UUID commentId, String rawBody) {
        ProviderProfile provider = providerAccess.requireActive(providerUserId);
        User user = userRepository.findById(providerUserId)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        ownedTemplate(providerUserId, templateId);

        TemplateComment parent = commentRepository.findByIdAndTemplateId(commentId, templateId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMMENT_NOT_FOUND));
        if (parent.getParentId() != null || parent.getAuthorRole() != CommentAuthorRole.CLIENT) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, "Hanya komentar utama client yang dapat dibalas.");
        }

        String body = validateAndNormalizeBody(rawBody);
        TemplateComment saved = commentRepository.save(
                new TemplateComment(templateId, providerUserId, commentId, CommentAuthorRole.PROVIDER, body));
        return new CommentReplyResponse(
                saved.getId(),
                user.getId(),
                provider.getCreatorName(),
                user.getAvatarUrl(),
                CommentAuthorRole.PROVIDER,
                saved.getBody(),
                saved.getCreatedAt(),
                true);
    }

    @Transactional
    public void deleteComment(UUID userId, UUID templateId, UUID commentId) {
        if (!userRepository.existsById(userId)) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        if (!templateRepository.existsById(templateId)) {
            throw new ApiException(ErrorCode.TEMPLATE_NOT_FOUND);
        }
        TemplateComment comment = commentRepository.findByIdAndTemplateId(commentId, templateId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMMENT_NOT_FOUND));
        if (!comment.getUserId().equals(userId)) {
            throw new ApiException(ErrorCode.COMMENT_FORBIDDEN, "Kamu hanya bisa menghapus komentarmu sendiri.");
        }
        commentRepository.delete(comment);
    }

    @Transactional
    public CommentSettingsResponse updateCommentsSettings(UUID providerUserId, UUID templateId, boolean commentsEnabled) {
        providerAccess.requireActive(providerUserId);
        Template template = ownedTemplate(providerUserId, templateId);
        template.setCommentsEnabled(commentsEnabled);
        return new CommentSettingsResponse(template.getId(), template.isCommentsEnabled());
    }

    private Template ownedTemplate(UUID providerUserId, UUID templateId) {
        Template template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (!template.getProviderId().equals(providerUserId)) {
            throw new ApiException(ErrorCode.COMMENT_FORBIDDEN, "Hanya provider pemilik template yang diizinkan.");
        }
        return template;
    }

    private TemplateCommentsResponse buildCommentsResponse(Template template, UUID viewerId) {
        List<TemplateComment> all = commentRepository.findByTemplateIdOrderByCreatedAtDesc(template.getId());
        if (all.isEmpty()) {
            return new TemplateCommentsResponse(template.getId(), template.getName(),
                    template.isCommentsEnabled(), 0, List.of());
        }

        Set<UUID> userIds = all.stream().map(TemplateComment::getUserId).collect(Collectors.toSet());
        Map<UUID, User> users = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        Map<UUID, ProviderProfile> providers = providerProfileRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(ProviderProfile::getUserId, Function.identity()));

        Map<UUID, List<TemplateComment>> repliesByParent = new LinkedHashMap<>();
        List<TemplateComment> topLevel = new ArrayList<>();
        for (TemplateComment comment : all) {
            if (comment.getParentId() == null) {
                topLevel.add(comment);
            } else {
                repliesByParent.computeIfAbsent(comment.getParentId(), k -> new ArrayList<>()).add(comment);
            }
        }

        List<TemplateCommentItemResponse> items = new ArrayList<>(topLevel.size());
        for (TemplateComment parent : topLevel) {
            List<TemplateComment> rawReplies = repliesByParent.getOrDefault(parent.getId(), List.of());
            // Balasan diurutkan dari yang terlama ke terbaru agar alur percakapan mudah diikuti.
            List<CommentReplyResponse> replies = rawReplies.stream()
                    .sorted(Comparator.comparing(TemplateComment::getCreatedAt))
                    .map(r -> toReplyResponse(r, users, providers, viewerId))
                    .toList();

            AuthorView author = resolveAuthor(parent, users, providers);
            items.add(new TemplateCommentItemResponse(
                    parent.getId(),
                    parent.getUserId(),
                    author.name(),
                    author.avatarUrl(),
                    parent.getAuthorRole(),
                    parent.getBody(),
                    parent.getCreatedAt(),
                    viewerId != null && viewerId.equals(parent.getUserId()),
                    replies));
        }

        return new TemplateCommentsResponse(
                template.getId(),
                template.getName(),
                template.isCommentsEnabled(),
                all.size(),
                items);
    }

    private static CommentReplyResponse toReplyResponse(TemplateComment reply,
                                                        Map<UUID, User> users,
                                                        Map<UUID, ProviderProfile> providers,
                                                        UUID viewerId) {
        AuthorView author = resolveAuthor(reply, users, providers);
        return new CommentReplyResponse(
                reply.getId(),
                reply.getUserId(),
                author.name(),
                author.avatarUrl(),
                reply.getAuthorRole(),
                reply.getBody(),
                reply.getCreatedAt(),
                viewerId != null && viewerId.equals(reply.getUserId()));
    }

    private static AuthorView resolveAuthor(TemplateComment comment,
                                            Map<UUID, User> users,
                                            Map<UUID, ProviderProfile> providers) {
        User user = users.get(comment.getUserId());
        String displayName = user == null ? "Pengguna" : user.getDisplayName();
        String avatarUrl = user == null ? null : user.getAvatarUrl();
        if (comment.getAuthorRole() == CommentAuthorRole.PROVIDER) {
            ProviderProfile provider = providers.get(comment.getUserId());
            if (provider != null && provider.getCreatorName() != null && !provider.getCreatorName().isBlank()) {
                displayName = provider.getCreatorName();
            }
        }
        return new AuthorView(displayName, avatarUrl);
    }

    private static String validateAndNormalizeBody(String rawBody) {
        if (rawBody == null || rawBody.isBlank()) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, "Komentar tidak boleh kosong.");
        }
        String trimmed = rawBody.trim();
        int codePoints = trimmed.codePointCount(0, trimmed.length());
        if (codePoints > MAX_COMMENT_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR,
                    "Komentar maksimal " + MAX_COMMENT_LENGTH + " karakter.");
        }
        return trimmed;
    }

    private record AuthorView(String name, String avatarUrl) {
    }
}
