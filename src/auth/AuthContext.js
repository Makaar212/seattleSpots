import { createContext, useContext } from "react";

// user: the signed-in Supabase user, or null when signed out
// loading: true until the saved session has been checked on page load
export const AuthContext = createContext({ user: null, loading: false });

export const useAuth = () => useContext(AuthContext);
