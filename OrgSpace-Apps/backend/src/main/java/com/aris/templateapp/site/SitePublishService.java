package com.aris.templateapp.site;

import com.aris.templateapp.common.exception.ApiException;
import com.aris.templateapp.common.exception.ErrorCode;
import com.aris.templateapp.config.AppProperties;
import com.aris.templateapp.organization.MemberRole;
import com.aris.templateapp.organization.OrgAction;
import com.aris.templateapp.organization.Organization;
import com.aris.templateapp.organization.OrganizationAccess;
import com.aris.templateapp.organization.OrganizationMember;
import com.aris.templateapp.organization.OrganizationMemberRepository;
import com.aris.templateapp.organization.OrganizationRepository;
import com.aris.templateapp.organization.OrganizationType;
import com.aris.templateapp.project.Project;
import com.aris.templateapp.project.ProjectMode;
import com.aris.templateapp.project.ProjectRepository;
import com.aris.templateapp.site.dto.BuildResponse;
import com.aris.templateapp.site.dto.DirectPublishRequest;
import com.aris.templateapp.site.dto.DirectPublishResponse;
import com.aris.templateapp.site.dto.FormSubmissionResponse;
import com.aris.templateapp.site.dto.SiteResponse;
import com.aris.templateapp.site.dto.SlugCheckResponse;
import com.aris.templateapp.template.TemplateEventService;
import com.aris.templateapp.template.TemplateEventType;
import com.aris.templateapp.template.dto.TemplateEventRequest;
import com.aris.templateapp.user.User;
import com.aris.templateapp.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Layanan untuk mengelola siklus hidup penerbitan website (alur-publish-website.md).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class SitePublishService {

    private static final Pattern FORM_NAME_PATTERN = Pattern.compile("^[a-z0-9_-]{1,50}$");
    private static final int FORM_MAX_FIELDS = 30;
    private static final int FORM_MAX_VALUE_CHARS = 5000;
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final Set<String> RESERVED_SLUGS = Set.of(
            "www", "api", "admin", "dashboard", "app", "mail", "smtp", "ftp", "cdn", "static", "assets",
            "custom", "demo", "tes", "test", "support", "help", "status", "blog", "docs", "login", "auth",
            "account", "orgspace", "official", "resmi", "pemerintah", "kemdikbud",
            // /rakit/{slug} dipakai OrgSpace-Hosting untuk website mode rakit sendiri.
            "rakit"
    );

    private final ProjectRepository projectRepository;
    private final SiteRepository siteRepository;
    private final SiteReleaseRepository siteReleaseRepository;
    private final SiteBuildRepository siteBuildRepository;
    private final FormSubmissionRepository formSubmissionRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final OrganizationAccess access;
    private final SiteBuildService siteBuildService;
    private final TemplateEventService templateEventService;
    private final com.aris.templateapp.project.ProjectService projectService;
    private final com.aris.templateapp.project.WebsiteService websiteService;
    private final com.aris.templateapp.gallery.TemplatePackageService templatePackages;
    private final SiteDomainRepository siteDomainRepository;
    private final com.aris.templateapp.billing.BillingService billing;
    private final AppProperties properties;
    private final Clock clock;

    /** install_id wajib di template_events; terbit dicatat server, bukan dari instalasi app tertentu. */
    private static final String SERVER_INSTALL_ID = "server-publish";

    @Transactional
    public DirectPublishResponse publishDirect(UUID userId, DirectPublishRequest request, Map<String, byte[]> images) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));

        // 1. Tentukan ruang kerja tujuan. Website yang sudah ada selalu tetap di ruang kerjanya sendiri, apa pun
        //    ruang kerja yang sedang aktif di HP. Website baru: ruang kerja pilihan; buat ruang pribadi bila belum ada.
        Project existing = request.projectId() == null ? null : projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
        Organization targetOrg = existing != null
                ? access.require(existing.getOrganizationId(), userId, OrgAction.PUBLISH).organization()
                : findTargetOrg(user, request.organizationId()).orElseGet(() -> {
            Organization org = new Organization(OrganizationType.PERSONAL, "Ruang Pribadi " + user.getDisplayName(), userId);
            org = organizationRepository.save(org);
            memberRepository.save(new OrganizationMember(org.getId(), userId, MemberRole.OWNER, null, clock.instant()));
            return org;
        });

        final Organization chosenOrg = targetOrg;

        // 2. Website lama (projectId dari HP) atau website BARU. Dulu website dicari menurut nama, sehingga website
        //    lain di ruang kerja yang sama (mis. dari template yang sama) ikut tertimpa isinya.
        String projectName = request.name() != null && !request.name().isBlank() ? request.name().trim() : "Website Saya";
        //    Template asal dipilih saat website dibuat dan tidak bisa diganti lewat publish ulang.
        Project project;
        if (existing != null) {
            projectService.requireNotLockedByOthers(existing.getId(), userId);
            billing.requireNotLocked(existing);
            if (request.sourceTemplateId() != null && !request.sourceTemplateId().equals(existing.getSourceTemplateId())) {
                throw new ApiException(ErrorCode.VALIDATION_ERROR, "Template website ini tidak bisa diganti.");
            }
            // Template yang kemudian diturunkan provider/admin tetap boleh dipakai website lama (keputusan Aris),
            // agar website organisasi yang sudah ada tidak terkunci.
            project = existing;
        } else {
            project = new Project(chosenOrg.getId(), websiteService.uniqueName(chosenOrg.getId(), projectName),
                    ProjectMode.TEMPLATE, userId);
            // Jatah website gratis/langganan dan akses template premium (demo-payment-gateway.md bagian 5).
            project.setCreatedWithPlan(billing.claimWebsiteSlot(userId, request.sourceTemplateId()));
            if (request.sourceTemplateId() != null) {
                // Aturan yang sama dengan galeri: hanya template tayang dari provider aktif. Dulu ID template apa pun
                // diterima, sehingga website baru bisa dibangun dari paket template yang sudah diturunkan (disabled).
                project.setSourceTemplateId(templatePackages.visible(request.sourceTemplateId()).getId());
            }
        }

        if (request.templateVersion() != null) {
            project.setTemplateVersion(request.templateVersion());
        }
        project.setMissingCount(request.missingCount() != null ? request.missingCount() : 0);
        project.setContentUpdatedAt(clock.instant());
        project.touch(userId);
        // Disimpan dulu tanpa isi baru: project baru butuh ID untuk aset fotonya.
        project = projectRepository.saveAndFlush(project);

        // Isi dari HP tidak dipercaya: nilai tema masuk mentah ke <style> website, jadi tanpa validasi isi bisa
        // menyisipkan <script> yang membaca sesi Portal Pengurus website lain (semua website satu domain).
        List<String> missingImages = new ArrayList<>();
        Map<String, Object> content = withUploadedImages(request.content() != null ? request.content() : Map.of(),
                project.getId(), userId, images, missingImages);
        projectService.validateContent(project, content);
        project.setContent(content);
        project = projectRepository.saveAndFlush(project);

        // 3. Cari atau buat Site di ruang kerja yang dipilih
        Site site = siteRepository.findByProjectId(project.getId()).orElse(null);
        if (site == null) {
            long siteCount = siteRepository.countByOrganizationId(chosenOrg.getId());
            int maxSites = chosenOrg.isPersonal() ? properties.sites().maxPerPersonal() : properties.sites().maxPerOrg();
            if (siteCount >= maxSites) {
                throw new ApiException(ErrorCode.SITE_LIMIT_REACHED, "Batas maksimal " + maxSites + " website per ruang kerja telah tercapai.");
            }

            String slug = resolveSlug(request.slug(), project.getName());
            site = siteRepository.save(new Site(project.getId(), chosenOrg.getId(), slug));
        }

        // 4. Buat SiteBuild dan jalankan build
        SiteBuild build = new SiteBuild(project.getId(), site.getId(), "publish", userId);
        build = siteBuildRepository.saveAndFlush(build);
        siteBuildService.build(build.getId());
        countTemplateUse(project, build.getId(), userId);

        // 5. Muat ulang site & bentuk respon
        site = siteRepository.findById(site.getId()).orElse(site);
        String url = properties.sites().urlOf(site.getSlug());
        int port = 8080;
        try {
            java.net.URI uri = java.net.URI.create(url);
            if (uri.getPort() > 0) {
                port = uri.getPort();
            }
        } catch (Exception ignored) {
        }

        Integer version = null;
        if (site.getCurrentReleaseId() != null) {
            version = siteReleaseRepository.findById(site.getCurrentReleaseId())
                    .map(SiteRelease::getVersion).orElse(null);
        }

        return new DirectPublishResponse(
                project.getId(),
                chosenOrg.getId(),
                chosenOrg.getName(),
                site.getId(),
                site.getSlug(),
                url,
                port,
                site.getStatus(),
                version,
                missingImages
        );
    }

    /**
     * Foto yang diganti di editor HP masih berupa path lokal HP ("images/x.webp"). Filenya disimpan sebagai aset
     * website, lalu path di isian diganti "asset:{id}" yang dipetakan build ke /{slug}/_media/{id}.
     */
    @SuppressWarnings("unchecked")
    private Map<String, Object> withUploadedImages(Map<String, Object> content, UUID projectId, UUID userId,
                                                   Map<String, byte[]> images, List<String> missingImages) {
        Map<String, String> refs = new HashMap<>();
        images.forEach((path, bytes) -> refs.put(path, "asset:" + projectService.saveSiteMedia(projectId, userId, bytes).assetId()));
        Map<String, Object> copy = new HashMap<>(content);
        if (copy.get("fields") instanceof Map<?, ?> fields) {
            Map<String, Object> newFields = new HashMap<>();
            ((Map<String, Object>) fields).forEach((key, value) -> {
                if (value instanceof Map<?, ?> v && v.get("image") instanceof String image
                        && (refs.containsKey(image) || !image.startsWith("asset:"))) {
                    Map<String, Object> field = new HashMap<>((Map<String, Object>) v);
                    if (refs.containsKey(image)) {
                        field.put("image", refs.get(image));
                    } else {
                        // File foto sudah tidak ada di HP (keputusan Aris): pakai foto contoh template, bukan
                        // menolak publish. Kuncinya dikembalikan di respons agar HP bisa memberi tahu user.
                        field.remove("image");
                        missingImages.add(key);
                    }
                    newFields.put(key, field);
                } else {
                    newFields.put(key, value);
                }
            });
            copy.put("fields", newFields);
        }
        return copy;
    }

    /**
     * Cek nama website (slug) untuk dialog terbitkan. Website yang sudah pernah terbit memakai slug lamanya
     * (terkunci, agar link yang sudah dibagikan tidak putus). Tanpa {@code slug}: kembalikan saran dari nama project.
     */
    @Transactional(readOnly = true)
    public SlugCheckResponse checkSlug(UUID userId, String name, UUID organizationId, UUID projectId, String slug) {
        String projectName = name != null && !name.isBlank() ? name.trim() : "Website Saya";
        Optional<Site> existing;
        if (projectId != null) {
            Project project = projectRepository.findById(projectId)
                    .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
            access.require(project.getOrganizationId(), userId, OrgAction.VIEW);
            existing = siteRepository.findByProjectId(projectId);
        } else {
            // Tanpa projectId = website baru; tidak dicocokkan menurut nama (lihat publishDirect).
            existing = Optional.empty();
        }
        if (existing.isPresent()) {
            String locked = existing.get().getSlug();
            return new SlugCheckResponse(locked, true, true, null, properties.sites().urlOf(locked));
        }
        if (slug == null || slug.isBlank()) {
            String suggestion = resolveSlug(null, projectName);
            return new SlugCheckResponse(suggestion, false, true, null, properties.sites().urlOf(suggestion));
        }
        String clean = slug.trim().toLowerCase(Locale.ROOT);
        try {
            validateSlug(clean);
            if (siteRepository.existsBySlug(clean)) {
                throw new ApiException(ErrorCode.SLUG_TAKEN, "Nama website sudah dipakai. Pilih nama lain.");
            }
        } catch (ApiException e) {
            return new SlugCheckResponse(clean, false, false, e.getMessage(), properties.sites().urlOf(clean));
        }
        return new SlugCheckResponse(clean, false, true, null, properties.sites().urlOf(clean));
    }

    @Transactional
    public BuildResponse publish(UUID projectId, UUID userId, String requestedSlug) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));

        OrganizationAccess.Membership membership = access.require(project.getOrganizationId(), userId, OrgAction.VIEW);
        if (membership.role() != MemberRole.OWNER && membership.role() != MemberRole.ADMIN) {
            throw new ApiException(ErrorCode.ROLE_NOT_ALLOWED, "Hanya Admin dan Pemilik yang dapat menerbitkan website.");
        }
        // Bangun ulang menyalakan situs (SiteBuildService), jadi website yang dikunci langganan tidak boleh lewat sini.
        billing.requireNotLocked(project);

        Site site = siteRepository.findByProjectId(projectId).orElse(null);
        if (site == null) {
            // Cek batas website organisasi
            long siteCount = siteRepository.countByOrganizationId(project.getOrganizationId());
            int maxSites = membership.organization().isPersonal() ? properties.sites().maxPerPersonal() : properties.sites().maxPerOrg();
            if (siteCount >= maxSites) {
                throw new ApiException(ErrorCode.SITE_LIMIT_REACHED, "Batas maksimal " + maxSites + " website per ruang kerja telah tercapai.");
            }

            String slug = resolveSlug(requestedSlug, project.getName() != null && !project.getName().isBlank()
                    ? project.getName() : membership.organization().getName());
            site = siteRepository.save(new Site(projectId, project.getOrganizationId(), slug));
        }

        SiteBuild build = new SiteBuild(projectId, site.getId(), "publish", userId);
        build = siteBuildRepository.saveAndFlush(build);

        // Jalankan proses build secara sinkron agar hasil terbit langsung selesai
        siteBuildService.build(build.getId());
        countTemplateUse(project, build.getId(), userId);

        // Muat ulang build terbaru
        build = siteBuildRepository.findById(build.getId()).orElse(build);
        return toBuildResponse(build);
    }

    /**
     * "Dipakai N kali" di galeri: website yang terbit dari template provider dihitung sekali per project (event
     * download, sama seperti export ZIP pertama di app). Terbit ulang tidak menambah angka karena event unik per project.
     */
    private void countTemplateUse(Project project, UUID buildId, UUID userId) {
        boolean succeeded = siteBuildRepository.findById(buildId).map(b -> "succeeded".equals(b.getStatus())).orElse(false);
        if (project.getSourceTemplateId() == null || !succeeded) {
            return;
        }
        templateEventService.record(project.getSourceTemplateId(), new TemplateEventRequest(TemplateEventType.DOWNLOAD,
                project.getId().toString(), SERVER_INSTALL_ID, clock.instant()), userId);
    }

    @Transactional(readOnly = true)
    public BuildResponse getBuild(UUID buildId) {
        SiteBuild build = siteBuildRepository.findById(buildId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Build tidak ditemukan"));
        return toBuildResponse(build);
    }

    @Transactional(readOnly = true)
    public SiteResponse getSite(UUID siteId, UUID userId) {
        Site site = siteRepository.findById(siteId)
                .orElseThrow(() -> new ApiException(ErrorCode.SITE_NOT_PUBLISHED));
        access.require(site.getOrganizationId(), userId, OrgAction.VIEW);
        return toSiteResponse(site);
    }

    @Transactional(readOnly = true)
    public SiteResponse getSiteByProject(UUID projectId, UUID userId) {
        Site site = siteRepository.findByProjectId(projectId)
                .orElseThrow(() -> new ApiException(ErrorCode.SITE_NOT_PUBLISHED));
        access.require(site.getOrganizationId(), userId, OrgAction.VIEW);
        return toSiteResponse(site);
    }

    @Transactional
    public SiteResponse unpublish(UUID siteId, UUID userId) {
        Site site = siteRepository.findById(siteId)
                .orElseThrow(() -> new ApiException(ErrorCode.SITE_NOT_PUBLISHED));

        OrganizationAccess.Membership membership = access.require(site.getOrganizationId(), userId, OrgAction.VIEW);
        if (membership.role() != MemberRole.OWNER && membership.role() != MemberRole.ADMIN) {
            throw new ApiException(ErrorCode.ROLE_NOT_ALLOWED, "Hanya Admin dan Pemilik yang dapat menonaktifkan website.");
        }

        if ("suspended".equalsIgnoreCase(site.getStatus())) {
            throw new ApiException(ErrorCode.SITE_SUSPENDED, "Website ini sedang ditangguhkan oleh sistem.");
        }

        site.setStatus("offline");
        site.setUpdatedAt(clock.instant());
        site = siteRepository.save(site);

        log.info("Website {} telah dinonaktifkan (unpublish) oleh user {}", site.getSlug(), userId);
        return toSiteResponse(site);
    }

    @Transactional
    public SiteResponse republish(UUID siteId, UUID userId) {
        Site site = siteRepository.findById(siteId)
                .orElseThrow(() -> new ApiException(ErrorCode.SITE_NOT_PUBLISHED));

        OrganizationAccess.Membership membership = access.require(site.getOrganizationId(), userId, OrgAction.VIEW);
        if (membership.role() != MemberRole.OWNER && membership.role() != MemberRole.ADMIN) {
            throw new ApiException(ErrorCode.ROLE_NOT_ALLOWED, "Hanya Admin dan Pemilik yang dapat mengaktifkan kembali website.");
        }

        if ("suspended".equalsIgnoreCase(site.getStatus())) {
            throw new ApiException(ErrorCode.SITE_SUSPENDED, "Website ini sedang ditangguhkan oleh sistem.");
        }

        if (site.getCurrentReleaseId() == null) {
            throw new ApiException(ErrorCode.SITE_NOT_PUBLISHED, "Website belum memiliki rilis untuk diaktifkan.");
        }
        projectRepository.findById(site.getProjectId()).ifPresent(billing::requireNotLocked);

        siteReleaseRepository.findById(site.getCurrentReleaseId())
                .orElseThrow(() -> new ApiException(ErrorCode.RELEASE_NOT_FOUND, "Rilis aktif tidak ditemukan"));

        site.setStatus("online");
        site.setPublishedAt(clock.instant());
        site.setUpdatedAt(clock.instant());
        site = siteRepository.save(site);

        log.info("Website {} telah diaktifkan kembali (republish) oleh user {}", site.getSlug(), userId);
        return toSiteResponse(site);
    }

    @Transactional
    public void submitForm(String slug, String formName, Map<String, Object> data, String ip, String ua) {
        // Endpoint publik tanpa login: batasi bentuk dan ukuran agar tidak dipakai mengisi database dengan sampah.
        if (formName == null || !FORM_NAME_PATTERN.matcher(formName).matches()) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, "Nama formulir tidak valid.");
        }
        if (data == null || data.isEmpty() || data.size() > FORM_MAX_FIELDS) {
            throw new ApiException(ErrorCode.VALIDATION_ERROR, "Isian formulir kosong atau terlalu banyak.");
        }
        for (Map.Entry<String, Object> entry : data.entrySet()) {
            if (entry.getKey().length() > 60 || String.valueOf(entry.getValue()).length() > FORM_MAX_VALUE_CHARS) {
                throw new ApiException(ErrorCode.VALIDATION_ERROR, "Isian formulir terlalu panjang.");
            }
        }
        Site site = siteRepository.findBySlug(slug.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "Website tidak ditemukan"));
        if (!"online".equalsIgnoreCase(site.getStatus())) {
            throw new ApiException(ErrorCode.SITE_NOT_PUBLISHED, "Website sedang tidak aktif.");
        }
        formSubmissionRepository.save(new FormSubmission(site.getId(), formName, data, ip, ua));
    }

    @Transactional(readOnly = true)
    public List<FormSubmissionResponse> getSubmissions(UUID projectId, UUID userId, String formName) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ApiException(ErrorCode.PROJECT_NOT_FOUND));
        // Isian pengunjung (nama, kelas, nomor WhatsApp) hanya untuk Pemilik & Admin; Editor hanya mengedit website.
        access.require(project.getOrganizationId(), userId, OrgAction.VIEW_SUBMISSIONS);

        Site site = siteRepository.findByProjectId(projectId)
                .orElseThrow(() -> new ApiException(ErrorCode.SITE_NOT_PUBLISHED));
        return submissionsOf(site.getId(), formName);
    }

    /** Isian formulir website tanpa IP/User-Agent pengunjung. Pemanggil yang memeriksa peran. */
    @Transactional(readOnly = true)
    public List<FormSubmissionResponse> submissionsOf(UUID siteId, String formName) {
        List<FormSubmission> submissions = formName != null && !formName.isBlank()
                ? formSubmissionRepository.findBySiteIdAndFormNameOrderByCreatedAtDesc(siteId, formName)
                : formSubmissionRepository.findBySiteIdOrderByCreatedAtDesc(siteId);

        return submissions.stream()
                .map(s -> new FormSubmissionResponse(s.getId(), s.getSiteId(), s.getFormName(), s.getData(), s.getCreatedAt()))
                .toList();
    }

    /** Ruang kerja tujuan publish: pilihan request, lalu ruang kerja terakhir, lalu ruang pribadi (tanpa membuat baru). */
    private Optional<Organization> findTargetOrg(User user, UUID requestedOrgId) {
        UUID userId = user.getId();
        if (requestedOrgId != null) {
            return Optional.of(access.require(requestedOrgId, userId, OrgAction.PUBLISH).organization());
        }
        if (user.getLastOrganizationId() != null) {
            try {
                return Optional.of(access.require(user.getLastOrganizationId(), userId, OrgAction.PUBLISH).organization());
            } catch (ApiException ignored) {
                // Tidak punya hak publish di ruang kerja terakhir: jatuh ke ruang pribadi.
            }
        }
        return organizationRepository.findAllForUser(userId).stream()
                .map(OrganizationRepository.OrganizationWithRole::getOrganization)
                .filter(Organization::isPersonal)
                .findFirst();
    }

    private String resolveSlug(String requested, String baseName) {
        if (requested != null && !requested.isBlank()) {
            String slug = requested.trim().toLowerCase(Locale.ROOT);
            validateSlug(slug);
            if (siteRepository.existsBySlug(slug)) {
                throw new ApiException(ErrorCode.SLUG_TAKEN, "Nama website sudah dipakai. Pilih nama lain.");
            }
            return slug;
        }

        String candidate = toSlug(baseName);
        if (candidate.length() > 35) {
            candidate = candidate.substring(0, 35).replaceAll("-+$", "");
        }
        if (candidate.length() < 3) {
            candidate = candidate.isEmpty() ? "website" : "website-" + candidate;
        }

        String finalSlug = candidate;
        int counter = 1;
        while (siteRepository.existsBySlug(finalSlug) || RESERVED_SLUGS.contains(finalSlug)) {
            finalSlug = candidate + "-" + counter++;
        }
        return finalSlug;
    }

    private void validateSlug(String slug) {
        if (slug.length() < 3 || slug.length() > 40) {
            throw new ApiException(ErrorCode.SLUG_INVALID, "Panjang nama website harus 3–40 karakter.");
        }
        if (!SLUG_PATTERN.matcher(slug).matches()) {
            throw new ApiException(ErrorCode.SLUG_INVALID, "Nama website hanya boleh huruf kecil, angka, dan strip (-).");
        }
        if (RESERVED_SLUGS.contains(slug)) {
            throw new ApiException(ErrorCode.SLUG_RESERVED, "Nama website ini dicadangkan oleh sistem.");
        }
    }

    private String toSlug(String input) {
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
        return normalized.replaceAll("[^\\p{ASCII}]", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
    }

    private BuildResponse toBuildResponse(SiteBuild build) {
        Integer version = null;
        if (build.getReleaseId() != null) {
            version = siteReleaseRepository.findById(build.getReleaseId()).map(SiteRelease::getVersion).orElse(null);
        }
        List<String> problems = build.getErrorDetail() != null && build.getErrorDetail().containsKey("message")
                ? List.of(String.valueOf(build.getErrorDetail().get("message"))) : List.of();
        return new BuildResponse(build.getId(), build.getSiteId(), build.getKind(), build.getStatus(), 0,
                build.getErrorCode(), problems, version);
    }

    private SiteResponse toSiteResponse(Site site) {
        Integer version = null;
        String publishedByName = null;
        if (site.getCurrentReleaseId() != null) {
            Optional<SiteRelease> rel = siteReleaseRepository.findById(site.getCurrentReleaseId());
            if (rel.isPresent()) {
                version = rel.get().getVersion();
                if (rel.get().getPublishedBy() != null) {
                    publishedByName = userRepository.findById(rel.get().getPublishedBy())
                            .map(User::getDisplayName).orElse(null);
                }
            }
        }
        String customDomain = siteDomainRepository.findFirstBySiteIdAndStatus(site.getId(), "active")
                .map(SiteDomain::getHostname).orElse(null);
        String url = customDomain != null && !customDomain.isBlank()
                ? "https://" + customDomain
                : properties.sites().urlOf(site.getSlug());
        return new SiteResponse(site.getId(), site.getProjectId(), site.getSlug(), url, site.getStatus(),
                version, site.getPublishedAt(), publishedByName, false, site.getSeoTitle(), site.getSeoDescription(), customDomain);
    }
}
