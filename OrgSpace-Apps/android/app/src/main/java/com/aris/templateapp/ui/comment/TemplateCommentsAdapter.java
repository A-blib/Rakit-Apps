package com.aris.templateapp.ui.comment;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.ListAdapter;
import androidx.recyclerview.widget.RecyclerView;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.data.remote.dto.TemplateCommentsDto.CommentItemDto;
import com.aris.templateapp.data.remote.dto.TemplateCommentsDto.CommentReplyDto;
import com.aris.templateapp.databinding.ItemTemplateCommentBinding;
import com.aris.templateapp.databinding.ItemTemplateCommentReplyBinding;
import com.aris.templateapp.ui.common.RelativeTime;
import com.aris.templateapp.ui.profile.AvatarViews;

import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.Objects;

/** Adapter daftar komentar client beserta balasan provider yang menempel di bawahnya. */
public class TemplateCommentsAdapter extends ListAdapter<CommentItemDto, TemplateCommentsAdapter.Holder> {

    public interface Listener {
        void onReply(CommentItemDto comment);

        void onDelete(String commentId);

        void onOpenProfile(String userId);
    }

    private final ThumbnailLoader thumbnailLoader;
    private final boolean providerMode;
    private final Listener listener;

    public TemplateCommentsAdapter(ThumbnailLoader thumbnailLoader, boolean providerMode, Listener listener) {
        super(DIFF);
        this.thumbnailLoader = thumbnailLoader;
        this.providerMode = providerMode;
        this.listener = listener;
    }

    @NonNull
    @Override
    public Holder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        return new Holder(ItemTemplateCommentBinding.inflate(LayoutInflater.from(parent.getContext()), parent, false));
    }

    @Override
    public void onBindViewHolder(@NonNull Holder holder, int position) {
        CommentItemDto item = getItem(position);
        ItemTemplateCommentBinding b = holder.binding;
        Context ctx = b.getRoot().getContext();

        AvatarViews.bind(b.avatarInitial, b.avatarPhoto, thumbnailLoader, item.authorName, item.authorAvatarUrl);
        b.authorName.setText(item.authorName);
        b.time.setText(formatTime(ctx, item.createdAt));
        b.body.setText(item.body);

        View.OnClickListener openProfile = v -> listener.onOpenProfile(item.userId);
        b.avatarContainer.setOnClickListener(openProfile);
        b.authorName.setOnClickListener(openProfile);

        b.deleteButton.setVisibility(item.canDelete ? View.VISIBLE : View.GONE);
        b.deleteButton.setOnClickListener(v -> listener.onDelete(item.id));

        b.replyButton.setVisibility(providerMode ? View.VISIBLE : View.GONE);
        b.replyButton.setOnClickListener(v -> listener.onReply(item));

        b.repliesContainer.removeAllViews();
        if (item.replies != null && !item.replies.isEmpty()) {
            b.repliesWrapper.setVisibility(View.VISIBLE);
            LayoutInflater inflater = LayoutInflater.from(ctx);
            for (CommentReplyDto reply : item.replies) {
                ItemTemplateCommentReplyBinding rb =
                        ItemTemplateCommentReplyBinding.inflate(inflater, b.repliesContainer, true);
                AvatarViews.bind(rb.avatarInitial, rb.avatarPhoto, thumbnailLoader,
                        reply.authorName, reply.authorAvatarUrl);
                rb.authorName.setText(reply.authorName);
                rb.time.setText(formatTime(ctx, reply.createdAt));
                rb.body.setText(reply.body);

                View.OnClickListener openReplyProfile = v -> listener.onOpenProfile(reply.userId);
                rb.avatarContainer.setOnClickListener(openReplyProfile);
                rb.authorName.setOnClickListener(openReplyProfile);

                rb.deleteButton.setVisibility(reply.canDelete ? View.VISIBLE : View.GONE);
                rb.deleteButton.setOnClickListener(v -> listener.onDelete(reply.id));
            }
        } else {
            b.repliesWrapper.setVisibility(View.GONE);
        }
    }

    private static String formatTime(Context context, String isoTime) {
        Instant then;
        try {
            then = Instant.parse(isoTime);
        } catch (DateTimeParseException | NullPointerException e) {
            return "";
        }
        RelativeTime rel = RelativeTime.between(then, Instant.now());
        long n = rel.getAmount();
        switch (rel.getUnit()) {
            case JUST_NOW:
                return context.getString(R.string.comment_time_just_now);
            case MINUTES:
                return context.getString(R.string.comment_time_minutes_ago, n);
            case HOURS:
                return context.getString(R.string.comment_time_hours_ago, n);
            case DAYS:
                return context.getString(R.string.comment_time_days_ago, n);
            case WEEKS:
                return context.getString(R.string.comment_time_weeks_ago, n);
            case MONTHS:
                return context.getString(R.string.comment_time_months_ago, n);
            case YEARS:
            default:
                return context.getString(R.string.comment_time_years_ago, n);
        }
    }

    static final class Holder extends RecyclerView.ViewHolder {
        final ItemTemplateCommentBinding binding;

        Holder(ItemTemplateCommentBinding binding) {
            super(binding.getRoot());
            this.binding = binding;
        }
    }

    private static final DiffUtil.ItemCallback<CommentItemDto> DIFF = new DiffUtil.ItemCallback<>() {
        @Override
        public boolean areItemsTheSame(@NonNull CommentItemDto a, @NonNull CommentItemDto b) {
            return Objects.equals(a.id, b.id);
        }

        @Override
        public boolean areContentsTheSame(@NonNull CommentItemDto a, @NonNull CommentItemDto b) {
            int rA = a.replies == null ? 0 : a.replies.size();
            int rB = b.replies == null ? 0 : b.replies.size();
            return Objects.equals(a.body, b.body) && a.canDelete == b.canDelete && rA == rB;
        }
    };
}
