import { useState } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import Home from "./pages/Home";
import "./App.css";
import CreatePost from "./pages/CreatePost";

function App() {
  return (
    <>
      <div className="app">
        <header className="header">
          <NavLink to="/" className="link">
            <h1 className="title">Seattle Spots!</h1>
          </NavLink>

          <form className="search">
            <input className="search input" placeholder="Search"></input>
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
            <Route path="/" element={<Home />} />
            <Route path="/create-post" element={<CreatePost />} />
          </Routes>
        </main>
      </div>
    </>
  );
}

export default App;
