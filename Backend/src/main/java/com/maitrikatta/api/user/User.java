package com.maitrikatta.api.user;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "users")
public class User {

    public static final String DELETED_NAME = "Deleted customer";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "role_id")
    private Role role;

    private String name;
    private String phone;
    private String email;
    private String passwordHash;
    private boolean enabled = true;
    private String blockedReason;
    private int tokenVersion;
    private Instant consentAt;
    private Instant deletedAt;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected User() {
    }

    public static User customer(Role role, String name, String phone, String passwordHash, Instant consentAt) {
        User user = new User();
        user.role = role;
        user.name = name;
        user.phone = phone;
        user.passwordHash = passwordHash;
        user.consentAt = consentAt;
        return user;
    }

    public static User staff(Role role, String name, String email, String passwordHash) {
        User user = new User();
        user.role = role;
        user.name = name;
        user.email = email;
        user.passwordHash = passwordHash;
        return user;
    }

    public void rename(String newName) {
        name = newName;
    }

    /** Ends every session and frees the phone number for a new account. The row stays for the order records. */
    public void delete(Instant now) {
        name = DELETED_NAME;
        phone = null;
        email = null;
        passwordHash = "";
        tokenVersion++;
        deletedAt = now;
    }

    /** Switching an account off also ends its sessions for good. Returns whether this changed anything. */
    public boolean setEnabled(boolean wanted) {
        if (enabled == wanted) {
            return false;
        }
        enabled = wanted;
        if (!wanted) {
            tokenVersion++;
        }
        return true;
    }

    /** Keeps a customer out. Their number stays taken, so that they cannot sign up with it again. */
    public void block(String reason) {
        setEnabled(false);
        blockedReason = reason;
    }

    public void unblock() {
        setEnabled(true);
        blockedReason = null;
    }

    /** Ends every session too, so that no open dashboard shows more than the new role may see. */
    public void changeRole(Role newRole) {
        role = newRole;
        tokenVersion++;
    }

    public void endSessions() {
        tokenVersion++;
    }

    /** Ends every session, so whoever knew the old password is logged out. */
    public void changePassword(String newHash) {
        passwordHash = newHash;
        tokenVersion++;
    }

    public boolean isActive() {
        return enabled && deletedAt == null;
    }

    public RoleName getRoleName() {
        return role.getName();
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getPhone() {
        return phone;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }
}
