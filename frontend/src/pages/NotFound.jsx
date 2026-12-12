import { Link } from "react-router-dom";
import { useSEO } from "../utils/seo";

const NotFound = () => {
  // Tell search engines not to index unknown URLs.
  useSEO({ title: "Page not found | JSK Handloom", noindex: true }, []);
  return (
    <main className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 py-16">
      <p className="text-sm font-semibold text-amber-700 mb-2">404</p>
      <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 prata-regular mb-4">Page not found</h1>
      <p className="text-stone-600 mb-8 max-w-md">
        The page you’re looking for doesn’t exist or has moved. Explore our handloom tapestries instead.
      </p>
      <Link to="/collection" className="btn-primary px-8">Shop the collection</Link>
    </main>
  );
};

export default NotFound;
