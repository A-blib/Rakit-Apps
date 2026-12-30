package com.aris.templateapp.ui.creator;

import android.animation.ValueAnimator;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Shader;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.ColorRes;
import androidx.annotation.DrawableRes;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.StringRes;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.User;
import com.aris.templateapp.data.model.Website;
import com.aris.templateapp.data.model.WebsiteQuery;
import com.aris.templateapp.data.model.Workspace;
import com.aris.templateapp.data.model.WorkspaceRole;
import com.aris.templateapp.databinding.FragmentCreatorHomeBinding;
import com.aris.templateapp.databinding.ItemRowBinding;
import com.aris.templateapp.databinding.ViewHomeActionBinding;
import com.aris.templateapp.ui.billing.BillingDialogs;
import com.aris.templateapp.ui.comment.TemplateCommentsSheet;
import com.aris.templateapp.ui.common.CurrentUserViewModel;
import com.aris.templateapp.ui.common.PagerAwareSwipe;
import com.aris.templateapp.ui.common.StatusBannerView;
import com.aris.templateapp.ui.common.Typewriter;
import com.aris.templateapp.ui.guide.Guide;
import com.aris.templateapp.ui.guide.GuideFragment;
import com.aris.templateapp.ui.guide.GuideStore;
import com.aris.templateapp.ui.organization.OrganizationArgs;
import com.aris.templateapp.ui.website.WebsiteArgs;
import com.aris.templateapp.ui.website.WebsitePreviewAdapter;
import com.aris.templateapp.ui.workspace.WorkspaceViewModel;

import java.util.List;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Tab Beranda pembuat website (alur-pembuatan-website.md bagian 3), gaya Beranda Canva: kepala bergradasi + cari
 * template, Lanjutkan (hanya jika ruang kerja sudah punya website), grid aksi "Yuk mulai bikin", template rekomendasi,
 * panduan. Permintaan terbit & perubahan belum diterbitkan ada di halaman Pesan (ikon amplop app bar, MessagesFragment).
 */
@AndroidEntryPoint
public class CreatorHomeFragment extends Fragment {

    @Inject
    ThumbnailLoader thumbnailLoader;

    @Inject
    GuideStore guideStore;

    private FragmentCreatorHomeBinding binding;
    private CreatorHomeViewModel viewModel;
    private CurrentUserViewModel userViewModel;
    private WebsitePreviewAdapter previewAdapter;
    private GalleryAdapter recommendAdapter;
    @Nullable private Workspace workspace;
    private boolean resumedBefore;

    /** Judul Beranda diketik bergantian seperti mesin ketik (keputusan Aris, 21 Des 2026). */
    private static final long CARET_BLINK_MS = 530;
    private final Handler handler = new Handler(Looper.getMainLooper());
    @Nullable private Typewriter typewriter;
    private boolean caretOn = true;
    private final Runnable typeStep = new Runnable() {
        @Override
        public void run() {
            long delay = typewriter.step();
            caretOn = true;
            renderHeadline();
            handler.postDelayed(this, delay);
        }
    };
    private final Runnable caretBlink = new Runnable() {
        @Override
        public void run() {
            caretOn = !caretOn;
            renderHeadline();
            handler.postDelayed(this, CARET_BLINK_MS);
        }
    };

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentCreatorHomeBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        // Milik Activity (bukan tab ini) karena ikon & halaman Pesan memakai data yang sama.
        viewModel = new ViewModelProvider(requireActivity()).get(CreatorHomeViewModel.class);
        userViewModel = new ViewModelProvider(this).get(CurrentUserViewModel.class);

        if (shell().isProviderSuspended()) {
            binding.suspendedBanner.setVisibility(View.VISIBLE);
            binding.suspendedBanner.bind(StatusBannerView.Kind.ERROR, getString(R.string.provider_suspended_redirect),
                    R.drawable.ic_block);
        }

        paintHeroGradient();
        if (typewriter == null) {
            typewriter = new Typewriter(getResources().getStringArray(R.array.home_headlines));
        }
        renderHeadline();
        binding.search.setOnClickListener(v -> shell().openGallerySearch());
        binding.continueHeader.title.setText(R.string.home_continue_title);
        binding.continueHeader.getRoot().setOnClickListener(v -> shell().openWebsites(WebsiteQuery.Filter.ALL));
        binding.recommendHeader.getRoot().setOnClickListener(v ->
                shell().openGallery(viewModel.getRecommendedCategory()));
        bindAction(binding.actionTemplate, R.drawable.ic_grid_view, R.string.start_template_title,
                R.color.color_tile_1, R.color.color_tile_icon_1, v -> shell().start(PendingStart.Option.TEMPLATE));
        bindAction(binding.actionCustom, R.drawable.ic_edit, R.string.start_custom_title,
                R.color.color_tile_3, R.color.color_tile_icon_3, v -> shell().start(PendingStart.Option.ASSEMBLED));
        bindAction(binding.actionGuides, R.drawable.ic_help, R.string.home_guides_title,
                R.color.color_tile_5, R.color.color_tile_icon_5,
                v -> binding.scroll.smoothScrollTo(0, binding.guidesTitle.getTop()));
        bindAction(binding.actionInvite, R.drawable.ic_group_add, R.string.home_action_invite,
                R.color.color_tile_4, R.color.color_tile_icon_4, v -> openOrganization());

        previewAdapter = new WebsitePreviewAdapter(thumbnailLoader, this::open);
        binding.continueList.setAdapter(previewAdapter);
        recommendAdapter = GalleryAdapter.cards(thumbnailLoader,
                template -> TemplateOpener.open(this, template),
                template -> TemplateCommentsSheet.showForClient(this, template.id, template.name));
        binding.recommendList.setAdapter(recommendAdapter);
        // Kedua daftar digeser ke samping di dalam tab yang juga bisa digeser; tanpa ini tab yang selalu bergerak.
        PagerAwareSwipe.attach(binding.continueList);
        PagerAwareSwipe.attach(binding.recommendList);

        new ViewModelProvider(this).get(WorkspaceViewModel.class).getActive().observe(getViewLifecycleOwner(), active -> {
            workspace = userViewModel.isLoggedInNow() ? active : null;
            viewModel.setWorkspace(workspace);
            bindRecommendTitle();
            render();
        });
        userViewModel.getUser().observe(getViewLifecycleOwner(), user -> render());
        viewModel.getHome().observe(getViewLifecycleOwner(), home -> render());
        viewModel.getRecommendations().observe(getViewLifecycleOwner(), templates -> {
            binding.recommendSection.setVisibility(templates.isEmpty() ? View.GONE : View.VISIBLE);
            recommendAdapter.submitList(templates);
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        // Tab tampil lagi / kembali dari layar lain: anggota lain mungkin sudah mengubah website. Resume pertama
        // dilewati karena data baru saja dimuat saat ruang kerja aktif diketahui.
        if (resumedBefore) {
            viewModel.load();
        }
        resumedBefore = true;
        // Hanya saat Beranda tampil (tab lain berhenti di onPause), dan tidak jika animasi dimatikan di pengaturan HP.
        if (ValueAnimator.areAnimatorsEnabled()) {
            handler.postDelayed(typeStep, Typewriter.HOLD_MS);
            handler.postDelayed(caretBlink, CARET_BLINK_MS);
        }
        // Nama untuk "Hai, {nama}" dan status masuk/tamu dibaca ulang (mis. setelah masuk atau ubah nama).
        userViewModel.reload();
        bindGuides();
    }

    @Override
    public void onPause() {
        super.onPause();
        handler.removeCallbacksAndMessages(null);
    }

    /**
     * Teks yang sudah diketik + kursor. Kursor yang "mati" diberi warna transparan (bukan dihapus) agar lebar baris
     * tetap dan judul tidak melompat. Tanpa animasi (diatur di HP), kalimat pertama tampil diam tanpa kursor.
     */
    private void renderHeadline() {
        if (binding == null || typewriter == null) {
            return;
        }
        if (!ValueAnimator.areAnimatorsEnabled()) {
            binding.heroTitle.setText(typewriter.fullLine());
            return;
        }
        String text = typewriter.text();
        SpannableStringBuilder line = new SpannableStringBuilder(text).append(getString(R.string.typing_caret));
        if (typewriter.isHolding() && !caretOn) {
            line.setSpan(new ForegroundColorSpan(Color.TRANSPARENT), text.length(), line.length(),
                    Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        binding.heroTitle.setText(line);
        // Pembaca layar membaca kalimat utuh, bukan potongan yang sedang diketik.
        binding.heroTitle.setContentDescription(typewriter.fullLine());
    }

    private CreatorDashboardFragment shell() {
        return (CreatorDashboardFragment) requireParentFragment();
    }

    private void render() {
        CreatorHomeViewModel.Home home = viewModel.getHome().getValue();
        User user = userViewModel.getUser().getValue();
        boolean guest = user == null;
        binding.hi.setVisibility(guest ? View.GONE : View.VISIBLE);
        if (!guest) {
            binding.hi.setText(getString(R.string.home_hi, firstName(user.getDisplayName())));
        }
        boolean hasWebsites = !guest && home != null && Boolean.TRUE.equals(home.hasWebsites);
        List<Website> recent = hasWebsites ? home.recent : null;
        binding.continueSection.setVisibility(recent == null || recent.isEmpty() ? View.GONE : View.VISIBLE);
        previewAdapter.submitList(recent);
        // Mengundang hanya bisa dilakukan Pemilik/Admin organisasi; INVISIBLE agar grid tetap sejajar.
        boolean canInvite = workspace != null && !workspace.isPersonal()
                && (workspace.getRole() == WorkspaceRole.OWNER || workspace.getRole() == WorkspaceRole.ADMIN);
        binding.actionInvite.getRoot().setVisibility(canInvite ? View.VISIBLE : View.INVISIBLE);
    }

    private void bindAction(ViewHomeActionBinding action, @DrawableRes int icon, @StringRes int label,
                            @ColorRes int tile, @ColorRes int tint, View.OnClickListener onClick) {
        action.icon.setImageResource(icon);
        action.icon.setImageTintList(ContextCompat.getColorStateList(requireContext(), tint));
        action.tile.setBackgroundTintList(ContextCompat.getColorStateList(requireContext(), tile));
        action.label.setText(label);
        action.getRoot().setOnClickListener(onClick);
    }

    /** Judul besar diwarnai gradasi biru → ungu seperti judul Beranda Canva; lebar teks baru diketahui setelah layout. */
    private void paintHeroGradient() {
        binding.heroTitle.addOnLayoutChangeListener((v, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom) ->
                binding.heroTitle.getPaint().setShader(new LinearGradient(0, 0, right - left, 0,
                        ContextCompat.getColor(requireContext(), R.color.color_primary),
                        ContextCompat.getColor(requireContext(), R.color.color_hero_gradient_end),
                        Shader.TileMode.CLAMP)));
    }

    private void openOrganization() {
        if (workspace != null) {
            NavHostFragment.findNavController(this)
                    .navigate(R.id.organizationFragment, OrganizationArgs.of(workspace.getId()));
        }
    }

    private void bindRecommendTitle() {
        // Ruang pribadi dan tamu tidak punya kategori organisasi, jadi judulnya "Template populer" (bagian 6).
        boolean organization = workspace != null && !workspace.isPersonal();
        binding.recommendHeader.title.setText(organization
                ? getString(R.string.home_recommend_for, workspace.getGreetingName())
                : getString(R.string.home_recommend_popular));
    }

    /**
     * Kartu Lanjutkan seharusnya langsung membuka editor (bagian 2.3). Editor yang tersinkron ke cloud baru ada di
     * fase T4, jadi sementara ini membuka halaman kelola website.
     */
    private void open(Website website) {
        if (website.billingLocked) {
            // Dialog di dashboard: setelah lunas, dashboard memuat ulang Beranda (website hidup lagi).
            BillingDialogs.askSubscribe(requireParentFragment(), BillingDialogs.SUBSCRIPTION_EXPIRED);
            return;
        }
        NavHostFragment.findNavController(this).navigate(R.id.websiteManageFragment, WebsiteArgs.of(website));
    }

    /** "Rina Pratama" → "Rina". */
    static String firstName(String displayName) {
        String trimmed = displayName == null ? "" : displayName.trim();
        int space = trimmed.indexOf(' ');
        return space < 0 ? trimmed : trimmed.substring(0, space);
    }

    /** Dibaca ulang setiap tab tampil, agar titik "baru" hilang setelah panduan dibuka. */
    private void bindGuides() {
        binding.guideList.removeAllViews();
        for (Guide guide : Guide.forAudience(Guide.Audience.CREATOR)) {
            ItemRowBinding row = ItemRowBinding.inflate(getLayoutInflater(), binding.guideList, true);
            row.title.setText(guide.title);
            row.detail.setText(R.string.badge_coming_soon);
            row.detail.setVisibility(guide.available ? View.GONE : View.VISIBLE);
            boolean isNew = !guideStore.isOpened(guide);
            row.newDot.setVisibility(isNew ? View.VISIBLE : View.GONE);
            row.newDot.setContentDescription(isNew ? getString(R.string.cd_guide_new) : null);
            row.getRoot().setOnClickListener(v -> GuideFragment.open(this, guide));
        }
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        resumedBefore = false;
        handler.removeCallbacksAndMessages(null);
        binding = null;
    }
}
