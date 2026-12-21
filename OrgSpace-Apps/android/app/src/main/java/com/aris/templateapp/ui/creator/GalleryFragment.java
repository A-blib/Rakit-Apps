package com.aris.templateapp.ui.creator;

import android.graphics.Rect;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.Menu;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.PopupMenu;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.ConcatAdapter;
import androidx.recyclerview.widget.GridLayoutManager;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.OrgCategories;
import com.aris.templateapp.data.model.Workspace;
import com.aris.templateapp.data.repository.GalleryRepository;
import com.aris.templateapp.data.remote.dto.GalleryPageDto.GalleryTemplateDto;
import com.aris.templateapp.databinding.FragmentGalleryBinding;
import com.aris.templateapp.databinding.ItemGalleryRowBinding;
import com.aris.templateapp.databinding.ViewGalleryBrowseBinding;
import com.aris.templateapp.ui.comment.TemplateCommentsSheet;
import com.aris.templateapp.ui.common.PagerAwareSwipe;
import com.aris.templateapp.ui.common.ErrorMessages;
import com.aris.templateapp.ui.provider.LoadingFooterAdapter;
import com.aris.templateapp.ui.workspace.WorkspaceViewModel;
import com.google.android.material.chip.Chip;
import com.google.android.material.snackbar.Snackbar;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Tab Template (alur-pembuatan-website.md bagian 6.2). Tanpa kategori/pencarian tampil jelajah ala Canva (kotak
 * kategori + carousel) di atas "Semua template"; dengan filter tampil daftar hasil + urutan. Butuh internet.
 */
@AndroidEntryPoint
public class GalleryFragment extends Fragment {

    @Inject
    ThumbnailLoader thumbnailLoader;


    private static final long SEARCH_DELAY_MS = 400;
    private static final int LOAD_MORE_THRESHOLD = 5;
    /** Kotak kategori disusun dua baris yang digeser ke samping, seperti "Jelajahi template" Canva. */
    private static final int TILE_ROWS = 2;
    private static final int ROW_SIZE = 10;

    private static final String[] SORTS = {GalleryRepository.SORT_POPULAR, GalleryRepository.SORT_NEWEST};
    private static final int[] SORT_LABELS = {R.string.sort_popular, R.string.sort_newest};

    private FragmentGalleryBinding binding;
    private GalleryViewModel viewModel;
    private GalleryAdapter adapter;
    @Nullable private Workspace workspace;
    // Chip dipilih dari kode (mis. syncControls) tidak boleh dianggap pilihan user.
    private boolean bindingChips;
    private LoadingFooterAdapter footer;
    private ViewGalleryBrowseBinding browseBinding;
    private BrowseHeaderAdapter browseHeader;
    private CategoryTileAdapter tileAdapter;
    @Nullable private List<GalleryTemplateDto> browsedTemplates;
    @Nullable private List<OrgCategories.Category> browsedCategories;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable applySearch = () -> {
        if (binding != null) {
            viewModel.setQuery(String.valueOf(binding.searchInput.getText()));
        }
    };

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentGalleryBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        viewModel = new ViewModelProvider(requireActivity()).get(GalleryViewModel.class);
        getChildFragmentManager().setFragmentResultListener(TemplateCommentsSheet.RESULT_CHANGED,
                getViewLifecycleOwner(), (key, result) -> viewModel.refresh());

        adapter = GalleryAdapter.list(thumbnailLoader,
                template -> TemplateOpener.open(this, template),
                template -> TemplateCommentsSheet.showForClient(this, template.id, template.name));
        footer = new LoadingFooterAdapter();
        // LayoutManager dipasang dulu: inflate dengan induk binding.list butuh LayoutParams dari LayoutManager.
        binding.list.setLayoutManager(new LinearLayoutManager(requireContext()));
        browseBinding = ViewGalleryBrowseBinding.inflate(getLayoutInflater(), binding.list, false);
        browseHeader = new BrowseHeaderAdapter(browseBinding.getRoot());
        tileAdapter = new CategoryTileAdapter(thumbnailLoader, this::openCategory);
        browseBinding.categoryTiles.setLayoutManager(
                new GridLayoutManager(requireContext(), TILE_ROWS, RecyclerView.HORIZONTAL, false));
        browseBinding.categoryTiles.setAdapter(tileAdapter);
        PagerAwareSwipe.attach(browseBinding.categoryTiles);
        binding.list.setAdapter(new ConcatAdapter(browseHeader, adapter, footer));
        // Jarak samping hanya untuk kartu daftar; tampilan jelajah selebar layar agar carousel sampai ke tepi.
        int sidePadding = getResources().getDimensionPixelSize(R.dimen.screen_padding_horizontal);
        binding.list.addItemDecoration(new RecyclerView.ItemDecoration() {
            @Override
            public void getItemOffsets(@NonNull Rect outRect, @NonNull View child, @NonNull RecyclerView parent,
                                       @NonNull RecyclerView.State state) {
                if (child != browseBinding.getRoot()) {
                    outRect.set(sidePadding, 0, sidePadding, 0);
                }
            }
        });
        binding.list.addOnScrollListener(new RecyclerView.OnScrollListener() {
            @Override
            public void onScrolled(@NonNull RecyclerView recyclerView, int dx, int dy) {
                LinearLayoutManager layout = (LinearLayoutManager) recyclerView.getLayoutManager();
                if (dy > 0 && layout != null
                        && layout.findLastVisibleItemPosition() >= adapter.getItemCount() - LOAD_MORE_THRESHOLD) {
                    viewModel.loadMore();
                }
            }
        });

        binding.searchInput.setText(viewModel.getQuery());
        binding.searchInput.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                handler.removeCallbacks(applySearch);
                handler.postDelayed(applySearch, SEARCH_DELAY_MS);
            }
        });
        binding.searchInput.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                handler.removeCallbacks(applySearch);
                applySearch.run();
                hideKeyboard();
                return true;
            }
            return false;
        });
        syncControls();
        binding.categoryAll.setTag(GalleryViewModel.ALL);
        binding.categoryGroup.setOnCheckedStateChangeListener((group, ids) -> {
            if (!bindingChips && !ids.isEmpty()) {
                Object value = group.findViewById(ids.get(0)).getTag();
                viewModel.setCategory(value == null ? GalleryViewModel.ALL : value.toString());
            }
        });
        viewModel.getCategories().observe(getViewLifecycleOwner(), categories -> {
            buildCategoryChips();
            bindBrowse();
        });
        new ViewModelProvider(this).get(WorkspaceViewModel.class).getActive().observe(getViewLifecycleOwner(), active -> {
            workspace = active;
            buildCategoryChips();
            bindBrowse();
        });
        viewModel.getBrowse().observe(getViewLifecycleOwner(), templates -> bindBrowse());
        binding.sortButton.setOnClickListener(this::showSortMenu);

        viewModel.getState().observe(getViewLifecycleOwner(), this::render);
        // Tab ini dibuat di belakang layar sebelum dibuka; ambil daftar sekarang agar saat dibuka langsung tampil,
        // bukan skeleton sekejap lalu daftar (terlihat berkedip).
        if (viewModel.getState().getValue() == null) {
            viewModel.refresh();
        }
        viewModel.getFocusSearch().observe(getViewLifecycleOwner(), event -> {
            if (event.getContentIfNotHandled() != null) {
                showKeyboard();
            }
        });
        viewModel.getLoadMoreFailed().observe(getViewLifecycleOwner(), event -> {
            var error = event.getContentIfNotHandled();
            if (error != null) {
                Snackbar.make(binding.getRoot(), ErrorMessages.forError(requireContext(), error), Snackbar.LENGTH_LONG)
                        .setAction(R.string.action_retry, v -> viewModel.loadMore())
                        .show();
            }
        });
    }

    /** Tab tampil (pertama kali, digeser/dipilih lagi, kembali dari editor): samakan kontrol lalu ambil data terbaru. */
    @Override
    public void onResume() {
        super.onResume();
        syncControls();
        viewModel.refresh();
    }

    /**
     * Chip "Semua" + kategori sesuai jenjang ruang kerja aktif (alur-pembuatan-website.md 6): SMA tidak melihat
     * BEM, kampus tidak melihat OSIS. Tamu dan ruang pribadi melihat semua kategori.
     */
    private void buildCategoryChips() {
        OrgCategories categories = viewModel.getCategories().getValue();
        if (binding == null || categories == null) {
            return;
        }
        List<OrgCategories.Category> shown = shownCategories(categories);
        bindingChips = true;
        binding.categoryGroup.removeViews(1, binding.categoryGroup.getChildCount() - 1);
        boolean selectedShown = GalleryViewModel.ALL.equals(viewModel.getCategory());
        for (OrgCategories.Category category : shown) {
            Chip chip = new Chip(requireContext());
            chip.setId(View.generateViewId());
            chip.setTag(category.value);
            chip.setText(category.label);
            chip.setCheckable(true);
            binding.categoryGroup.addView(chip);
            selectedShown |= category.value.equals(viewModel.getCategory());
        }
        bindingChips = false;
        // Pindah ke ruang kerja berjenjang lain: kategori terpilih yang tidak ada di jenjang itu dibatalkan.
        if (!selectedShown) {
            viewModel.setCategory(GalleryViewModel.ALL);
        }
        syncControls();
    }

    private List<OrgCategories.Category> shownCategories(OrgCategories categories) {
        String level = workspace == null || workspace.isPersonal() ? null : workspace.getLevel();
        return level == null ? categories.getCategories() : categories.categoriesFor(level);
    }

    /**
     * Tampilan jelajah ala Canva: kotak kategori (thumbnail = template terpopuler kategori itu), lalu baris Populer,
     * Terbaru, dan satu baris per kategori yang punya template.
     */
    private void bindBrowse() {
        OrgCategories categories = viewModel.getCategories().getValue();
        List<GalleryTemplateDto> templates = viewModel.getBrowse().getValue();
        if (binding == null || categories == null || templates == null) {
            return;
        }
        List<OrgCategories.Category> shown = shownCategories(categories);
        // Beberapa observer memanggil ini saat tab dibuka; membangun ulang tanpa perubahan data mengganti semua kotak
        // & carousel (gambar dimuat ulang, ketukan yang sedang berlangsung hilang).
        if (templates == browsedTemplates && shown.equals(browsedCategories)) {
            return;
        }
        browsedTemplates = templates;
        browsedCategories = shown;
        Map<String, List<GalleryTemplateDto>> byCategory = new LinkedHashMap<>();
        for (GalleryTemplateDto template : templates) {
            byCategory.computeIfAbsent(template.category, key -> new ArrayList<>()).add(template);
        }
        List<CategoryTileAdapter.Tile> tiles = new ArrayList<>();
        for (OrgCategories.Category category : shown) {
            tiles.add(new CategoryTileAdapter.Tile(category.value, category.label,
                    firstThumbnail(byCategory.get(category.value))));
        }
        tileAdapter.submit(tiles);

        browseBinding.rows.removeAllViews();
        // Belum ada yang pernah diunduh = urutan "populer" sama saja dengan terbaru, jadi barisnya tidak ditampilkan.
        if (!templates.isEmpty() && templates.get(0).downloads > 0) {
            addRow(getString(R.string.gallery_row_popular),
                    templates.subList(0, Math.min(ROW_SIZE, templates.size())), null);
        }
        List<GalleryTemplateDto> newest = new ArrayList<>(templates);
        // publishedAt berformat ISO-8601, jadi urutan teks = urutan waktu.
        newest.sort(Comparator.comparing((GalleryTemplateDto t) -> t.publishedAt == null ? "" : t.publishedAt)
                .reversed());
        addRow(getString(R.string.gallery_row_newest), newest.subList(0, Math.min(ROW_SIZE, newest.size())), null);
        for (OrgCategories.Category category : shown) {
            List<GalleryTemplateDto> inCategory = byCategory.get(category.value);
            if (inCategory != null) {
                addRow(category.label, inCategory.subList(0, Math.min(ROW_SIZE, inCategory.size())), category.value);
            }
        }
    }

    @Nullable
    private static String firstThumbnail(@Nullable List<GalleryTemplateDto> templates) {
        if (templates != null) {
            for (GalleryTemplateDto template : templates) {
                if (template.thumbnailUrl != null) {
                    return template.thumbnailUrl;
                }
            }
        }
        return null;
    }

    /** Satu baris carousel; {@code category} null = tanpa "Lihat semua" (Populer & Terbaru ada di daftar bawah). */
    private void addRow(String title, List<GalleryTemplateDto> templates, @Nullable String category) {
        if (templates.isEmpty()) {
            return;
        }
        ItemGalleryRowBinding row = ItemGalleryRowBinding.inflate(getLayoutInflater(), browseBinding.rows, true);
        row.title.setText(title);
        row.seeAll.setVisibility(category == null ? View.GONE : View.VISIBLE);
        row.seeAll.setOnClickListener(v -> openCategory(category));
        GalleryAdapter cards = GalleryAdapter.cards(thumbnailLoader,
                template -> TemplateOpener.open(this, template),
                template -> TemplateCommentsSheet.showForClient(this, template.id, template.name));
        row.list.setAdapter(cards);
        PagerAwareSwipe.attach(row.list);
        cards.submitList(templates);
    }

    /** Kotak kategori / "Lihat semua": sama seperti memilih chip kategori itu. */
    private void openCategory(String category) {
        hideKeyboard();
        viewModel.setCategory(category);
        syncControls();
    }

    private void syncControls() {
        bindingChips = true;
        for (int i = 0; i < binding.categoryGroup.getChildCount(); i++) {
            View chip = binding.categoryGroup.getChildAt(i);
            if (viewModel.getCategory().equals(chip.getTag())) {
                binding.categoryGroup.check(chip.getId());
            }
        }
        bindingChips = false;
        for (int i = 0; i < SORTS.length; i++) {
            if (SORTS[i].equals(viewModel.getSort())) {
                binding.sortButton.setText(SORT_LABELS[i]);
            }
        }
    }

    private void render(@Nullable GalleryListState state) {
        if (state == null) {
            return;
        }
        footer.setLoading(state.loadingMore);
        boolean browsing = !viewModel.hasActiveFilter();
        binding.sortButton.setVisibility(browsing ? View.GONE : View.VISIBLE);
        boolean showBrowse = browsing && state.error == null && !state.items.isEmpty();
        if (browseHeader.setShown(showBrowse)) {
            // Berganti antara jelajah dan hasil filter: mulai dari atas, bukan dari posisi daftar sebelumnya.
            binding.list.scrollToPosition(0);
        }
        boolean firstLoad = state.loadingFirstPage && state.items.isEmpty();
        binding.skeleton.setVisibility(firstLoad ? View.VISIBLE : View.GONE);

        if (state.error != null) {
            binding.list.setVisibility(View.GONE);
            binding.state.showError(ErrorMessages.forError(requireContext(), state.error), viewModel::refresh);
        } else if (!state.loadingFirstPage && state.items.isEmpty()) {
            binding.list.setVisibility(View.GONE);
            if (viewModel.hasActiveFilter()) {
                binding.state.showEmpty(getString(R.string.gallery_filter_empty),
                        getString(R.string.action_clear_filter), this::clearFilters);
            } else {
                binding.state.showEmpty(getString(R.string.gallery_empty));
            }
        } else {
            binding.state.hide();
            binding.list.setVisibility(firstLoad ? View.GONE : View.VISIBLE);
            adapter.submitList(state.items);
        }
    }

    private void clearFilters() {
        hideKeyboard();
        handler.removeCallbacks(applySearch);
        viewModel.clearFilters();
        binding.searchInput.setText("");
        handler.removeCallbacks(applySearch);
        syncControls();
    }

    private void showSortMenu(View anchor) {
        hideKeyboard();
        PopupMenu popup = new PopupMenu(requireContext(), anchor);
        for (int i = 0; i < SORTS.length; i++) {
            popup.getMenu().add(Menu.NONE, i, i, SORT_LABELS[i]);
        }
        popup.setOnMenuItemClickListener(item -> {
            viewModel.setSort(SORTS[item.getItemId()]);
            syncControls();
            return true;
        });
        popup.show();
    }

    private void showKeyboard() {
        binding.searchInput.requestFocus();
        // Ditunda satu giliran: saat tab baru dipilih, kolom cari belum terpasang di jendela sehingga keyboard ditolak.
        binding.searchInput.post(() -> {
            InputMethodManager imm = ContextCompat.getSystemService(requireContext(), InputMethodManager.class);
            if (imm != null && binding != null) {
                imm.showSoftInput(binding.searchInput, InputMethodManager.SHOW_IMPLICIT);
            }
        });
    }

    private void hideKeyboard() {
        binding.searchInput.clearFocus();
        InputMethodManager imm = ContextCompat.getSystemService(requireContext(), InputMethodManager.class);
        if (imm != null) {
            imm.hideSoftInputFromWindow(binding.searchInput.getWindowToken(), 0);
        }
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        handler.removeCallbacks(applySearch);
        binding = null;
        browseBinding = null;
        browsedTemplates = null;
        browsedCategories = null;
    }

    /** Satu item di atas daftar berisi tampilan jelajah; disembunyikan saat ada kategori/pencarian. */
    private static final class BrowseHeaderAdapter extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
        private final View view;
        private boolean shown;

        BrowseHeaderAdapter(View view) {
            this.view = view;
        }

        /** @return true jika berubah. */
        boolean setShown(boolean show) {
            if (show == shown) {
                return false;
            }
            shown = show;
            if (show) {
                notifyItemInserted(0);
            } else {
                notifyItemRemoved(0);
            }
            return true;
        }

        @NonNull
        @Override
        public RecyclerView.ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            if (view.getParent() instanceof ViewGroup) {
                ((ViewGroup) view.getParent()).removeView(view);
            }
            return new RecyclerView.ViewHolder(view) {
            };
        }

        @Override
        public void onBindViewHolder(@NonNull RecyclerView.ViewHolder holder, int position) {
        }

        @Override
        public int getItemCount() {
            return shown ? 1 : 0;
        }
    }
}
