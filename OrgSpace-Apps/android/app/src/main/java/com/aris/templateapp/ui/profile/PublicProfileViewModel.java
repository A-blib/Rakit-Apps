package com.aris.templateapp.ui.profile;

import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.dto.PublicProfileDto;
import com.aris.templateapp.data.repository.TemplateCommentRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

@HiltViewModel
public class PublicProfileViewModel extends ViewModel {

    private final TemplateCommentRepository repository;
    private final AppExecutors executors;
    private final MutableLiveData<Resource<PublicProfileDto>> profile = new MutableLiveData<>();
    private String userId;

    @Inject
    public PublicProfileViewModel(TemplateCommentRepository repository, AppExecutors executors) {
        this.repository = repository;
        this.executors = executors;
    }

    public LiveData<Resource<PublicProfileDto>> getProfile() {
        return profile;
    }

    public void start(String userId) {
        if (userId.equals(this.userId) && profile.getValue() != null) {
            return;
        }
        this.userId = userId;
        load();
    }

    public void load() {
        profile.setValue(Resource.loading());
        String id = userId;
        executors.networkIO().execute(() -> profile.postValue(repository.publicProfile(id)));
    }
}
