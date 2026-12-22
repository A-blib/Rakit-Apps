package com.aris.templateapp.ui.creator;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.ListAdapter;
import androidx.recyclerview.widget.RecyclerView;
import androidx.viewbinding.ViewBinding;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.model.CategoryLabels;
import com.aris.templateapp.data.remote.dto.GalleryPageDto.GalleryTemplateDto;
import com.aris.templateapp.databinding.ItemGalleryCardBinding;
import com.aris.templateapp.databinding.ItemGalleryTemplateBinding;
import com.aris.templateapp.ui.provider.TemplateUi;

import java.util.List;
import java.util.Objects;
import java.util.function.Consumer;

/**
 * Kartu template galeri. Dua bentuk: {@link #list} untuk tab Template (list satu kolom, keputusan Aris) dan
 * {@link #cards} untuk "Template untuk anda" di Beranda (kartu kecil yang digeser ke samping).
 */
public class GalleryAdapter extends ListAdapter<GalleryTemplateDto, GalleryAdapter.Holder> {

    private final boolean compact;
    private final ThumbnailLoader thumbnails;
    private final Consumer<GalleryTemplateDto> onClick;
    private final Consumer<GalleryTemplateDto> onComment;

    private GalleryAdapter(boolean compact, ThumbnailLoader thumbnails,
                           Consumer<GalleryTemplateDto> onClick,
                           Consumer<GalleryTemplateDto> onComment) {
        super(DIFF);
        this.compact = compact;
        this.thumbnails = thumbnails;
        this.onClick = onClick;
        this.onComment = onComment;
    }

    public static GalleryAdapter list(ThumbnailLoader thumbnails,
                                      Consumer<GalleryTemplateDto> onClick,
                                      Consumer<GalleryTemplateDto> onComment) {
        return new GalleryAdapter(false, thumbnails, onClick, onComment);
    }

    public static GalleryAdapter cards(ThumbnailLoader thumbnails,
                                       Consumer<GalleryTemplateDto> onClick,
                                       Consumer<GalleryTemplateDto> onComment) {
        return new GalleryAdapter(true, thumbnails, onClick, onComment);
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        LayoutInflater inflater = LayoutInflater.from(parent.getContext());
        return new Holder(compact ? ItemGalleryCardBinding.inflate(inflater, parent, false)
                : ItemGalleryTemplateBinding.inflate(inflater, parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        GalleryTemplateDto item = getItem(position);
        Context context = holder.binding.getRoot().getContext();
        String creator = context.getString(R.string.gallery_by_creator, item.creatorName);
        String category = TemplateUi.categoryLabel(item.category);
        if (item.premium && item.price != null) {
            category = context.getString(R.string.premium_badge,
                    com.aris.templateapp.ui.billing.Rupiah.format(item.price)) + " · " + category;
        }
        String categoryAndDownloads = context.getString(R.string.template_status_with_count, category,
                context.getString(R.string.gallery_downloads, TemplateUi.count(item.downloads)));
        List<String> tags = CategoryLabels.contentTags(item.contentTags);
        String content = tags.isEmpty() ? null
                : context.getString(R.string.gallery_content_tags, String.join(" · ", tags));
        String commentLabel = item.commentCount > 0
                ? context.getString(R.string.comments_button_count, item.commentCount)
                : context.getString(R.string.comments_button_short);
        if (holder.binding instanceof ItemGalleryCardBinding) {
            ItemGalleryCardBinding b = (ItemGalleryCardBinding) holder.binding;
            b.thumbnailPlaceholder.setVisibility(View.VISIBLE);
            thumbnails.load(item.thumbnailUrl, b.thumbnail, () -> b.thumbnailPlaceholder.setVisibility(View.GONE));
            b.name.setText(item.name);
            b.creator.setText(creator);
            b.category.setText(category);
            bindContent(b.content, content);
            b.commentButton.setText(commentLabel);
            b.commentButton.setOnClickListener(v -> onComment.accept(item));
        } else {
            ItemGalleryTemplateBinding b = (ItemGalleryTemplateBinding) holder.binding;
            b.thumbnailPlaceholder.setVisibility(View.VISIBLE);
            thumbnails.load(item.thumbnailUrl, b.thumbnail, () -> b.thumbnailPlaceholder.setVisibility(View.GONE));
            b.name.setText(item.name);
            b.creator.setText(creator);
            b.category.setText(categoryAndDownloads);
            bindContent(b.content, content);
            b.commentButton.setText(commentLabel);
            b.commentButton.setOnClickListener(v -> onComment.accept(item));
        }
        holder.binding.getRoot().setOnClickListener(v -> onClick.accept(item));
    }

    static final class Holder extends RecyclerView.ViewHolder {
        final ViewBinding binding;

        Holder(ViewBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }
    }

    private static final DiffUtil.ItemCallback<GalleryTemplateDto> DIFF = new DiffUtil.ItemCallback<>() {
        @Override
        public boolean areItemsTheSame(@NonNull GalleryTemplateDto a, @NonNull GalleryTemplateDto b) {
            return Objects.equals(a.id, b.id);
        }

        @Override
        public boolean areContentsTheSame(@NonNull GalleryTemplateDto a, @NonNull GalleryTemplateDto b) {
            return Objects.equals(a.name, b.name) && Objects.equals(a.creatorName, b.creatorName)
                    && Objects.equals(a.category, b.category) && a.downloads == b.downloads
                    && Objects.equals(a.contentTags, b.contentTags)
                    && a.commentsEnabled == b.commentsEnabled && a.commentCount == b.commentCount
                    && a.premium == b.premium && Objects.equals(a.price, b.price);
        }
    };

    private static void bindContent(TextView view, @Nullable String content) {
        view.setText(content);
        view.setVisibility(content == null ? View.GONE : View.VISIBLE);
    }
}
