import { Link } from "react-router";

const NotFound = () => {
  return (
    <div className="notFound">
      <p className="notFoundCode">404</p>
      <h1>Page not found</h1>
      <p>We couldn't find the page you were looking for.</p>
      <Link to="/" className="primaryButton">
        Back to home
      </Link>
    </div>
  );
};

export default NotFound;
