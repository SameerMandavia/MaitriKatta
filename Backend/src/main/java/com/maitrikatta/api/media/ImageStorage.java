package com.maitrikatta.api.media;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.config.AppProperties;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stores uploaded images on disk. The database keeps a stored path such as {@code /uploads/3f2a.jpg};
 * {@link #publicUrl} turns it into a link.
 */
@Component
public class ImageStorage {

    static final String STORED_PREFIX = "/uploads/";
    private static final long MAX_BYTES = 2L * 1024 * 1024;
    private static final Logger log = LoggerFactory.getLogger(ImageStorage.class);

    private final Path directory;
    private final String publicBaseUrl;

    ImageStorage(AppProperties properties) throws IOException {
        this.directory = Files.createDirectories(properties.uploads().dir().toAbsolutePath().normalize());
        this.publicBaseUrl = properties.uploads().publicUrl();
    }

    Path directory() {
        return directory;
    }

    /**
     * Saves a new image that replaces {@code oldStoredPath} (which may be null). Call it inside the
     * transaction that stores the returned path: the old file goes on commit, the new one on rollback.
     */
    public String replace(String oldStoredPath, MultipartFile file) {
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.validation(Map.of("file", "Images can be at most 2 MB."));
        }
        try {
            byte[] content = file.getBytes();
            ImageType type = ImageType.detect(content).orElseThrow(() -> ApiException.validation(
                    Map.of("file", "Choose a JPG, PNG or WebP image.")));
            String storedPath = STORED_PREFIX + UUID.randomUUID() + "." + type.extension();
            afterTransaction(oldStoredPath, storedPath);
            Files.write(toFile(storedPath), content);
            return storedPath;
        } catch (IOException e) {
            throw new UncheckedIOException("Could not store the uploaded image", e);
        }
    }

    /** Deletes an uploaded image once the current transaction commits. */
    public void deleteOnCommit(String storedPath) {
        afterTransaction(storedPath, null);
    }

    /** The file of an uploaded image. Empty when it is gone. */
    public Optional<Resource> open(String storedPath) {
        return Optional.of(storedPath).filter(ImageStorage::isUpload).<Resource>map(
                path -> new FileSystemResource(toFile(path))).filter(Resource::isReadable);
    }

    public String publicUrl(String storedPath) {
        return isUpload(storedPath)
                ? publicBaseUrl + "/" + storedPath.substring(STORED_PREFIX.length()) : storedPath;
    }

    private void afterTransaction(String deleteOnCommit, String deleteOnRollback) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                delete(status == STATUS_COMMITTED ? deleteOnCommit : deleteOnRollback);
            }
        });
    }

    private void delete(String storedPath) {
        if (!isUpload(storedPath)) {
            return; // nothing there, or a seeded image that belongs to the frontend
        }
        try {
            Files.deleteIfExists(toFile(storedPath));
        } catch (IOException e) {
            log.warn("Could not delete the unused image {}", storedPath, e);
        }
    }

    private Path toFile(String storedPath) {
        return directory.resolve(storedPath.substring(STORED_PREFIX.length()));
    }

    private static boolean isUpload(String storedPath) {
        return storedPath != null && storedPath.startsWith(STORED_PREFIX);
    }
}
