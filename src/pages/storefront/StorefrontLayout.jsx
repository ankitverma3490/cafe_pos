import { useState, useEffect } from "react";
import { Outlet, Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import "../../storefront.css";

export default function StorefrontLayout() {
  const { slug } = useParams();
  const [cafe, setCafe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);

  const addToCart = (item) => {
    setCart([...cart, item]);
    alert("Added to cart!");
  };

  useEffect(() => {
    api.get(`/public/cafe/${slug}`)
      .then(res => {
        const fullCafe = { ...res.data.cafe, websiteConfig: res.data.websiteConfig, uiSettings: res.data.uiSettings, footerContent: res.data.footerContent };
        setCafe(fullCafe);
        setLoading(false);
        // Apply UI settings as CSS variables
        const ui = res.data.uiSettings || {};
        const root = document.documentElement;
        if (ui.buttonColor) root.style.setProperty("--button-bg", ui.buttonColor);
        if (ui.buttonHoverColor) root.style.setProperty("--button-bg-hover", ui.buttonHoverColor);
        if (ui.sidebarColor) root.style.setProperty("--sidebar-bg", ui.sidebarColor);
        if (ui.navbarColor) root.style.setProperty("--navbar-bg", ui.navbarColor);
        if (ui.fontColor) root.style.setProperty("--font-color", ui.fontColor);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [slug]);

  if (loading) return <div className="storefront-wrapper"><div className="sf-placeholder-img">Loading...</div></div>;
  if (!cafe) return <div className="storefront-wrapper"><div className="sf-placeholder-img">Store Not Found</div></div>;

  return (
    <div className="storefront-wrapper">
      <header className="sf-header">
        <div className="sf-nav-container">
          <Link to={`/site/${cafe.slug}`} className="sf-brand">
            {cafe.logoUrl ? <img src={cafe.logoUrl} alt={cafe.name} /> : <div style={{ width: 40, height: 40, background: '#111', borderRadius: 8 }} />}
            {cafe.name}
          </Link>
          
          <nav className="sf-nav-links">
            <Link to={`/site/${cafe.slug}`}>Home</Link>
            <Link to={`/site/${cafe.slug}/collections`}>Collections</Link>
            <Link to={`/site/${cafe.slug}/about`}>About Us</Link>
          </nav>
          
          <div className="sf-header-actions">
            <Link to={`/site/${cafe.slug}/cart`} className="sf-btn sf-btn-secondary">
              Cart ({cart.length})
            </Link>
            <Link to={`/site/${cafe.slug}/book`} className="sf-btn sf-btn-primary">
              Book Appointment
            </Link>
          </div>
        </div>
      </header>
      
      <main>
        <Outlet context={{ cafe, cart, addToCart }} />
      </main>
      
      <footer style={{ padding: '60px 20px', background: '#111', color: 'white', textAlign: 'center', marginTop: 'auto' }}>
        <p>&copy; {new Date().getFullYear()} {cafe.name}. All rights reserved.</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 12, flexWrap: "wrap" }}>
          <Link to={`/site/${cafe.slug}/terms`} style={{ color: "#cbd5e1" }}>Terms</Link>
          <Link to={`/site/${cafe.slug}/privacy`} style={{ color: "#cbd5e1" }}>Privacy</Link>
        </div>
      </footer>
    </div>
  );
}
