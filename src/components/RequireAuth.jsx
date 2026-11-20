import { Navigate, useLocation } from "react-router";
import { useAuth } from "../auth/AuthContext";

// Sends signed-out users to the sign in page, then back here afterwards.
const RequireAuth = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="feedMessage">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  }

  return children;
};

export default RequireAuth;
