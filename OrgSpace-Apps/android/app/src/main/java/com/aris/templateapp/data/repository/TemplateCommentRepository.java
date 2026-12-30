package com.aris.templateapp.data.repository;

import androidx.annotation.WorkerThread;

import com.aris.templateapp.core.network.ApiErrorParser;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.api.GalleryApi;
import com.aris.templateapp.data.remote.api.ProviderApi;
import com.aris.templateapp.data.remote.api.UserApi;
import com.aris.templateapp.data.remote.dto.CommentSettingsDto;
import com.aris.templateapp.data.remote.dto.CreateCommentRequestDto;
import com.aris.templateapp.data.remote.dto.PublicProfileDto;
import com.aris.templateapp.data.remote.dto.TemplateCommentsDto;
import com.aris.templateapp.data.remote.dto.UpdateCommentsSettingsRequestDto;

import java.io.IOException;

import javax.inject.Inject;
import javax.inject.Singleton;

import retrofit2.Call;
import retrofit2.Response;

/** Akses API komentar template (client & provider), pengaturan aktif/nonaktif, serta profil publik user. */
@Singleton
public class TemplateCommentRepository {

    private final GalleryApi galleryApi;
    private final ProviderApi providerApi;
    private final UserApi userApi;
    private final ApiErrorParser errorParser;

    @Inject
    public TemplateCommentRepository(GalleryApi galleryApi, ProviderApi providerApi,
                                     UserApi userApi, ApiErrorParser errorParser) {
        this.galleryApi = galleryApi;
        this.providerApi = providerApi;
        this.userApi = userApi;
        this.errorParser = errorParser;
    }

    @WorkerThread
    public Resource<TemplateCommentsDto> listPublic(String templateId) {
        return execute(galleryApi.comments(templateId));
    }

    @WorkerThread
    public Resource<TemplateCommentsDto> listForProvider(String templateId) {
        return execute(providerApi.comments(templateId));
    }

    @WorkerThread
    public Resource<TemplateCommentsDto.CommentItemDto> createComment(String templateId, String body) {
        return execute(galleryApi.createComment(templateId, new CreateCommentRequestDto(body)));
    }

    @WorkerThread
    public Resource<TemplateCommentsDto.CommentReplyDto> replyAsProvider(String templateId, String commentId, String body) {
        return execute(providerApi.replyComment(templateId, commentId, new CreateCommentRequestDto(body)));
    }

    @WorkerThread
    public Resource<Boolean> deleteComment(String templateId, String commentId) {
        try {
            Response<Void> response = galleryApi.deleteComment(templateId, commentId).execute();
            return response.isSuccessful() ? Resource.success(true) : Resource.error(errorParser.parse(response));
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }

    @WorkerThread
    public Resource<CommentSettingsDto> updateCommentsSettings(String templateId, boolean commentsEnabled) {
        return execute(providerApi.updateCommentsSettings(templateId,
                new UpdateCommentsSettingsRequestDto(commentsEnabled)));
    }

    @WorkerThread
    public Resource<PublicProfileDto> publicProfile(String userId) {
        return execute(userApi.publicProfile(userId));
    }

    private <T> Resource<T> execute(Call<T> call) {
        try {
            Response<T> response = call.execute();
            T body = response.body();
            return response.isSuccessful() && body != null
                    ? Resource.success(body)
                    : Resource.error(errorParser.parse(response));
        } catch (IOException e) {
            return Resource.error(errorParser.parse(e));
        }
    }
}
