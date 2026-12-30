package com.aris.templateapp.ui.creator;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.StringRes;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;

import com.aris.templateapp.R;
import com.aris.templateapp.data.model.PublishRequest;
import com.aris.templateapp.data.model.Website;
import com.aris.templateapp.data.model.Workspace;
import com.aris.templateapp.databinding.FragmentMessagesBinding;
import com.aris.templateapp.databinding.ItemMessageBinding;
import com.aris.templateapp.ui.website.WebsiteArgs;
import com.aris.templateapp.ui.website.WebsiteUi;
import com.aris.templateapp.ui.workspace.WorkspaceViewModel;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import dagger.hilt.android.AndroidEntryPoint;

/**
 * Halaman Pesan dari ikon amplop di app bar dashboard pembuat website (keputusan Aris, 21 Des 2026): pemberitahuan
 * sistem per website (permintaan terbit, perubahan belum diterbitkan, isian kosong) tampil seperti chat. Data dari
 * {@link CreatorHomeViewModel} milik Activity, jadi angka di ikon dan isi halaman ini selalu sama.
 */
@AndroidEntryPoint
public class MessagesFragment extends Fragment {

    /** Satu gelembung: website yang dibahas, isi masalahnya, waktu kejadian, dan label aksinya. */
    private static final class Message {
        final String websiteId;
        @Nullable final String organizationId;
        final String websiteName;
        final String body;
        final long time;
        @StringRes final int action;

        Message(String websiteId, @Nullable String organizationId, String websiteName, String body, long time,
                @StringRes int action) {
            this.websiteId = websiteId;
            this.organizationId = organizationId;
            this.websiteName = websiteName;
            this.body = body;
            this.time = time;
            this.action = action;
        }
    }

    private FragmentMessagesBinding binding;

    /** Angka di ikon amplop: satu per gelembung. */
    static int count(@Nullable CreatorHomeViewModel.Home home) {
        return home == null ? 0 : home.requests.size() + home.changed.size() + home.incomplete.size();
    }

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentMessagesBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        binding.toolbar.setNavigationOnClickListener(v -> NavHostFragment.findNavController(this).navigateUp());
        CreatorHomeViewModel viewModel = new ViewModelProvider(requireActivity()).get(CreatorHomeViewModel.class);
        viewModel.getHome().observe(getViewLifecycleOwner(), this::bind);
    }

    private void bind(@Nullable CreatorHomeViewModel.Home home) {
        List<Message> messages = home == null ? new ArrayList<>() : build(home);
        binding.empty.setVisibility(messages.isEmpty() ? View.VISIBLE : View.GONE);
        binding.list.removeAllViews();
        LayoutInflater inflater = getLayoutInflater();
        for (Message message : messages) {
            ItemMessageBinding row = ItemMessageBinding.inflate(inflater, binding.list, true);
            row.time.setText(WebsiteUi.ago(requireContext(), message.time));
            row.title.setText(message.websiteName);
            row.body.setText(message.body);
            row.action.setText(message.action);
            row.bubble.setOnClickListener(v -> open(message));
        }
        // Seperti chat: pesan terbaru di bawah dan langsung terlihat.
        binding.scroll.post(() -> {
            if (binding != null) {
                binding.scroll.fullScroll(View.FOCUS_DOWN);
            }
        });
    }

    private List<Message> build(CreatorHomeViewModel.Home home) {
        List<Message> messages = new ArrayList<>();
        for (PublishRequest request : home.requests) {
            String who = request.requestedByName == null ? getString(R.string.activity_unknown_actor)
                    : request.requestedByName;
            String body = request.note == null || request.note.trim().isEmpty()
                    ? getString(R.string.message_request, who)
                    : getString(R.string.message_request_with_note, who, request.note.trim());
            messages.add(new Message(request.websiteId, null, request.websiteName, body, request.createdAt,
                    R.string.message_action_review));
        }
        for (Website website : home.changed) {
            messages.add(new Message(website.id, website.organizationId, website.name,
                    getString(R.string.message_changed), website.updatedAt, R.string.message_action_publish));
        }
        for (Website website : home.incomplete) {
            messages.add(new Message(website.id, website.organizationId, website.name,
                    getResources().getQuantityString(R.plurals.message_missing, website.missingCount,
                            website.missingCount), website.updatedAt, R.string.message_action_complete));
        }
        messages.sort(Comparator.comparingLong(m -> m.time));
        return messages;
    }

    /** Semua aksi menuju halaman kelola website itu (periksa permintaan, terbitkan, atau lengkapi isian). */
    private void open(Message message) {
        String organizationId = message.organizationId;
        if (organizationId == null) {
            Workspace active = new ViewModelProvider(requireActivity()).get(WorkspaceViewModel.class)
                    .getActive().getValue();
            organizationId = active == null ? null : active.getId();
        }
        if (organizationId == null) {
            return;
        }
        NavHostFragment.findNavController(this).navigate(R.id.websiteManageFragment,
                WebsiteArgs.of(message.websiteId, organizationId, message.websiteName));
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
