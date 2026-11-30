import AppRoutes from "./routes/AppRoutes";
import ScrollToTop from "./components/common/ScrollToTop";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import { CartProvider } from "./context/CartContext";

function App() {
  return (
    <AdminAuthProvider>
      <CartProvider>
        <ScrollToTop />
        <AppRoutes />
      </CartProvider>
    </AdminAuthProvider>
  );
}

export default App;
