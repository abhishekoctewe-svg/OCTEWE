"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";

type WorkspaceUser = {
  id: string;
  email: string;
  name: string;
  profileName: string;
  contactPhone: string;
  phone?: string;
};

const WorkspaceAuthContext =
  createContext<WorkspaceUser | null>(null);

export function useWorkspaceAuth() {
  const user = useContext(WorkspaceAuthContext);

  if (!user) {
    throw new Error("Workspace authentication unavailable.");
  }

  return user;
}

export default function WorkspaceAuthProvider({
  initialUser,
  children,
}: {
  initialUser: WorkspaceUser;
  children: ReactNode;
}) {
  const [supabase] = useState(() => createClient());
  const [valid, setValid] = useState(true);

  useEffect(() => {
    let active = true;
    let invalidated = false;

    function invalidate() {
      if (!active || invalidated) return;

      invalidated = true;
      setValid(false);
      window.location.replace("/login");
    }

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (
          event === "SIGNED_OUT" ||
          !session ||
          session.user.id !== initialUser.id
        ) {
          invalidate();
        }
      });

    function restore(event: PageTransitionEvent) {
      if (event.persisted) {
        window.location.reload();
      }
    }

    window.addEventListener("pageshow", restore);

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("pageshow", restore);
    };
  }, [supabase, initialUser.id]);

  if (!valid) return null;

  return (
    <WorkspaceAuthContext.Provider value={initialUser}>
      {children}
    </WorkspaceAuthContext.Provider>
  );
}
