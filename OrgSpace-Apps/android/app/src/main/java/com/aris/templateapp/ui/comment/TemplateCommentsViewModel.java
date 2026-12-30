package com.aris.templateapp.ui.comment;

import androidx.annotation.Nullable;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Event;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.model.ApiError;
import com.aris.templateapp.data.remote.dto.TemplateCommentsDto;
import com.aris.templateapp.data.repository.TemplateCommentRepository;
import com.aris.templateapp.data.repository.UserRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

/** State & aksi Bottom Sheet Komentar untuk mode client maupun mode provider. */
@HiltViewModel
public class TemplateCommentsViewModel extends ViewModel {

    public static final int MAX_CODE_POINTS = 2000;

    private final TemplateCommentRepository repository;
    private final UserRepository userRepository;
    private final AppExecutors executors;

    private final MutableLiveData<Resource<TemplateCommentsDto>> comments = new MutableLiveData<>();
    private final MutableLiveData<Boolean> sending = new MutableLiveData<>(false);
    private final MutableLiveData<Event<ApiError>> actionError = new MutableLiveData<>();
    private final MutableLiveData<Event<Boolean>> submitted = new MutableLiveData<>();
    private final MutableLiveData<Event<Boolean>> deleted = new MutableLiveData<>();

    private String templateId;
    private boolean providerMode;

    @Inject
    public TemplateCommentsViewModel(TemplateCommentRepository repository,
                                     UserRepository userRepository,
                                     AppExecutors executors) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.executors = executors;
    }

    public LiveData<Resource<TemplateCommentsDto>> getComments() {
        return comments;
    }

    public LiveData<Boolean> isSending() {
        return sending;
    }

    public LiveData<Event<ApiError>> getActionError() {
        return actionError;
    }

    public LiveData<Event<Boolean>> getSubmitted() {
        return submitted;
    }

    public LiveData<Event<Boolean>> getDeleted() {
        return deleted;
    }

    public boolean isLoggedIn() {
        return userRepository.hasSession();
    }

    public void start(String templateId, boolean providerMode) {
        if (templateId.equals(this.templateId) && this.providerMode == providerMode
                && comments.getValue() != null) {
            return;
        }
        this.templateId = templateId;
        this.providerMode = providerMode;
        load();
    }

    public void load() {
        comments.setValue(Resource.loading());
        String id = templateId;
        boolean provider = providerMode;
        executors.networkIO().execute(() -> {
            Resource<TemplateCommentsDto> result = provider
                    ? repository.listForProvider(id)
                    : repository.listPublic(id);
            comments.postValue(result);
        });
    }

    public void sendComment(String text, @Nullable String replyToCommentId) {
        if (Boolean.TRUE.equals(sending.getValue())) {
            return;
        }
        String trimmed = text == null ? "" : text.trim();
        if (trimmed.isEmpty() || trimmed.codePointCount(0, trimmed.length()) > MAX_CODE_POINTS) {
            return;
        }
        sending.setValue(true);
        String id = templateId;
        boolean isReply = providerMode && replyToCommentId != null;
        executors.networkIO().execute(() -> {
            if (isReply) {
                var res = repository.replyAsProvider(id, replyToCommentId, trimmed);
                handleSendResult(res.getStatus() == Resource.Status.SUCCESS, res.getError());
            } else {
                var res = repository.createComment(id, trimmed);
                handleSendResult(res.getStatus() == Resource.Status.SUCCESS, res.getError());
            }
        });
    }

    private void handleSendResult(boolean ok, @Nullable ApiError error) {
        executors.mainThread().execute(() -> {
            sending.setValue(false);
            if (ok) {
                submitted.setValue(new Event<>(true));
                load();
            } else {
                actionError.setValue(new Event<>(error));
            }
        });
    }

    public void deleteComment(String commentId) {
        String id = templateId;
        executors.networkIO().execute(() -> {
            Resource<Boolean> res = repository.deleteComment(id, commentId);
            executors.mainThread().execute(() -> {
                if (res.getStatus() == Resource.Status.SUCCESS) {
                    deleted.setValue(new Event<>(true));
                    load();
                } else {
                    actionError.setValue(new Event<>(res.getError()));
                }
            });
        });
    }
}
