package com.aris.templateapp.ui.creator;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.IdRes;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.NavOptions;
import androidx.navigation.fragment.NavHostFragment;
import androidx.viewpager2.widget.ViewPager2;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.WebsiteQuery;
import com.aris.templateapp.data.model.Workspace;
import com.aris.templateapp.databinding.FragmentCreatorDashboardBinding;
import com.aris.templateapp.ui.billing.ExpiredReminder;
import com.aris.templateapp.ui.billing.PaymentSheet;
import com.aris.templateapp.ui.common.AppBarAccount;
import com.aris.templateapp.ui.common.CurrentUserViewModel;
import com.aris.templateapp.ui.common.DashboardPager;
import com.aris.templateapp.ui.common.KeyboardAwareBottomBar;
import com.aris.templateapp.ui.editor.EditorNav;
import com.aris.templateapp.ui.website.WebsitesViewModel;
import com.aris.templateapp.ui.workspace.WorkspacePickerSheet;
import com.aris.templateapp.ui.workspace.WorkspaceViewModel;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Shell Dashboard Pembuat Website (alur-pembuatan-website.md bagian 2), untuk tamu maupun user login:
 * app bar (tombol Masuk untuk tamu; profil lewat tab Profil) + ViewPager2 berisi 4 tab + bottom navigation dengan tombol + di tengah.
 * Tab bisa dipilih lewat bottom navigation atau digeser ke samping, sama seperti Dashboard Provider.
 */
@AndroidEntryPoint
public class CreatorDashboardFragment extends Fragment {

    /** Argumen navigasi (lihat nav_graph.xml): true jika user dialihkan ke sini karena mode provider ditangguhkan. */
    public static final String ARG_PROVIDER_SUSPENDED = "providerSuspended";

    /** Urutan tab = urutan halaman ViewPager2. Slot tombol + di menu bukan tab, jadi tidak ada di sini. */
    static final int[] TABS = {R.id.tab_creator_home, R.id.tab_creator_projects, R.id.tab_creator_gallery,
            R.id.tab_creator_profile};

    @Inject
    ThumbnailLoader thumbnailLoader;

    private FragmentCreatorDashboardBinding binding;
    private CurrentUserViewModel userViewModel;
    private WorkspaceViewModel workspaceViewModel;
    private CreatorHomeViewModel homeViewModel;
    private KeyboardAwareBottomBar keyboardAware;

    /** Tombol kembali di tab selain Beranda membuka Beranda dulu; di Beranda baru menutup app. */
    private final OnBackPressedCallback backToHome = new OnBackPressedCallback(false) {
        @Override
        public void handleOnBackPressed() {
            selectTab(R.id.tab_creator_home);
        }
    };

    private final ViewPager2.OnPageChangeCallback pageChange = new ViewPager2.OnPageChangeCallback() {
        @Override
        public void onPageSelected(int position) {
            binding.bottomNav.getMenu().findItem(TABS[position]).setChecked(true);
            backToHome.setEnabled(position != 0);
            // Header ruang kerja + ikon Pesan hanya di Beranda (keputusan Aris, 21 Des 2026): tab lain lebih lega.
            binding.toolbar.setVisibility(position == 0 ? View.VISIBLE : View.GONE);
        }
    };

    public static Bundle args(boolean providerSuspended) {
        Bundle args = new Bundle();
        args.putBoolean(ARG_PROVIDER_SUSPENDED, providerSuspended);
        return args;
    }

    boolean isProviderSuspended() {
        return getArguments() != null && getArguments().getBoolean(ARG_PROVIDER_SUSPENDED, false);
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentCreatorDashboardBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        userViewModel = new ViewModelProvider(this).get(CurrentUserViewModel.class);
        workspaceViewModel = new ViewModelProvider(this).get(WorkspaceViewModel.class);
        // Milik Activity: dipakai bersama tab Beranda dan halaman Pesan. Dashboard ikut mengatur ruang kerjanya agar
        // angka Pesan tetap benar walau tab Beranda sedang tidak dibuat ViewPager.
        homeViewModel = new ViewModelProvider(requireActivity()).get(CreatorHomeViewModel.class);
        homeViewModel.getHome().observe(getViewLifecycleOwner(), home -> bindInbox());
        userViewModel.getUser().observe(getViewLifecycleOwner(), user -> {
            AppBarAccount.bind(binding.account, user);
            if (user != null) {
                ExpiredReminder.check(this, user.getId());
            }
            bindWorkspace(user == null ? null : workspaceViewModel.getActive().getValue());
            bindInbox();
        });
        workspaceViewModel.getActive().observe(getViewLifecycleOwner(), workspace -> {
            bindWorkspace(userViewModel.getUser().getValue() == null ? null : workspace);
            homeViewModel.setWorkspace(userViewModel.isLoggedInNow() ? workspace : null);
            if (workspace != null && userViewModel.isLoggedInNow()) {
                PendingStart.Option pending = new ViewModelProvider(requireActivity()).get(PendingStart.class).take();
                if (pending != null) {
                    start(pending);
                }
            }
        });
        // Langganan dari pop-up dashboard / kartu website terkunci lunas: server sudah menghidupkan lagi websitenya.
        getChildFragmentManager().setFragmentResultListener(PaymentSheet.RESULT_PAID, getViewLifecycleOwner(),
                (key, result) -> {
                    new ViewModelProvider(this).get(WebsitesViewModel.class).refresh();
                    homeViewModel.load();
                });
        workspaceViewModel.getNeedsWorkspace().observe(getViewLifecycleOwner(), event -> {
            if (event.getContentIfNotHandled() != null) {
                // User lama tanpa ruang kerja: tampilkan layar pilihan yang sama dengan onboarding (bagian 5).
                NavHostFragment.findNavController(this).navigate(R.id.workspaceChoiceFragment, null,
                        new NavOptions.Builder().setPopUpTo(R.id.creatorDashboardFragment, true).build());
            }
        });
        binding.workspaceSwitcher.setOnClickListener(v -> {
            if (getChildFragmentManager().findFragmentByTag(WorkspacePickerSheet.TAG) == null) {
                new WorkspacePickerSheet().show(getChildFragmentManager(), WorkspacePickerSheet.TAG);
            }
        });
        binding.account.inbox.setOnClickListener(v -> {
            homeViewModel.load();
            NavHostFragment.findNavController(this).navigate(R.id.messagesFragment);
        });
        binding.account.signInButton.setOnClickListener(v ->
                NavHostFragment.findNavController(this).navigate(R.id.action_creator_dashboard_to_login));

        keyboardAware = KeyboardAwareBottomBar.attach(binding.getRoot(), binding.bottomBar, binding.bottomNavDivider);
        requireActivity().getOnBackPressedDispatcher().addCallback(getViewLifecycleOwner(), backToHome);

        binding.pager.setAdapter(new CreatorTabsAdapter(this));
        DashboardPager.enter(this, binding.pager, TABS.length);
        binding.pager.registerOnPageChangeCallback(pageChange);
        pageChange.onPageSelected(binding.pager.getCurrentItem());
        binding.bottomNav.setOnItemSelectedListener(item -> {
            int position = indexOf(item.getItemId());
            if (position >= 0 && binding.pager.getCurrentItem() != position) {
                binding.pager.setCurrentItem(position, true);
            }
            return position >= 0;
        });
        binding.createButton.setOnClickListener(v -> showCreateSheet());
    }

    @Override
    public void onStart() {
        super.onStart();
        // Dibaca ulang setiap layar tampil lagi, mis. setelah kembali dari layar Masuk.
        userViewModel.reload();
        if (userViewModel.isLoggedInNow()) {
            workspaceViewModel.refresh();
        }
    }

    /** Tombol +, "Mulai sekarang", dan kartu "Mulai" membuka bottom sheet yang sama. */
    public void showCreateSheet() {
        if (getChildFragmentManager().findFragmentByTag(CreateProjectSheet.TAG) == null) {
            new CreateProjectSheet().show(getChildFragmentManager(), CreateProjectSheet.TAG);
        }
    }

    /**
     * Pakai template / Rakit sendiri. Website disimpan di cloud milik ruang kerja, jadi tamu diminta masuk dulu;
     * pilihannya disimpan dan dijalankan setelah masuk & onboarding (alur-pembuatan-website.md G1).
     */
    public void start(PendingStart.Option option) {
        if (!userViewModel.isLoggedInNow() || workspaceViewModel.getActive().getValue() == null) {
            new ViewModelProvider(requireActivity()).get(PendingStart.class).set(option);
            if (!userViewModel.isLoggedInNow()) {
                NavHostFragment.findNavController(this).navigate(R.id.action_creator_dashboard_to_login);
            }
            return;
        }
        if (option == PendingStart.Option.TEMPLATE) {
            selectTab(R.id.tab_creator_gallery);
        } else {
            // Nama awal website Rakit sendiri: "Website {org}" (alur-pembuatan-website.md bagian 1).
            Workspace workspace = workspaceViewModel.getActive().getValue();
            EditorNav.openCustomEditor(this, getString(R.string.website_default_name, workspace.getGreetingName()));
        }
    }

    public void selectTab(@IdRes int tab) {
        int position = indexOf(tab);
        if (binding != null && position >= 0) {
            binding.pager.setCurrentItem(position, true);
        }
    }

    /** "Lihat semua" Lanjutkan & banner Beranda: buka tab Website dengan chip tertentu. */
    public void openWebsites(WebsiteQuery.Filter filter) {
        new ViewModelProvider(this).get(WebsitesViewModel.class).setFilter(filter);
        selectTab(R.id.tab_creator_projects);
    }

    /** "Lihat semua" di "Template untuk {org}": buka tab Template dengan kategori yang sesuai sudah terpilih. */
    public void openGallery(@Nullable String category) {
        new ViewModelProvider(requireActivity()).get(GalleryViewModel.class)
                .setCategory(category == null ? GalleryViewModel.ALL : category);
        selectTab(R.id.tab_creator_gallery);
    }

    /** Kolom cari di Beranda: buka tab Template (semua kategori) dengan kolom cari siap diketik. */
    public void openGallerySearch() {
        GalleryViewModel gallery = new ViewModelProvider(requireActivity()).get(GalleryViewModel.class);
        gallery.setCategory(GalleryViewModel.ALL);
        gallery.requestSearchFocus();
        selectTab(R.id.tab_creator_gallery);
    }

    /** Ikon Pesan hanya untuk user login yang punya ruang kerja; angka = jumlah pesan (maks "9+"). */
    private void bindInbox() {
        if (binding == null) {
            return;
        }
        boolean show = userViewModel.getUser().getValue() != null && workspaceViewModel.getActive().getValue() != null;
        binding.account.inbox.setVisibility(show ? View.VISIBLE : View.GONE);
        int count = MessagesFragment.count(homeViewModel.getHome().getValue());
        binding.account.inboxBadge.setVisibility(show && count > 0 ? View.VISIBLE : View.GONE);
        binding.account.inboxBadge.setText(count > 9 ? getString(R.string.messages_badge_many) : String.valueOf(count));
        binding.account.inbox.setContentDescription(count > 0
                ? getResources().getQuantityString(R.plurals.messages_new, count, count)
                : getString(R.string.messages_title));
    }

    /** Tamu atau belum punya ruang kerja: judul "OrgSpace". Selain itu: nama ruang kerja + panah pemilih. */
    private void bindWorkspace(@Nullable Workspace workspace) {
        if (binding == null) {
            return;
        }
        boolean show = workspace != null;
        binding.workspaceSwitcher.setVisibility(show ? View.VISIBLE : View.GONE);
        binding.toolbar.setTitle(show ? null : getString(R.string.app_name));
        if (show) {
            // Nama singkat lebih muat di app bar ("OSIS Smansa"); nama lengkap tetap ada di pemilih.
            binding.workspaceName.setText(workspace.getGreetingName());
            binding.workspaceSwitcher.setContentDescription(getString(R.string.cd_workspace_picker, workspace.getName()));
            binding.workspaceInitial.setText(AppBarAccount.initialOf(workspace.getName()));
            binding.workspaceInitial.setVisibility(View.VISIBLE);
            binding.workspaceLogo.setImageDrawable(null);
            thumbnailLoader.load(workspace.getLogoUrl(), binding.workspaceLogo,
                    () -> binding.workspaceInitial.setVisibility(View.INVISIBLE));
        }
    }

    private static int indexOf(@IdRes int tab) {
        for (int i = 0; i < TABS.length; i++) {
            if (TABS[i] == tab) {
                return i;
            }
        }
        return -1;
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        keyboardAware.detach();
        binding.pager.unregisterOnPageChangeCallback(pageChange);
        binding = null;
    }
}
