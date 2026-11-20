import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import NoticeProvider from "../components/NoticeProvider";
import AuthProvider from "../components/AuthProvider";
import { supabaseMock, TEST_USER } from "./supabaseMock";

// Shows the current path so tests can assert where a page navigated to.
const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
};

// Renders `element` at `route`, matched by `path` (e.g. "/post/:id").
// Signed in as TEST_USER by default; pass { user: null } for a signed-out visitor.
// The test file must mock ../client with the supabaseMock.
export const renderWithRouter = (
  element,
  { route = "/", path = "/", user = TEST_USER } = {},
) => {
  supabaseMock.setUser(user);
  return render(
    <MemoryRouter initialEntries={[route]}>
      <NoticeProvider>
        <AuthProvider>
          <Routes>
            <Route path={path} element={element} />
            <Route path="*" element={null} />
          </Routes>
          <LocationDisplay />
        </AuthProvider>
      </NoticeProvider>
    </MemoryRouter>,
  );
};
