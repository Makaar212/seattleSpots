import { useState } from "react";
import { Routes, Route } from "react-router";
import Home from "./pages/Home";
import "./App.css";
import CreatePost from "./pages/CreatePost";
import PostDetail from "./pages/PostDetail";
import EditPost from "./pages/EditPost";
import NotFound from "./pages/NotFound";
import SignIn from "./pages/SignIn";
import NoticeProvider from "./components/NoticeProvider";
import AuthProvider from "./components/AuthProvider";
import RequireAuth from "./components/RequireAuth";
import Header from "./components/Header";

function App() {
  const [search, setSearch] = useState("");

  return (
    <NoticeProvider>
      <AuthProvider>
        <div className="app">
          <Header search={search} onSearchChange={setSearch} />

          <main className="mainContent">
            <Routes>
              <Route path="/" element={<Home search={search} />} />
              <Route path="/sign-in" element={<SignIn />} />
              <Route
                path="/create-post"
                element={
                  <RequireAuth>
                    <CreatePost />
                  </RequireAuth>
                }
              />
              <Route path="/post/:id" element={<PostDetail />} />
              <Route
                path="/edit/:id"
                element={
                  <RequireAuth>
                    <EditPost />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </NoticeProvider>
  );
}

export default App;
