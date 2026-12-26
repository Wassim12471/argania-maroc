import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmation from './pages/Confirmation.jsx';
import { Faq, About, NotFound, LegalPage, Tracking } from './pages/Static.jsx';
import AdminLayout from './admin/AdminLayout.jsx';
import Orders from './admin/Orders.jsx';
import Products from './admin/Products.jsx';
import ProductForm from './admin/ProductForm.jsx';
import Settings from './admin/Settings.jsx';

export default function App() {
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Le JSON-LD du serveur correspond à la page d'arrivée: on le retire quand on change de page
    // pour ne pas laisser de données structurées qui ne correspondent plus au contenu affiché.
    if (first.current) {
      first.current = false;
      return;
    }
    document.head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove());
  }, [pathname]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="produits" element={<Catalog />} />
        <Route path="categorie/:slug" element={<Catalog />} />
        <Route path="produits/:slug" element={<Product />} />
        <Route path="panier" element={<Cart />} />
        <Route path="commande" element={<Checkout />} />
        <Route path="commande/confirmation/:orderNumber" element={<Confirmation />} />
        <Route path="faq" element={<Faq />} />
        <Route path="a-propos" element={<About />} />
        <Route path="mentions-legales" element={<LegalPage docKey="mentions" />} />
        <Route path="cgv" element={<LegalPage docKey="cgv" />} />
        <Route path="confidentialite" element={<LegalPage docKey="confidentialite" />} />
        <Route path="suivi" element={<Tracking />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Orders />} />
        <Route path="produits" element={<Products />} />
        <Route path="produits/nouveau" element={<ProductForm />} />
        <Route path="produits/:id" element={<ProductForm />} />
        <Route path="parametres" element={<Settings />} />
      </Route>
    </Routes>
  );
}
