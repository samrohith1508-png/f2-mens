import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AdminLayout } from './layouts/AdminLayout'
import { ScrollToTop, StoreLayout } from './layouts/StoreLayout'
import Account from './pages/Account'
import { Login, Register } from './pages/Auth'
import Cart from './pages/Cart'
import Catalog, { CategoriesPage } from './pages/Catalog'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import { About, Contact, NotFound, Privacy, Returns, Shipping, Terms } from './pages/Info'
import OrderPlaced from './pages/OrderPlaced'
import ProductDetail from './pages/ProductDetail'
import TrackOrder from './pages/TrackOrder'
import Wishlist from './pages/Wishlist'

// Admin is code-split so shoppers never download it.
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Products = lazy(() => import('./pages/admin/Products'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm'))
const Orders = lazy(() => import('./pages/admin/Orders'))
const OrderDetail = lazy(() => import('./pages/admin/OrderDetail'))
const Customers = lazy(() => import('./pages/admin/Customers'))
const CustomerDetail = lazy(() => import('./pages/admin/Customers').then((m) => ({ default: m.CustomerDetail })))
const Coupons = lazy(() => import('./pages/admin/Coupons'))
const WhatsAppSettings = lazy(() => import('./pages/admin/WhatsAppSettings'))
const StoreSettings = lazy(() => import('./pages/admin/StoreSettings'))

const Loading = () => <div className="flex min-h-[50vh] items-center justify-center"><span className="font-display text-4xl font-bold text-gold animate-pulse">F2</span></div>

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route index element={<Home />} />
            <Route path="shop/:slug" element={<Catalog mode="collection" />} />
            <Route path="category/:slug" element={<Catalog mode="category" />} />
            <Route path="search" element={<Catalog mode="search" />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="product/:id" element={<ProductDetail />} />
            <Route path="cart" element={<Cart />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order/:id/placed" element={<OrderPlaced />} />
            <Route path="track" element={<TrackOrder />} />
            <Route path="track/:id" element={<TrackOrder />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="account/*" element={<Account />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="shipping" element={<Shipping />} />
            <Route path="returns" element={<Returns />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin/login" element={<AdminLogin />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="customers" element={<Customers />} />
            <Route path="customers/:mobile" element={<CustomerDetail />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="whatsapp" element={<WhatsAppSettings />} />
            <Route path="settings" element={<StoreSettings />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
