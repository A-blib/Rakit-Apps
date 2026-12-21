package com.aris.templateapp.comment;

import com.aris.templateapp.comment.dto.CreateCommentRequest;
import com.aris.templateapp.comment.dto.TemplateCommentItemResponse;
import com.aris.templateapp.comment.dto.TemplateCommentsResponse;
import com.aris.templateapp.config.OpenApiConfig;
import com.aris.templateapp.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@Tag(name = "Komentar Template", description = "Komentar client dan balasan provider pada template")
@RestController
@RequestMapping("/api/templates/{id}/comments")
@RequiredArgsConstructor
public class TemplateCommentController {

    private final TemplateCommentService commentService;
    private final CurrentUser currentUser;

    @Operation(summary = "Daftar komentar dan balasan provider pada template tayang (boleh tanpa login)")
    @GetMapping
    public TemplateCommentsResponse list(@PathVariable UUID id) {
        return commentService.listPublic(id, currentUser.optionalId());
    }

    @Operation(summary = "Tulis komentar baru sebagai user yang sedang login")
    @SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TemplateCommentItemResponse create(@PathVariable UUID id, @RequestBody CreateCommentRequest request) {
        return commentService.createClientComment(currentUser.id(), id, request.body());
    }

    @Operation(summary = "Hapus komentar atau balasan milik sendiri")
    @SecurityRequirement(name = OpenApiConfig.BEARER_AUTH)
    @DeleteMapping("/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id, @PathVariable UUID commentId) {
        commentService.deleteComment(currentUser.id(), id, commentId);
    }
}
