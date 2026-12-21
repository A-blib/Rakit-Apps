package com.aris.templateapp.ui.profile;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.fragment.NavHostFragment;

import com.aris.templateapp.R;
import com.aris.templateapp.core.network.ThumbnailLoader;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.remote.dto.PublicProfileDto;
import com.aris.templateapp.databinding.FragmentPublicProfileBinding;
import com.aris.templateapp.ui.common.ErrorMessages;
import com.google.android.material.chip.Chip;

import javax.inject.Inject;

import dagger.hilt.android.AndroidEntryPoint;

/** Layar profil publik user yang dibuka saat foto profil/nama pengirim komentar diketuk. */
@AndroidEntryPoint
public class PublicProfileFragment extends Fragment {

    @Inject
    ThumbnailLoader thumbnailLoader;

    private FragmentPublicProfileBinding binding;
    private PublicProfileViewModel viewModel;

    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle savedInstanceState) {
        binding = FragmentPublicProfileBinding.inflate(inflater, container, false);
        return binding.getRoot();
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        binding.toolbar.setNavigationOnClickListener(v -> NavHostFragment.findNavController(this).navigateUp());

        viewModel = new ViewModelProvider(this).get(PublicProfileViewModel.class);
        viewModel.getProfile().observe(getViewLifecycleOwner(), this::render);
        viewModel.start(requireArguments().getString("userId", ""));
    }

    private void render(@Nullable Resource<PublicProfileDto> resource) {
        if (resource == null || binding == null) {
            return;
        }
        switch (resource.getStatus()) {
            case LOADING:
                binding.content.setVisibility(View.GONE);
                binding.state.showLoading();
                break;
            case ERROR:
                binding.content.setVisibility(View.GONE);
                binding.state.showError(ErrorMessages.forError(requireContext(), resource.getError()), viewModel::load);
                break;
            case SUCCESS:
            default:
                binding.state.hide(binding.content, () -> bind(resource.getData()));
                break;
        }
    }

    private void bind(@Nullable PublicProfileDto data) {
        if (data == null) {
            return;
        }
        AvatarViews.bind(binding.avatar, binding.avatarPhoto, thumbnailLoader, data.displayName, data.avatarUrl);
        thumbnailLoader.load(data.coverUrl, binding.cover, null);
        binding.name.setText(data.displayName);

        boolean hasBio = data.bio != null && !data.bio.trim().isEmpty();
        binding.bio.setText(hasBio ? data.bio : getString(R.string.public_profile_no_bio));
        binding.bio.setTextColor(requireContext().getColor(hasBio ? R.color.color_foreground : R.color.color_muted));

        PublicProfileDto.ProviderInfoDto provider = data.provider;
        binding.creatorBadge.setVisibility(provider == null ? View.VISIBLE : View.GONE);
        binding.providerBadge.setVisibility(provider != null ? View.VISIBLE : View.GONE);
        binding.providerCard.setVisibility(provider != null ? View.VISIBLE : View.GONE);

        if (provider != null) {
            binding.providerCreatorName.setText(provider.creatorName);
            binding.providerPublishedCount.setText(
                    getString(R.string.public_profile_published_templates, provider.publishedCount));

            boolean hasProviderBio = provider.bio != null && !provider.bio.trim().isEmpty();
            binding.providerBio.setVisibility(hasProviderBio ? View.VISIBLE : View.GONE);
            binding.providerBio.setText(provider.bio);

            boolean hasPortfolio = provider.portfolioUrl != null && !provider.portfolioUrl.trim().isEmpty();
            binding.providerPortfolio.setVisibility(hasPortfolio ? View.VISIBLE : View.GONE);
            binding.providerPortfolio.setText(provider.portfolioUrl);
            if (hasPortfolio) {
                binding.providerPortfolio.setOnClickListener(v -> {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(provider.portfolioUrl)));
                    } catch (RuntimeException ignored) {
                    }
                });
            }

            binding.providerSpecialties.removeAllViews();
            if (provider.specialties != null) {
                for (String s : provider.specialties) {
                    Chip chip = new Chip(requireContext());
                    chip.setText(s);
                    chip.setCheckable(false);
                    chip.setClickable(false);
                    binding.providerSpecialties.addView(chip);
                }
            }
            binding.providerSpecialties.setVisibility(
                    binding.providerSpecialties.getChildCount() > 0 ? View.VISIBLE : View.GONE);
        }
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        binding = null;
    }
}
