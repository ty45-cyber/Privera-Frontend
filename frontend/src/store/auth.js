import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      wallet: null,
      setAuth: (token, wallet) => set({ token, wallet: wallet.toLowerCase() }),
      clearAuth: () => set({ token: null, wallet: null }),
    }),
    { name: "privara-auth" }
  )
);