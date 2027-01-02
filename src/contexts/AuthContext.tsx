import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabaseStaff";
import type { Staff } from "../types/database";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  staff: Staff | null;
  loading: boolean;
  /** Le rôle n'a pas pu être chargé (panne réseau, par exemple). */
  staffError: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadStaff(userId: string) {
  const { data, error } = await supabase
    .from("staff")
    .select("user_id,full_name,role")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Staff | null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [staffError, setStaffError] = useState(false);
  const [loading, setLoading] = useState(true);
  const currentUser = useRef<string | null | undefined>(undefined);

  const applySession = useCallback((next: Session | null) => {
    setSession(next);
    const userId = next?.user.id ?? null;
    // Supabase renvoie le même utilisateur à chaque retour sur l'onglet :
    // on ne recharge le rôle que si l'utilisateur a changé.
    if (userId === currentUser.current) return;
    currentUser.current = userId;
    setStaff(null);
    setStaffError(false);
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadStaff(userId)
      .then((profile) => {
        if (currentUser.current === userId) setStaff(profile);
      })
      .catch(() => {
        if (currentUser.current === userId) setStaffError(true);
      })
      .finally(() => {
        if (currentUser.current === userId) setLoading(false);
      });
  }, []);

  useEffect(() => {
    // Envoie aussi la session existante dès l'abonnement (INITIAL_SESSION).
    const { data } = supabase.auth.onAuthStateChange((_event, next) => applySession(next));
    return () => data.subscription.unsubscribe();
  }, [applySession]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const signOut = async () => {
    // "local" : déconnecte cet appareil, pas les autres postes du même compte.
    await supabase.auth.signOut({ scope: "local" });
  };

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, staff, loading, staffError, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans AuthProvider.");
  return context;
}
