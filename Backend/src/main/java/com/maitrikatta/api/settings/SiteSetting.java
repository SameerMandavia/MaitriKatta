package com.maitrikatta.api.settings;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "site_settings")
public class SiteSetting {

    @Id
    private String settingKey;

    @Column(columnDefinition = "text")
    private String settingValue;

    @UpdateTimestamp
    private Instant updatedAt;

    protected SiteSetting() {
    }

    SiteSetting(String settingKey, String settingValue) {
        this.settingKey = settingKey;
        this.settingValue = settingValue;
    }

    String getSettingKey() {
        return settingKey;
    }

    String getSettingValue() {
        return settingValue;
    }
}
