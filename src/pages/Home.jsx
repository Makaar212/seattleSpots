import { useState } from "react";

const Home = () => {
  const [posts, setPosts] = useState([]);

  return (
    <div>
      <div className="mainContainer">
        <div className="filters">
          <p>
            <strong>Order By: </strong>
          </p>
          <button className="filterButtons">Newest</button>
          <button className="filterButtons">Most Popular</button>
        </div>

        <div className="postContainer"></div>
      </div>
    </div>
  );
};

export default Home;
