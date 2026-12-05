import { useEffect, useRef, useState, type ComponentType, type FormEvent, type MouseEvent } from "react";
import { useAccount } from "./AuthContext";
import {
  CheckMiniIcon,
  EyeToggleIcon,
  LockFieldIcon,
  MailFieldIcon,
  Sparks,
  UserFieldIcon,
} from "./AccountIcons";

type MiPerfilPageProps = {
  assetBase: string;
  cartCount: number;
  favoriteCount: number;
  authGuardMessage?: string;
  onCartOpen: () => void;
  onFavoritesOpen: () => void;
  navigateTo: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  navigateToPath: (path: string) => void;
  HeaderComponent: ComponentType<{
    cartCount?: number;
    favoriteCount?: number;
    onCartOpen?: () => void;
    onFavoritesOpen?: () => void;
  }>;
  FooterComponent: ComponentType<{ showNewsletter?: boolean }>;
};

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptTerms?: string;
  submit?: string;
};

type LoginErrors = {
  email?: string;
  password?: string;
  submit?: string;
};

function GoogleLogoSvg() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  );
}

function AppleLogoSvg() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M16.37 12.7c-.02-2.24 1.83-3.32 1.91-3.37-1.05-1.53-2.67-1.74-3.24-1.76-1.36-.14-2.68.81-3.38.81-.7 0-1.77-.8-2.91-.78-1.49.02-2.87.87-3.63 2.2-1.56 2.7-.4 6.68 1.11 8.87.74 1.07 1.62 2.27 2.78 2.23 1.12-.05 1.54-.72 2.89-.72 1.35 0 1.73.72 2.91.7 1.2-.02 1.96-1.09 2.69-2.16.86-1.24 1.21-2.45 1.23-2.51-.03-.01-2.34-.9-2.36-3.51ZM14.15 6.08c.61-.74 1.03-1.77.91-2.8-.88.04-1.95.59-2.58 1.33-.56.65-1.06 1.7-.93 2.7.99.08 1.99-.5 2.6-1.23Z" />
    </svg>
  );
}

export default function MiPerfilPage({
  assetBase,
  cartCount,
  favoriteCount,
  authGuardMessage,
  onCartOpen,
  onFavoritesOpen,
  navigateTo,
  navigateToPath,
  HeaderComponent,
  FooterComponent,
}: MiPerfilPageProps) {
  const {
    user,
    authReady,
    appleProviderConfigured,
    pendingVerificationEmail,
    pendingVerificationError,
    clearPendingVerification,
    registerWithEmail,
    loginWithEmail,
    loginWithGoogle,
    loginWithApple,
    sendPasswordReset,
    resendVerificationEmail,
    reloadVerificationStatus,
  } = useAccount();

  // Registration state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regTerms, setRegTerms] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regErrors, setRegErrors] = useState<RegisterErrors>({});
  const [regLoading, setRegLoading] = useState(false);

  // Login / password reset state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginErrors, setLoginErrors] = useState<LoginErrors>({});
  const [loginLoading, setLoginLoading] = useState(false);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const [socialLoading, setSocialLoading] = useState(false);
  const [socialError, setSocialError] = useState("");

  // Email verification step feedback
  const [verifMsg, setVerifMsg] = useState("");
  const [verifBusy, setVerifBusy] = useState(false);

  // Mobile segmented tabs (Iniciar sesión shown first)
  const [mobileAuthTab, setMobileAuthTab] = useState<"login" | "register">("login");

  const regLockRef = useRef(false);
  const loginLockRef = useRef(false);
  const resetLockRef = useRef(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (authReady && user && !pendingVerificationEmail) {
      navigateToPath("/mi-cuenta");
    }
  }, [authReady, user, pendingVerificationEmail, navigateToPath]);

  const handleRegisterSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (regLockRef.current || regLoading) return;
    const errs: RegisterErrors = {};
    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim();

    if (cleanName.length < 2) {
      errs.fullName = "Ingresa tu nombre completo.";
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      errs.email = "Ingresa un correo electrónico válido.";
    }
    if (regPassword.length < 6) {
      errs.password = "La contraseña debe tener al menos 6 caracteres.";
    }
    if (!regConfirm || regConfirm !== regPassword) {
      errs.confirmPassword = "Las contraseñas no coinciden.";
    }
    if (!regTerms) {
      errs.acceptTerms = "Debes aceptar los Términos y condiciones y la Política de privacidad.";
    }

    if (Object.keys(errs).length > 0) {
      setRegErrors(errs);
      return;
    }

    regLockRef.current = true;
    setRegErrors({});
    setVerifMsg("");
    setRegLoading(true);
    try {
      const result = await registerWithEmail(cleanName, cleanEmail, regPassword);
      setRegPassword("");
      setRegConfirm("");
      if (!result.verificationEmailSent) {
        setVerifMsg(
          result.verificationError ||
            "Tu cuenta se creó correctamente, pero no pudimos enviar el correo de verificación. Puedes reintentar ahora.",
        );
      }
    } catch (error) {
      setRegErrors({
        submit: error instanceof Error ? error.message : "No pudimos crear tu cuenta.",
      });
    } finally {
      regLockRef.current = false;
      setRegLoading(false);
    }
  };

  const handleLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (loginLockRef.current || loginLoading) return;
    const errs: LoginErrors = {};
    if (!loginEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(loginEmail.trim())) {
      errs.email = "Ingresa un correo electrónico válido.";
    }
    if (!loginPassword) {
      errs.password = "Ingresa tu contraseña.";
    }
    if (Object.keys(errs).length > 0) {
      setLoginErrors(errs);
      return;
    }

    loginLockRef.current = true;
    setLoginErrors({});
    setLoginLoading(true);
    try {
      await loginWithEmail(loginEmail.trim(), loginPassword);
      setLoginPassword("");
      navigateToPath("/mi-cuenta");
    } catch (error) {
      setLoginErrors({
        submit: error instanceof Error ? error.message : "No se pudo iniciar sesión.",
      });
    } finally {
      loginLockRef.current = false;
      setLoginLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    if (socialLoading) return;
    setSocialError("");
    setSocialLoading(true);
    try {
      await loginWithGoogle();
      navigateToPath("/mi-cuenta");
    } catch (error) {
      setSocialError(
        error instanceof Error ? error.message : "No pudimos completar el acceso con Google.",
      );
    } finally {
      setSocialLoading(false);
    }
  };

  const handleAppleClick = async () => {
    if (socialLoading) return;
    setSocialError("");
    setSocialLoading(true);
    try {
      await loginWithApple();
      navigateToPath("/mi-cuenta");
    } catch (error) {
      setSocialError(
        error instanceof Error ? error.message : "El acceso con Apple requiere configuración.",
      );
    } finally {
      setSocialLoading(false);
    }
  };

  const handlePasswordReset = async (event: FormEvent) => {
    event.preventDefault();
    if (resetLockRef.current || resetLoading) return;
    const targetEmail = resetEmail.trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      setResetFeedback({ kind: "error", text: "Ingresa un correo electrónico válido." });
      return;
    }
    resetLockRef.current = true;
    setResetLoading(true);
    setResetFeedback(null);
    try {
      await sendPasswordReset(targetEmail);
      setResetFeedback({
        kind: "ok",
        text: `Si existe una cuenta asociada a ${targetEmail}, enviamos un enlace de recuperación a ese correo. Revisa tu bandeja de entrada o spam.`,
      });
    } catch (error) {
      setResetFeedback({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "No pudimos enviar el correo de recuperación.",
      });
    } finally {
      resetLockRef.current = false;
      setResetLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (verifBusy) return;
    setVerifBusy(true);
    setVerifMsg("");
    try {
      await resendVerificationEmail();
      setVerifMsg("Correo de verificación reenviado. Revisa tu bandeja de entrada o spam.");
    } catch (error) {
      setVerifMsg(error instanceof Error ? error.message : "No pudimos reenviar el correo.");
    } finally {
      setVerifBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    if (verifBusy) return;
    setVerifBusy(true);
    setVerifMsg("");
    try {
      const ok = await reloadVerificationStatus();
      if (ok) {
        clearPendingVerification();
        navigateToPath("/mi-cuenta");
      } else {
        setVerifMsg(
          "Tu correo aún aparece pendiente de verificación. Abre el enlace en tu correo o continúa a Mi cuenta.",
        );
      }
    } catch {
      setVerifMsg("No pudimos comprobar el estado ahora.");
    } finally {
      setVerifBusy(false);
    }
  };

  return (
    <div className="page prf-page">
      <HeaderComponent
        cartCount={cartCount}
        favoriteCount={favoriteCount}
        onCartOpen={onCartOpen}
        onFavoritesOpen={onFavoritesOpen}
      />

      <div className="blogs-breadcrumb-bar">
        <nav className="blogs-breadcrumb" aria-label="Ruta de navegación">
          <a href="/" onClick={(event) => navigateTo(event, "/")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 10.5L12 3L21 10.5V20C21 20.5523 20.5523 21 20 21H15V14.5C15 13.9477 14.5523 13.5 14 13.5H10C9.44772 13.5 9 13.9477 9 14.5V21H4C3.44772 21 3 20.5523 3 20V10.5Z"
                stroke="#0B5C44"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Inicio</span>
          </a>
          <span className="blogs-breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="blogs-breadcrumb-current" aria-current="page">
            Mi perfil
          </span>
        </nav>
      </div>

      {/* Hero matching Registro_y_perfil_de_ApuraPet_ba36021d.png */}
      <section className="ayuda-hero prf-hero" aria-labelledby="prf-hero-title">
        <svg
          className="ayuda-hero-waves-svg"
          viewBox="0 0 1440 460"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 414C380 412 780 312 1440 26V460H0Z"
            fill="#FFD05A"
          />
          <path
            d="M320 444C690 406 1070 290 1440 154V460H0V448C110 450 220 448 320 444Z"
            fill="#FD791E"
          />
          <path
            d="M520 454C850 422 1150 334 1440 236V460H0V456C180 458 360 457 520 454Z"
            fill="#015D4A"
          />
        </svg>

        <div className="ayuda-hero-pets-stage" aria-hidden="true">
          <img src={`${assetBase}/ayuda/hero_pets.png`} alt="" />
        </div>

        <svg
          className="ayuda-hero-fg-wave"
          viewBox="0 0 1440 460"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 436C420 448 840 424 1140 382C1300 359 1385 339 1440 324V460H0Z"
            fill="#FCF6EE"
          />
        </svg>

        <div className="ayuda-hero-inner">
          <div className="ayuda-hero-copy">
            <h1 id="prf-hero-title" className="prf-title">
              <span>Mi perfil</span>
              <Sparks />
            </h1>
            <p className="ayuda-hero-subtitle">
              Crea tu cuenta en ApuraPet y disfruta de una experiencia más rápida, segura y
              personalizada.
            </p>
          </div>
        </div>
      </section>

      <main className="prf-main">
        {authGuardMessage && !user && (
          <div className="prf-guard-banner" role="status">
            {authGuardMessage}
          </div>
        )}

        {user && pendingVerificationEmail ? (
          <section className="prf-verify-card" aria-labelledby="prf-verify-heading">
            <span className="prf-verify-pill">Verificación de correo</span>
            <h2 id="prf-verify-heading">
              {pendingVerificationError
                ? "¡Cuenta creada! Falta enviar la verificación"
                : "¡Cuenta creada! Revisa tu correo"}
            </h2>
            <p>
              {pendingVerificationError ? (
                <>
                  Tu cuenta quedó creada con <strong>{pendingVerificationEmail}</strong>, pero no
                  pudimos completar el envío inicial del enlace. Puedes reintentar aquí sin perder tu
                  registro.
                </>
              ) : (
                <>
                  Enviamos un enlace de verificación a <strong>{pendingVerificationEmail}</strong>.
                  Confírmalo desde tu bandeja de entrada para mantener tu cuenta protegida.
                </>
              )}
            </p>

            {(verifMsg || pendingVerificationError) && (
              <div
                className={pendingVerificationError && !verifMsg ? "prf-submit-error" : "prf-info-alert"}
                role="status"
              >
                {verifMsg || pendingVerificationError}
              </div>
            )}

            <div className="prf-verify-actions">
              <button
                type="button"
                className="prf-submit-btn"
                disabled={verifBusy}
                onClick={handleCheckVerified}
              >
                <span>Ya verifiqué mi correo</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="prf-secondary-btn"
                disabled={verifBusy}
                onClick={handleResendVerification}
              >
                {verifBusy ? "Enviando..." : "Reenviar correo de verificación"}
              </button>
              <button
                type="button"
                className="prf-link-btn"
                onClick={() => {
                  clearPendingVerification();
                  navigateToPath("/mi-cuenta");
                }}
              >
                Continuar a Mi cuenta por ahora →
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="prf-mobile-tabs" role="tablist" aria-label="Acceso a tu cuenta">
              <button
                type="button"
                role="tab"
                aria-selected={mobileAuthTab === "login"}
                className={`prf-mobile-tab${mobileAuthTab === "login" ? " is-active" : ""}`}
                onClick={() => setMobileAuthTab("login")}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileAuthTab === "register"}
                className={`prf-mobile-tab${mobileAuthTab === "register" ? " is-active" : ""}`}
                onClick={() => setMobileAuthTab("register")}
              >
                Crear cuenta
              </button>
            </div>

            <div className="prf-auth-grid" data-mobile-tab={mobileAuthTab}>
              {/* Left Column: Register */}
              <section className="prf-auth-col is-register" aria-labelledby="prf-reg-heading">
                <h2 id="prf-reg-heading">Crear una cuenta</h2>

                <form className="prf-form" onSubmit={handleRegisterSubmit} noValidate>
                  <div className={`prf-input-group${regErrors.fullName ? " has-error" : ""}`}>
                    <div className="prf-input-box">
                      <span className="prf-field-icon">
                        <UserFieldIcon />
                      </span>
                      <input
                        type="text"
                        aria-label="Nombre completo"
                        placeholder="Nombre completo"
                        value={regName}
                        onChange={(e) => {
                          setRegName(e.target.value);
                          if (regErrors.fullName) setRegErrors((c) => ({ ...c, fullName: undefined }));
                        }}
                      />
                    </div>
                    {regErrors.fullName && (
                      <p className="prf-error" role="alert">
                        {regErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div className={`prf-input-group${regErrors.email ? " has-error" : ""}`}>
                    <div className="prf-input-box">
                      <span className="prf-field-icon">
                        <MailFieldIcon />
                      </span>
                      <input
                        type="email"
                        aria-label="Correo electrónico para registro"
                        placeholder="Correo electrónico"
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          if (regErrors.email) setRegErrors((c) => ({ ...c, email: undefined }));
                        }}
                      />
                    </div>
                    {regErrors.email && (
                      <p className="prf-error" role="alert">
                        {regErrors.email}
                      </p>
                    )}
                  </div>

                  <div className={`prf-input-group${regErrors.password ? " has-error" : ""}`}>
                    <div className="prf-input-box">
                      <span className="prf-field-icon">
                        <LockFieldIcon />
                      </span>
                      <input
                        type={showRegPass ? "text" : "password"}
                        aria-label="Contraseña"
                        placeholder="Contraseña"
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          if (regErrors.password) setRegErrors((c) => ({ ...c, password: undefined }));
                        }}
                      />
                      <button
                        type="button"
                        className="prf-eye-btn"
                        aria-label={showRegPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                        aria-pressed={showRegPass}
                        onClick={() => setShowRegPass((v) => !v)}
                      >
                        <EyeToggleIcon visible={showRegPass} />
                      </button>
                    </div>
                    {regErrors.password && (
                      <p className="prf-error" role="alert">
                        {regErrors.password}
                      </p>
                    )}
                  </div>

                  <div className={`prf-input-group${regErrors.confirmPassword ? " has-error" : ""}`}>
                    <div className="prf-input-box">
                      <span className="prf-field-icon">
                        <LockFieldIcon />
                      </span>
                      <input
                        type={showRegConfirm ? "text" : "password"}
                        aria-label="Confirmar contraseña"
                        placeholder="Confirmar contraseña"
                        value={regConfirm}
                        onChange={(e) => {
                          setRegConfirm(e.target.value);
                          if (regErrors.confirmPassword) {
                            setRegErrors((c) => ({ ...c, confirmPassword: undefined }));
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="prf-eye-btn"
                        aria-label={
                          showRegConfirm
                            ? "Ocultar confirmación de contraseña"
                            : "Mostrar confirmación de contraseña"
                        }
                        aria-pressed={showRegConfirm}
                        onClick={() => setShowRegConfirm((v) => !v)}
                      >
                        <EyeToggleIcon visible={showRegConfirm} />
                      </button>
                    </div>
                    {regErrors.confirmPassword && (
                      <p className="prf-error" role="alert">
                        {regErrors.confirmPassword}
                      </p>
                    )}
                  </div>

                  {regErrors.submit && (
                    <div className="prf-submit-error" role="alert">
                      {regErrors.submit}
                    </div>
                  )}

                  <button type="submit" className="prf-submit-btn" disabled={regLoading}>
                    <span>{regLoading ? "Creando cuenta..." : "Registrarme"}</span>
                    <span aria-hidden="true">→</span>
                  </button>

                  <div className="prf-or-divider">
                    <span>o regístrate con</span>
                  </div>

                  <div className="prf-social-row">
                    <button
                      type="button"
                      className="prf-social-btn"
                      disabled={socialLoading}
                      onClick={handleGoogleClick}
                    >
                      <GoogleLogoSvg />
                      <span>Google</span>
                    </button>

                    <button
                      type="button"
                      className="prf-social-btn"
                      disabled={!appleProviderConfigured || socialLoading}
                      aria-disabled={!appleProviderConfigured}
                      title={
                        appleProviderConfigured
                          ? "Continuar con Apple"
                          : "Apple requiere configuración de Apple Developer en Firebase Console"
                      }
                      onClick={handleAppleClick}
                    >
                      <AppleLogoSvg />
                      <span>Apple</span>
                    </button>
                  </div>

                  {!appleProviderConfigured && (
                    <p className="prf-social-note">
                      Apple deshabilitado temporalmente: falta configurar Apple Sign-In en
                      Firebase Authentication.
                    </p>
                  )}

                  {socialError && (
                    <p className="prf-error" role="alert">
                      {socialError}
                    </p>
                  )}

                  <div className={`prf-terms-wrap${regErrors.acceptTerms ? " has-error" : ""}`}>
                    <label className="prf-terms-label">
                      <input
                        type="checkbox"
                        checked={regTerms}
                        onChange={(e) => {
                          setRegTerms(e.target.checked);
                          if (regErrors.acceptTerms) {
                            setRegErrors((c) => ({ ...c, acceptTerms: undefined }));
                          }
                        }}
                      />
                      <span>
                        Acepto los{" "}
                        <a
                          href="/ayuda?documento=terminos"
                          onClick={(e) => navigateTo(e, "/ayuda?documento=terminos")}
                        >
                          Términos y condiciones
                        </a>{" "}
                        y la{" "}
                        <a
                          href="/ayuda?documento=privacidad"
                          onClick={(e) => navigateTo(e, "/ayuda?documento=privacidad")}
                        >
                          Política de privacidad
                        </a>{" "}
                        de ApuraPet.
                      </span>
                    </label>
                    {regErrors.acceptTerms && (
                      <p className="prf-error" role="alert">
                        {regErrors.acceptTerms}
                      </p>
                    )}
                  </div>
                </form>
              </section>

              <div className="prf-col-divider" aria-hidden="true" />

              {/* Right Column: Login or Password Recovery */}
              <section
                className={`prf-auth-col is-login${resetMode ? " is-reset" : ""}`}
                aria-labelledby="prf-login-heading"
              >
                <h2 id="prf-login-heading">
                  {resetMode ? "Recuperar contraseña" : "¿Ya tienes una cuenta?"}
                </h2>

                {resetMode ? (
                  <form className="prf-form" onSubmit={handlePasswordReset} noValidate>
                    <p className="prf-reset-desc">
                      Ingresa tu correo registrado y te enviaremos un enlace para crear una nueva
                      contraseña.
                    </p>

                    <div className="prf-input-group">
                      <div className="prf-input-box">
                        <span className="prf-field-icon">
                          <MailFieldIcon />
                        </span>
                        <input
                          type="email"
                          aria-label="Correo para recuperar contraseña"
                          placeholder="Correo electrónico"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    {resetFeedback && (
                      <div
                        className={
                          resetFeedback.kind === "ok" ? "prf-info-alert" : "prf-submit-error"
                        }
                        role="status"
                      >
                        {resetFeedback.text}
                      </div>
                    )}

                    <button type="submit" className="prf-submit-btn" disabled={resetLoading}>
                      <span>{resetLoading ? "Enviando..." : "Enviar enlace de recuperación"}</span>
                      <span aria-hidden="true">→</span>
                    </button>

                    <div className="prf-forgot-row">
                      <button
                        type="button"
                        className="prf-forgot-btn"
                        onClick={() => {
                          setResetMode(false);
                          setResetFeedback(null);
                        }}
                      >
                        ← Volver a iniciar sesión
                      </button>
                    </div>
                  </form>
                ) : (
                  <form className="prf-form" onSubmit={handleLoginSubmit} noValidate>
                    <div className={`prf-input-group${loginErrors.email ? " has-error" : ""}`}>
                      <div className="prf-input-box">
                        <span className="prf-field-icon">
                          <MailFieldIcon />
                        </span>
                        <input
                          type="email"
                          aria-label="Correo electrónico para iniciar sesión"
                          placeholder="Correo electrónico"
                          value={loginEmail}
                          onChange={(e) => {
                            setLoginEmail(e.target.value);
                            if (loginErrors.email) {
                              setLoginErrors((c) => ({ ...c, email: undefined }));
                            }
                          }}
                        />
                      </div>
                      {loginErrors.email && (
                        <p className="prf-error" role="alert">
                          {loginErrors.email}
                        </p>
                      )}
                    </div>

                    <div className={`prf-input-group${loginErrors.password ? " has-error" : ""}`}>
                      <div className="prf-input-box">
                        <span className="prf-field-icon">
                          <LockFieldIcon />
                        </span>
                        <input
                          type={showLoginPass ? "text" : "password"}
                          aria-label="Contraseña de acceso"
                          placeholder="Contraseña"
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (loginErrors.password) {
                              setLoginErrors((c) => ({ ...c, password: undefined }));
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="prf-eye-btn"
                          aria-label={showLoginPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                          aria-pressed={showLoginPass}
                          onClick={() => setShowLoginPass((v) => !v)}
                        >
                          <EyeToggleIcon visible={showLoginPass} />
                        </button>
                      </div>
                      {loginErrors.password && (
                        <p className="prf-error" role="alert">
                          {loginErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="prf-forgot-row">
                      <button
                        type="button"
                        className="prf-forgot-btn"
                        onClick={() => {
                          setResetEmail(loginEmail);
                          setResetFeedback(null);
                          setResetMode(true);
                        }}
                      >
                        Olvidé mi contraseña
                      </button>
                    </div>

                    {loginErrors.submit && (
                      <div className="prf-submit-error" role="alert">
                        {loginErrors.submit}
                      </div>
                    )}

                    <button type="submit" className="prf-submit-btn" disabled={loginLoading}>
                      <span>{loginLoading ? "Ingresando..." : "Iniciar sesión"}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </form>
                )}

                <div className="prf-benefits-box">
                  <img src={`${assetBase}/ayuda/corgi_ok.png`} alt="" />
                  <div className="prf-benefits-copy">
                    <div className="prf-benefits-pill-wrap">
                      <span className="prf-benefits-pill">
                        Con tu cuenta
                        <br />
                        puedes:
                      </span>
                      <Sparks className="is-mini" />
                    </div>
                    <ul>
                      <li>
                        <span className="prf-benefit-check">
                          <CheckMiniIcon />
                        </span>
                        <span>Seguir tus pedidos.</span>
                      </li>
                      <li>
                        <span className="prf-benefit-check">
                          <CheckMiniIcon />
                        </span>
                        <span>Guardar tus productos favoritos.</span>
                      </li>
                      <li>
                        <span className="prf-benefit-check">
                          <CheckMiniIcon />
                        </span>
                        <span>Recibir recomendaciones personalizadas.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </section>
            </div>

            <section className="prf-why-banner" aria-label="Beneficios de tener una cuenta">
              <div className="prf-why-icon">
                <Sparks className="is-why" />
                <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <path
                    d="M22 21v-3a10 10 0 0 1 20 0v3"
                    stroke="#0B5C44"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <rect
                    x="13"
                    y="21"
                    width="38"
                    height="33"
                    rx="7"
                    stroke="#0B5C44"
                    strokeWidth="3.5"
                    fill="#F4FBF7"
                  />
                  <circle cx="26.5" cy="34" r="2.1" fill="#0B5C44" />
                  <circle cx="32" cy="31.5" r="2.2" fill="#0B5C44" />
                  <circle cx="37.5" cy="34" r="2.1" fill="#0B5C44" />
                  <path
                    d="M32 37.2c-3.4 0-5.8 2.4-5.8 5.2 0 1.8 1.3 3 3 3 1 0 1.8-.4 2.8-.4s1.8.4 2.8.4c1.7 0 3-1.2 3-3 0-2.8-2.4-5.2-5.8-5.2Z"
                    fill="#0B5C44"
                  />
                </svg>
              </div>
              <div className="prf-why-copy">
                <h2>¿Por qué tener una cuenta?</h2>
                <p>
                  Gestiona tus compras, accede a promociones exclusivas y recibe contenido útil para
                  el cuidado de tu mascota.
                </p>
              </div>
              <Sparks className="is-why-right" />
            </section>
          </>
        )}
      </main>

      <FooterComponent showNewsletter />
    </div>
  );
}
