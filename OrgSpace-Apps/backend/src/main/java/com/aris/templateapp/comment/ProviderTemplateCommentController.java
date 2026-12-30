package com.aris.templateapp.comment;

import com.aris.templateapp.comment.dto.CommentReplyResponse;
import com.aris.templateapp.comment.dto.CommentSettingsResponse;
import com.aris.templateapp.comment.dto.CreateCommentRequest;
import com.aris.templateapp.comment.dto.TemplateCommentsResponse;
import com.aris.templateapp.comment.dto.UpdateCommentsSettingsRequest;
import com.aris.templateapp.config.OpenApiConfig;
import com.aris.templateapp.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@Tag(name = "Komentar Template (Provider)", description = "Pengaturan komentar dan balasan resmi provider pemilik template")
@SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
@RestController
@RequestMapping("/api/providers/me/templates/{id}")
@RequiredArgsConstructor
public class ProviderTemplateCommentController {

    private final TemplateCommentService commentService;
    private final CurrentUser currentUser;

    @Operation(summary = "Daftar komentar pada template milik provider sendiri")
    @GetMapping("/comments")
    public TemplateCommentsResponse list(@PathVariable UUID id) {
        return commentService.listForProvider(currentUser.id(), id);
    }

    @Operation(summary = "Balas komentar client sebagai provider pemilik template")
    @PostMapping("/comments/{commentId}/replies")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentReplyResponse reply(@PathVariable UUID id,
                                      @PathVariable UUID commentId,
                                      @RequestBody CreateCommentRequest request) {
        return commentService.replyAsProvider(currentUser.id(), id, commentId, request.body());
    }

    @Operation(summary = "Aktifkan atau nonaktifkan komentar untuk template milik sendiri")
    @PatchMapping("/comments-settings")
    public CommentSettingsResponse updateSettings(@PathVariable UUID id,
                                                  @Valid @RequestBody UpdateCommentsSettingsRequest request) {
        return commentService.updateCommentsSettings(currentUser.id(), id, request.commentsEnabled());
    }
}
