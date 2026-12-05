import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  appleProvider,
  auth,
  checkAppleProviderConfigured,
  googleProvider,
  testFirestoreConnection,
  translateFirebaseAuthError,
} from "./firebase";
import {
  ensureUserAccountDoc,
  subscribeUserAccountBundle,
  syncUserFavoriteIds,
} from "./accountService";
import type {
  PetProfile,
  SavedAddress,
  SavedOrder,
  SavedPaymentMethod,
  UserAccountDoc,
} from "./accountTypes";

type AccountContextValue = {
  user: User | null;
  emailVerified: boolean;
  authReady: boolean;
  dataLoaded: boolean;
  account: UserAccountDoc | null;
  pets: PetProfile[];
  addresses: SavedAddress[];
  paymentMethods: SavedPaymentMethod[];
  orders: SavedOrder[];
  appleProviderConfigured: boolean;
  pendingVerificationEmail: string | null;
  pendingVerificationError: string | null;
  clearPendingVerification: () => void;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<{ verificationEmailSent: boolean; verificationError?: string }>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  syncFavoritesToAccount: (nextFavoriteIds: string[]) => Promise<void>;
  displayName: string;
  firstName: string;
};

function buildActionCodeSettings(path: string) {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://apurapet.web.app";
  return {
    url: `${origin}${path}`,
    handleCodeInApp: false,
  };
}

function getFirebaseErrorCode(error: unknown): string {
  return error && typeof error === "object" && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";
}

async function sendVerificationWithContinueUrl(targetUser: User): Promise<void> {
  try {
    await sendEmailVerification(targetUser, buildActionCodeSettings("/mi-perfil"));
  } catch (err) {
    const code = getFirebaseErrorCode(err);
    if (code === "auth/unauthorized-continue-uri" || code === "auth/invalid-continue-uri") {
      await sendEmailVerification(targetUser);
      return;
    }
    throw err;
  }
}

async function sendResetWithContinueUrl(cleanEmail: string): Promise<void> {
  try {
    await sendPasswordResetEmail(auth, cleanEmail, buildActionCodeSettings("/mi-perfil"));
  } catch (err) {
    const code = getFirebaseErrorCode(err);
    if (code === "auth/unauthorized-continue-uri" || code === "auth/invalid-continue-uri") {
      await sendPasswordResetEmail(auth, cleanEmail);
      return;
    }
    throw err;
  }
}

const AccountContext = createContext<AccountContextValue | null>(null);

export class AccountErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "Error inesperado en tu cuenta." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("AccountErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="acc-error-boundary" role="alert">
          <h2>Algo salió mal al cargar tu cuenta</h2>
          <p>
            Por favor recarga la página o intenta iniciar sesión nuevamente para recuperar tus datos
            de forma segura.
          </p>
          <button
            type="button"
            className="acc-primary-btn"
            onClick={() => window.location.reload()}
          >
            Recargar página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AccountProvider({
  children,
  onSignedOutReset,
}: {
  children: ReactNode;
  onSignedOutReset?: () => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [account, setAccount] = useState<UserAccountDoc | null>(null);
  const [pets, setPets] = useState<PetProfile[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<SavedPaymentMethod[]>([]);
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [appleProviderConfigured, setAppleProviderConfigured] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [pendingVerificationError, setPendingVerificationError] = useState<string | null>(null);

  const registeringRef = useRef(false);
  const hadSignedInUserRef = useRef(false);

  useEffect(() => {
    void testFirestoreConnection();
    void checkAppleProviderConfigured().then(setAppleProviderConfigured);
  }, []);

  useEffect(() => {
    let unsubBundle: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubBundle) {
        unsubBundle();
        unsubBundle = null;
      }

      if (!nextUser) {
        setUser(null);
        setEmailVerified(false);
        setAccount(null);
        setPets([]);
        setAddresses([]);
        setPaymentMethods([]);
        setOrders([]);
        setPendingVerificationEmail(null);
        setPendingVerificationError(null);
        setDataLoaded(true);
        setAuthReady(true);
        if (hadSignedInUserRef.current) {
          hadSignedInUserRef.current = false;
          onSignedOutReset?.();
        }
        return;
      }

      hadSignedInUserRef.current = true;
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser.emailVerified));
      setDataLoaded(false);
      setAuthReady(true);

      if (!registeringRef.current) {
        try {
          await ensureUserAccountDoc(nextUser);
        } catch (err) {
          console.error("ensureUserAccountDoc error:", err);
        }
      }

      unsubBundle = subscribeUserAccountBundle(nextUser.uid, {
        onAccount: (docData) => {
          setAccount(docData);
          setDataLoaded(true);
        },
        onPets: setPets,
        onAddresses: setAddresses,
        onPaymentMethods: setPaymentMethods,
        onOrders: setOrders,
        onError: (err) => {
          console.error("Firestore subscription error:", err);
          setDataLoaded(true);
        },
      });
    });

    return () => {
      unsubAuth();
      if (unsubBundle) unsubBundle();
    };
  }, [onSignedOutReset]);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      registeringRef.current = true;
      try {
        const cleanName = fullName.trim();
        const cleanEmail = email.trim();
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await ensureUserAccountDoc(cred.user, cleanName);

        let verificationEmailSent = true;
        let verificationError: string | undefined;
        try {
          await sendVerificationWithContinueUrl(cred.user);
          setPendingVerificationError(null);
        } catch (verifErr) {
          verificationEmailSent = false;
          verificationError = translateFirebaseAuthError(verifErr);
          setPendingVerificationError(verificationError);
          console.warn("sendEmailVerification failed:", verifErr);
        }
        setPendingVerificationEmail(cred.user.email || cleanEmail);
        return { verificationEmailSent, verificationError };
      } catch (error) {
        throw new Error(translateFirebaseAuthError(error));
      } finally {
        registeringRef.current = false;
      }
    },
    [],
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    try {
      setPendingVerificationEmail(null);
      setPendingVerificationError(null);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await ensureUserAccountDoc(cred.user);
    } catch (error) {
      throw new Error(translateFirebaseAuthError(error));
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      setPendingVerificationEmail(null);
      setPendingVerificationError(null);
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserAccountDoc(cred.user);
    } catch (error) {
      throw new Error(translateFirebaseAuthError(error));
    }
  }, []);

  const loginWithApple = useCallback(async () => {
    if (!appleProviderConfigured) {
      throw new Error(
        "El acceso con Apple no está habilitado todavía. Configura Apple Developer y activa Apple en Firebase Authentication.",
      );
    }
    try {
      setPendingVerificationEmail(null);
      setPendingVerificationError(null);
      const cred = await signInWithPopup(auth, appleProvider);
      await ensureUserAccountDoc(cred.user);
    } catch (error) {
      throw new Error(translateFirebaseAuthError(error));
    }
  }, [appleProviderConfigured]);

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      await sendResetWithContinueUrl(email.trim());
    } catch (error) {
      // Do not reveal whether the email exists in Firebase Authentication
      if (getFirebaseErrorCode(error) === "auth/user-not-found") {
        return;
      }
      throw new Error(translateFirebaseAuthError(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error("Inicia sesión para reenviar el correo de verificación.");
    }
    try {
      await sendVerificationWithContinueUrl(auth.currentUser);
      setPendingVerificationError(null);
    } catch (error) {
      throw new Error(translateFirebaseAuthError(error));
    }
  }, []);

  const reloadVerificationStatus = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    setEmailVerified(verified);
    setUser(auth.currentUser);
    if (verified || auth.currentUser.email) {
      await ensureUserAccountDoc(auth.currentUser);
    }
    return verified;
  }, []);

  useEffect(() => {
    if (!user) return;
    const handleFocus = () => {
      void reloadVerificationStatus().catch(() => {});
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [user, reloadVerificationStatus]);

  const logout = useCallback(async () => {
    setPendingVerificationEmail(null);
    setPendingVerificationError(null);
    await signOut(auth);
    onSignedOutReset?.();
  }, [onSignedOutReset]);

  const syncFavoritesToAccount = useCallback(
    async (nextFavoriteIds: string[]) => {
      if (!auth.currentUser) return;
      await syncUserFavoriteIds(auth.currentUser.uid, nextFavoriteIds);
    },
    [],
  );

  const clearPendingVerification = useCallback(() => {
    setPendingVerificationEmail(null);
    setPendingVerificationError(null);
  }, []);

  const displayName =
    account?.fullName?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split("@")[0] ||
    "Usuario";
  const firstName = displayName.split(/\s+/)[0] || "Usuario";

  return (
    <AccountContext.Provider
      value={{
        user,
        emailVerified,
        authReady,
        dataLoaded,
        account,
        pets,
        addresses,
        paymentMethods,
        orders,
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
        logout,
        syncFavoritesToAccount,
        displayName,
        firstName,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) {
    throw new Error("useAccount must be used within AccountProvider");
  }
  return ctx;
}
