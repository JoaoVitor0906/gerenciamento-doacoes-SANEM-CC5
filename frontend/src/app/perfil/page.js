"use client";
import React, { useState, useEffect } from "react";
import { FaUser, FaEnvelope, FaIdBadge, FaShieldAlt, FaKey, FaEdit, FaTimes } from "react-icons/fa";
import ProtectedRoute from "../../components/ProtectedRoute";
import Navigation from "../components/navegation/navegation";
import MenuBar from "../components/menubar/menubar";
import ChangePasswordModal from "../../components/profile/ChangePasswordModal";
import apiService from "../../services/api";
import authService from "../../services/authService";
import { mapUserFromBackend } from "../../services/dataMapper";
import { translateProfileName } from "../../utils/validators";
import { useNotification } from "../../components/notifications/NotificationProvider";
import styles from "./perfil.module.css";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function PerfilPage() {
  const { showNotification } = useNotification();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ nomeCompleto: "", login: "", email: "" });
  const [saving, setSaving] = useState(false);

  const openEditModal = () => {
    setEditForm({
      nomeCompleto: profile?.nomeCompleto || "",
      login: profile?.login || "",
      email: profile?.email || "",
    });
    setShowEditModal(true);
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const result = await apiService.updateMyProfile({
        name: editForm.nomeCompleto.trim(),
        login: editForm.login.trim(),
        email: editForm.email.trim(),
      });
      const updatedProfile = mapUserFromBackend(result.user);
      setProfile(updatedProfile);

      const currentUser = authService.getUser() || {};
      authService.setAuthData(result.token, {
        ...currentUser,
        id: updatedProfile.id,
        name: updatedProfile.nomeCompleto,
        email: updatedProfile.email,
        role: updatedProfile.perfil,
      });
      window.dispatchEvent(new Event("sanem:user-profile-updated"));

      setShowEditModal(false);
      showNotification("Dados do perfil atualizados com sucesso.", "success");
    } catch (err) {
      showNotification(err.message || "Erro ao atualizar dados do perfil.", "error");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await apiService.getMyProfile();
        setProfile(mapUserFromBackend(data));
      } catch (err) {
        const message = err.message || "Erro ao carregar dados do perfil";
        setError(message);
        showNotification(message, "error");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [showNotification]);

  return (
    <ProtectedRoute>
      <div className={styles.containerGeral}>
        <Navigation />
        <MenuBar />
        <main className={styles.contentWrapper}>
          <div className={styles.pageInner}>
            <h1 className={styles.titulo}>Meu Perfil</h1>
            <div className={styles.decoracao} />

            {loading ? (
              <div className={styles.loadingMessage}>Carregando informações do perfil...</div>
            ) : error ? (
              <div className={styles.errorMessage}>{error}</div>
            ) : (
              <>
                <section className={styles.card}>
                  <div className={styles.profileHeader}>
                    <div className={styles.avatarCircle}>
                      {getInitials(profile?.nomeCompleto)}
                    </div>
                    <div className={styles.headerMeta}>
                      <h2 className={styles.userTitle}>{profile?.nomeCompleto}</h2>
                      <div className={styles.badgesRow}>
                        <span className={styles.roleBadge}>
                          {translateProfileName(profile?.perfil)}
                        </span>
                        <span
                          className={`${styles.statusBadge} ${
                            profile?.status === "ACTIVE"
                              ? styles.statusActive
                              : styles.statusInactive
                          }`}
                        >
                          {profile?.status === "ACTIVE" ? "Ativo" : "Inativo"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.editButton}
                      onClick={openEditModal}
                    >
                      <FaEdit /> Editar Perfil
                    </button>
                  </div>

                  <div className={styles.infoGrid}>
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>
                        <FaUser /> Nome Completo
                      </span>
                      <span className={styles.infoValue}>{profile?.nomeCompleto || "-"}</span>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>
                        <FaIdBadge /> Login
                      </span>
                      <span className={styles.infoValue}>{profile?.login || "-"}</span>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>
                        <FaEnvelope /> E-mail
                      </span>
                      <span className={styles.infoValue}>{profile?.email || "-"}</span>
                    </div>

                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>
                        <FaShieldAlt /> Perfil de Acesso
                      </span>
                      <span className={styles.infoValue}>
                        {translateProfileName(profile?.perfil)}
                      </span>
                    </div>
                  </div>
                </section>

                <section className={styles.card}>
                  <h2 className={styles.sectionTitle}>
                    <FaKey style={{ color: "var(--color-primary)" }} />
                    Segurança da Conta
                  </h2>
                  <p className={styles.sectionDescription}>
                    Mantenha sua senha atualizada regularmente para garantir a segurança do seu acesso ao sistema.
                  </p>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={() => setShowPasswordModal(true)}
                  >
                    <FaKey /> Alterar Senha
                  </button>
                </section>
              </>
            )}
          </div>
        </main>

        <ChangePasswordModal
          isOpen={showPasswordModal}
          onClose={() => setShowPasswordModal(false)}
        />

        {showEditModal && (
          <div className={styles.modalOverlay} onClick={() => setShowEditModal(false)}>
            <section
              className={styles.editModal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-profile-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h2 id="edit-profile-title">Editar Perfil</h2>
                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={() => setShowEditModal(false)}
                  aria-label="Fechar edição do perfil"
                  disabled={saving}
                >
                  <FaTimes />
                </button>
              </div>
              <form onSubmit={handleProfileSubmit}>
                <label className={styles.formGroup}>
                  Nome Completo *
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={255}
                    autoComplete="name"
                    value={editForm.nomeCompleto}
                    onChange={(event) => setEditForm({ ...editForm, nomeCompleto: event.target.value })}
                  />
                </label>
                <label className={styles.formGroup}>
                  E-mail *
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={editForm.email}
                    onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                  />
                </label>
                <label className={styles.formGroup}>
                  Login *
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={50}
                    autoComplete="username"
                    value={editForm.login}
                    onChange={(event) => setEditForm({ ...editForm, login: event.target.value })}
                  />
                </label>
                <p className={styles.editHint}>
                  Perfil de acesso e status só podem ser alterados por um administrador. Para trocar a senha, use o botão “Alterar Senha”.
                </p>
                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={() => setShowEditModal(false)}
                    disabled={saving}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className={styles.primaryButton} disabled={saving}>
                    {saving ? "Salvando..." : "Salvar Alterações"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
