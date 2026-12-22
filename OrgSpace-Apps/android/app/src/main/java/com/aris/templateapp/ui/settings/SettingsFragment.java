package com.aris.templateapp.ui.settings;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;

import com.aris.templateapp.BuildConfig;
import com.aris.templateapp.R;
import com.aris.templateapp.core.storage.ThemeStore;
import com.aris.templateapp.data.model.Workspace;
import com.aris.templateapp.data.repository.WorkspaceRepository;
import com.aris.templateapp.databinding.FragmentSettingsBinding;
import com.aris.templateapp.ui.common.CurrentUserViewModel;
import com.aris.templateapp.ui.common.HomeNavigator;
import com.aris.templateapp.ui.organization.OrganizationArgs;
import com.aris.templateapp.ui.profile.ProfileViewModel;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.google.android.material.snackbar.Snackbar;

import java.util.List;
import java.util.Optional;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/** Pengaturan (bagian 9.4): daftar bergrup dengan judul grup mono. Grup Ruang kerja & Akun hanya untuk user login. */
@AndroidEntryPoint
public class SettingsFragment extends Fragment {

    @Inject
    Optional<DebugMenu> debugMenu;

    @Inject
    ThemeStore themeStore;

    @Inject
    WorkspaceRepository workspaceRepository;

    /** Urutan pilihan di dialog Tema. */
    private static final ThemeStore.Theme[] THEMES = {ThemeStore.Theme.SYSTEM, ThemeStore.Theme.LIGHT,
            ThemeStore.Theme.DARK, ThemeStore.Theme.DARK_MONO};
    private static final int[] THEME_LABELS = {R.string.theme_system, R.string.theme_light, R.string.theme_dark,
            R.string.theme_dark_mono};

    private FragmentSettingsBinding binding;
    private CurrentUserViewModel userViewModel;

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentSettingsBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        // Logika keluar sama dengan tab Profil, jadi ProfileViewModel dipakai ulang.
        ProfileViewModel profileViewModel = new ViewModelProvider(this).get(ProfileViewModel.class);

        binding.toolbar.setNavigationOnClickListener(v -> NavHostFragment.findNavController(this).navigateUp());
        binding.linkedMethodsItem.setOnClickListener(v ->
                NavHostFragment.findNavController(this).navigate(R.id.action_settings_to_linked_methods));
        binding.version.setText(getString(R.string.settings_version, BuildConfig.VERSION_NAME));
        debugMenu.ifPresent(menu -> menu.addTo(binding.debugContainer, this));
        bindTheme();
        binding.themeItem.setOnClickListener(v -> showThemeDialog());
        userViewModel = new ViewModelProvider(this).get(CurrentUserViewModel.class);
        userViewModel.getUser().observe(getViewLifecycleOwner(), user -> {
            binding.accountGroup.setVisibility(user == null ? View.GONE : View.VISIBLE);
            binding.workspaceGroup.setVisibility(user == null ? View.GONE : View.VISIBLE);
        });
        workspaceRepository.getWorkspaces().observe(getViewLifecycleOwner(), list -> bindWorkspace());
        workspaceRepository.getActive().observe(getViewLifecycleOwner(), active -> bindWorkspace());
        binding.manageWorkspaceItem.setOnClickListener(v -> {
            Workspace active = workspaceRepository.getActive().getValue();
            if (active != null) {
                NavHostFragment.findNavController(this)
                        .navigate(R.id.organizationFragment, OrganizationArgs.of(active.getId()));
            }
        });
        // Setelah form selesai, form itu sendiri membawa user ke dashboard dengan ruang kerja barunya.
        binding.createWorkspaceItem.setOnClickListener(v ->
                NavHostFragment.findNavController(this).navigate(R.id.organizationFormFragment));
        binding.joinWorkspaceItem.setOnClickListener(v ->
                NavHostFragment.findNavController(this).navigate(R.id.joinOrganizationFragment));
        binding.personalWorkspaceItem.setOnClickListener(v ->
                NavHostFragment.findNavController(this).navigate(R.id.personalSpaceFragment));
        binding.signOutItem.setOnClickListener(v -> profileViewModel.signOut());
        binding.subscriptionItem.setOnClickListener(v ->
                com.aris.templateapp.ui.billing.PaymentSheet.showSubscription(this));
        profileViewModel.isLoading().observe(getViewLifecycleOwner(), loading -> binding.signOutItem.setEnabled(!loading));
        profileViewModel.getSignedOut().observe(getViewLifecycleOwner(), event -> {
            if (event.getContentIfNotHandled() != null) {
                View root = requireActivity().findViewById(android.R.id.content);
                HomeNavigator.navigateHome(this, null);
                Snackbar.make(root, R.string.signed_out, Snackbar.LENGTH_SHORT).show();
            }
        });
    }

    /** "Kelola ..." untuk ruang kerja aktif (label beda untuk ruang pribadi); ruang pribadi maks satu per akun. */
    private void bindWorkspace() {
        Workspace active = workspaceRepository.getActive().getValue();
        binding.manageWorkspaceItem.setVisibility(active == null ? View.GONE : View.VISIBLE);
        if (active != null) {
            binding.manageWorkspaceTitle.setText(active.isPersonal() ? R.string.workspace_picker_manage_personal
                    : R.string.workspace_picker_manage);
            binding.manageWorkspaceName.setText(active.getName());
        }
        List<Workspace> list = workspaceRepository.getWorkspaces().getValue();
        boolean hasPersonal = list != null && list.stream().anyMatch(Workspace::isPersonal);
        binding.personalWorkspaceItem.setVisibility(hasPersonal ? View.GONE : View.VISIBLE);
    }

    private void bindTheme() {
        ThemeStore.Theme current = themeStore.getTheme();
        for (int i = 0; i < THEMES.length; i++) {
            if (THEMES[i] == current) {
                binding.themeValue.setText(THEME_LABELS[i]);
            }
        }
    }

    /** Memilih tema langsung menerapkannya; layar dibuat ulang dengan warna baru dan tetap di Pengaturan. */
    private void showThemeDialog() {
        ThemeStore.Theme current = themeStore.getTheme();
        String[] labels = new String[THEMES.length];
        int checked = 0;
        for (int i = 0; i < THEMES.length; i++) {
            labels[i] = getString(THEME_LABELS[i]);
            if (THEMES[i] == current) {
                checked = i;
            }
        }
        new MaterialAlertDialogBuilder(requireContext())
                .setTitle(R.string.settings_theme)
                .setSingleChoiceItems(labels, checked, (dialog, which) -> {
                    dialog.dismiss();
                    if (THEMES[which] != current) {
                        boolean monoChanged = (THEMES[which] == ThemeStore.Theme.DARK_MONO)
                                != (current == ThemeStore.Theme.DARK_MONO);
                        themeStore.setTheme(THEMES[which]);
                        // Gelap biru ↔ gelap monokrom tidak mengubah mode malam, jadi AppCompat tidak membuat ulang
                        // layar. Ditunda satu giliran: kalau mode malam ikut berubah, layar ini sudah dibuat ulang
                        // AppCompat lebih dulu (fragmen lama tidak lagi isAdded) dan tidak perlu dua kali.
                        if (monoChanged) {
                            binding.getRoot().post(() -> {
                                if (isAdded()) {
                                    requireActivity().recreate();
                                }
                            });
                        }
                    }
                })
                .setNegativeButton(R.string.action_cancel, null)
                .show();
    }

    @Override
    public void onStart() {
        super.onStart();
        userViewModel.reload();
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
