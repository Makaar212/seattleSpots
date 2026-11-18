import { Link } from "react-router";

const NotFound = () => {
  return (
    <div className="notFound">
      <h2>Page not found</h2>
      <p>We couldn't find the page you were looking for.</p>
      <Link to="/">Back to home</Link>
    </div>
  );
};

export default NotFound;
