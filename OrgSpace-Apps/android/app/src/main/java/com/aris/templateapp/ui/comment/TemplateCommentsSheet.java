package com.aris.templateapp.ui.comment;

import android.app.Dialog;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;
import androidx.recyclerview.widget.LinearLayoutManager;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.dto.TemplateCommentsDto;
import com.aris.templateapp.data.remote.dto.TemplateCommentsDto.CommentItemDto;
import com.aris.templateapp.databinding.SheetTemplateCommentsBinding;
import com.aris.templateapp.ui.common.ErrorMessages;
import com.google.android.material.bottomsheet.BottomSheetBehavior;
import com.google.android.material.bottomsheet.BottomSheetDialog;
import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.google.android.material.button.MaterialButton;
import com.google.android.material.dialog.MaterialAlertDialogBuilder;
import com.google.android.material.snackbar.Snackbar;

import java.text.NumberFormat;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Bottom Sheet komentar template (dipakai bersama oleh sisi client maupun provider).
 * Menampilkan daftar komentar + balasan provider bersarang, bar emoji cepat, penghitung 2.000 code points,
 * banner komentar nonaktif (Pilihan 1), serta ajakan masuk untuk tamu.
 */
@AndroidEntryPoint
public class TemplateCommentsSheet extends BottomSheetDialogFragment {

    public static final String TAG = "TemplateCommentsSheet";
    public static final String RESULT_CHANGED = "template_comments_changed";
    public static final String RESULT_TEMPLATE_ID = "template_id";
    public static final String RESULT_TOTAL_COUNT = "total_count";

    private static final String ARG_TEMPLATE_ID = "templateId";
    private static final String ARG_TEMPLATE_NAME = "templateName";
    private static final String ARG_PROVIDER_MODE = "providerMode";
    private static final String[] QUICK_EMOJIS = {"👍", "❤️", "🔥", "👏", "🎉", "😍", "🙏", "💡"};

    @Inject
    ThumbnailLoader thumbnailLoader;

    private SheetTemplateCommentsBinding binding;
    private TemplateCommentsViewModel viewModel;
    private TemplateCommentsAdapter adapter;
    private String templateId;
    private boolean providerMode;
    @Nullable
    private String replyToCommentId;
    private boolean latestCommentsEnabled = true;

    public static void showForClient(Fragment host, String templateId, @Nullable String templateName) {
        show(host, templateId, templateName, false);
    }

    public static void showForProvider(Fragment host, String templateId, @Nullable String templateName) {
        show(host, templateId, templateName, true);
    }

    private static void show(Fragment host, String templateId, @Nullable String templateName, boolean providerMode) {
        TemplateCommentsSheet sheet = new TemplateCommentsSheet();
        Bundle args = new Bundle();
        args.putString(ARG_TEMPLATE_ID, templateId);
        args.putString(ARG_TEMPLATE_NAME, templateName);
        args.putBoolean(ARG_PROVIDER_MODE, providerMode);
        sheet.setArguments(args);
        sheet.show(host.getChildFragmentManager(), TAG);
    }

    @NonNull
    @Override
    public Dialog onCreateDialog(@Nullable Bundle savedInstanceState) {
        BottomSheetDialog dialog = (BottomSheetDialog) super.onCreateDialog(savedInstanceState);
        if (dialog.getWindow() != null) {
            dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        }
        dialog.setOnShowListener(d -> {
            FrameLayout sheet = dialog.findViewById(com.google.android.material.R.id.design_bottom_sheet);
            if (sheet != null) {
                BottomSheetBehavior<FrameLayout> behavior = BottomSheetBehavior.from(sheet);
                behavior.setSkipCollapsed(true);
                behavior.setState(BottomSheetBehavior.STATE_EXPANDED);
            }
        });
        return dialog;
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = SheetTemplateCommentsBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        Bundle args = requireArguments();
        templateId = args.getString(ARG_TEMPLATE_ID, "");
        String templateName = args.getString(ARG_TEMPLATE_NAME);
        providerMode = args.getBoolean(ARG_PROVIDER_MODE, false);

        binding.templateName.setText(templateName);
        binding.templateName.setVisibility(templateName == null || templateName.isEmpty() ? View.GONE : View.VISIBLE);
        binding.closeButton.setOnClickListener(v -> dismiss());

        adapter = new TemplateCommentsAdapter(thumbnailLoader, providerMode, new TemplateCommentsAdapter.Listener() {
            @Override
            public void onReply(CommentItemDto comment) {
                startReply(comment);
            }

            @Override
            public void onDelete(String commentId) {
                confirmDelete(commentId);
            }

            @Override
            public void onOpenProfile(String userId) {
                openProfile(userId);
            }
        });
        binding.list.setLayoutManager(new LinearLayoutManager(requireContext()));
        binding.list.setAdapter(adapter);

        buildEmojiBar();
        setupComposer();

        binding.guestSignInButton.setOnClickListener(v -> {
            Fragment parent = getParentFragment();
            dismiss();
            if (parent != null) {
                NavHostFragment.findNavController(parent).navigate(R.id.loginFragment);
            }
        });

        viewModel = new ViewModelProvider(this).get(TemplateCommentsViewModel.class);
        viewModel.getComments().observe(getViewLifecycleOwner(), this::render);
        viewModel.isSending().observe(getViewLifecycleOwner(), sending -> {
            boolean busy = Boolean.TRUE.equals(sending);
            binding.sendButton.setVisibility(busy ? View.INVISIBLE : View.VISIBLE);
            binding.sendProgress.setVisibility(busy ? View.VISIBLE : View.GONE);
            binding.input.setEnabled(!busy);
            updateSendState();
        });
        viewModel.getSubmitted().observe(getViewLifecycleOwner(), event -> {
            if (event.getContentIfNotHandled() != null) {
                binding.input.setText("");
                clearReplyTarget();
            }
        });
        viewModel.getDeleted().observe(getViewLifecycleOwner(), event -> {
            if (event.getContentIfNotHandled() != null) {
                Snackbar.make(binding.getRoot(), R.string.comments_deleted_notice, Snackbar.LENGTH_SHORT).show();
            }
        });
        viewModel.getActionError().observe(getViewLifecycleOwner(), event -> {
            var error = event.getContentIfNotHandled();
            if (error != null) {
                Snackbar.make(binding.getRoot(), ErrorMessages.forError(requireContext(), error), Snackbar.LENGTH_LONG)
                        .show();
            }
        });

        viewModel.start(templateId, providerMode);
    }

    private void buildEmojiBar() {
        LayoutInflater inflater = LayoutInflater.from(requireContext());
        for (String emoji : QUICK_EMOJIS) {
            MaterialButton chip = new MaterialButton(requireContext(), null,
                    com.google.android.material.R.attr.materialButtonOutlinedStyle);
            chip.setText(emoji);
            chip.setTextSize(16f);
            chip.setMinWidth(0);
            chip.setMinimumWidth(0);
            chip.setMinHeight(0);
            chip.setMinimumHeight(0);
            int padH = getResources().getDimensionPixelSize(R.dimen.space_3);
            int padV = getResources().getDimensionPixelSize(R.dimen.space_1);
            chip.setPadding(padH, padV, padH, padV);
            chip.setInsetTop(0);
            chip.setInsetBottom(0);
            chip.setCornerRadius(getResources().getDimensionPixelSize(R.dimen.radius_pill));
            chip.setStrokeWidth(getResources().getDimensionPixelSize(R.dimen.border_width));
            LinearLayoutCompatParams(chip);
            chip.setOnClickListener(v -> insertEmoji(emoji));
            binding.emojiBar.addView(chip);
        }
    }

    private void LinearLayoutCompatParams(View child) {
        android.widget.LinearLayout.LayoutParams lp = new android.widget.LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMarginEnd(getResources().getDimensionPixelSize(R.dimen.space_2));
        child.setLayoutParams(lp);
    }

    private void insertEmoji(String emoji) {
        Editable editable = binding.input.getText();
        if (editable == null) {
            binding.input.setText(emoji);
            return;
        }
        int start = Math.max(0, binding.input.getSelectionStart());
        int end = Math.max(0, binding.input.getSelectionEnd());
        editable.replace(Math.min(start, end), Math.max(start, end), emoji);
    }

    private void setupComposer() {
        binding.cancelReplyButton.setOnClickListener(v -> clearReplyTarget());
        binding.sendButton.setOnClickListener(v -> {
            String text = binding.input.getText() == null ? "" : binding.input.getText().toString();
            viewModel.sendComment(text, replyToCommentId);
        });
        binding.input.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                updateSendState();
            }
        });
        updateSendState();
    }

    private void updateSendState() {
        if (binding == null) {
            return;
        }
        String raw = binding.input.getText() == null ? "" : binding.input.getText().toString();
        String trimmed = raw.trim();
        int count = trimmed.isEmpty() ? 0 : trimmed.codePointCount(0, trimmed.length());
        boolean tooLong = count > TemplateCommentsViewModel.MAX_CODE_POINTS;

        String formattedCount = NumberFormat.getIntegerInstance(new Locale("id", "ID")).format(count);
        binding.charCounter.setText(getString(R.string.comments_char_counter, count)
                .replace(String.valueOf(count), formattedCount));
        binding.charCounter.setTextColor(ContextCompat.getColor(requireContext(),
                tooLong ? R.color.color_error : R.color.color_muted));
        binding.inputLayout.setError(tooLong ? getString(R.string.comments_too_long) : null);

        boolean busy = Boolean.TRUE.equals(viewModel != null ? viewModel.isSending().getValue() : Boolean.FALSE);
        binding.sendButton.setEnabled(!busy && !trimmed.isEmpty() && !tooLong);
    }

    private void render(@Nullable Resource<TemplateCommentsDto> resource) {
        if (resource == null || binding == null) {
            return;
        }
        switch (resource.getStatus()) {
            case LOADING:
                binding.list.setVisibility(View.GONE);
                binding.emptyView.setVisibility(View.GONE);
                binding.state.showLoading();
                updateBottomArea(false);
                break;
            case ERROR:
                binding.list.setVisibility(View.GONE);
                binding.emptyView.setVisibility(View.GONE);
                binding.state.showError(ErrorMessages.forError(requireContext(), resource.getError()), viewModel::load);
                updateBottomArea(false);
                break;
            case SUCCESS:
            default:
                binding.state.hide();
                TemplateCommentsDto data = resource.getData();
                if (data == null) {
                    return;
                }
                latestCommentsEnabled = data.commentsEnabled;
                if (data.templateName != null && !data.templateName.isEmpty()) {
                    binding.templateName.setText(data.templateName);
                    binding.templateName.setVisibility(View.VISIBLE);
                }
                binding.countBadge.setVisibility(View.VISIBLE);
                binding.countBadge.setText(getString(R.string.comments_count_badge, data.totalCount));
                binding.closedBadge.setVisibility(data.commentsEnabled ? View.GONE : View.VISIBLE);
                binding.closedBanner.setVisibility(data.commentsEnabled ? View.GONE : View.VISIBLE);

                List<CommentItemDto> items = data.items == null ? Collections.emptyList() : data.items;
                adapter.submitList(items);
                boolean empty = items.isEmpty();
                binding.list.setVisibility(empty ? View.GONE : View.VISIBLE);
                binding.emptyView.setVisibility(empty ? View.VISIBLE : View.GONE);
                binding.emptyText.setText(data.commentsEnabled
                        ? R.string.comments_empty_active
                        : R.string.comments_empty_closed);

                updateBottomArea(true);
                notifyHostCount(data.totalCount);
                break;
        }
    }

    private void updateBottomArea(boolean loaded) {
        if (!loaded) {
            binding.guestBar.setVisibility(View.GONE);
            binding.providerHint.setVisibility(View.GONE);
            binding.composer.setVisibility(View.GONE);
            return;
        }
        if (providerMode) {
            binding.guestBar.setVisibility(View.GONE);
            boolean hasTarget = replyToCommentId != null;
            binding.providerHint.setVisibility(hasTarget ? View.GONE : View.VISIBLE);
            binding.composer.setVisibility(hasTarget ? View.VISIBLE : View.GONE);
            binding.input.setHint(R.string.comments_reply_hint);
            return;
        }
        binding.providerHint.setVisibility(View.GONE);
        if (!latestCommentsEnabled) {
            binding.guestBar.setVisibility(View.GONE);
            binding.composer.setVisibility(View.GONE);
        } else if (!viewModel.isLoggedIn()) {
            binding.guestBar.setVisibility(View.VISIBLE);
            binding.composer.setVisibility(View.GONE);
        } else {
            binding.guestBar.setVisibility(View.GONE);
            binding.composer.setVisibility(View.VISIBLE);
            binding.input.setHint(R.string.comments_input_hint);
        }
    }

    private void startReply(CommentItemDto comment) {
        replyToCommentId = comment.id;
        binding.replyingBar.setVisibility(View.VISIBLE);
        binding.replyingLabel.setText(getString(R.string.comments_replying_to, comment.authorName));
        updateBottomArea(true);
        binding.input.requestFocus();
    }

    private void clearReplyTarget() {
        replyToCommentId = null;
        if (binding != null) {
            binding.replyingBar.setVisibility(View.GONE);
            updateBottomArea(true);
        }
    }

    private void confirmDelete(String commentId) {
        new MaterialAlertDialogBuilder(requireContext())
                .setTitle(R.string.comments_delete_title)
                .setMessage(R.string.comments_delete_body)
                .setPositiveButton(R.string.action_delete, (d, w) -> viewModel.deleteComment(commentId))
                .setNegativeButton(R.string.action_cancel, null)
                .show();
    }

    private void openProfile(String userId) {
        int destId = getResources().getIdentifier("publicProfileFragment", "id", requireContext().getPackageName());
        Fragment parent = getParentFragment();
        if (destId != 0 && parent != null) {
            Bundle args = new Bundle();
            args.putString("userId", userId);
            dismiss();
            NavHostFragment.findNavController(parent).navigate(destId, args);
        }
    }

    private void notifyHostCount(long totalCount) {
        Fragment parent = getParentFragment();
        if (parent != null) {
            Bundle result = new Bundle();
            result.putString(RESULT_TEMPLATE_ID, templateId);
            result.putLong(RESULT_TOTAL_COUNT, totalCount);
            parent.getChildFragmentManager().setFragmentResult(RESULT_CHANGED, result);
        }
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
