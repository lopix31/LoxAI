import { createContext, useContext } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { db } from "@/api/base44Client";

export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    try {
      const user = await db.auth.me();
      return { user: user || null, error: null };
    } catch (error) {
      return { user: null, error };
    }
  },
  staleTime: 30_000,
});

const AuthContext = createContext({
  user: null,
  isLoading: false,
  error: null,
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery(authQuery);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
  };

  const logout = async () => {
    await db.auth.logout();
    queryClient.setQueryData(["auth", "me"], { user: null, error: null });
    queryClient.invalidateQueries({ queryKey: ["conversations"] });
  };

  return (
    <AuthContext.Provider
      value={{
        user: data?.user || null,
        error: data?.error || null,
        isLoading,
        refresh,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
