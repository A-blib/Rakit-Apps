package com.aris.templateapp.ui.website;

import android.view.LayoutInflater;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.ListAdapter;
import androidx.recyclerview.widget.RecyclerView;

import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.Website;
import com.aris.templateapp.databinding.ItemWebsitePreviewBinding;
import com.aris.templateapp.ui.common.AppBarAccount;

import java.util.function.Consumer;

/** Kartu pratinjau "Lanjutkan" di Beranda, digeser ke samping (alur-pembuatan-website.md 3.1; gaya Canva). */
public class WebsitePreviewAdapter extends ListAdapter<Website, WebsitePreviewAdapter.Holder> {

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
    private final Consumer<Website> onClick;

    public WebsitePreviewAdapter(ThumbnailLoader thumbnailLoader, Consumer<Website> onClick) {
        super(DIFF);
        this.thumbnailLoader = thumbnailLoader;
        this.onClick = onClick;
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        return new Holder(ItemWebsitePreviewBinding.inflate(LayoutInflater.from(parent.getContext()), parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        Website website = getItem(position);
        holder.binding.name.setText(website.name);
        // Huruf depan nama tampil selama website belum punya thumbnail (thumbnail menutupinya).
        holder.binding.initial.setText(AppBarAccount.initialOf(website.name));
        holder.binding.status.setText(WebsiteUi.compactStatus(holder.itemView.getContext(), website));
        // Terkunci karena langganan habis: redup seperti di tab Website (WebsiteAdapter).
        holder.binding.thumbnailFrame.setAlpha(website.billingLocked ? 0.4f : 1f);
        holder.binding.thumbnail.setImageDrawable(null);
        thumbnailLoader.load(website.thumbnailUrl, holder.binding.thumbnail, null);
        holder.itemView.setOnClickListener(v -> onClick.accept(website));
    }

    static class Holder extends RecyclerView.ViewHolder {
        final ItemWebsitePreviewBinding binding;

        Holder(ItemWebsitePreviewBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }
    }
}
