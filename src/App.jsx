import { useState } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import Home from "./pages/Home";
import "./App.css";
import CreateAPost from "./pages/CreateAPost";

function App() {
  return (
    <>
      <div className="app">
        <header className="header">
          <h1 className="title">Seattle Spots!</h1>
          <form className="search">
            <input className="search input" placeholder="Search"></input>
          </form>

          <nav className="navigation">
            <NavLink to="/" className="link">
              <h2 className="homePage">Home</h2>
            </NavLink>
            <NavLink to="/create-post" className="link">
              <h2 className="createNewPost">Create New Post</h2>
            </NavLink>
          </nav>
        </header>

        <main className="mainContent">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/create-post" element={<CreateAPost />} />
          </Routes>
        </main>
      </div>
    </>
  );
}

export default App;
