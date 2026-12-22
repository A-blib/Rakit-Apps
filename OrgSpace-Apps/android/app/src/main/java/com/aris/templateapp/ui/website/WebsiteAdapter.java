package com.aris.templateapp.ui.website;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.ListAdapter;
import androidx.recyclerview.widget.RecyclerView;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.Website;
import com.aris.templateapp.databinding.ItemWebsiteBinding;
import com.aris.templateapp.ui.common.AppBarAccount;

/** Baris website di tab Website (gaya "Desainmu" Canva, lihat item_website.xml). Ketuk baris → halaman kelola; ⋮ → menu. */
public class WebsiteAdapter extends ListAdapter<Website, WebsiteAdapter.Holder> {

    public interface Listener {
        void onOpen(Website website);

        void onMenu(View anchor, Website website);
    }

    private static final DiffUtil.ItemCallback<Website> DIFF = new DiffUtil.ItemCallback<>() {
        @Override
        public boolean areItemsTheSame(@NonNull Website a, @NonNull Website b) {
            return a.id.equals(b.id);
        }

        @Override
        public boolean areContentsTheSame(@NonNull Website a, @NonNull Website b) {
            return a.equals(b);
        }
    };

    private final ThumbnailLoader thumbnailLoader;
    private final Listener listener;

    public WebsiteAdapter(ThumbnailLoader thumbnailLoader, Listener listener) {
        super(DIFF);
        this.thumbnailLoader = thumbnailLoader;
        this.listener = listener;
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        return new Holder(ItemWebsiteBinding.inflate(LayoutInflater.from(parent.getContext()), parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        Website website = getItem(position);
        ItemWebsiteBinding b = holder.binding;
        b.name.setText(website.name);
        // Huruf depan nama tampil di kotak thumbnail selama website belum punya thumbnail (thumbnail menutupinya).
        b.initial.setText(AppBarAccount.initialOf(website.name));
        WebsiteUi.bindStatusIcon(b.statusIcon, website);
        b.meta.setText(b.getRoot().getContext().getString(R.string.website_row_meta,
                b.getRoot().getContext().getString(WebsiteUi.statusLabel(website)),
                WebsiteUi.updatedLine(b.getRoot().getContext(), website)));
        b.changed.setVisibility(website.isOnlineWithChanges() ? View.VISIBLE : View.GONE);
        // Redup = tidak bisa dipakai sampai langganan diperpanjang (tap membuka pop-up perpanjang). Bukan alpha akar
        // item: animator RecyclerView mengembalikannya ke 1. Menu tetap terang (hapus/ganti nama tetap boleh).
        float alpha = website.billingLocked ? 0.4f : 1f;
        b.thumbnailFrame.setAlpha(alpha);
        b.name.setAlpha(alpha);

        boolean locked = website.lockedByName != null;
        b.lock.setVisibility(locked ? View.VISIBLE : View.GONE);
        if (locked) {
            b.lock.setText(b.getRoot().getContext().getString(R.string.website_locked_by, website.lockedByName));
        }
        b.missing.setVisibility(website.missingCount > 0 ? View.VISIBLE : View.GONE);
        if (website.missingCount > 0) {
            b.missing.setText(b.getRoot().getContext().getString(R.string.website_missing, website.missingCount));
        }

        b.thumbnail.setImageDrawable(null);
        thumbnailLoader.load(website.thumbnailUrl, b.thumbnail, null);
        b.menuButton.setContentDescription(b.getRoot().getContext().getString(R.string.cd_website_menu, website.name));
        b.getRoot().setOnClickListener(v -> listener.onOpen(website));
        b.menuButton.setOnClickListener(v -> listener.onMenu(v, website));
    }

    static class Holder extends RecyclerView.ViewHolder {
        final ItemWebsiteBinding binding;

        Holder(ItemWebsiteBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }
    }
}
