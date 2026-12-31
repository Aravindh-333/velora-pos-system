// Single source of truth for Velora POS navigation (Posnic-inspired full retail modules).
import {
  Boxes,
  Building2,
  CalendarClock,
  CalendarCheck,
  FileSpreadsheet,
  Gift,
  House,
  IdCard,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Layers,
  Megaphone,
  Monitor,
  Palette,
  ReceiptText,
  Ruler,
  ScanBarcode,
  Scissors,
  Settings as SettingsIcon,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Tags,
  TrendingUp,
  Truck,
  Undo2,
  UserRound,
  Users as UsersIcon,
} from 'lucide-react';
import { createElement, lazy } from 'react';
import Home from './pages/Home.jsx';
import NewBill from './pages/sell/NewBill.jsx';
import Bills from './pages/sell/Bills.jsx';
import Customers from './pages/sell/Customers.jsx';
import Alterations from './pages/sell/Alterations.jsx';
import Gifts from './pages/sell/Gifts.jsx';
import Products from './pages/stock/Products.jsx';
import Stock from './pages/stock/Stock.jsx';
import Staff from './pages/team/Staff.jsx';
import Attendance from './pages/team/Attendance.jsx';
import Offers from './pages/grow/Offers.jsx';
import Reports from './pages/money/Reports.jsx';
import Users from './pages/admin/Users.jsx';
import Settings from './pages/admin/Settings.jsx';
import Account from './pages/admin/Account.jsx';
import Suppliers from './pages/purchase/Suppliers.jsx';
import Purchases from './pages/purchase/Purchases.jsx';
import PriceSettings from './pages/inventory/PriceSettings.jsx';
import CatalogMeta from './pages/inventory/CatalogMeta.jsx';
import ExpiryList from './pages/inventory/ExpiryList.jsx';
import CustomerCategories from './pages/customers/CustomerCategories.jsx';
import CustomerDisplay from './pages/customers/CustomerDisplay.jsx';
import CatalogDisplay from './pages/customers/CatalogDisplay.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Money = lazy(() => import('./pages/money/Money.jsx'));

const everyone = ['owner', 'manager', 'cashier', 'stock'];
const sell = ['owner', 'manager', 'cashier'];
const manage = ['owner', 'manager'];
const stock = ['owner', 'manager', 'stock'];
const owner = ['owner'];

const route = (id, label, Icon, component, roles, blurb) => ({ id, label, Icon, component, roles, blurb });

const CategoriesView = () => createElement(CatalogMeta, { initialTab: 'categories' });
const VariationsView = () => createElement(CatalogMeta, { initialTab: 'variations' });
const UnitsView = () => createElement(CatalogMeta, { initialTab: 'units' });
const ThemesShortcut = (props) => createElement(Settings, { ...props, initialTab: 'themes' });
const BranchesShortcut = (props) => createElement(Settings, { ...props, initialTab: 'branches' });
const SystemShortcut = (props) => createElement(Settings, { ...props, initialTab: 'system' });

export const SECTIONS = [
  {
    id: 'overview',
    title: 'Overview',
    Icon: Store,
    routes: [
      route('home', 'Welcome', House, Home, everyone, 'Workspace home and shortcuts'),
      route('dashboard', 'Dashboard', LayoutDashboard, Dashboard, manage, 'Sales, profit and live KPIs'),
      route('new-bill', 'New Sale', ScanBarcode, NewBill, sell, 'Fast barcode billing & checkout'),
      route('bills', 'Sales History', Undo2, Bills, sell, 'Invoices, returns & 1-step exchange'),
    ],
  },
  {
    id: 'purchase',
    title: 'Purchase',
    Icon: ShoppingBag,
    routes: [
      route('purchases', 'Purchases', ReceiptText, Purchases, stock, 'Purchase orders & goods received'),
      route('suppliers', 'Suppliers', Truck, Suppliers, stock, 'Vendor list, GST & balances'),
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory',
    Icon: Boxes,
    routes: [
      route('products', 'Items', Shirt, Products, stock, 'Products, matrix & hang tags'),
      route('price-settings', 'Price Settings', Tag, PriceSettings, stock, 'Inline MRP, cost, batch & expiry'),
      route('categories', 'Categories', Tags, CategoriesView, stock, 'Organize product departments'),
      route('variations', 'Variations', Layers, VariationsView, stock, 'Sizes, shades, volumes & packs'),
      route('units', 'Units', Ruler, UnitsView, stock, 'pcs, box, kg, ltr, ml, pair'),
      route('stock', 'Stock Counts', Boxes, Stock, stock, 'Receive, adjust & cycle count'),
      route('expiry', 'Expiry List', CalendarClock, ExpiryList, stock, 'Track expiring batches & cosmetics'),
    ],
  },
  {
    id: 'customers',
    title: 'Customers',
    Icon: UsersIcon,
    routes: [
      route('customers', 'Customer List', UsersIcon, Customers, sell, 'Profiles, fit notes & 3D loyalty cards'),
      route('customer-categories', 'Customer Category', Tags, CustomerCategories, manage, 'VIP, Wholesale & Regular tiers'),
      route('customer-display', 'Customer Display', Monitor, CustomerDisplay, everyone, 'Counter-facing live screen'),
      route('catalog-display', 'Catalog Display', ShoppingCart, CatalogDisplay, everyone, 'Digital showroom kiosk view'),
      route('alterations', 'Alterations', Scissors, Alterations, sell, 'Tailoring & service tickets'),
      route('gifts', 'Gifts', Gift, Gifts, sell, 'Redeem loyalty points'),
    ],
  },
  {
    id: 'team',
    title: 'Team',
    Icon: IdCard,
    routes: [
      route('staff', 'Staff and incentives', IdCard, Staff, manage, 'ID cards & monthly commissions'),
      route('attendance', 'Attendance', CalendarCheck, Attendance, sell, 'Check in/out & monthly sheet'),
      route('offers', 'Offers and WhatsApp', Megaphone, Offers, manage, 'Posters & broadcast campaigns'),
    ],
  },
  {
    id: 'reports',
    title: 'Reports',
    Icon: TrendingUp,
    routes: [
      route('reports', 'Reports Hub', FileSpreadsheet, Reports, manage, 'Sales, purchase, inventory, people & money'),
      route('money', 'Profit and loss', IndianRupee, Money, owner, 'Revenue, expenses & net profit'),
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    Icon: SettingsIcon,
    routes: [
      route('settings', 'Core Settings', SettingsIcon, Settings, owner, 'Store, features, integrations & backup'),
      route('branches', 'Branches & Outlets', Building2, BranchesShortcut, manage, 'Manage multiple store locations'),
      route('themes', 'Themes', Palette, ThemesShortcut, everyone, '14+ Light/Dark themes & typography'),
      route('system', 'System Status', ShieldCheck, SystemShortcut, manage, 'Updates, cloud sync, logs & access'),
      route('users', 'Users and logins', KeyRound, Users, owner, 'Accounts & permissions'),
      route('account', 'My account', UserRound, Account, everyone, 'Password, email & appearance'),
    ],
  },
];

export const routesFor = (role) => SECTIONS.flatMap((s) => s.routes).filter((r) => r.roles.includes(role));
export const sectionForRoute = (routeId) =>
  SECTIONS.find((s) => s.routes.some((r) => r.id === routeId)) || SECTIONS[0];
