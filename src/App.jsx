import { useState } from "react";
import { Routes, Route, NavLink } from "react-router";
import Home from "./pages/Home";
import "./App.css";
import CreatePost from "./pages/CreatePost";
import PostDetail from "./pages/PostDetail";
import EditPost from "./pages/EditPost";
import NotFound from "./pages/NotFound";
import NoticeProvider from "./components/NoticeProvider";

function App() {
  const [search, setSearch] = useState("");

  return (
    <NoticeProvider>
      <div className="app">
        <header className="header">
          <NavLink to="/" className="link">
            <h1 className="title">Seattle Spots!</h1>
          </NavLink>

          <form className="search" onSubmit={(e) => e.preventDefault()}>
            <input
              className="search input"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            ></input>
          </form>

          <nav className="navigation">
            <NavLink to="/" className="link">
              <p className="homeNav">Home</p>
            </NavLink>
            <NavLink to="/create-post" className="link">
              <p className="createNav">Create New Post</p>
            </NavLink>
          </nav>
        </header>

        <main className="mainContent">
          <Routes>
            <Route path="/" element={<Home search={search} />} />
            <Route path="/create-post" element={<CreatePost />} />
            <Route path="/post/:id" element={<PostDetail />} />
            <Route path="/edit/:id" element={<EditPost />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </NoticeProvider>
  );
}

export default App;
