package com.maitrikatta.api.settings;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.delivery.GeoPoint;
import com.maitrikatta.api.media.ImageStorage;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;

@Service
public class SettingsService {

    private final SiteSettingRepository repository;
    private final ImageStorage images;
    private final AuditService audit;

    SettingsService(SiteSettingRepository repository, ImageStorage images, AuditService audit) {
        this.repository = repository;
        this.images = images;
        this.audit = audit;
    }

    /** All settings, keyed by name. Everything here is shown on the public site, so nothing is secret. */
    @Transactional(readOnly = true)
    public Map<String, Object> getAll() {
        return toResponse(loadStored());
    }

    /** The settings used to price and accept orders. */
    @Transactional(readOnly = true)
    public OrderingSettings ordering() {
        Map<SettingKey, String> values = loadStored();
        BigDecimal latitude = (BigDecimal) read(values, SettingKey.RESTAURANT_LATITUDE);
        BigDecimal longitude = (BigDecimal) read(values, SettingKey.RESTAURANT_LONGITUDE);
        return new OrderingSettings(
                latitude == null || longitude == null ? null : new GeoPoint(latitude, longitude),
                new OpeningSchedule((JsonNode) read(values, SettingKey.OPENING_HOURS),
                        (JsonNode) read(values, SettingKey.CLOSED_DAYS)),
                (Instant) read(values, SettingKey.ORDERS_PAUSED_UNTIL),
                (Boolean) read(values, SettingKey.WEBSITE_CLOSED),
                (Boolean) read(values, SettingKey.SCHEDULED_ORDERS_ENABLED),
                (BigDecimal) read(values, SettingKey.FREE_DELIVERY_RADIUS_KM),
                (Long) read(values, SettingKey.DELIVERY_FEE_PER_KM_PAISE),
                (BigDecimal) read(values, SettingKey.MAX_DELIVERY_RADIUS_KM),
                (Long) read(values, SettingKey.MIN_ORDER_VALUE_PAISE),
                Math.toIntExact((Long) read(values, SettingKey.MAX_QUANTITY_PER_ITEM)),
                Math.toIntExact((Long) read(values, SettingKey.ESTIMATED_DELIVERY_MINUTES)),
                (BigDecimal) read(values, SettingKey.GST_RATE_PERCENT));
    }

    private static Object read(Map<SettingKey, String> values, SettingKey key) {
        return key.type().fromStored(values.get(key));
    }

    /** Applies the given settings and leaves the rest alone. One invalid value rejects the whole update. */
    @Transactional
    public Map<String, Object> update(Map<String, JsonNode> changes) {
        Map<SettingKey, String> before = loadStored();
        Map<SettingKey, String> after = new EnumMap<>(before);
        Map<String, String> errors = new TreeMap<>();

        changes.forEach((name, input) -> {
            SettingKey key = SettingKey.find(name);
            if (key == null) {
                errors.put(name, "Unknown setting.");
                return;
            }
            try {
                after.put(key, key.type().toStored(input));
            } catch (SettingType.InvalidSetting e) {
                errors.put(name, e.getMessage());
            }
        });
        if (errors.isEmpty()) {
            checkCombinations(after, errors);
        }
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }

        after.forEach((key, value) -> save(key, before.get(key), value));
        return toResponse(after);
    }

    /**
     * Replaces one of the photos of the website, or goes back to the one that came with it when {@code file} is null.
     * The old photo is kept, for {@link #restore}.
     */
    @Transactional
    public Map<String, Object> changeImage(String name, MultipartFile file) {
        SettingKey key = Optional.ofNullable(SettingKey.find(name)).filter(SettingKey::isImage)
                .orElseThrow(() -> ApiException.notFound("This photo does not exist."));
        Map<SettingKey, String> values = loadStored();
        String old = values.get(key);
        values.put(key, file == null ? "" : images.replace(null, file));
        save(key, old, values.get(key));
        return toResponse(values);
    }

    /** Brings back what a setting was before the change with this id in the activity log. */
    @Transactional
    public Map<String, Object> restore(Long changeId) {
        AuditService.SettingChange change = audit.settingChange(changeId)
                .orElseThrow(() -> ApiException.notFound("This change is not in the log."));
        SettingKey key = SettingKey.find(change.key());
        if (key == null || key == SettingKey.ORDERS_PAUSED_UNTIL || change.oldValue() == null) {
            throw conflict("This change cannot be taken back.");
        }
        Map<SettingKey, String> before = loadStored();
        Map<SettingKey, String> after = new EnumMap<>(before);
        after.put(key, stillValid(key, change.oldValue()));
        // Half of an old location would be a place that never was
        if (key == SettingKey.RESTAURANT_LATITUDE || key == SettingKey.RESTAURANT_LONGITUDE) {
            SettingKey other = key == SettingKey.RESTAURANT_LATITUDE
                    ? SettingKey.RESTAURANT_LONGITUDE : SettingKey.RESTAURANT_LATITUDE;
            audit.settingBefore(other.key(), changeId, other == SettingKey.RESTAURANT_LATITUDE)
                    .ifPresent(value -> after.put(other, value));
        }
        Map<String, String> errors = new TreeMap<>();
        checkCombinations(after, errors);
        if (!errors.isEmpty()) {
            throw conflict("The old value does not fit the other settings any more. " + errors.values().iterator().next());
        }
        after.forEach((each, value) -> save(each, before.get(each), value));
        return toResponse(after);
    }

    /** The rules may have become stricter since then, and photos may be gone. */
    private String stillValid(SettingKey key, String old) {
        if (key.isImage()) {
            if (!old.isEmpty() && images.open(old).isEmpty()) {
                throw conflict("The old photo does not exist any more.");
            }
            return old;
        }
        try {
            return key.type().toStored(SettingType.JSON.valueToTree(key.type().fromStored(old)));
        } catch (RuntimeException e) {
            throw conflict("The old value cannot be used any more.");
        }
    }

    private static ApiException conflict(String message) {
        return new ApiException(HttpStatus.CONFLICT, "CANNOT_RESTORE", message);
    }

    /** Where an uploaded photo is stored. Empty when there is none. */
    @Transactional(readOnly = true)
    public Optional<String> imagePath(SettingKey key) {
        return Optional.of(loadStored().get(key)).filter(path -> !path.isEmpty());
    }

    private void save(SettingKey key, String old, String value) {
        if (!value.equals(old)) {
            repository.save(new SiteSetting(key.key(), value));
            audit.record(AuditAction.SETTING_UPDATED, "SiteSetting", key.key(), old, value);
        }
    }

    private static void checkCombinations(Map<SettingKey, String> values, Map<String, String> errors) {
        BigDecimal free = new BigDecimal(values.get(SettingKey.FREE_DELIVERY_RADIUS_KM));
        BigDecimal max = new BigDecimal(values.get(SettingKey.MAX_DELIVERY_RADIUS_KM));
        if (max.compareTo(free) < 0) {
            errors.put(SettingKey.MAX_DELIVERY_RADIUS_KM.key(), "This cannot be less than the free delivery radius.");
        }
        if (values.get(SettingKey.RESTAURANT_LATITUDE).isEmpty()
                != values.get(SettingKey.RESTAURANT_LONGITUDE).isEmpty()) {
            errors.put(SettingKey.RESTAURANT_LATITUDE.key(), "Set latitude and longitude together.");
        }
    }

    private Map<SettingKey, String> loadStored() {
        Map<SettingKey, String> values = new EnumMap<>(SettingKey.class);
        for (SettingKey key : SettingKey.values()) {
            values.put(key, key.defaultValue());
        }
        for (SiteSetting row : repository.findAll()) {
            SettingKey key = SettingKey.find(row.getSettingKey());
            if (key != null) {
                values.put(key, row.getSettingValue());
            }
        }
        return values;
    }

    private Map<String, Object> toResponse(Map<SettingKey, String> stored) {
        Map<String, Object> response = new LinkedHashMap<>();
        stored.forEach((key, value) -> response.put(key.key(), key.isImage() && !value.isEmpty()
                ? images.publicUrl(value) : key.type().fromStored(value)));
        return response;
    }
}
