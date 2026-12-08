"use client";

import { createContext, useContext } from "react";
import { useGetCurrentUser } from "@/features/auth/queries";

type AuthContextValue = {
  user: CurrentUser | undefined;
  isAuthenticated: boolean;
  isLoading: boolean;
  isError: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: user, isLoading, isError } = useGetCurrentUser();

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthContextProvider");
  }

  return context;
}
