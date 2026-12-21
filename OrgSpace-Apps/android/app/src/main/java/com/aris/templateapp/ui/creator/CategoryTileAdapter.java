package com.aris.templateapp.ui.creator;

import android.content.res.ColorStateList;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.databinding.ItemCategoryTileBinding;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

/** Kotak "Jelajahi kategori" di tab Template (gaya Canva): warna pastel bergiliran + thumbnail template teratas. */
public class CategoryTileAdapter extends RecyclerView.Adapter<CategoryTileAdapter.Holder> {

    /** Satu kategori: kode untuk filter, label, dan thumbnail template terpopulernya (null = ikon web). */
    public static final class Tile {
        final String value;
        final String label;
        @Nullable final String thumbnailUrl;

        public Tile(String value, String label, @Nullable String thumbnailUrl) {
            this.value = value;
            this.label = label;
            this.thumbnailUrl = thumbnailUrl;
        }
    }

    private static final int[] COLORS = {R.color.color_tile_1, R.color.color_tile_2, R.color.color_tile_3,
            R.color.color_tile_4, R.color.color_tile_5, R.color.color_tile_6};

    private final ThumbnailLoader thumbnails;
    private final Consumer<String> onClick;
    private final List<Tile> tiles = new ArrayList<>();

    public CategoryTileAdapter(ThumbnailLoader thumbnails, Consumer<String> onClick) {
        this.thumbnails = thumbnails;
        this.onClick = onClick;
    }

    public void submit(List<Tile> next) {
        tiles.clear();
        tiles.addAll(next);
        // Daftar pendek (maks belasan kategori) dan jarang berubah, jadi tidak perlu DiffUtil.
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        return new Holder(ItemCategoryTileBinding.inflate(LayoutInflater.from(parent.getContext()), parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        Tile tile = tiles.get(position);
        ItemCategoryTileBinding b = holder.binding;
        b.tile.setBackgroundTintList(ColorStateList.valueOf(
                ContextCompat.getColor(b.getRoot().getContext(), COLORS[position % COLORS.length])));
        b.label.setText(tile.label);
        b.placeholder.setVisibility(View.VISIBLE);
        b.thumbnail.setImageDrawable(null);
        thumbnails.load(tile.thumbnailUrl, b.thumbnail, () -> b.placeholder.setVisibility(View.GONE));
        b.getRoot().setOnClickListener(v -> onClick.accept(tile.value));
    }

    @Override
    public int getItemCount() {
        return tiles.size();
    }

    static final class Holder extends RecyclerView.ViewHolder {
        final ItemCategoryTileBinding binding;

        Holder(ItemCategoryTileBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }
    }
}
