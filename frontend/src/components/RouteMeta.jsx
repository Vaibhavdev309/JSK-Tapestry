import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { applySEO, routeDefaults } from "../utils/seo";
import { initAnalytics, trackPageView } from "../utils/analytics";

// Rendered before <Routes>, so these route defaults are applied first and a
// page (e.g. a product) can then override them with its own details.
const RouteMeta = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    applySEO({ ...routeDefaults(pathname), path: pathname });
    // Wait briefly so pages that load data (products) can set their real title
    // before the page view is recorded.
    const timer = setTimeout(trackPageView, 600);
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
};

export default RouteMeta;
