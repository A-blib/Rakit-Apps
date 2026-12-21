package com.aris.templateapp.ui.workspace;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.Workspace;
import com.aris.templateapp.data.repository.WorkspaceRepository;
import com.aris.templateapp.databinding.SheetWorkspacePickerBinding;
import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.google.android.material.snackbar.Snackbar;

import java.util.List;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Pemilih ruang kerja dari app bar Dashboard Pembuat Website: hanya untuk berpindah. Memilih ruang kerja lain langsung
 * berlaku di seluruh app lewat {@link WorkspaceRepository#select}. Kelola/buat/gabung ada di Pengaturan.
 */
@AndroidEntryPoint
public class WorkspacePickerSheet extends BottomSheetDialogFragment {

    public static final String TAG = "WorkspacePickerSheet";

    @Inject
    WorkspaceRepository workspaceRepository;
    @Inject
    ThumbnailLoader thumbnailLoader;

    private SheetWorkspacePickerBinding binding;

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = SheetWorkspacePickerBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        workspaceRepository.getWorkspaces().observe(getViewLifecycleOwner(), this::bind);
    }

    private void bind(List<Workspace> workspaces) {
        Workspace active = workspaceRepository.getActive().getValue();
        WorkspaceRows.bind(binding.list, workspaces, active, thumbnailLoader, workspace -> {
            if (active == null || !active.getId().equals(workspace.getId())) {
                workspaceRepository.select(workspace);
                Snackbar.make(requireParentFragment().requireView(),
                        getString(R.string.workspace_switched, workspace.getName()), Snackbar.LENGTH_SHORT).show();
            }
            dismiss();
        });
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
