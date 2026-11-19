import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import NoticeProvider from "../components/NoticeProvider";

// Shows the current path so tests can assert where a page navigated to.
const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
};

// Renders `element` at `route`, matched by `path` (e.g. "/post/:id").
export const renderWithRouter = (
  element,
  { route = "/", path = "/" } = {},
) => {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <NoticeProvider>
        <Routes>
          <Route path={path} element={element} />
          <Route path="*" element={null} />
        </Routes>
        <LocationDisplay />
      </NoticeProvider>
    </MemoryRouter>,
  );
};
