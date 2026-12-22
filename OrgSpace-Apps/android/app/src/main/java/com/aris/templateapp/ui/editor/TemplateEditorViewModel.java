package com.aris.templateapp.ui.editor;

import android.content.Context;
import android.graphics.Bitmap;
import android.os.Handler;
import android.os.Looper;

import androidx.annotation.Nullable;
import androidx.annotation.WorkerThread;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.aris.templateapp.core.template.AndroidImageCompressor;
import com.aris.templateapp.core.template.CompletenessChecker;
import com.aris.templateapp.core.template.ProjectExporter;
import com.aris.templateapp.core.template.ProjectStore;
import com.aris.templateapp.core.template.TemplateFiles;
import com.aris.templateapp.core.util.AppExecutors;
import com.aris.templateapp.core.util.Event;
import com.aris.templateapp.core.util.Resource;
import com.aris.templateapp.data.local.ProjectEntity;
import com.aris.templateapp.data.local.TemplatePackageEntity;
import com.aris.templateapp.data.model.ApiError;
import com.aris.templateapp.data.model.ProjectMode;
import com.aris.templateapp.data.model.ProjectStatus;
import com.aris.templateapp.data.model.ProjectValues;
import com.aris.templateapp.data.model.TemplateManifest;
import com.aris.templateapp.data.model.WebsiteDetail;
import com.aris.templateapp.data.remote.dto.DirectPublishRequestDto;
import com.aris.templateapp.data.remote.dto.DirectPublishResponseDto;
import com.aris.templateapp.data.remote.dto.SlugCheckDto;
import com.aris.templateapp.data.repository.ProjectRepository;
import com.aris.templateapp.data.repository.TemplateEventRepository;
import com.aris.templateapp.data.repository.TemplatePackageRepository;
import com.aris.templateapp.data.repository.WebsiteRepository;
import com.aris.templateapp.data.repository.WorkspaceRepository;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;
import dagger.hilt.android.qualifiers.ApplicationContext;

/**
 * Otak editor template mode (alur-buat-website-via-template.md bagian 6). Menyimpan nilai isian di memori, riwayat
 * undo/redo, dan status kelengkapan; menyimpan ke HP otomatis (autosave) 500 ms setelah perubahan terakhir.
 * <p>
 * Project baru baru dibuat di database saat perubahan pertama (bagian 3): membuka editor lalu kembali tanpa mengubah
 * apa pun tidak meninggalkan project kosong.
 */
@HiltViewModel
public class TemplateEditorViewModel extends ViewModel {

    static final long SAVE_DELAY_MS = 500;
    static final int MAX_UNDO = 50;
    /** Ketikan beruntun di isian yang sama dalam jeda ini digabung menjadi satu langkah undo. */
    static final long TYPING_MERGE_MS = 1500;
    private static final int THUMBNAIL_WIDTH = 480;

    /** Data yang tidak berubah selama editor terbuka. */
    static final class Loaded {
        final TemplateManifest manifest;
        final File packageDir;
        final String templateId;
        final int templateVersion;

        Loaded(TemplateManifest manifest, File packageDir, String templateId, int templateVersion) {
            this.manifest = manifest;
            this.packageDir = packageDir;
            this.templateId = templateId;
            this.templateVersion = templateVersion;
        }
    }

    enum SaveState { IDLE, SAVING, SAVED, FAILED }

    /** Bagian app bar & chip yang berubah setiap kali isi diubah. */
    static final class Header {
        final String name;
        final ProjectStatus status;
        final boolean changedSinceExport;
        final SaveState save;
        final boolean canUndo;
        final boolean canRedo;
        final CompletenessChecker.Result completeness;

        Header(String name, ProjectStatus status, boolean changedSinceExport, SaveState save, boolean canUndo,
               boolean canRedo, CompletenessChecker.Result completeness) {
            this.name = name;
            this.status = status;
            this.changedSinceExport = changedSinceExport;
            this.save = save;
            this.canUndo = canUndo;
            this.canRedo = canRedo;
            this.completeness = completeness;
        }
    }

    /** Perubahan untuk preview: satu isian, atau null = semua (setelah undo/redo/reset). */
    static final class Change {
        @Nullable
        final String key;
        final boolean styles;

        Change(@Nullable String key, boolean styles) {
            this.key = key;
            this.styles = styles;
        }
    }

    private final ProjectRepository projects;
    private final TemplatePackageRepository packages;
    private final ProjectStore store;
    private final TemplateEventRepository events;
    private final AppExecutors executors;
    private final WebsiteRepository websiteRepository;
    private final WorkspaceRepository workspaceRepository;
    private final File exportDir;
    private final Handler main = new Handler(Looper.getMainLooper());

    private final MutableLiveData<Resource<Loaded>> loaded = new MutableLiveData<>();
    private final MutableLiveData<Header> header = new MutableLiveData<>();
    private final MutableLiveData<Event<Change>> changes = new MutableLiveData<>();
    private final MutableLiveData<Event<Integer>> messages = new MutableLiveData<>();
    private final MutableLiveData<Event<Boolean>> closed = new MutableLiveData<>();
    private final MutableLiveData<ExportState> export = new MutableLiveData<>(ExportState.idle());
    private final MutableLiveData<PublishState> publish = new MutableLiveData<>(PublishState.idle());
    private final MutableLiveData<SlugCheckDto> slugCheck = new MutableLiveData<>();

    private Loaded data;
    private ProjectValues values = new ProjectValues();
    private final Deque<ProjectValues> undo = new ArrayDeque<>();
    private final Deque<ProjectValues> redo = new ArrayDeque<>();
    @Nullable
    private String lastTypingKey;
    private long lastTypingAt;

    /** null sampai project dibuat (perubahan pertama). Hanya diubah di thread utama. */
    @Nullable
    private String projectId;
    @Nullable
    private String targetOrganizationId;
    /** ID website di server bila editor dibuka dari halaman kelola website; null untuk website baru dari template. */
    private String serverProjectId;
    private String projectName;
    @Nullable
    private Long lastExportedAt;
    private long updatedAt;
    private SaveState saveState = SaveState.IDLE;
    private boolean started;
    private boolean saveRetried;
    /** Ada perubahan yang menunggu disimpan (autosave belum berjalan). */
    private boolean savePending;
    private final Runnable saveRunnable = this::saveNow;

    @Inject
    public TemplateEditorViewModel(ProjectRepository projects, TemplatePackageRepository packages, ProjectStore store,
                                   TemplateEventRepository events, AppExecutors executors,
                                   WebsiteRepository websiteRepository, WorkspaceRepository workspaceRepository,
                                   @ApplicationContext Context context) {
        this.projects = projects;
        this.packages = packages;
        this.store = store;
        this.events = events;
        this.executors = executors;
        this.websiteRepository = websiteRepository;
        this.workspaceRepository = workspaceRepository;
        // Hanya folder ini yang dibagikan FileProvider (res/xml/file_paths.xml).
        this.exportDir = new File(context.getCacheDir(), "exports");
    }

    LiveData<Resource<Loaded>> getLoaded() {
        return loaded;
    }

    LiveData<Header> getHeader() {
        return header;
    }

    LiveData<Event<Change>> getChanges() {
        return changes;
    }

    /** Pesan snackbar (id string). */
    LiveData<Event<Integer>> getMessages() {
        return messages;
    }

    /** Project dihapus: layar ditutup. */
    LiveData<Event<Boolean>> getClosed() {
        return closed;
    }

    // ---------- memuat ----------

    /**
     * @param projectId       project tersimpan, atau null untuk project baru dari paket
     * @param templateId      paket untuk project baru
     * @param templateVersion versi paket untuk project baru
     */
    void start(@Nullable String projectId, @Nullable String templateId, int templateVersion, @Nullable String title) {
        start(projectId, templateId, templateVersion, title, null);
    }

    void start(@Nullable String projectId, @Nullable String templateId, int templateVersion, @Nullable String title,
               @Nullable String organizationId) {
        this.targetOrganizationId = organizationId;
        this.serverProjectId = organizationId != null ? projectId : null;
        if (started) {
            return;
        }
        started = true;
        loaded.setValue(Resource.loading());
        executors.diskIO().execute(() -> {
            if (projectId != null) {
                loadProject(projectId, templateId, templateVersion, title);
            } else {
                loadNew(templateId, templateVersion, title);
            }
        });
    }

    @WorkerThread
    private void loadProject(String id, @Nullable String templateId, int templateVersion, @Nullable String title) {
        ProjectEntity project = projects.findSync(id);
        if (project == null && templateId != null) {
            TemplatePackageEntity pkg = templateVersion > 0 ? packages.find(templateId, templateVersion)
                    : packages.installed(templateId);
            if (pkg == null) {
                pkg = packages.installed(templateId);
            }
            if (pkg != null) {
                long now = projects.now();
                project = new ProjectEntity(id, title != null ? title : pkg.name, ProjectMode.TEMPLATE,
                        ProjectStatus.READY, now, now);
                project.sourceTemplateId = templateId;
                project.templateVersion = pkg.version;
                project.contentPath = store.dir(id).getAbsolutePath();
                projects.insertSync(project);
            }
        }
        if (project == null) {
            loaded.postValue(Resource.error(ApiError.of(EditorErrors.PROJECT_NOT_FOUND)));
            return;
        }
        String sourceTemplateId = project.sourceTemplateId != null ? project.sourceTemplateId : templateId;
        if (sourceTemplateId == null) {
            // Mis. project contoh dari menu debug: tidak berasal dari paket template mana pun.
            loaded.postValue(Resource.error(ApiError.of(EditorErrors.PACKAGE_MISSING)));
            return;
        }
        TemplatePackageEntity pkg = project.templateVersion == null ? packages.installed(sourceTemplateId)
                : packages.find(sourceTemplateId, project.templateVersion);
        if (pkg == null) {
            pkg = packages.installed(sourceTemplateId);
        }
        TemplateManifest manifest = pkg == null ? null : packages.manifest(pkg);
        if (manifest == null) {
            loaded.postValue(Resource.error(ApiError.of(EditorErrors.PACKAGE_MISSING)));
            return;
        }
        packages.markUsed(pkg);
        ProjectValues stored = store.read(id);
        if (stored.fields.isEmpty()) {
            ProjectEntity existing = projects.findByNameSync(project.name);
            if (existing != null && !existing.id.equals(id)) {
                ProjectValues existingValues = store.read(existing.id);
                if (!existingValues.fields.isEmpty()) {
                    try {
                        store.copy(existing.id, id);
                        stored = store.read(id);
                    } catch (IOException ignored) {
                    }
                }
            }
            if (stored.fields.isEmpty()) {
                Resource<WebsiteDetail> detailRes = websiteRepository.detail(null, id);
                if (detailRes.getStatus() == Resource.Status.SUCCESS && detailRes.getData() != null
                        && detailRes.getData().content != null) {
                    try {
                        store.writeFromMap(id, detailRes.getData().content);
                        stored = store.read(id);
                    } catch (IOException ignored) {
                    }
                }
            }
        }
        ProjectEntity finalProject = project;
        TemplatePackageEntity finalPkg = pkg;
        ProjectValues finalStored = stored;
        main.post(() -> {
            projectId = finalProject.id;
            projectName = finalProject.name;
            if (serverProjectId == null) {
                serverProjectId = finalProject.serverProjectId;
            }
            lastExportedAt = finalProject.lastExportedAt;
            updatedAt = finalProject.updatedAt;
            values = finalStored;
            saveState = SaveState.SAVED;
            finishLoad(new Loaded(manifest, new File(finalPkg.path), finalPkg.templateId, finalPkg.version));
        });
    }

    @WorkerThread
    private void loadNew(@Nullable String templateId, int version, @Nullable String title) {
        TemplatePackageEntity pkg = templateId == null ? null : packages.find(templateId, version);
        TemplateManifest manifest = pkg == null ? null : packages.manifest(pkg);
        if (manifest == null) {
            loaded.postValue(Resource.error(ApiError.of(EditorErrors.PACKAGE_MISSING)));
            return;
        }
        main.post(() -> {
            projectName = title != null ? title : pkg.name;
            finishLoad(new Loaded(manifest, new File(pkg.path), pkg.templateId, pkg.version));
        });
    }

    private void finishLoad(Loaded result) {
        data = result;
        loaded.setValue(Resource.success(result));
        publishHeader();
    }

    // ---------- membaca nilai (untuk form & preview) ----------

    ProjectValues values() {
        return values;
    }

    @Nullable
    String projectId() {
        return projectId;
    }

    /** Folder project untuk gambar; dipakai preview walau project belum dibuat (foldernya belum ada). */
    File projectDir() {
        return store.dir(projectId != null ? projectId : pendingId());
    }

    // ID project baru dipesan sejak awal agar gambar yang dipilih sebelum project tersimpan masuk ke folder yang benar.
    @Nullable
    private String reservedId;

    String pendingId() {
        if (projectId != null) {
            return projectId;
        }
        if (reservedId == null) {
            reservedId = UUID.randomUUID().toString();
        }
        return reservedId;
    }

    @Nullable
    CompletenessChecker.Result completeness() {
        Header current = header.getValue();
        return current == null ? null : current.completeness;
    }

    // ---------- mengubah nilai ----------

    void setText(String key, String text) {
        ProjectValues.FieldValue current = values.peek(key);
        if (current != null && Objects.equals(current.text, text)) {
            return;
        }
        recordTyping(key);
        values.field(key).text = text;
        changed(key, false);
    }

    void setHref(String key, @Nullable String href) {
        ProjectValues.FieldValue current = values.peek(key);
        if (current != null && Objects.equals(current.href, href)) {
            return;
        }
        recordTyping(key + "#href");
        values.field(key).href = href;
        changed(key, false);
    }

    /** @param projectRelativePath mis. "images/foto_hero-1.webp"; null = kembali ke foto contoh */
    void setImage(String key, @Nullable String projectRelativePath) {
        pushUndo();
        values.field(key).image = projectRelativePath;
        values.compact();
        changed(key, false);
    }

    /** @param value null = kembali ke gaya asli template */
    void setStyle(String key, String prop, @Nullable String value) {
        Map<String, String> styles = values.style(key);
        if (Objects.equals(styles.get(prop), value)) {
            return;
        }
        recordTyping(key + "@" + prop);
        if (value == null) {
            styles.remove(prop);
        } else {
            styles.put(prop, value);
        }
        values.compact();
        changed(key, true);
    }

    void setTheme(String variable, @Nullable String value) {
        if (Objects.equals(values.theme.get(variable), value)) {
            return;
        }
        recordTyping("theme" + variable);
        if (value == null) {
            values.theme.remove(variable);
        } else {
            values.theme.put(variable, value);
        }
        changed(null, true);
    }

    /** Menu ⋮ → Kembalikan ke isi template: semua isian, gaya, dan tema dikosongkan (bisa di-undo). */
    void resetToTemplate() {
        pushUndo();
        values = new ProjectValues();
        changed(null, true);
    }

    void undo() {
        if (undo.isEmpty()) {
            return;
        }
        redo.push(values.copy());
        values = undo.pop();
        lastTypingKey = null;
        changed(null, true);
    }

    void redo() {
        if (redo.isEmpty()) {
            return;
        }
        undo.push(values.copy());
        values = redo.pop();
        lastTypingKey = null;
        changed(null, true);
    }

    private void recordTyping(String key) {
        long now = System.currentTimeMillis();
        if (!key.equals(lastTypingKey) || now - lastTypingAt > TYPING_MERGE_MS) {
            pushUndo();
        }
        lastTypingKey = key;
        lastTypingAt = now;
    }

    private void pushUndo() {
        undo.push(values.copy());
        while (undo.size() > MAX_UNDO) {
            undo.removeLast();
        }
        redo.clear();
        lastTypingKey = null;
    }

    private void changed(@Nullable String key, boolean styles) {
        changes.setValue(new Event<>(new Change(key, styles)));
        main.removeCallbacks(saveRunnable);
        main.postDelayed(saveRunnable, SAVE_DELAY_MS);
        savePending = true;
        saveState = SaveState.SAVING;
        publishHeader();
    }

    // ---------- menyimpan ----------

    /** Menyimpan sekarang juga (dipanggil saat editor ditutup) jika ada perubahan yang belum tersimpan. */
    void flush() {
        if (savePending) {
            main.removeCallbacks(saveRunnable);
            saveNow();
        }
    }

    private void saveNow() {
        savePending = false;
        if (data == null) {
            return;
        }
        ProjectValues snapshot = values.copy();
        CompletenessChecker.Result result = CompletenessChecker.check(data.manifest, snapshot);
        // ID project baru sudah dipesan (pendingId), jadi simpanan beruntun selalu menuju project yang sama. Thread
        // disk hanya satu, sehingga simpanan kedua pasti melihat baris yang dibuat simpanan pertama.
        String id = pendingId();
        String name = projectName;
        Long exported = lastExportedAt;
        String serverId = serverProjectId;
        executors.diskIO().execute(() -> {
            try {
                long now = projects.now();
                ProjectStatus status = CompletenessChecker.status(result.missingCount(), exported);
                store.write(id, snapshot);
                if (projects.findSync(id) == null) {
                    String uniqueName = projects.uniqueName(name);
                    ProjectEntity project = new ProjectEntity(id, uniqueName, ProjectMode.TEMPLATE, status, now, now);
                    project.sourceTemplateId = data.templateId;
                    project.templateVersion = data.templateVersion;
                    project.missingCount = result.missingCount();
                    project.contentPath = store.dir(id).getAbsolutePath();
                    // Terbit sebelum perubahan pertama: ID website server ikut disimpan saat baris project dibuat.
                    project.serverProjectId = serverId;
                    projects.insertSync(project);
                    main.post(() -> {
                        projectId = id;
                        projectName = uniqueName;
                    });
                } else {
                    projects.updateContent(id, status, result.missingCount(), now);
                }
                main.post(() -> {
                    updatedAt = now;
                    saveRetried = false;
                    if (!savePending) {
                        saveState = SaveState.SAVED;
                    }
                    publishHeader();
                });
            } catch (IOException e) {
                main.post(this::onSaveFailed);
            }
        });
    }

    /** Gagal simpan (bagian 6.7): snackbar + coba ulang otomatis sekali. */
    private void onSaveFailed() {
        saveState = SaveState.FAILED;
        publishHeader();
        messages.setValue(new Event<>(com.aris.templateapp.R.string.editor_save_failed));
        if (!saveRetried) {
            saveRetried = true;
            savePending = true;
            main.postDelayed(saveRunnable, SAVE_DELAY_MS * 4);
        }
    }

    void retrySave() {
        main.removeCallbacks(saveRunnable);
        saveNow();
    }

    void rename(String newName) {
        String clean = newName.trim();
        if (clean.isEmpty() || clean.equals(projectName)) {
            return;
        }
        projectName = clean;
        publishHeader();
        String id = projectId;
        if (id != null) {
            projects.rename(id, clean);
        }
    }

    /** Menu ⋮ → Hapus project. Project yang belum tersimpan cukup ditutup. */
    void deleteProject() {
        main.removeCallbacks(saveRunnable);
        savePending = false;
        String id = projectId != null ? projectId : reservedId;
        if (id != null) {
            // Lewat thread disk yang sama dengan autosave, jadi simpanan yang sedang berjalan selesai dulu.
            projects.delete(id);
        }
        projectId = null;
        closed.setValue(new Event<>(true));
    }

    /** Thumbnail project (bagian 6.7): bagian atas preview halaman utama, diperkecil, WebP. */
    void saveThumbnail(Bitmap bitmap) {
        String id = projectId;
        if (id == null) {
            bitmap.recycle();
            return;
        }
        executors.diskIO().execute(() -> {
            File file = store.thumbnail(id);
            int height = Math.round(bitmap.getHeight() * (THUMBNAIL_WIDTH / (float) bitmap.getWidth()));
            Bitmap scaled = Bitmap.createScaledBitmap(bitmap, THUMBNAIL_WIDTH, Math.max(1, height), true);
            try (OutputStream out = new FileOutputStream(file)) {
                scaled.compress(com.aris.templateapp.core.template.ImageProcessor.webp(), 80, out);
                projects.updateThumbnail(id, file.getAbsolutePath());
            } catch (IOException ignored) {
                // Thumbnail hanya hiasan; gagal menyimpannya tidak mengganggu project.
            } finally {
                if (scaled != bitmap) {
                    scaled.recycle();
                }
                bitmap.recycle();
            }
        });
    }

    private void publishHeader() {
        if (data == null) {
            return;
        }
        CompletenessChecker.Result result = CompletenessChecker.check(data.manifest, values);
        ProjectStatus status = CompletenessChecker.status(result.missingCount(), lastExportedAt);
        boolean changedSinceExport = lastExportedAt != null && (updatedAt > lastExportedAt || saveState == SaveState.SAVING);
        header.setValue(new Header(projectName, status, changedSinceExport, saveState, !undo.isEmpty(), !redo.isEmpty(),
                result));
    }

    // ---------- export (bagian 8) ----------

    enum ExportPhase { IDLE, BUILDING, READY, FAILED }

    /** Keadaan pembuatan ZIP untuk layar Export. */
    static final class ExportState {
        final ExportPhase phase;
        final int done;
        final int total;
        @Nullable
        final File zip;
        final long bytes;

        private ExportState(ExportPhase phase, int done, int total, @Nullable File zip, long bytes) {
            this.phase = phase;
            this.done = done;
            this.total = total;
            this.zip = zip;
            this.bytes = bytes;
        }

        static ExportState idle() {
            return new ExportState(ExportPhase.IDLE, 0, 0, null, 0);
        }
    }

    LiveData<ExportState> getExport() {
        return export;
    }

    void resetExport() {
        export.setValue(ExportState.idle());
    }

    /**
     * Membuat ZIP di cache (bagian 8.1). Project yang belum pernah disimpan dibuat dulu, karena status "Diexport"
     * dan event download butuh project sungguhan. Berjalan di thread disk yang sama dengan autosave, jadi simpanan
     * terakhir pasti sudah tertulis sebelum ZIP dibuat.
     */
    void buildExport(String fileName, boolean compressPhotos) {
        if (data == null) {
            return;
        }
        main.removeCallbacks(saveRunnable);
        savePending = true;
        saveNow();
        ProjectValues snapshot = values.copy();
        Loaded loadedData = data;
        File projectDir = projectDir();
        export.setValue(new ExportState(ExportPhase.BUILDING, 0, 1, null, 0));
        executors.diskIO().execute(() -> {
            TemplateFiles.deleteRecursively(exportDir);
            File zip = new File(exportDir, fileName);
            try {
                if (!exportDir.mkdirs() && !exportDir.isDirectory()) {
                    throw new IOException("Folder export tidak bisa dibuat");
                }
                ProjectExporter.Result result;
                try (OutputStream out = new FileOutputStream(zip)) {
                    result = ProjectExporter.export(loadedData.packageDir, projectDir, loadedData.manifest, snapshot,
                            compressPhotos ? new AndroidImageCompressor() : null, out,
                            (done, total) -> export.postValue(new ExportState(ExportPhase.BUILDING, done, total, null, 0)));
                }
                export.postValue(new ExportState(ExportPhase.READY, 1, 1, zip, result.bytes));
            } catch (IOException | RuntimeException e) {
                //noinspection ResultOfMethodCallIgnored
                zip.delete();
                export.postValue(new ExportState(ExportPhase.FAILED, 0, 0, null, 0));
            }
        });
    }

    // ---------- publikasi langsung (publish direct ke ruang pribadi) ----------

    public enum PublishPhase { IDLE, PUBLISHING, SUCCESS, FAILED }

    public static final class PublishState {
        public final PublishPhase phase;
        @Nullable
        public final DirectPublishResponseDto result;
        @Nullable
        public final String errorMessage;
        /** Kode error server, mis. SUBSCRIPTION_REQUIRED (jatah gratis habis) / SUBSCRIPTION_EXPIRED. */
        @Nullable
        public final String errorCode;

        private PublishState(PublishPhase phase, @Nullable DirectPublishResponseDto result, @Nullable String errorMessage,
                             @Nullable String errorCode) {
            this.phase = phase;
            this.result = result;
            this.errorMessage = errorMessage;
            this.errorCode = errorCode;
        }

        public static PublishState idle() {
            return new PublishState(PublishPhase.IDLE, null, null, null);
        }

        public static PublishState publishing() {
            return new PublishState(PublishPhase.PUBLISHING, null, null, null);
        }

        public static PublishState success(DirectPublishResponseDto res) {
            return new PublishState(PublishPhase.SUCCESS, res, null, null);
        }

        public static PublishState failed(String error, @Nullable String code) {
            return new PublishState(PublishPhase.FAILED, null, error, code);
        }
    }

    /** Label isian (mis. "Foto utama") untuk kunci dari server; kunci dipakai apa adanya jika tidak ada di manifest. */
    ArrayList<String> fieldLabels(@Nullable List<String> keys) {
        ArrayList<String> labels = new ArrayList<>();
        if (keys == null) {
            return labels;
        }
        for (String key : keys) {
            TemplateManifest.Field field = data == null ? null : data.manifest.field(key);
            labels.add(field != null && field.label != null ? field.label : key);
        }
        return labels;
    }

    LiveData<PublishState> getPublish() {
        return publish;
    }

    void resetPublish() {
        publish.setValue(PublishState.idle());
        slugCheck.setValue(null);
    }

    /** Hasil cek nama website terakhir; null selama belum ada jawaban server. */
    LiveData<SlugCheckDto> getSlugCheck() {
        return slugCheck;
    }

    /** {@code slug} null = minta saran dari nama project. Gagal (mis. offline) = diam; server tetap memeriksa saat terbit. */
    void checkSlug(@Nullable String slug) {
        String name = publishName();
        String orgId = publishOrganizationId();
        executors.networkIO().execute(() -> {
            Resource<SlugCheckDto> res = websiteRepository.checkSlug(name, orgId, serverProjectId, slug);
            if (res.getStatus() == Resource.Status.SUCCESS && res.getData() != null) {
                slugCheck.postValue(res.getData());
            }
        });
    }

    private String publishName() {
        return projectName != null && !projectName.isBlank() ? projectName : "Website Saya";
    }

    private String publishOrganizationId() {
        return targetOrganizationId != null ? targetOrganizationId : workspaceRepository.getActiveWorkspaceId();
    }

    /**
     * Menerbitkan website ke {hosting}/{slug} dan menyimpannya di ruang kerja aktif. {@code slug} hanya dipakai
     * saat terbit pertama; setelah itu server memakai slug lama.
     */
    void publishDirect(@Nullable String slug) {
        if (data == null) {
            return;
        }
        flush();
        ProjectValues snapshot = values.copy();
        CompletenessChecker.Result completeness = CompletenessChecker.check(data.manifest, snapshot);
        Loaded loadedData = data;
        String name = publishName();

        Map<String, Object> contentMap = new HashMap<>();
        Map<String, Object> fieldsMap = new HashMap<>();
        // Foto yang diganti masih berupa file di HP; ikut dikirim agar server bisa menampilkannya di website.
        Map<String, File> images = new HashMap<>();
        File dir = projectDir();
        for (Map.Entry<String, ProjectValues.FieldValue> entry : snapshot.fields.entrySet()) {
            Map<String, Object> valMap = new HashMap<>();
            if (entry.getValue().text != null) {
                valMap.put("text", entry.getValue().text);
            }
            if (entry.getValue().href != null) {
                valMap.put("href", entry.getValue().href);
            }
            if (entry.getValue().image != null) {
                valMap.put("image", entry.getValue().image);
                File file = new File(dir, entry.getValue().image);
                if (file.isFile()) {
                    images.put(entry.getValue().image, file);
                }
            }
            fieldsMap.put(entry.getKey(), valMap);
        }
        contentMap.put("fields", fieldsMap);
        contentMap.put("styles", new HashMap<>(snapshot.styles));
        contentMap.put("theme", new HashMap<>(snapshot.theme));

        String orgId = publishOrganizationId();

        DirectPublishRequestDto request = new DirectPublishRequestDto(
                name,
                loadedData.templateId,
                loadedData.templateVersion,
                contentMap,
                completeness != null ? completeness.missingCount() : 0,
                slug,
                orgId
        );

        request.projectId = serverProjectId;

        publish.setValue(PublishState.publishing());
        executors.networkIO().execute(() -> {
            Resource<DirectPublishResponseDto> res = websiteRepository.publishDirect(request, images);
            if (res.getStatus() == Resource.Status.SUCCESS && res.getData() != null) {
                DirectPublishResponseDto done = res.getData();
                // Terbit berikutnya dari editor ini memperbarui website yang sama di ruang kerja yang sama.
                main.post(() -> {
                    serverProjectId = done.projectId;
                    targetOrganizationId = done.organizationId;
                    // Diingat di HP agar terbit berikutnya (juga setelah editor ditutup) memperbarui website ini.
                    String localId = projectId;
                    if (localId != null) {
                        executors.diskIO().execute(() -> projects.setServerProjectId(localId, done.projectId));
                    }
                });
                workspaceRepository.refresh(null);
                publish.postValue(PublishState.success(res.getData()));
            } else {
                String errorMsg = res.getError() != null && res.getError().getMessage() != null
                        ? res.getError().getMessage() : "Gagal menerbitkan website ke server.";
                publish.postValue(PublishState.failed(errorMsg, res.getError() != null ? res.getError().getCode() : null));
            }
        });
    }

    /**
     * ZIP sudah disimpan/dibagikan (bagian 8.3): status menjadi Diexport. Event "download" hanya untuk export
     * pertama project berbasis template provider; antrean memastikan tetap terkirim walau sedang offline.
     */
    void onExportDelivered() {
        String id = pendingId();
        boolean first = lastExportedAt == null;
        long now = projects.now();
        lastExportedAt = now;
        updatedAt = now;
        publishHeader();
        executors.diskIO().execute(() -> projects.markExported(id, now));
        if (first && data != null) {
            events.record(data.templateId, TemplateEventRepository.DOWNLOAD, id);
        }
    }

    /** Gambar yang masih dipakai nilai sekarang atau riwayat undo/redo; file lain boleh dihapus (bagian 6.6). */
    java.util.Set<String> imagesInUse() {
        java.util.Set<String> used = new java.util.HashSet<>();
        collectImages(values, used);
        for (ProjectValues snapshot : undo) {
            collectImages(snapshot, used);
        }
        for (ProjectValues snapshot : redo) {
            collectImages(snapshot, used);
        }
        return used;
    }

    private static void collectImages(ProjectValues snapshot, java.util.Set<String> used) {
        for (ProjectValues.FieldValue value : snapshot.fields.values()) {
            if (value.image != null) {
                used.add(value.image);
            }
        }
    }

    @Nullable
    Loaded data() {
        return data;
    }

    String projectName() {
        return projectName;
    }

    @Nullable
    Long lastExportedAt() {
        return lastExportedAt;
    }

    @Override
    protected void onCleared() {
        flush();
        main.removeCallbacksAndMessages(null);
    }
}
