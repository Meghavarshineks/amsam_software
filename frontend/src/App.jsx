import React, { useState, useEffect, useRef } from 'react';
import dayjs from 'dayjs';
import axios from 'axios';
import html2pdf from 'html2pdf.js';
import { 
  Layout, Menu, Typography, Card, Col, Row, Statistic, Table, 
  Tag, Button, Space, Tabs, Input, Select, DatePicker, Form, 
  Radio, Switch, Modal, notification, Alert, Badge, Divider, Avatar, Tooltip as AntdTooltip, Popover,
  Upload, Timeline, Progress, Checkbox, InputNumber
} from 'antd';
import { 
  BarChartOutlined, GiftOutlined, UserOutlined, ShopOutlined, 
  ShoppingOutlined, DollarOutlined, FileTextOutlined, TeamOutlined, 
  SettingOutlined, PlusOutlined, SendOutlined, DownloadOutlined, 
  PercentageOutlined, AlertOutlined, BellOutlined, CalendarOutlined,
  WalletOutlined, BankOutlined, EyeOutlined, EditOutlined, DeleteOutlined,
  SearchOutlined, FilterOutlined, AppstoreOutlined, LockOutlined, LogoutOutlined,
  GlobalOutlined, UploadOutlined, FileExcelOutlined, LineChartOutlined,
  ArrowUpOutlined, ArrowDownOutlined, EnvironmentOutlined, PhoneOutlined,
  MailOutlined, InstagramOutlined, CarOutlined, WhatsAppOutlined, ReloadOutlined,
  HomeOutlined, HistoryOutlined, CalculatorOutlined, PrinterOutlined
} from '@ant-design/icons';
import logo from './assets/Amsam_logo_transparent.png';
import loginBg from './assets/login_bg.jpg';
import accLogo from './assets/Cement logo/ACC_logo.png';
import chettinadLogo from './assets/Cement logo/Chettinad_logo.jpg';
import dalmiaLogo from './assets/Cement logo/Dalmia_logo.webp';
import hardworkerLogo from './assets/Cement logo/Hardworker_logo.jpeg';
import mahaLogo from './assets/Cement logo/maha_logo.png';
import ramcoLogo from './assets/Cement logo/Ramco_logo.png';
import ultratechLogo from './assets/Cement logo/Ultratech_logo.jpg';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, PieChart, Pie, Cell
} from 'recharts';

const { Header, Content, Sider, Footer } = Layout;
const { Title, Text, Paragraph } = Typography;
const { SubMenu } = Menu;

window.addEventListener('error', (event) => {
  const msg = `GLOBAL ERROR:\nMessage: ${event.message}\nFile: ${event.filename}\nLine: ${event.lineno}:${event.colno}\nStack: ${event.error ? event.error.stack : 'N/A'}`;
  console.error(msg);
});

window.addEventListener('unhandledrejection', (event) => {
  const msg = `UNHANDLED REJECTION:\nReason: ${event.reason}`;
  console.error(msg);
});

const COLORS = ['#1E5FA8', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const formatAmount = (val) => {
  if (val === undefined || val === null || val === '—' || val === 0) return '—';
  const num = parseFloat(val);
  if (isNaN(num) || num === 0) return '—';
  return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatBalance = (amount, isCustomer) => {
  if (amount === 0 || amount === undefined || amount === null) return '0.00';
  const absVal = Math.abs(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (isCustomer) {
    return amount > 0 ? `${absVal} Dr` : `${absVal} Cr`;
  } else {
    return amount > 0 ? `${absVal} Cr` : `${absVal} Dr`;
  }
};

const numberToWords = (num) => {
  if (num === 0 || !num) return 'Rupees Zero Only';
  let n = Math.floor(Math.abs(num));
  if (n === 0) return 'Rupees Zero Only';

  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const g = [
    { divider: 10000000, name: 'Crore' },
    { divider: 100000, name: 'Lakh' },
    { divider: 1000, name: 'Thousand' },
    { divider: 100, name: 'Hundred' }
  ];

  const checkLessThanHundred = (val) => {
    if (val < 20) return a[val];
    const tens = Math.floor(val / 10);
    const ones = val % 10;
    return b[tens] + (ones ? ' ' + a[ones] : '');
  };

  const convert = (val) => {
    if (val === 0) return '';
    for (let i = 0; i < g.length; i++) {
      const { divider, name } = g[i];
      if (val >= divider) {
        const count = Math.floor(val / divider);
        const remainder = val % divider;
        return convert(count) + ' ' + name + (remainder ? ' ' + convert(remainder) : '');
      }
    }
    return checkLessThanHundred(val);
  };

  const words = convert(n).trim();
  return words ? `Rupees ${words} Only` : 'Rupees Zero Only';
};

const getColumnProps = (dataIndex, title, type = 'string', dataSource = []) => {
  const uniqueValues = Array.from(
    new Set(
      (dataSource || [])
        .map(item => {
          if (typeof dataIndex === 'function') {
            return dataIndex(item);
          }
          return item[dataIndex];
        })
        .filter(val => val !== undefined && val !== null && val !== '')
    )
  ).sort((a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b));
  });

  const filters = uniqueValues.map(val => ({
    text: String(val),
    value: val,
  }));

  let sorter;
  if (type === 'number') {
    sorter = (a, b) => {
      const valA = typeof dataIndex === 'function' ? dataIndex(a) : a[dataIndex];
      const valB = typeof dataIndex === 'function' ? dataIndex(b) : b[dataIndex];
      return (parseFloat(valA) || 0) - (parseFloat(valB) || 0);
    };
  } else if (type === 'date') {
    sorter = (a, b) => {
      const valA = typeof dataIndex === 'function' ? dataIndex(a) : a[dataIndex];
      const valB = typeof dataIndex === 'function' ? dataIndex(b) : b[dataIndex];
      const ad = valA ? new Date(valA).getTime() : 0;
      const bd = valB ? new Date(valB).getTime() : 0;
      return ad - bd;
    };
  } else {
    sorter = (a, b) => {
      const valA = typeof dataIndex === 'function' ? dataIndex(a) : a[dataIndex];
      const valB = typeof dataIndex === 'function' ? dataIndex(b) : b[dataIndex];
      return String(valA || '').localeCompare(String(valB || ''));
    };
  }

  return {
    filters: filters.length > 0 ? filters : undefined,
    onFilter: (value, record) => {
      const recordVal = typeof dataIndex === 'function' ? dataIndex(record) : record[dataIndex];
      return String(recordVal || '') === String(value);
    },
    sorter,
    filterSearch: filters.length > 10,
  };
};

function App() {
  const [apiBase, setApiBase] = useState(() => {
    return localStorage.getItem('amsam_api_base') || 'http://localhost:3001/api';
  });
  const [currentUser, setCurrentUser] = useState(null); // Logged in user details
  const [authToken, setAuthToken] = useState(() => sessionStorage.getItem('amsam_auth_token') || null);

  useEffect(() => {
    if (authToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
    // Never send spoofable x-user-* identity headers; backend derives identity strictly from JWT
    delete axios.defaults.headers.common['x-user-username'];
    delete axios.defaults.headers.common['x-user-role'];
    delete axios.defaults.headers.common['x-user-name'];
  }, [authToken]);

  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      response => response,
      error => {
        const isAuthVerify = error.config?.url?.includes('/auth/verify');
        if (error.response?.status === 401 && !isAuthVerify) {
          sessionStorage.removeItem('amsam_auth_token');
          delete axios.defaults.headers.common['Authorization'];
          setAuthToken(null);
          setCurrentUser(null);
          setRole('Team');
          setActiveTab('0');
          notification.warning({
            message: 'Session Expired',
            description: 'Please sign in again to continue.'
          });
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptorId);
  }, []);

  const [dailyReportAlertPending, setDailyReportAlertPending] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const fetchAuditLogs = async () => {
    try {
      const res = await axios.get(`${apiBase}/audit-logs`);
      setAuditLogs(res.data);
    } catch (err) {
      console.error("Failed to fetch audit logs:", err);
    }
  };
  const [role, setRole] = useState('Team');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteCheckboxChecked, setDeleteCheckboxChecked] = useState(false);
  const [deleteTargetTitle, setDeleteTargetTitle] = useState('');
  const [deleteConfirmCallback, setDeleteConfirmCallback] = useState(null);
  const [activeTab, setActiveTab] = useState('0');
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [sellerPayments, setSellerPayments] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [searchCustomers, setSearchCustomers] = useState('');
  const [searchSellers, setSearchSellers] = useState('');
  const [searchBrands, setSearchBrands] = useState('');
  const [searchProducts, setSearchProducts] = useState('');
  const [searchBanks, setSearchBanks] = useState('');
  const [searchPurchases, setSearchPurchases] = useState('');
  const [searchSales, setSearchSales] = useState('');
  const [searchReceipts, setSearchReceipts] = useState('');
  const [searchSellerPayments, setSearchSellerPayments] = useState('');
  const [searchDiscounts, setSearchDiscounts] = useState('');
  const [searchFreight, setSearchFreight] = useState('');
  const [searchStock, setSearchStock] = useState('');
  const [searchAuditLogs, setSearchAuditLogs] = useState('');
  const [salesDateRange, setSalesDateRange] = useState([null, null]);
  const [purchaseDateRange, setPurchaseDateRange] = useState([null, null]);
  const [receiptDateRange, setReceiptDateRange] = useState([null, null]);
  const [paymentDateRange, setPaymentDateRange] = useState([null, null]);
  const [discountDateRange, setDiscountDateRange] = useState([null, null]);

  // Ignore lists for automated WhatsApp daily report (persisted in localStorage)
  const [ignoreSupplierPayable, setIgnoreSupplierPayable] = useState(() => {
    try { return JSON.parse(localStorage.getItem('amsam_ignore_supplier_payable') || '[]'); } catch { return []; }
  });
  const [ignoreCustomerReceivable, setIgnoreCustomerReceivable] = useState(() => {
    try { return JSON.parse(localStorage.getItem('amsam_ignore_customer_receivable') || '[]'); } catch { return []; }
  });
  const [ignoreInactiveCustomer, setIgnoreInactiveCustomer] = useState(() => {
    try { return JSON.parse(localStorage.getItem('amsam_ignore_inactive_customer') || '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('amsam_ignore_supplier_payable', JSON.stringify(ignoreSupplierPayable)); }, [ignoreSupplierPayable]);
  useEffect(() => { localStorage.setItem('amsam_ignore_customer_receivable', JSON.stringify(ignoreCustomerReceivable)); }, [ignoreCustomerReceivable]);
  useEffect(() => { localStorage.setItem('amsam_ignore_inactive_customer', JSON.stringify(ignoreInactiveCustomer)); }, [ignoreInactiveCustomer]);

  // Input state for adding to ignore lists
  const [ignoreSupplierInput, setIgnoreSupplierInput] = useState('');
  const [ignoreCustomerInput, setIgnoreCustomerInput] = useState('');
  const [ignoreInactiveInput, setIgnoreInactiveInput] = useState('');



  const [salespersons, setSalespersons] = useState([]);
  
  const [appUsers, setAppUsers] = useState([]);

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${apiBase}/users`);
      setAppUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const [registerVisible, setRegisterVisible] = useState(false);

  // Role-based tab visibility for Team members (configurable by Owner/Admin)
  const defaultTabVisibility = {
    '0': true,
    '1': false, '4': true, '3': true, '2': true,
    '6': true, '8': true, '5': true, '7': true,
    '12': false, '15': true, '16': false, '17': false,
    '18': true, '19': true, '20': true, '21': true, '22': true
  };
  const [teamTabVisibility, setTeamTabVisibility] = useState(() => {
    const saved = localStorage.getItem('amsam_team_tab_visibility');
    return saved ? JSON.parse(saved) : defaultTabVisibility;
  });
  useEffect(() => {
    localStorage.setItem('amsam_team_tab_visibility', JSON.stringify(teamTabVisibility));
  }, [teamTabVisibility]);

  const isTabVisible = (key) => {
    if (role !== 'Team') return true;
    return teamTabVisibility[key] !== false;
  };

  // Filters
  const [classificationFilter, setClassificationFilter] = useState('All');
  const [recentPeriod, setRecentPeriod] = useState('This Month');
  const [yearlyPeriod, setYearlyPeriod] = useState(null);
  const [dashboardCustomRange, setDashboardCustomRange] = useState(null);

  // Dashboard date filter state
  const [dashFilterMode, setDashFilterMode] = useState('range'); // 'today', 'all', 'day', 'range'
  const [dashFilterDay, setDashFilterDay] = useState(null);
  const [dashFilterRange, setDashFilterRange] = useState([dayjs().startOf('month'), dayjs().endOf('month')]);

  // Inventory (stocks) filter state
  const [invFilterMode, setInvFilterMode] = useState('all'); // 'all', 'range', 'upto'
  const [invFilterRange, setInvFilterRange] = useState(null);
  const [invFilterUpto, setInvFilterUpto] = useState(null);
  const [activeInventoryTab, setActiveInventoryTab] = useState('despatch');

  // Stock ledger modal state
  const [stockLedgerModal, setStockLedgerModal] = useState(null); // { type: 'cement'|'despatch', item }

  // Forms & Modals
  const [productForm] = Form.useForm();
  const [sellerForm] = Form.useForm();
  const [customerForm] = Form.useForm();
  const [saleForm] = Form.useForm();
  const [purchaseForm] = Form.useForm();
  const [receiptForm] = Form.useForm();
  const [sellerPaymentForm] = Form.useForm();
  const [discountForm] = Form.useForm();
  const [userForm] = Form.useForm();
  const [spForm] = Form.useForm();
  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();
  const [networkForm] = Form.useForm();
  const [brandForm] = Form.useForm();
  const [bankForm] = Form.useForm();
  const [despatchForm] = Form.useForm();
  const [freightEditForm] = Form.useForm();

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isFreightEditModalOpen, setIsFreightEditModalOpen] = useState(false);
  const [editingFreightSale, setEditingFreightSale] = useState(null);
  const [isSellerModalOpen, setIsSellerModalOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isSaleModalOpen, setIsSaleModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isSellerPaymentModalOpen, setIsSellerPaymentModalOpen] = useState(false);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isSpModalOpen, setIsSpModalOpen] = useState(false);
  
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isDespatchModalOpen, setIsDespatchModalOpen] = useState(false);
  const [selectedSaleBrand, setSelectedSaleBrand] = useState('');
  const [selectedPurchaseBrand, setSelectedPurchaseBrand] = useState('');
  const [purchasePricePerBag, setPurchasePricePerBag] = useState(0);

  const [editingProduct, setEditingProduct] = useState(null);
  const [editingSeller, setEditingSeller] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [editingPurchase, setEditingPurchase] = useState(null);
  const [editingSale, setEditingSale] = useState(null);
  const [activeHistoryIndex, setActiveHistoryIndex] = useState(0);
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [editingSellerPayment, setEditingSellerPayment] = useState(null);
  const [editingDiscount, setEditingDiscount] = useState(null);
  const [viewingDiscount, setViewingDiscount] = useState(null);
  const [isDiscountViewModalOpen, setIsDiscountViewModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingSalesperson, setEditingSalesperson] = useState(null);
  
  const [editingBrand, setEditingBrand] = useState(null);
  const [editingBank, setEditingBank] = useState(null);
  const [editingDespatch, setEditingDespatch] = useState(null);

  const [brands, setBrands] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [despatchLocations, setDespatchLocations] = useState([]);
  const [ledgerClassFilter, setLedgerClassFilter] = useState('ALL');
  const [ledgerDateRange, setLedgerDateRange] = useState(null);
  const [reportDateRange, setReportDateRange] = useState(null);
  const [outstandingSalesperson, setOutstandingSalesperson] = useState('All');
  const [outstandingSort, setOutstandingSort] = useState('highToLow');
  const [outstandingDateRange, setOutstandingDateRange] = useState(null);

  // Profit / Loss Filter States
  const [plFilterMode, setPlFilterMode] = useState('range'); // 'all', 'range', 'day', 'month', 'year', 'upto'
  const [plDateRange, setPlDateRange] = useState([dayjs().startOf('month'), dayjs().endOf('month')]);
  const [plDay, setPlDay] = useState(dayjs());
  const [plMonth, setPlMonth] = useState(dayjs());
  const [plYear, setPlYear] = useState(dayjs());
  const [plTillDate, setPlTillDate] = useState(dayjs());
  const [plBrand, setPlBrand] = useState('All');

  const [bankLedgerTransactions, setBankLedgerTransactions] = useState([]);
  const [bankLedgerClosingBalance, setBankLedgerClosingBalance] = useState(0);
  const [isBankLedgerModalOpen, setIsBankLedgerModalOpen] = useState(false);
  const [bankLedgerDates, setBankLedgerDates] = useState(null);

  const fetchBankLedger = async (bankId, dateRange = null) => {
    try {
      let url = `${apiBase}/bank-accounts/${bankId}/transactions`;
      if (dateRange && dateRange[0] && dateRange[1]) {
        const start = dateRange[0].format('YYYY-MM-DD');
        const end = dateRange[1].format('YYYY-MM-DD');
        url += `?startDate=${start}&endDate=${end}`;
      }
      const res = await axios.get(url);
      setBankLedgerTransactions(res.data.transactions || []);
      setBankLedgerClosingBalance(res.data.closingBalance || 0);
    } catch (e) {
      notification.error({ message: 'Failed to fetch bank ledger' });
    }
  };

  const [salePaymentType, setSalePaymentType] = useState('Credit');
  const [selectedLedgerCustomer, setSelectedLedgerCustomer] = useState('');
  const [selectedFreightCustomer, setSelectedFreightCustomer] = useState(undefined);
  const [freightDateRange, setFreightDateRange] = useState(null);
  const [selectedLedgerSeller, setSelectedLedgerSeller] = useState('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [sellerSearchQuery, setSellerSearchQuery] = useState('');

  // Global Quick Search state
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState([]);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const globalSearchRef = React.useRef(null);

  // Backup reminder chatbot state
  const [showBackupReminder, setShowBackupReminder] = useState(false);
  const [backupDismissedToday, setBackupDismissedToday] = useState(false);
  const [salesSearchQuery, setSalesSearchQuery] = useState('');
  const [purchasesSearchQuery, setPurchasesSearchQuery] = useState('');
  const [viewingSaleInvoice, setViewingSaleInvoice] = useState(null);

  const getLastSoldRate = (customerName, brand, type) => {
    if (!customerName || !brand || !type) return null;
    const match = sales.find(s => s.customer === customerName && s.brand === brand && s.type === type);
    return match ? match.rate : null;
  };

  const getPriceHistoryList = (customerName, brand, type) => {
    if (!customerName || !brand || !type) return [];
    const matches = sales
      .filter(s => s.customer === customerName && s.brand === brand && s.type === type)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const uniqueRates = [];
    const result = [];
    for (const s of matches) {
      if (!uniqueRates.includes(s.rate)) {
        uniqueRates.push(s.rate);
        result.push(s);
        if (result.length === 5) break;
      }
    }
    return result;
  };

  const selectedCustomerWatch = Form.useWatch('customer', saleForm);
  const itemsWatch = Form.useWatch('items', saleForm) || [];
  const selectedSupplierWatch = Form.useWatch('seller', purchaseForm);
  const purchaseItemsWatch = Form.useWatch('items', purchaseForm) || [];
  const selectedDiscountSupplierWatch = Form.useWatch('seller', discountForm);

  const [historyCustomer, setHistoryCustomer] = useState('');
  const [historyBrand, setHistoryBrand] = useState('');
  const [historyType, setHistoryType] = useState('');
  const [historyDateRange, setHistoryDateRange] = useState(null);
  const [daybookDate, setDaybookDate] = useState(dayjs());

  const [settings, setSettings] = useState({});

  // Fetch all data from API on load
  const loadData = async () => {
    try {
      const resSettings = await axios.get(`${apiBase}/settings`);
      setSettings(resSettings.data);

      const resProducts = await axios.get(`${apiBase}/products`);
      setProducts(resProducts.data);
      if (resProducts.data.length > 0) {
        setHistoryBrand(resProducts.data[0].brand);
        setHistoryType(resProducts.data[0].type);
      }

      const resCustomers = await axios.get(`${apiBase}/customers`);
      setCustomers(resCustomers.data);
      if (resCustomers.data.length > 0) {
        setSelectedLedgerCustomer(resCustomers.data[0].name);
        setHistoryCustomer(resCustomers.data[0].name);
      }

      const resSellers = await axios.get(`${apiBase}/sellers`);
      setSellers(resSellers.data);
      if (resSellers.data.length > 0) setSelectedLedgerSeller(resSellers.data[0].name);

      const resSales = await axios.get(`${apiBase}/sales`);
      setSales(resSales.data);

      const resPurchases = await axios.get(`${apiBase}/purchases`);
      setPurchases(resPurchases.data);

      const resReceipts = await axios.get(`${apiBase}/receipts`);
      setReceipts(resReceipts.data);

      const resSellerPayments = await axios.get(`${apiBase}/seller-payments`);
      setSellerPayments(resSellerPayments.data);

      const resDiscounts = await axios.get(`${apiBase}/discounts`);
      setDiscounts(resDiscounts.data);

      const resSps = await axios.get(`${apiBase}/salespersons`);
      setSalespersons(resSps.data);

      const resBrands = await axios.get(`${apiBase}/brands`);
      setBrands(resBrands.data);

      const resBanks = await axios.get(`${apiBase}/bank-accounts`);
      setBankAccounts(resBanks.data);

      const resLocs = await axios.get(`${apiBase}/despatch-locations`);
      setDespatchLocations(resLocs.data);

      if (currentUser) {
        if (role === 'Owner' || role === 'Admin' || currentUser.role === 'Owner' || currentUser.role === 'Admin') {
          fetchAuditLogs();
          fetchUsers();
        }
      }
    } catch (err) {
      console.error("Error loading API data:", err);
      const errMsg = err.response?.data?.error || err.message || err.toString();
      notification.error({
        message: 'System Initialization & DB Connection Error',
        description: `Could not load data from the database server. Please verify the backend API and PostgreSQL database are running and try again. Details: ${errMsg}`,
        duration: 15,
        placement: 'top'
      });
    }
  };

  const dailyCheckDone = useRef(false);
  const checkDailyReportPending = async () => {
    try {
      if (currentUser) {
        const checkRes = await axios.get(`${apiBase}/system/daily-check`);
        if (checkRes.data && checkRes.data.sent === false) {
          setDailyReportAlertPending(true);
        }
      }
    } catch (err) {
      console.error("Error checking daily report status:", err);
    }
  };

  useEffect(() => {
    if (currentUser && !dailyCheckDone.current) {
      checkDailyReportPending();
      dailyCheckDone.current = true;
    }
    if (!currentUser) {
      dailyCheckDone.current = false;
    }
  }, [currentUser, apiBase]);

  useEffect(() => {
    if (currentUser) {
      loadData();
      if (currentUser.username === 'Janaa_Krishnan' || currentUser.username === 'Meghavarshine' || currentUser.username === 'Punitha') {
        setLedgerClassFilter('JV');
      } else {
        setLedgerClassFilter('ALL');
      }
    }
  }, [currentUser, apiBase]);

  const getHeaderDateRange = () => {
    const today = dayjs();
    if (recentPeriod) {
      if (recentPeriod === 'Last 7 Days') {
        const start = today.subtract(6, 'day').format('DD MMM YYYY');
        const end = today.format('DD MMM YYYY');
        return `${start} - ${end}`;
      }
      if (recentPeriod === 'This Month') {
        const start = today.startOf('month').format('DD MMM YYYY');
        const end = today.endOf('month').format('DD MMM YYYY');
        return `${start} - ${end}`;
      }
      const start = today.startOf('month').format('DD MMM YYYY');
      const end = today.endOf('month').format('DD MMM YYYY');
      return `${start} - ${end}`;
    }
    const start = today.startOf('month').format('DD MMM YYYY');
    const end = today.endOf('month').format('DD MMM YYYY');
    return `${start} - ${end}`;
  };

  const isStrictJVOnly = currentUser && (
    currentUser.username === 'Janaa_Krishnan' || 
    currentUser.username === 'Meghavarshine' || 
    currentUser.username === 'Punitha'
  );

  // Calculate customer balance from ledger transactions (matches what ledger shows):
  // openingBalance + sum(sales incl. freight+unloading) - sum(receipts) - sum(discounts)
  const getCustomerBalance = (cust, classFilter = null) => {
    const custSales = sales.filter(s =>
      s.customerId === cust.key &&
      (classFilter === null || s.classification === classFilter)
    );
    const totalSalesWithFU = custSales.reduce((sum, s) => {
      const fRate = parseFloat(s.freightRate || 0);
      const uRate = parseFloat(s.unloadingRate || 0);
      const bags = parseInt(s.qtyBags || 0);
      return sum + (s.amount || 0) + bags * (fRate + uRate);
    }, 0);
    const totalReceipts = receipts
      .filter(r => r.customerId === cust.key && (classFilter === null || r.classification === classFilter))
      .reduce((sum, r) => sum + (r.amount || 0), 0);
    const totalDiscounts = discounts
      .filter(d => d.customerId === cust.key && (classFilter === null || d.classification === classFilter))
      .reduce((sum, d) => sum + (d.discountVal || 0), 0);
    return (cust.openingBalance || 0) + totalSalesWithFU - totalReceipts - totalDiscounts;
  };

  // Calculate supplier balance from ledger transactions (matches what ledger shows):
  // openingBalance + sum(purchases) - sum(payments) - sum(discounts)
  const getSupplierBalance = (supplier, classFilter = null) => {
    const totalPurchases = purchases
      .filter(p => p.sellerId === supplier.key && (classFilter === null || p.classification === classFilter))
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalPayments = sellerPayments
      .filter(sp => sp.sellerId === supplier.key)
      .reduce((sum, sp) => sum + (sp.amount || 0), 0);
    const totalDiscounts = discounts
      .filter(d => d.seller === supplier.name && (classFilter === null || d.classification === classFilter))
      .reduce((sum, d) => sum + (parseFloat(d.discountVal) || 0), 0);
    return (supplier.openingBalance || 0) + totalPurchases - totalPayments - totalDiscounts;
  };

  // Keep legacy JV-only helpers for backward compatibility
  const getCustomerBalanceJV = (cust) => getCustomerBalance(cust, 'JV');
  const getSupplierBalanceJV = (supplier) => getSupplierBalance(supplier, 'JV');

  const activeCustomers = customers.map(c => ({
    ...c,
    balance: isStrictJVOnly ? getCustomerBalance(c, 'JV') : getCustomerBalance(c, null)
  }));

  const activeSellers = sellers.map(s => ({
    ...s,
    balance: isStrictJVOnly ? getSupplierBalance(s, 'JV') : getSupplierBalance(s, null)
  }));

  const activeSales = isStrictJVOnly ? sales.filter(s => s.classification === 'JV') : sales;
  const activePurchases = isStrictJVOnly ? purchases.filter(p => p.classification === 'JV') : purchases;
  const activeReceipts = isStrictJVOnly ? receipts.filter(r => r.classification === 'JV') : receipts;
  const activeDiscounts = isStrictJVOnly ? discounts.filter(d => d.classification === 'JV') : discounts;

  // Search Filters
  const filteredCustomersList = (activeCustomers || []).filter(c =>
    c && (
      (c.name || '').toLowerCase().includes((searchCustomers || '').toLowerCase()) ||
      (c.code || '').toLowerCase().includes((searchCustomers || '').toLowerCase()) ||
      (c.phone || '').toLowerCase().includes((searchCustomers || '').toLowerCase()) ||
      (c.salespersonName || '').toLowerCase().includes((searchCustomers || '').toLowerCase())
    )
  );

  const filteredSellersList = (activeSellers || []).filter(s =>
    s && (
      (s.name || '').toLowerCase().includes((searchSellers || '').toLowerCase()) ||
      (s.code || '').toLowerCase().includes((searchSellers || '').toLowerCase()) ||
      (s.phone || '').toLowerCase().includes((searchSellers || '').toLowerCase()) ||
      (s.address || '').toLowerCase().includes((searchSellers || '').toLowerCase())
    )
  );

  const filteredBrandsList = (brands || []).filter(b =>
    b && (
      (b.name || '').toLowerCase().includes((searchBrands || '').toLowerCase()) ||
      (b.billCode || '').toLowerCase().includes((searchBrands || '').toLowerCase())
    )
  );

  const filteredProductsList = (products || []).filter(p =>
    p && (
      (p.brand || '').toLowerCase().includes((searchProducts || '').toLowerCase()) ||
      (p.type || '').toLowerCase().includes((searchProducts || '').toLowerCase()) ||
      (p.hsnCode || '').toLowerCase().includes((searchProducts || '').toLowerCase())
    )
  );

  const filteredBanksList = (bankAccounts || []).filter(b =>
    b && (
      (b.accountName || '').toLowerCase().includes((searchBanks || '').toLowerCase()) ||
      (b.bankName || '').toLowerCase().includes((searchBanks || '').toLowerCase()) ||
      (b.accountNo || '').toLowerCase().includes((searchBanks || '').toLowerCase())
    )
  );

  const filteredPurchasesList = (activePurchases || []).filter(p => {
    if (!p) return false;
    const matchesSearch = (
      (p.invoiceNo || '').toLowerCase().includes((searchPurchases || '').toLowerCase()) ||
      (p.entryNo || '').toLowerCase().includes((searchPurchases || '').toLowerCase()) ||
      (p.seller || '').toLowerCase().includes((searchPurchases || '').toLowerCase()) ||
      (p.brand || '').toLowerCase().includes((searchPurchases || '').toLowerCase()) ||
      (p.type || '').toLowerCase().includes((searchPurchases || '').toLowerCase()) ||
      (p.vehicleNo || '').toLowerCase().includes((searchPurchases || '').toLowerCase()) ||
      (p.despatchFrom || '').toLowerCase().includes((searchPurchases || '').toLowerCase())
    );
    if (!matchesSearch) return false;
    if (purchaseDateRange && purchaseDateRange[0] && purchaseDateRange[1]) {
      const pDate = dayjs(p.date);
      const startDate = purchaseDateRange[0].startOf('day');
      const endDate = purchaseDateRange[1].endOf('day');
      return (pDate.isAfter(startDate) || pDate.isSame(startDate)) && 
             (pDate.isBefore(endDate) || pDate.isSame(endDate));
    }
    return true;
  });

  const filteredSalesList = (activeSales || []).filter(s => {
    if (!s) return false;
    const matchesSearch = (
      (s.entryNo || '').toLowerCase().includes((searchSales || '').toLowerCase()) ||
      (s.customer || '').toLowerCase().includes((searchSales || '').toLowerCase()) ||
      (s.brand || '').toLowerCase().includes((searchSales || '').toLowerCase()) ||
      (s.type || '').toLowerCase().includes((searchSales || '').toLowerCase()) ||
      (s.vehicleNo || '').toLowerCase().includes((searchSales || '').toLowerCase()) ||
      (s.despatchFrom || '').toLowerCase().includes((searchSales || '').toLowerCase()) ||
      (s.salespersonName || '').toLowerCase().includes((searchSales || '').toLowerCase())
    );
    if (!matchesSearch) return false;
    if (salesDateRange && salesDateRange[0] && salesDateRange[1]) {
      const sDate = dayjs(s.date);
      const startDate = salesDateRange[0].startOf('day');
      const endDate = salesDateRange[1].endOf('day');
      return (sDate.isAfter(startDate) || sDate.isSame(startDate)) && 
             (sDate.isBefore(endDate) || sDate.isSame(endDate));
    }
    return true;
  });

  const filteredReceiptsList = (activeReceipts || []).filter(r => {
    if (!r) return false;
    const matchesSearch = (
      (r.receiptNo || '').toLowerCase().includes((searchReceipts || '').toLowerCase()) ||
      (r.customer || '').toLowerCase().includes((searchReceipts || '').toLowerCase()) ||
      (r.mode || '').toLowerCase().includes((searchReceipts || '').toLowerCase()) ||
      (r.bankName || '').toLowerCase().includes((searchReceipts || '').toLowerCase()) ||
      (r.reference || '').toLowerCase().includes((searchReceipts || '').toLowerCase())
    );
    if (!matchesSearch) return false;
    if (receiptDateRange && receiptDateRange[0] && receiptDateRange[1]) {
      const rDate = dayjs(r.date);
      const startDate = receiptDateRange[0].startOf('day');
      const endDate = receiptDateRange[1].endOf('day');
      return (rDate.isAfter(startDate) || rDate.isSame(startDate)) && 
             (rDate.isBefore(endDate) || rDate.isSame(endDate));
    }
    return true;
  });

  const filteredSellerPaymentsList = (sellerPayments || []).filter(p => {
    if (!p) return false;
    const matchesSearch = (
      (p.paymentNo || '').toLowerCase().includes((searchSellerPayments || '').toLowerCase()) ||
      (p.seller || '').toLowerCase().includes((searchSellerPayments || '').toLowerCase()) ||
      (p.mode || '').toLowerCase().includes((searchSellerPayments || '').toLowerCase()) ||
      (p.bankDetails || '').toLowerCase().includes((searchSellerPayments || '').toLowerCase()) ||
      (p.reference || '').toLowerCase().includes((searchSellerPayments || '').toLowerCase())
    );
    if (!matchesSearch) return false;
    if (paymentDateRange && paymentDateRange[0] && paymentDateRange[1]) {
      const pDate = dayjs(p.date);
      const startDate = paymentDateRange[0].startOf('day');
      const endDate = paymentDateRange[1].endOf('day');
      return (pDate.isAfter(startDate) || pDate.isSame(startDate)) && 
             (pDate.isBefore(endDate) || pDate.isSame(endDate));
    }
    return true;
  });

  const filteredDiscountsList = (activeDiscounts || []).filter(d => {
    if (!d) return false;
    const matchesSearch = (
      (d.name || '').toLowerCase().includes((searchDiscounts || '').toLowerCase()) ||
      (d.seller || '').toLowerCase().includes((searchDiscounts || '').toLowerCase())
    );
    if (!matchesSearch) return false;
    if (discountDateRange && discountDateRange[0] && discountDateRange[1]) {
      const dFrom = dayjs(d.fromDate);
      const dTo = dayjs(d.toDate);
      const startDate = discountDateRange[0].startOf('day');
      const endDate = discountDateRange[1].endOf('day');
      return (dFrom.isBefore(endDate) || dFrom.isSame(endDate)) && 
             (dTo.isAfter(startDate) || dTo.isSame(startDate));
    }
    return true;
  });

  const filteredFreightList = (activeSales || []).filter(s =>
    s && (
      (s.entryNo || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.customer || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.brand || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.type || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.vehicleNo || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.despatchFrom || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.salespersonName || '').toLowerCase().includes((searchFreight || '').toLowerCase()) ||
      (s.addedBy || '').toLowerCase().includes((searchFreight || '').toLowerCase())
    )
  );

  const filteredAuditLogsList = (auditLogs || []).filter(log => {
    if (!searchAuditLogs) return true;
    const q = searchAuditLogs.toLowerCase();
    let opStr = 'Staff';
    if (log.user) {
      opStr = `${log.user.name} ${log.user.username} ${log.user.role}`;
    }
    const timeStr = log.timestamp ? dayjs(log.timestamp).format('DD-MM-YYYY hh:mm:ss A') : '';
    return (log.action || '').toLowerCase().includes(q) ||
           (log.details || '').toLowerCase().includes(q) ||
           opStr.toLowerCase().includes(q) ||
           timeStr.toLowerCase().includes(q);
  });

  const alertCustomers = activeCustomers.filter(c => (c.balance || 0) > (c.creditLimit || 0));
  const alertSellers = activeSellers.filter(s => (s.balance || 0) > 100000);
  const totalSales = activeSales.reduce((a, c) => a + (c.amount || 0), 0);
  const totalCollections = activeReceipts.reduce((a, c) => a + (c.amount || 0), 0);
  
  const formatDashboardValue = (val, fallback = 9999) => {
    if (val === undefined || val === null || isNaN(val) || val === '') {
      return fallback;
    }
    return val;
  };

  const totalCustomerOutstanding = formatDashboardValue(activeCustomers.reduce((a, c) => a + (c.balance || 0), 0));
  const totalSellerOutstanding = formatDashboardValue(activeSellers.reduce((a, c) => a + (c.balance || 0), 0));

  // Today's Sales vs Purchases
  const todayStr = dayjs().format('YYYY-MM-DD');
  const todaySalesAmount = activeSales.filter(s => (s.date || '').startsWith(todayStr)).reduce((sum, s) => sum + (s.amount || 0), 0);
  const todayPurchasesAmount = activePurchases.filter(p => (p.date || '').startsWith(todayStr)).reduce((sum, p) => sum + (p.amount || 0), 0);

  // Top 3 customers by outstanding
  const top3Customers = [...activeCustomers]
    .filter(c => (c.balance || 0) > 0)
    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
    .slice(0, 3);
  const totalCashReceipts = activeReceipts.filter(r => r.mode === 'Cash').reduce((a, c) => a + (c.amount || 0), 0);

  const dashInRange = (dateStr) => {
    if (!dateStr) return false;
    const dateOnlyStr = String(dateStr).split('T')[0];
    if (dashFilterMode === 'all') return true;
    if (dashFilterMode === 'today') {
      return dateOnlyStr === dayjs().format('YYYY-MM-DD');
    }
    if (dashFilterMode === 'day') {
      if (!dashFilterDay) return true;
      return dateOnlyStr === dashFilterDay.format('YYYY-MM-DD');
    }
    if (dashFilterMode === 'range') {
      if (!dashFilterRange || !dashFilterRange[0] || !dashFilterRange[1]) return true;
      // Safe string comparison — no dayjs plugins needed
      const startStr = dashFilterRange[0].format('YYYY-MM-DD');
      const endStr   = dashFilterRange[1].format('YYYY-MM-DD');
      return dateOnlyStr >= startStr && dateOnlyStr <= endStr;
    }
    return true;
  };

  const periodSales = activeSales.filter(s => dashInRange(s.date));
  const periodSalesAmount = formatDashboardValue(periodSales.reduce((sum, s) => sum + (s.amount || 0), 0));
  const periodBagsSold = formatDashboardValue(periodSales.reduce((sum, s) => sum + (s.qtyBags || 0), 0));
  const periodTonsSold = formatDashboardValue(periodSales.reduce((sum, s) => sum + (s.qtyTons || 0), 0));

  const periodPurchases = activePurchases.filter(p => dashInRange(p.date));
  const periodPurchasesAmount = formatDashboardValue(periodPurchases.reduce((sum, p) => sum + (p.amount || 0), 0));
  const periodBagsPurchased = formatDashboardValue(periodPurchases.reduce((sum, p) => sum + (p.qtyBags || 0), 0));
  const periodTonsPurchased = formatDashboardValue(periodPurchases.reduce((sum, p) => sum + (p.qtyTons || 0), 0));

  const periodCollections = formatDashboardValue(activeReceipts.filter(r => dashInRange(r.date)).reduce((sum, r) => sum + (r.amount || 0), 0));
  const activePayments = isStrictJVOnly ? sellerPayments.filter(sp => sp.classification === 'JV') : sellerPayments;
  const periodPayments = formatDashboardValue(activePayments.filter(sp => dashInRange(sp.date)).reduce((sum, sp) => sum + (sp.amount || 0), 0));

  // Dynamic cost-of-goods-sold and profit calculations (strictly selected period only)
  const getPeriodProfit = () => {
    const costTotals = {};
    periodPurchases.forEach(purch => {
      const key = `${(purch.brand || '').trim().toLowerCase()}_${(purch.type || '').trim().toLowerCase()}`;
      if (!costTotals[key]) costTotals[key] = { bags: 0, cost: 0 };
      const bags = parseFloat(purch.qtyBags || 0);
      const amt = parseFloat(
        purch.discountedAmount !== undefined && purch.discountedAmount !== null
          ? purch.discountedAmount
          : purch.amount || 0
      );
      costTotals[key].bags += bags;
      costTotals[key].cost += amt;
    });

    const costMap = {};
    Object.keys(costTotals).forEach(key => {
      costMap[key] = costTotals[key].bags > 0 ? costTotals[key].cost / costTotals[key].bags : null;
    });

    let revenue = 0;
    let cost = 0;
    let profit = 0;
    let hasCostedRows = false;
    const missingSet = new Set();

    periodSales.forEach(s => {
      const brandLabel = `${s.brand || 'N/A'} - ${s.type || 'N/A'}`;
      const brandKey = `${(s.brand || '').trim().toLowerCase()}_${(s.type || '').trim().toLowerCase()}`;
      const cRate = costMap[brandKey];
      const saleAmt = parseFloat(s.amount || 0);
      const qty = parseFloat(s.qtyBags || 0);

      revenue += saleAmt;
      if (cRate === null || cRate === undefined) {
        missingSet.add(brandLabel);
        return;
      }

      hasCostedRows = true;
      const saleCost = qty * cRate;
      cost += saleCost;
      profit += (saleAmt - saleCost);
    });

    return {
      revenue: parseFloat(revenue.toFixed(2)),
      cost: hasCostedRows ? parseFloat(cost.toFixed(2)) : null,
      profit: hasCostedRows ? parseFloat(profit.toFixed(2)) : null,
      salesCount: periodSales.length,
      purchasesCount: periodPurchases.length,
      missingPurchaseProducts: Array.from(missingSet),
      hasCostedRows
    };
  };

  const periodProfitStats = getPeriodProfit();
  const periodProfit = periodProfitStats.profit !== null ? periodProfitStats.profit : null;

  // Global search logic
  React.useEffect(() => {
    if (!globalSearch || globalSearch.trim().length < 2) {
      setGlobalSearchResults([]);
      return;
    }
    const q = globalSearch.toLowerCase();
    const results = [];
    activeSales.forEach(s => {
      if ((s.entryNo || '').toLowerCase().includes(q) || (s.customer || '').toLowerCase().includes(q)) {
        results.push({ type: 'Sale', label: `${s.entryNo} — ${s.customer}`, sub: `₹${(s.amount||0).toLocaleString()} on ${s.date}`, tab: '8', nav: () => { setActiveTab('8'); } });
      }
    });
    activePurchases.forEach(p => {
      if ((p.entryNo || '').toLowerCase().includes(q) || (p.invoiceNo || '').toLowerCase().includes(q) || (p.seller || '').toLowerCase().includes(q)) {
        results.push({ type: 'Purchase', label: `${p.entryNo} — ${p.seller}`, sub: `Invoice: ${p.invoiceNo || '-'} | ₹${(p.amount||0).toLocaleString()}`, tab: '9', nav: () => { setActiveTab('9'); } });
      }
    });
    activeCustomers.forEach(c => {
      if ((c.name || '').toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q) || (c.code || '').toLowerCase().includes(q)) {
        results.push({ type: 'Customer', label: c.name, sub: `Code: ${c.code || '-'} | Phone: ${c.phone || '-'}`, tab: '15', nav: () => { setSelectedLedgerCustomer(c.name); setActiveTab('15'); } });
      }
    });
    activeSellers.forEach(s => {
      if ((s.name || '').toLowerCase().includes(q) || (s.phone || '').toLowerCase().includes(q) || (s.code || '').toLowerCase().includes(q)) {
        results.push({ type: 'Supplier', label: s.name, sub: `Code: ${s.code || '-'} | Phone: ${s.phone || '-'}`, tab: '16', nav: () => { setSelectedLedgerSeller(s.name); setActiveTab('16'); } });
      }
    });
    setGlobalSearchResults(results.slice(0, 8));
  }, [globalSearch]);

  // Backup reminder auto-popup (after 6pm if not dismissed today)
  React.useEffect(() => {
    const checkReminder = () => {
      const now = new Date();
      const hour = now.getHours();
      const dismissKey = `backup_dismissed_${dayjs().format('YYYY-MM-DD')}`;
      const alreadyDismissed = localStorage.getItem(dismissKey) === 'true';
      if (hour >= 18 && !alreadyDismissed) {
        setShowBackupReminder(true);
      }
    };
    checkReminder();
    const interval = setInterval(checkReminder, 60000);
    return () => clearInterval(interval);
  }, []);

  const dismissBackupReminder = () => {
    const dismissKey = `backup_dismissed_${dayjs().format('YYYY-MM-DD')}`;
    localStorage.setItem(dismissKey, 'true');
    setShowBackupReminder(false);
    setBackupDismissedToday(true);
  };

  // 1. Sales vs Collections Trend
  let daysArray = [];
  if (dashFilterMode === 'range' && dashFilterRange && dashFilterRange[0] && dashFilterRange[1]) {
    let start = dashFilterRange[0];
    let end = dashFilterRange[1];
    let diff = end.diff(start, 'day');
    if (diff > 30) {
      start = end.subtract(30, 'day');
      diff = 30;
    }
    for (let i = 0; i <= diff; i++) {
      daysArray.push(start.add(i, 'day'));
    }
  } else {
    for (let i = 0; i < 7; i++) {
      daysArray.push(dayjs().subtract(6 - i, 'day'));
    }
  }

  const dashboardTrendData = daysArray.map(d => {
    const dStr = d.format('YYYY-MM-DD');
    const label = d.format('DD MMM');
    const sAmt = activeSales.filter(s => s.date === dStr || (s.date || '').startsWith(dStr)).reduce((sum, s) => sum + (s.amount || 0), 0);
    const cAmt = activeReceipts.filter(r => r.date === dStr || (r.date || '').startsWith(dStr)).reduce((sum, r) => sum + (r.amount || 0), 0);
    return { date: label, Sales: sAmt, Collections: cAmt };
  });

  // 2. Brand-wise Sales (Bags)
  const brandSalesMap = {};
  periodSales.forEach(s => {
    const bName = s.brand || 'N/A';
    brandSalesMap[bName] = (brandSalesMap[bName] || 0) + (s.qtyBags || 0);
  });
  const dashboardBrandData = Object.keys(brandSalesMap).map(name => ({
    name,
    Bags: brandSalesMap[name]
  })).sort((a, b) => b.Bags - a.Bags).slice(0, 5);

  // 3. AA vs JV Sales Share
  const jvAmt = periodSales.filter(s => s.classification === 'JV').reduce((sum, s) => sum + (s.amount || 0), 0);
  const aaAmtVal = periodSales.filter(s => s.classification === 'AA').reduce((sum, s) => sum + (s.amount || 0), 0);
  const dashboardClassData = [
    { name: 'JV Book (Audit)', value: jvAmt },
    { name: 'AA Book (Estimates)', value: aaAmtVal }
  ];

  // 3a. Month-on-Month Sales Performance (Last 6 Months)
  const momSalesMap = {};
  for (let i = 5; i >= 0; i--) {
    const m = dayjs().subtract(i, 'month');
    momSalesMap[m.format('MMM YYYY')] = 0;
  }
  activeSales.forEach(s => {
    if (s.date) {
      const mStr = dayjs(s.date).format('MMM YYYY');
      if (momSalesMap[mStr] !== undefined) {
        momSalesMap[mStr] += (s.amount || 0);
      }
    }
  });
  const momSalesData = Object.keys(momSalesMap).map(month => ({
    month,
    Revenue: momSalesMap[month]
  }));

  // 3b. Pie chart of all selling Brands
  const brandPieMap = {};
  activeSales.forEach(s => {
    const bName = s.brand || 'N/A';
    brandPieMap[bName] = (brandPieMap[bName] || 0) + (s.qtyBags || 0);
  });
  const brandPieData = Object.keys(brandPieMap).map(name => ({
    name,
    value: brandPieMap[name]
  })).sort((a, b) => b.value - a.value).filter(item => item.value > 0);

  // 3c. Weekly cash inflow vs outflow comparison (Last 4 Weeks)
  const weeklyCashData = [];
  for (let i = 3; i >= 0; i--) {
    const startOfWeek = dayjs().subtract(i, 'week').startOf('week');
    const endOfWeek = dayjs().subtract(i, 'week').endOf('week');
    const label = `Wk -${i} (${startOfWeek.format('DD/MM')})`;
    
    const inflow = receipts.filter(r => {
      if (!r.date) return false;
      const d = dayjs(r.date);
      return (d.isAfter(startOfWeek) || d.isSame(startOfWeek)) && (d.isBefore(endOfWeek) || d.isSame(endOfWeek));
    }).reduce((sum, r) => sum + (r.amount || 0), 0);

    const outflow = sellerPayments.filter(p => {
      if (!p.date) return false;
      const d = dayjs(p.date);
      return (d.isAfter(startOfWeek) || d.isSame(startOfWeek)) && (d.isBefore(endOfWeek) || d.isSame(endOfWeek));
    }).reduce((sum, p) => sum + (p.amount || 0), 0);

    weeklyCashData.push({
      week: label,
      Inflow: inflow,
      Outflow: outflow
    });
  }

  // 4. Top 5 Debtors (Customers with highest outstanding balance)
  const topDebtors = [...activeCustomers]
    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
    .slice(0, 5)
    .map(c => ({ key: c.key, name: c.name, code: c.code, balance: c.balance || 0, creditLimit: c.creditLimit || 0 }));

  // 5. Recent Activity Feed (Sales & Receipts combined within filter range)
  const dashboardRecentActivities = [
    ...activeSales.map(s => ({
      key: `sale-${s.key}`,
      type: 'Sale',
      desc: `Invoice #${s.entryNo} created for ${s.customer} (${s.qtyBags} bags of ${s.brand})`,
      amount: s.amount,
      date: s.date,
      time: s.createdAt ? dayjs(s.createdAt).format('hh:mm A') : '',
      user: s.addedBy || 'Staff',
      color: '#1890ff'
    })),
    ...activeReceipts.map(r => ({
      key: `receipt-${r.key}`,
      type: 'Receipt',
      desc: `Receipt issued for ${r.customer} via ${r.mode} (${r.reference ? `Ref: ${r.reference}` : 'No Ref'})`,
      amount: r.amount,
      date: r.date,
      time: r.createdAt ? dayjs(r.createdAt).format('hh:mm A') : '',
      user: r.addedBy || 'Staff',
      color: '#52c41a'
    }))
  ]
    .filter(act => dashInRange(act.date))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const getCustomerLedgerData = (custName) => {
    const cust = activeCustomers.find(c => c.name === custName);
    if (!cust) return [];
    const transactions = [];
    transactions.push({
      date: '2026-07-01',
      voucherType: 'Opening Balance',
      desc: 'To Opening Balance',
      type: 'JV',
      qtyBags: 0,
      priceBag: 0,
      debit: cust.openingBalance > 0 ? cust.openingBalance : 0,
      credit: cust.openingBalance < 0 ? Math.abs(cust.openingBalance) : 0,
      reference: '—',
      isOpening: true
    });
    activeSales.filter(s => s.customer === custName).forEach(s => {
      const fRate = parseFloat(s.freightRate || 0);
      const uRate = parseFloat(s.unloadingRate || 0);
      const invoiceBagsAmount = s.qtyBags * s.rate;
      const totalAmtWithFU = invoiceBagsAmount + (s.qtyBags * fRate) + (s.qtyBags * uRate);

      transactions.push({
        date: s.date,
        voucherType: 'Sales Invoice',
        desc: `Invoice for ${s.brand} ${s.type}${fRate > 0 || uRate > 0 ? ` (Freight: ₹${fRate}/bag, Unloading: ₹${uRate}/bag)` : ''}`,
        type: s.classification,
        qtyBags: s.qtyBags,
        priceBag: s.rate,
        debit: totalAmtWithFU,
        credit: 0,
        reference: s.remarks || ''
      });
    });
    activeReceipts.filter(r => r.customer === custName).forEach(r => {
      transactions.push({
        date: r.date,
        voucherType: 'Receipt',
        desc: `Payment Received - ${r.mode}`,
        type: r.classification,
        qtyBags: 0,
        priceBag: 0,
        debit: 0,
        credit: r.amount,
        reference: r.reference || ''
      });
    });
    transactions.sort((a, b) => a.date.localeCompare(b.date));
    return transactions;
  };

  const getSellerLedgerData = (sellerName) => {
    const sel = activeSellers.find(s => s.name === sellerName);
    if (!sel) return [];
    const transactions = [];
    
    const oBal = parseFloat(sel.openingBalance || 0);
    transactions.push({
      date: '2026-07-01',
      voucherType: 'Opening Balance',
      desc: 'Opening Balance',
      type: 'JV',
      qtyBags: 0,
      priceBag: 0,
      debit: oBal < 0 ? Math.abs(oBal) : 0,
      credit: oBal > 0 ? oBal : 0,
      reference: '—',
      isOpening: true
    });

    activePurchases.filter(p => p.seller === sellerName).forEach(p => {
      transactions.push({
        date: p.date,
        voucherType: 'Purchase Bill',
        desc: `Purchase of ${p.brand} ${p.type}`,
        type: p.classification,
        qtyBags: p.qtyBags,
        priceBag: p.costRate,
        debit: 0,
        credit: p.amount,
        reference: p.remarks || ''
      });
    });

    sellerPayments.filter(sp => sp.seller === sellerName).forEach(sp => {
      transactions.push({
        date: sp.date,
        voucherType: 'Payment',
        desc: `Supplier Payment (${sp.mode})`,
        type: 'JV',
        qtyBags: 0,
        priceBag: 0,
        debit: sp.amount,
        credit: 0,
        reference: sp.reference || ''
      });
    });

    activeDiscounts.filter(d => d.seller === sellerName).forEach(d => {
      transactions.push({
        date: d.fromDate,
        voucherType: 'Journal',
        desc: `Discount - ${d.name}`,
        type: 'JV',
        qtyBags: 0,
        priceBag: 0,
        debit: parseFloat(d.discountVal),
        credit: 0,
        reference: '—'
      });
    });

    transactions.sort((a, b) => a.date.localeCompare(b.date));
    return transactions;
  };

  const getCustomerOutstandingAsOf = (custName, targetDateStr) => {
    const cust = activeCustomers.find(c => c.name === custName);
    if (!cust) return 0;
    const ledger = getCustomerLedgerData(custName);
    let bal = 0;
    ledger.forEach(t => {
      if (t.isOpening || t.date <= targetDateStr) {
        bal += (t.debit || 0) - (t.credit || 0);
      }
    });
    return bal;
  };

  const getSellerOutstandingAsOf = (sellerName, targetDateStr) => {
    const sel = activeSellers.find(s => s.name === sellerName);
    if (!sel) return 0;
    const ledger = getSellerLedgerData(sellerName);
    let bal = 0;
    ledger.forEach(t => {
      if (t.isOpening || t.date <= targetDateStr) {
        bal += (t.credit || 0) - (t.debit || 0);
      }
    });
    return bal;
  };

  const getCustomerLedgerDataFiltered = (custName) => {
    const data = getCustomerLedgerData(custName);
    
    let classFiltered = data;
    if (ledgerClassFilter !== 'ALL') {
      classFiltered = data.filter(t => t.isOpening || t.type === ledgerClassFilter);
    }
    
    let start = null;
    let end = null;
    if (ledgerDateRange && ledgerDateRange[0] && ledgerDateRange[1]) {
      start = ledgerDateRange[0].format('YYYY-MM-DD');
      end = ledgerDateRange[1].format('YYYY-MM-DD');
    }
    
    let openingBal = 0;
    const transactionsInPeriod = [];
    
    classFiltered.forEach(t => {
      if (t.isOpening) {
        openingBal += (t.debit || 0) - (t.credit || 0);
      } else if (start && t.date < start) {
        openingBal += (t.debit || 0) - (t.credit || 0);
      } else if (!start || (t.date >= start && (!end || t.date <= end))) {
        transactionsInPeriod.push(t);
      }
    });
    
    const displayTransactions = [];
    displayTransactions.push({
      date: start || '2026-07-01',
      voucherType: 'Opening Balance',
      desc: 'To Opening Balance',
      type: 'JV',
      qtyBags: 0,
      priceBag: 0,
      debit: openingBal > 0 ? openingBal : 0,
      credit: openingBal < 0 ? Math.abs(openingBal) : 0,
      reference: '—',
      isOpening: true
    });
    
    displayTransactions.push(...transactionsInPeriod);
    
    let bal = 0;
    return displayTransactions.map(t => {
      const displayDesc = t.qtyBags > 0 ? `${t.desc} - ${t.qtyBags} Bags` : t.desc;
      
      if (t.isOpening) {
        bal = (t.debit || 0) - (t.credit || 0);
      } else {
        bal = bal + (t.debit || 0) - (t.credit || 0);
      }
      
      return {
        ...t,
        desc: displayDesc,
        bal
      };
    });
  };

  const getSupplierLedgerDataFiltered = (sellerName) => {
    const data = getSellerLedgerData(sellerName);
    
    let classFiltered = data;
    if (ledgerClassFilter !== 'ALL') {
      classFiltered = data.filter(t => t.isOpening || t.type === ledgerClassFilter);
    }
    
    let start = null;
    let end = null;
    if (ledgerDateRange && ledgerDateRange[0] && ledgerDateRange[1]) {
      start = ledgerDateRange[0].format('YYYY-MM-DD');
      end = ledgerDateRange[1].format('YYYY-MM-DD');
    }
    
    let openingBal = 0;
    const transactionsInPeriod = [];
    
    classFiltered.forEach(t => {
      if (t.isOpening) {
        openingBal += (t.credit || 0) - (t.debit || 0);
      } else if (start && t.date < start) {
        openingBal += (t.credit || 0) - (t.debit || 0);
      } else if (!start || (t.date >= start && (!end || t.date <= end))) {
        transactionsInPeriod.push(t);
      }
    });
    
    const displayTransactions = [];
    displayTransactions.push({
      date: start || '2026-07-01',
      voucherType: 'Opening Balance',
      desc: 'Opening Balance',
      type: 'JV',
      qtyBags: 0,
      priceBag: 0,
      debit: openingBal < 0 ? Math.abs(openingBal) : 0,
      credit: openingBal > 0 ? openingBal : 0,
      reference: '—',
      isOpening: true
    });
    
    displayTransactions.push(...transactionsInPeriod);
    
    let bal = 0;
    return displayTransactions.map(t => {
      const displayDesc = t.qtyBags > 0 ? `${t.desc} - ${t.qtyBags} Bags` : t.desc;
      
      if (t.isOpening) {
        bal = (t.credit || 0) - (t.debit || 0);
      } else {
        bal = bal + (t.credit || 0) - (t.debit || 0);
      }
      
      return {
        ...t,
        desc: displayDesc,
        bal
      };
    });
  };

  const getLedgerSummary = (filteredData, isCustomer) => {
    let openingBalance = 0;
    let totalDebit = 0;
    let totalCredit = 0;
    let closingBalance = 0;

    const openingItem = filteredData.find(t => t.isOpening);
    if (openingItem) {
      if (isCustomer) {
        openingBalance = (openingItem.debit || 0) - (openingItem.credit || 0);
      } else {
        openingBalance = (openingItem.credit || 0) - (openingItem.debit || 0);
      }
    }

    filteredData.forEach(t => {
      if (!t.isOpening) {
        totalDebit += t.debit || 0;
        totalCredit += t.credit || 0;
      }
    });

    if (isCustomer) {
      closingBalance = openingBalance + totalDebit - totalCredit;
      return {
        openingBalance,
        totalSales: totalDebit,
        totalReceipts: totalCredit,
        closingBalance
      };
    } else {
      closingBalance = openingBalance + totalCredit - totalDebit;
      return {
        openingBalance,
        totalPurchases: totalCredit,
        totalPayments: totalDebit,
        closingBalance
      };
    }
  };

  const getProfitData = (
    filterMode = plFilterMode,
    range = plDateRange,
    day = plDay,
    month = plMonth,
    year = plYear,
    tillDate = plTillDate,
    brand = plBrand
  ) => {
    const normalizeDateStr = (d) => (d ? String(d).split('T')[0] : '');

    const inSelectedPeriod = (dateStr) => {
      const d = normalizeDateStr(dateStr);
      if (!d) return false;
      if (filterMode === 'range') {
        if (!range || !range[0] || !range[1]) return true;
        const start = range[0].format('YYYY-MM-DD');
        const end = range[1].format('YYYY-MM-DD');
        return d >= start && d <= end;
      }
      if (filterMode === 'day' && day) {
        return d === day.format('YYYY-MM-DD');
      }
      if (filterMode === 'month' && month) {
        const monthStart = month.startOf('month').format('YYYY-MM-DD');
        const monthEnd = month.endOf('month').format('YYYY-MM-DD');
        return d >= monthStart && d <= monthEnd;
      }
      if (filterMode === 'year' && year) {
        const yearStart = year.startOf('year').format('YYYY-MM-DD');
        const yearEnd = year.endOf('year').format('YYYY-MM-DD');
        return d >= yearStart && d <= yearEnd;
      }
      if (filterMode === 'upto' && tillDate) {
        return d <= tillDate.format('YYYY-MM-DD');
      }
      return true;
    };

    const matchesBrand = (rec) => {
      if (!brand || brand === 'All') return true;
      return (rec.brand || '').trim().toLowerCase() === brand.trim().toLowerCase();
    };

    // 1. Filter BOTH sales AND purchases strictly by selected date criteria & brand
    const filteredSales = activeSales.filter(s => inSelectedPeriod(s.date) && matchesBrand(s));
    const filteredPurchases = activePurchases.filter(p => inSelectedPeriod(p.date) && matchesBrand(p));

    // 2. Calculate weighted average purchase cost per bag strictly from purchases in this selected period
    const costTotals = {};
    filteredPurchases.forEach(purch => {
      const key = `${(purch.brand || '').trim().toLowerCase()}_${(purch.type || '').trim().toLowerCase()}`;
      if (!costTotals[key]) costTotals[key] = { bags: 0, cost: 0 };
      const qty = parseFloat(purch.qtyBags || 0);
      const amt = parseFloat(
        purch.discountedAmount !== undefined && purch.discountedAmount !== null
          ? purch.discountedAmount
          : purch.amount || 0
      );
      costTotals[key].bags += qty;
      costTotals[key].cost += amt;
    });

    const costMap = {};
    Object.keys(costTotals).forEach(key => {
      costMap[key] = costTotals[key].bags > 0 ? (costTotals[key].cost / costTotals[key].bags) : null;
    });

    let totalRevenue = 0;
    let totalCalculatedRevenue = 0;
    let totalCost = 0;
    let totalProfit = 0;
    let totalBagsSold = 0;
    let totalBagsPurchased = 0;
    let hasCostedRows = false;
    const missingPurchaseProductsSet = new Set();

    filteredPurchases.forEach(purch => {
      totalBagsPurchased += parseFloat(purch.qtyBags || 0);
    });

    const items = filteredSales.map(sale => {
      const brandName = sale.brand || 'N/A';
      const typeName = sale.type || 'N/A';
      const brandKey = `${brandName.trim().toLowerCase()}_${typeName.trim().toLowerCase()}`;
      const purchaseCostRate = costMap[brandKey];

      const saleRevenue = parseFloat(sale.amount || 0);
      const qtyBags = parseFloat(sale.qtyBags || 0);
      const saleRate = parseFloat(sale.rate || 0);

      totalRevenue += saleRevenue;
      totalBagsSold += qtyBags;

      if (purchaseCostRate === null || purchaseCostRate === undefined) {
        missingPurchaseProductsSet.add(`${brandName} - ${typeName}`);
        return {
          key: sale.key,
          entryNo: sale.entryNo,
          date: normalizeDateStr(sale.date),
          customer: sale.customer,
          brand: brandName,
          type: typeName,
          qtyBags,
          rate: parseFloat(saleRate.toFixed(2)),
          purchaseCostRate: null,
          amount: parseFloat(saleRevenue.toFixed(2)),
          costAmount: null,
          profit: null,
          profitPerBag: null,
          hasPurchaseCost: false
        };
      }

      hasCostedRows = true;
      const saleCost = qtyBags * purchaseCostRate;
      const saleProfit = saleRevenue - saleCost;
      const profitPerBag = saleRate - purchaseCostRate;

      totalCalculatedRevenue += saleRevenue;
      totalCost += saleCost;
      totalProfit += saleProfit;

      return {
        key: sale.key,
        entryNo: sale.entryNo,
        date: normalizeDateStr(sale.date),
        customer: sale.customer,
        brand: brandName,
        type: typeName,
        qtyBags,
        rate: parseFloat(saleRate.toFixed(2)),
        purchaseCostRate: parseFloat(purchaseCostRate.toFixed(2)),
        amount: parseFloat(saleRevenue.toFixed(2)),
        costAmount: parseFloat(saleCost.toFixed(2)),
        profit: parseFloat(saleProfit.toFixed(2)),
        profitPerBag: parseFloat(profitPerBag.toFixed(2)),
        hasPurchaseCost: true
      };
    });

    const missingPurchaseProducts = Array.from(missingPurchaseProductsSet);
    const hasIncompleteCost = missingPurchaseProducts.length > 0;
    const avgMarginPercentage = totalCalculatedRevenue > 0 ? (totalProfit / totalCalculatedRevenue) * 100 : 0;

    return {
      items,
      salesCount: filteredSales.length,
      purchasesCount: filteredPurchases.length,
      totalBagsSold,
      totalBagsPurchased,
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      totalCalculatedRevenue: parseFloat(totalCalculatedRevenue.toFixed(2)),
      totalCost: hasCostedRows ? parseFloat(totalCost.toFixed(2)) : (filteredSales.length === 0 ? 0 : null),
      totalProfit: hasCostedRows ? parseFloat(totalProfit.toFixed(2)) : (filteredSales.length === 0 ? 0 : null),
      avgMarginPercentage: parseFloat(avgMarginPercentage.toFixed(2)),
      missingPurchaseProducts,
      hasIncompleteCost,
      hasCostedRows
    };
  };

  const shareOnWhatsApp = (phone, text) => {
    if (settings.whatsappEnabled === 'false') {
      notification.warning({ message: 'WhatsApp Sharing Disabled', description: 'Enable it in Settings to share.' });
      return;
    }
    notification.success({ message: 'WhatsApp Share Triggered', description: 'Opening WhatsApp chat...', placement: 'bottomRight' });
    const cleanPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
    const fullPhone = (cleanPhone.length === 10) ? `91${cleanPhone}` : cleanPhone;
    // whatsappOpenMode: 'app' uses whatsapp:// URI (opens installed app), 'web' uses wa.me (opens browser)
    const useWeb = settings.whatsappOpenMode === 'web';
    let url;
    if (useWeb) {
      url = fullPhone
        ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
    } else {
      url = fullPhone
        ? `whatsapp://send?phone=${fullPhone}&text=${encodeURIComponent(text)}`
        : `whatsapp://send?text=${encodeURIComponent(text)}`;
    }
    window.location.href = url;
  };

  const getHtml2PdfOptions = (elementId, filename) => {
    const canvasWidth = 1120;
    return {
      margin:       [8, 8, 8, 8],
      filename:     filename,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { 
        scale: 2, 
        useCORS: true,
        windowWidth: canvasWidth,
        scrollX: 0,
        scrollY: 0,
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById(elementId);
          if (el) {
            clonedDoc.body.style.setProperty('width', `${canvasWidth}px`, 'important');
            clonedDoc.body.style.setProperty('min-width', `${canvasWidth}px`, 'important');
            clonedDoc.body.style.setProperty('max-width', `${canvasWidth}px`, 'important');
            clonedDoc.body.style.setProperty('margin', '0', 'important');
            clonedDoc.body.style.setProperty('padding', '0', 'important');
            clonedDoc.body.style.setProperty('box-sizing', 'border-box', 'important');
            clonedDoc.body.style.setProperty('background', '#ffffff', 'important');

            let parent = el.parentElement;
            while (parent && parent.tagName !== 'BODY' && parent.tagName !== 'HTML') {
              parent.style.setProperty('width', '100%', 'important');
              parent.style.setProperty('min-width', '100%', 'important');
              parent.style.setProperty('max-width', '100%', 'important');
              parent.style.setProperty('margin', '0', 'important');
              parent.style.setProperty('padding', '0', 'important');
              parent.style.setProperty('box-sizing', 'border-box', 'important');
              parent.style.setProperty('display', 'block', 'important');
              parent.style.setProperty('transform', 'none', 'important');
              parent.style.setProperty('background', '#ffffff', 'important');
              parent = parent.parentElement;
            }

            el.style.setProperty('width', '100%', 'important');
            el.style.setProperty('max-width', '100%', 'important');
            el.style.setProperty('min-width', '100%', 'important');
            el.style.setProperty('padding', '8px 12px', 'important');
            el.style.setProperty('margin', '0', 'important');
            el.style.setProperty('box-sizing', 'border-box', 'important');
            el.style.setProperty('box-shadow', 'none', 'important');
            el.style.setProperty('border', 'none', 'important');
            el.style.setProperty('background', '#ffffff', 'important');

            const allElements = el.getElementsByTagName('*');
            for (let i = 0; i < allElements.length; i++) {
              allElements[i].style.setProperty('overflow', 'visible', 'important');
              allElements[i].style.setProperty('box-sizing', 'border-box', 'important');
            }

            const containers = el.querySelectorAll('.ant-table, .ant-table-container, .ant-table-content, .ledger-table-container');
            containers.forEach(c => {
              c.style.setProperty('width', '100%', 'important');
              c.style.setProperty('max-width', '100%', 'important');
              c.style.setProperty('min-width', '100%', 'important');
              c.style.setProperty('overflow', 'visible', 'important');
              c.style.setProperty('box-sizing', 'border-box', 'important');
            });

            const tables = el.querySelectorAll('table');
            tables.forEach(t => {
              t.style.setProperty('width', '100%', 'important');
              t.style.setProperty('max-width', '100%', 'important');
              t.style.setProperty('min-width', '100%', 'important');
              t.style.setProperty('table-layout', 'fixed', 'important');
              t.style.setProperty('box-sizing', 'border-box', 'important');
            });

            const antTables = el.querySelectorAll('.ant-table');
            antTables.forEach(t => {
              t.style.setProperty('font-size', '10px', 'important');
            });
            const cells = el.querySelectorAll('.ant-table-cell, th, td');
            cells.forEach(c => {
              c.style.setProperty('padding', '4px 6px', 'important');
              c.style.setProperty('white-space', 'normal', 'important');
              c.style.setProperty('word-break', 'break-word', 'important');
              c.style.setProperty('overflow-wrap', 'break-word', 'important');
              c.style.setProperty('box-sizing', 'border-box', 'important');
            });
            const titles = el.querySelectorAll('.ant-typography');
            titles.forEach(t => {
              if (t.tagName === 'H3' || t.tagName === 'H4' || t.tagName === 'H5') {
                t.style.setProperty('font-size', '13px', 'important');
              }
            });
            const rows = el.querySelectorAll('tr');
            rows.forEach(r => {
              r.style.setProperty('break-inside', 'avoid', 'important');
              r.style.setProperty('page-break-inside', 'avoid', 'important');
            });
          }
        }
      },
      pagebreak:    { mode: ['css', 'legacy'], avoid: 'tr' },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };
  };

  const handlePrintLedger = (name, elementId) => {
    const element = document.getElementById(elementId);
    if (!element) {
      notification.error({ message: 'Ledger element not found' });
      return;
    }

    const opt = getHtml2PdfOptions(elementId, `${name}.pdf`);

    notification.info({ 
      message: 'Generating PDF', 
      description: 'Preparing and saving report PDF...',
      placement: 'bottomRight'
    });

    if (window.electronAPI && window.electronAPI.saveAndOpenPDF) {
      html2pdf().set(opt).from(element).output('blob').then((blob) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64 = reader.result.split(',')[1];
            const res = await window.electronAPI.saveAndOpenPDF(settings.pdfExportPath || 'D:\\Amsam PDFs', `${name}.pdf`, base64);
            if (res && res.success) {
              notification.success({ 
                message: 'PDF Saved', 
                description: `Saved to ${res.filePath}. Drag and drop this file to WhatsApp!`,
                duration: 8,
                placement: 'bottomRight'
              });
            } else {
              notification.error({ 
                message: 'Failed to Save PDF', 
                description: res?.error || 'Could not write PDF to local drive.',
                placement: 'bottomRight'
              });
            }
          } catch (e) {
            console.error("Error saving PDF:", e);
            notification.error({ 
              message: 'Failed to Save PDF', 
              description: e.message || e.toString(),
              placement: 'bottomRight'
            });
          }
        };
        reader.onerror = (err) => {
          console.error("FileReader error:", err);
          notification.error({ message: 'Failed to process PDF file data.' });
        };
        reader.readAsDataURL(blob);
      }).catch(err => {
        console.error("PDF Blob Generation Error:", err);
        notification.error({ 
          message: 'Failed to generate PDF', 
          placement: 'bottomRight'
        });
      });
    } else {
      html2pdf().set(opt).from(element).save().then(() => {
        notification.success({ 
          message: 'Download Complete', 
          description: 'Ledger PDF downloaded successfully.',
          placement: 'bottomRight'
        });
      }).catch(err => {
        console.error('PDF Generation Error:', err);
        notification.error({ 
          message: 'Download Failed', 
          description: 'Failed to generate PDF. Please try again.',
          placement: 'bottomRight'
        });
      });
    }
  };

  const handleShareLedger = (name, elementId, phone, text) => {
    const element = document.getElementById(elementId);
    if (!element) {
      notification.error({ message: 'Ledger element not found' });
      return;
    }

    const opt = getHtml2PdfOptions(elementId, `${name}.pdf`);

    notification.info({ 
      message: 'Generating PDF', 
      description: 'Preparing and saving report PDF...',
      placement: 'bottomRight'
    });

    const triggerWhatsApp = () => {
      shareOnWhatsApp(phone, text);
    };

    if (window.electronAPI && window.electronAPI.saveAndOpenPDF) {
      html2pdf().set(opt).from(element).output('blob').then((blob) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64 = reader.result.split(',')[1];
            const res = await window.electronAPI.saveAndOpenPDF(settings.pdfExportPath || 'D:\\Amsam PDFs', `${name}.pdf`, base64);
            if (res && res.success) {
              notification.success({ 
                message: 'PDF Saved', 
                description: `Saved to ${res.filePath}. Opening WhatsApp...`,
                duration: 5,
                placement: 'bottomRight'
              });
              triggerWhatsApp();
            } else {
              notification.error({ 
                message: 'Failed to Save PDF', 
                description: res?.error || 'Could not write PDF to local drive.',
                placement: 'bottomRight'
              });
            }
          } catch (e) {
            console.error("Error saving PDF:", e);
            notification.error({ 
              message: 'Failed to Save PDF', 
              description: e.message || e.toString(),
              placement: 'bottomRight'
            });
          }
        };
        reader.readAsDataURL(blob);
      }).catch(err => {
        console.error("PDF Blob Generation Error:", err);
        notification.error({ 
          message: 'Failed to generate PDF', 
          placement: 'bottomRight'
        });
      });
    } else {
      html2pdf().set(opt).from(element).save().then(() => {
        triggerWhatsApp();
      }).catch(err => {
        console.error('PDF Generation Error:', err);
        triggerWhatsApp();
      });
    }
  };


  const confirmDelete = (title, onConfirm) => {
    setDeleteTargetTitle(title);
    setDeleteConfirmCallback(() => onConfirm);
    setDeleteCheckboxChecked(false);
    setDeleteModalVisible(true);
  };

  const fallbackIfEmpty = (val, defaultValue = 9999) => {
    if (val === undefined || val === null || val === '') {
      return defaultValue;
    }
    if (typeof val === 'string') {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? defaultValue : parsed;
    }
    return val;
  };

  const handleAddProduct = async (values) => {
    try {
      const pSize = fallbackIfEmpty(values.size, 50);
      const pOpStock = fallbackIfEmpty(values.openingStock, 9999);
      if (editingProduct) {
        await axios.put(`${apiBase}/products/${editingProduct.key}`, {
          brandName: values.brandName,
          typeName: values.type,
          size: pSize,
          hsnCode: values.hsnCode,
          openingStock: pOpStock
        });
        setEditingProduct(null);
      } else {
        await axios.post(`${apiBase}/products`, {
          brandName: values.brandName,
          typeName: values.type,
          size: pSize,
          hsnCode: values.hsnCode,
          openingStock: pOpStock
        });
      }
      setIsProductModalOpen(false);
      productForm.resetFields();
      loadData();
      notification.success({ message: 'Product Saved Successfully!' });
    } catch (e) {
      notification.error({ 
        message: 'Failed to save product', 
        description: e.response?.data?.error || 'Validation error' 
      });
    }
  };

  const handleAddBrand = async (values) => {
    try {
      if (editingBrand) {
        await axios.put(`${apiBase}/brands/${editingBrand.id}`, values);
        setEditingBrand(null);
      } else {
        await axios.post(`${apiBase}/brands`, values);
      }
      setIsBrandModalOpen(false);
      brandForm.resetFields();
      loadData();
      notification.success({ message: 'Brand Saved Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save brand' });
    }
  };

  const handleAddBank = async (values) => {
    try {
      if (editingBank) {
        await axios.put(`${apiBase}/bank-accounts/${editingBank.id}`, values);
        setEditingBank(null);
      } else {
        await axios.post(`${apiBase}/bank-accounts`, values);
      }
      setIsBankModalOpen(false);
      bankForm.resetFields();
      loadData();
      notification.success({ message: 'Bank Account Saved Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save bank account' });
    }
  };

  const handleAddDespatch = async (values) => {
    try {
      const payload = {
        ...values,
        openingStock: fallbackIfEmpty(values.openingStock, 9999)
      };
      if (editingDespatch) {
        await axios.put(`${apiBase}/despatch-locations/${editingDespatch.id}`, payload);
        setEditingDespatch(null);
      } else {
        await axios.post(`${apiBase}/despatch-locations`, payload);
      }
      setIsDespatchModalOpen(false);
      despatchForm.resetFields();
      loadData();
      notification.success({ message: 'Despatch Location Saved Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save despatch location' });
    }
  };

  const handleAddSeller = async (values) => {
    try {
      const opBal = fallbackIfEmpty(values.openingBalance, 0);
      const payload = {
        ...values,
        openingBalance: opBal,
        debitLimit: fallbackIfEmpty(values.debitLimit, 0),
        balance: fallbackIfEmpty(values.balance, opBal)
      };
      if (editingSeller) {
        await axios.put(`${apiBase}/sellers/${editingSeller.key}`, payload);
        setEditingSeller(null);
      } else {
        await axios.post(`${apiBase}/sellers`, payload);
      }
      setIsSellerModalOpen(false);
      sellerForm.resetFields();
      loadData();
      notification.success({ message: 'Supplier Saved Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save supplier' });
    }
  };

  const handleAddCustomer = async (values) => {
    try {
      const opBal = fallbackIfEmpty(values.openingBalance, 0);
      const payload = {
        ...values,
        creditLimit: fallbackIfEmpty(values.creditLimit, 0),
        openingBalance: opBal,
        balance: fallbackIfEmpty(values.balance, opBal)
      };
      if (editingCustomer) {
        await axios.put(`${apiBase}/customers/${editingCustomer.key}`, payload);
        setEditingCustomer(null);
      } else {
        await axios.post(`${apiBase}/customers`, payload);
      }
      setIsCustomerModalOpen(false);
      customerForm.resetFields();
      loadData();
      notification.success({ message: 'Customer Saved Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save customer' });
    }
  };

  const handleAddSale = async (values) => {
    try {
      // Form now always has ALL items (single or multi-item sale), so use them directly
      const itemsPayload = (values.items || []).map(item => ({
        brand: item.brand,
        type: item.type,
        qtyBags: parseInt(item.qtyBags || 0),
        rate: parseFloat(item.rate || 0)
      }));

      const payload = {
        ...values,
        items: itemsPayload,
        freightRate: fallbackIfEmpty(values.freightRate, 0),
        unloadingRate: fallbackIfEmpty(values.unloadingRate, 0),
        classification: isStrictJVOnly ? 'JV' : values.classification,
        date: values.date.format('YYYY-MM-DD'),
        customerId: customers.find(c => c.name === values.customer)?.key,
        createdBy: currentUser?.username || 'Staff'
      };

      console.log("DEBUG handleAddSale payload:", JSON.stringify(payload, null, 2));
      if (editingSale) {
        let saleId = editingSale.key;
        if (typeof saleId === 'string' && saleId.includes('-')) {
          saleId = saleId.split('-')[0];
        }
        await axios.put(`${apiBase}/sales/${saleId}`, payload);
        setEditingSale(null);
      } else {
        await axios.post(`${apiBase}/sales`, payload);
      }
      setIsSaleModalOpen(false);
      saleForm.resetFields();
      loadData();
      notification.success({ message: 'Sales Entry Saved Successfully!' });
    } catch (e) {
      console.error("handleAddSale error:", e);
      const serverError = e.response?.data?.error || e.message;
      notification.error({ 
        message: 'Failed to save sales entry',
        description: serverError
      });
    }
  };

  const handleEditFreight = async (values) => {
    try {
      const payload = {
        ...editingFreightSale,
        freightRate: parseFloat(values.freightRate || 0),
        unloadingRate: parseFloat(values.unloadingRate || 0),
        date: dayjs(editingFreightSale.date).format('YYYY-MM-DD'),
        qtyBags: parseFloat(editingFreightSale.qtyBags),
        rate: parseFloat(editingFreightSale.rate),
        customerId: customers.find(c => c.name === editingFreightSale.customer)?.key,
      };
      await axios.put(`${apiBase}/sales/${editingFreightSale.key}`, payload);
      setIsFreightEditModalOpen(false);
      setEditingFreightSale(null);
      freightEditForm.resetFields();
      loadData();
      notification.success({ message: 'Freight & Unloading Rates Updated Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to update Freight & Unloading rates' });
    }
  };

  const handleAddPurchase = async (values) => {
    try {
      // Form now always contains ALL items (single or multi-item purchase), so use them directly
      const itemsPayload = (values.items || []).map(item => ({
        brand: item.brand,
        type: item.type,
        qtyBags: parseInt(item.qtyBags || 0),
        totalAmount: parseFloat(item.totalAmount || 0)
      }));

      const totalQtyBags = itemsPayload.reduce((sum, item) => sum + parseInt(item?.qtyBags || 0), 0);
      const totalAmt = itemsPayload.reduce((sum, item) => sum + parseFloat(item?.totalAmount || 0), 0);

      const payload = {
        ...values,
        items: itemsPayload,
        qtyBags: totalQtyBags,
        totalAmount: totalAmt,
        classification: isStrictJVOnly ? 'JV' : values.classification,
        date: values.date.format('YYYY-MM-DD'),
        sellerId: sellers.find(s => s.name === values.seller)?.key,
        customerId: values.customer ? customers.find(c => c.name === values.customer)?.key : null,
        createdBy: currentUser?.username || 'Staff'
      };

      if (editingPurchase) {
        let purchaseId = editingPurchase.purchaseId || editingPurchase.key;
        if (typeof purchaseId === 'string' && purchaseId.includes('-')) {
          purchaseId = purchaseId.split('-')[0];
        }
        await axios.put(`${apiBase}/purchases/${purchaseId}`, payload);
        setEditingPurchase(null);
      } else {
        await axios.post(`${apiBase}/purchases`, payload);
      }
      setIsPurchaseModalOpen(false);
      purchaseForm.resetFields();
      loadData();
      notification.success({ message: 'Purchase Entry Saved Successfully!' });
    } catch (e) {
      console.error("handleAddPurchase error:", e);
      const serverError = e.response?.data?.error || e.message;
      notification.error({ 
        message: 'Failed to save purchase',
        description: serverError
      });
    }
  };

  const handlePurchaseFormValuesChange = (changedValues, allValues) => {
    const qty = parseFloat(allValues.qtyBags);
    const total = parseFloat(allValues.totalAmount);
    if (qty && total) {
      setPurchasePricePerBag((total / qty).toFixed(2));
    } else {
      setPurchasePricePerBag(0);
    }
  };

  const handleAddReceipt = async (values) => {
    try {
      const payload = {
        ...values,
        amount: fallbackIfEmpty(values.amount, 9999),
        classification: isStrictJVOnly ? 'JV' : values.classification,
        date: values.date.format('YYYY-MM-DD'),
        customerId: customers.find(c => c.name === values.customer)?.key,
        createdBy: currentUser?.username || 'Staff'
      };
      if (editingReceipt) {
        await axios.put(`${apiBase}/receipts/${editingReceipt.key}`, payload);
        setEditingReceipt(null);
      } else {
        await axios.post(`${apiBase}/receipts`, payload);
      }
      setIsReceiptModalOpen(false);
      receiptForm.resetFields();
      loadData();
      notification.success({ message: 'Receipt Processed successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save receipt' });
    }
  };

  const handleAddSellerPayment = async (values) => {
    try {
      const payload = {
        ...values,
        amount: fallbackIfEmpty(values.amount, 9999),
        date: values.date.format('YYYY-MM-DD'),
        sellerId: sellers.find(s => s.name === values.seller)?.key,
        createdBy: currentUser?.username || 'Staff'
      };
      if (editingSellerPayment) {
        await axios.put(`${apiBase}/seller-payments/${editingSellerPayment.key}`, payload);
        setEditingSellerPayment(null);
      } else {
        await axios.post(`${apiBase}/seller-payments`, payload);
      }
      setIsSellerPaymentModalOpen(false);
      sellerPaymentForm.resetFields();
      loadData();
      notification.success({ message: 'Supplier Payment Saved successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save supplier payment' });
    }
  };

  const handleAddDiscount = async (values) => {
    try {
      const payload = {
        name: values.name,
        sellerId: sellers.find(s => s.name === values.seller)?.key,
        fromDate: values.dates[0].format('YYYY-MM-DD'),
        toDate: values.dates[1].format('YYYY-MM-DD'),
        discountVal: fallbackIfEmpty(values.discountVal, 9999),
        productIds: values.productIds,
        despatchLocations: values.despatchLocations || [],
        createdBy: currentUser?.username || 'Owner'
      };
      if (editingDiscount) {
        await axios.put(`${apiBase}/discounts/${editingDiscount.key}`, payload);
        setEditingDiscount(null);
      } else {
        await axios.post(`${apiBase}/discounts`, payload);
      }
      setIsDiscountModalOpen(false);
      discountForm.resetFields();
      loadData();
      notification.success({ message: 'Discount Scheme Logged!' });
    } catch (e) {
      notification.error({ message: 'Failed to save scheme' });
    }
  };

  const handleAddSalesPerson = async (values) => {
    try {
      if (editingSalesperson) {
        await axios.put(`${apiBase}/salespersons/${editingSalesperson.id}`, values);
        setEditingSalesperson(null);
      } else {
        await axios.post(`${apiBase}/salespersons`, values);
      }
      setIsSpModalOpen(false);
      spForm.resetFields();
      loadData();
      notification.success({ message: 'Sales Person Saved Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to save salesperson' });
    }
  };

  const handleDeleteRecord = async (endpoint, id) => {
    try {
      let deleteId = id;
      if ((endpoint === 'sales' || endpoint === 'purchases') && typeof id === 'string' && id.includes('-')) {
        deleteId = id.split('-')[0];
      }
      await axios.delete(`${apiBase}/${endpoint}/${deleteId}`);
      loadData();
      notification.success({ message: 'Record deleted successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to delete record' });
    }
  };

  // Settings & Backups States
  const [companyForm] = Form.useForm();
  const [whatsappSettingsForm] = Form.useForm();
  const [dbBackupForm] = Form.useForm();
  
  const [backupLoading, setBackupLoading] = useState(false);
  const [recalculatingBalances, setRecalculatingBalances] = useState(false);
  const [excelBackupLoading, setExcelBackupLoading] = useState(false);
  const [excelRestoreLoading, setExcelRestoreLoading] = useState(false);

  const handleRecalculateBalances = async () => {
    setRecalculatingBalances(true);
    try {
      const res = await axios.post(`${apiBase}/system/recalculate-balances`);
      if (res.data.success) {
        await loadData();
        notification.success({
          message: 'Balances Synchronized Successfully!',
          description: `Recalculation complete. Updated ${res.data.custUpdated || 0} customer balances and ${res.data.sellerUpdated || 0} supplier balances directly from transaction ledger history.`,
          duration: 8
        });
      } else {
        notification.error({
          message: 'Recalculation Error',
          description: res.data.error || 'Failed to complete balance synchronization.'
        });
      }
    } catch (e) {
      notification.error({
        message: 'Recalculation Failed',
        description: e.response?.data?.error || e.message
      });
    } finally {
      setRecalculatingBalances(false);
    }
  };

  useEffect(() => {
    if (Object.keys(settings).length > 0) {
      companyForm.setFieldsValue({
        companyName: settings.companyName,
        companyAddress: settings.companyAddress,
        companyPhone: settings.companyPhone,
        companyEmail: settings.companyEmail,
        pdfExportPath: settings.pdfExportPath || 'D:\\Amsam PDFs\\'
      });
      whatsappSettingsForm.setFieldsValue({
        whatsappEnabled: settings.whatsappEnabled === 'true',
        whatsappOpenMode: settings.whatsappOpenMode || 'app',
        whatsappSenderPhone: settings.whatsappSenderPhone,
        whatsappQuickDays: settings.whatsappQuickDays,
        ownerWhatsApp: settings.ownerWhatsApp || ''
      });
      dbBackupForm.setFieldsValue({
        backupFolder: settings.backupFolder,
        backupTime: settings.backupTime,
        backupKeepDays: settings.backupKeepDays,
        backupCloudPath: settings.backupCloudPath
      });
    }
  }, [settings]);

  const handleUpdateSettings = async (values) => {
    try {
      const res = await axios.post(`${apiBase}/settings`, values);
      setSettings(res.data);
      notification.success({ message: 'Settings Updated Successfully!' });
    } catch (e) {
      notification.error({ message: 'Failed to update settings' });
    }
  };

  const handleTriggerBackup = async () => {
    setBackupLoading(true);
    try {
      const res = await axios.post(`${apiBase}/backup`);
      notification.success({ 
        message: 'SQL Backup Successful', 
        description: `Saved to: ${res.data.filePath}. Cloud: ${res.data.cloudFilePath}`,
        duration: 10
      });
    } catch (e) {
      notification.error({ 
        message: 'Backup Failed', 
        description: e.response?.data?.error || e.message,
        duration: 10
      });
    } finally {
      setBackupLoading(false);
    }
  };

  const handleExcelExport = async () => {
    setExcelBackupLoading(true);
    try {
      const res = await axios.get(`${apiBase}/backup/excel`, { responseType: 'blob' });
      
      if (window.electronAPI && window.electronAPI.saveAndOpenPDF) {
        const reader = new FileReader();
        reader.onloadend = async () => {
          try {
            const base64 = reader.result.split(',')[1];
            const fileName = `amsam_excel_backup_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;
            const saveRes = await window.electronAPI.saveAndOpenPDF(settings.pdfExportPath || 'D:\\Amsam PDFs', fileName, base64);
            if (saveRes && saveRes.success) {
              notification.success({ 
                message: 'Excel Backup Saved Successfully!', 
                description: `Saved to ${saveRes.filePath}`,
                duration: 8,
                placement: 'bottomRight'
              });
            } else {
              notification.error({ message: 'Failed to Save Excel Backup', description: saveRes?.error || 'Could not write file.' });
            }
          } catch (e) {
            notification.error({ message: 'Failed to process Excel backup data.' });
          }
        };
        reader.readAsDataURL(res.data);
      } else {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `amsam_excel_backup_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        notification.success({ message: 'Excel Backup Downloaded Successfully!' });
      }
    } catch (e) {
      let errMsg = e.message;
      if (e.response && e.response.data instanceof Blob) {
        try {
          const text = await e.response.data.text();
          const json = JSON.parse(text);
          if (json.error) errMsg = json.error;
        } catch (_) {}
      } else if (e.response?.data?.error) {
        errMsg = e.response.data.error;
      }
      notification.error({ 
        message: 'Excel Backup Export Failed', 
        description: errMsg 
      });
    } finally {
      setExcelBackupLoading(false);
    }
  };

  const handleExcelImport = (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target.result.split(',')[1];
      setExcelRestoreLoading(true);
      try {
        await axios.post(`${apiBase}/backup/excel/import`, { fileData: base64, confirmOverwrite: true });
        notification.success({ 
          message: 'Database Restored Successfully!',
          description: 'All records have been updated from your Excel backup.'
        });
        loadData();
      } catch (err) {
        notification.error({ 
          message: 'Database Restore Failed',
          description: err.response?.data?.error || err.message,
          duration: 10
        });
      } finally {
        setExcelRestoreLoading(false);
      }
    };
    reader.readAsDataURL(file);
    return false; // Prevent auto upload
  };

  const confirmRestore = (file) => {
    Modal.confirm({
      title: '🚨 CRITICAL WARNING: Overwrite Database?',
      content: (
        <div>
          <p>This action will <strong>completely delete all current data</strong> in your system and restore it from the selected Excel backup file.</p>
          <p style={{ color: 'red', fontWeight: 'bold' }}>This cannot be undone!</p>
        </div>
      ),
      okText: 'Yes, Overwrite & Restore',
      okType: 'danger',
      cancelText: 'No, Cancel',
      onOk: () => {
        Modal.confirm({
          title: 'Are you absolutely sure?',
          content: 'Please verify that you have chosen the correct Excel backup file before executing the overwrite.',
          okText: 'CONFIRM OVERWRITE',
          okType: 'danger',
          onOk: () => handleExcelImport(file)
        });
      }
    });
  };

  // Login handler — always verifies credentials with backend & stores signed JWT
  const handleLogin = async (values) => {
    const { username, password, selectRole } = values;
    const cleanInputUsername = String(username || '').trim();

    // Admin role requires typing JVadminMV explicitly
    let verifyUsername = cleanInputUsername;
    if (selectRole === 'Admin') {
      if (cleanInputUsername !== 'JVadminMV') {
        notification.error({ message: 'Login Failed', description: 'Invalid Admin username or password.' });
        return;
      }
      verifyUsername = 'Meghavarshine';
    }

    try {
      const res = await axios.post(`${apiBase}/auth/verify`, { username: verifyUsername, password });
      if (res.data.success && res.data.token && res.data.user?.role === selectRole) {
        const token = res.data.token;
        const loggedInUser = selectRole === 'Admin'
          ? { ...res.data.user, username: 'adminMV', role: 'Admin' }
          : res.data.user;

        // Set JWT synchronously before loadData() triggers via currentUser effect
        sessionStorage.setItem('amsam_auth_token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        setAuthToken(token);
        setCurrentUser(loggedInUser);
        setRole(loggedInUser.role);
        setActiveTab('0');

        // One-time migration of legacy localStorage staff accounts into hashed PostgreSQL User table
        if (loggedInUser.role === 'Owner' || loggedInUser.role === 'Admin') {
          try {
            const legacyRaw = localStorage.getItem('amsam_users');
            if (legacyRaw) {
              const legacyUsers = JSON.parse(legacyRaw);
              if (Array.isArray(legacyUsers) && legacyUsers.length > 0) {
                const migRes = await axios.post(`${apiBase}/users/sync-legacy`, { users: legacyUsers });
                if (migRes.data?.migrated > 0) {
                  notification.info({
                    message: 'Staff Accounts Secured',
                    description: `Migrated ${migRes.data.migrated} existing staff account(s) to encrypted database storage.`
                  });
                }
              }
              localStorage.removeItem('amsam_users');
            }
          } catch (migErr) {
            console.warn('Legacy user migration skipped:', migErr.message);
          }
        }

        notification.success({ message: 'Welcome!', description: `Successfully logged in as ${loggedInUser.role}.` });
        return;
      }

      if (res.data.success && res.data.user?.role !== selectRole) {
        notification.error({ message: 'Login Failed', description: 'Selected role does not match this account.' });
        return;
      }
    } catch (err) {
      const status = err.response?.status;
      const errMsg = err.response?.data?.error;
      if (status === 429) {
        notification.error({ message: 'Too Many Attempts', description: errMsg || 'Please try again in 15 minutes.' });
        return;
      }
      if (!err.response) {
        notification.error({ message: 'Server Unavailable', description: 'Could not reach the backend API server. Please ensure it is running.' });
        return;
      }
      notification.error({ message: 'Login Failed', description: errMsg || 'Invalid username, role, or password.' });
      return;
    }

    notification.error({ message: 'Login Failed', description: 'Invalid username, role, or password.' });
  };

  // User account creation/update (saved in PostgreSQL with scrypt-hashed passwords)
  const handleRegister = async (values) => {
    const { username, password, selectRole } = values;

    if (selectRole === 'Admin') {
      notification.error({ message: 'Registration Blocked', description: 'Admin accounts are default and cannot be registered.' });
      return;
    }

    const cleanUsername = String(username || '').trim();
    try {
      if (editingUser) {
        const payload = { username: cleanUsername, role: selectRole };
        if (password && password.length > 0) {
          payload.password = password;
        }
        await axios.put(`${apiBase}/users/${editingUser.id}`, payload);
        setEditingUser(null);
        setRegisterVisible(false);
        registerForm.resetFields();
        await fetchUsers();
        notification.success({ message: 'Success', description: 'User account updated securely!' });
      } else {
        await axios.post(`${apiBase}/users`, { username: cleanUsername, name: cleanUsername, password, role: selectRole });
        setRegisterVisible(false);
        registerForm.resetFields();
        await fetchUsers();
        notification.success({ message: 'Success', description: 'User account created securely!' });
      }
    } catch (err) {
      notification.error({
        message: 'User Save Failed',
        description: err.response?.data?.error || err.message
      });
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('amsam_auth_token');
    delete axios.defaults.headers.common['Authorization'];
    setAuthToken(null);
    setCurrentUser(null);
    setAppUsers([]);
    setRole('Team');
    setActiveTab('0');
    loginForm.resetFields();
    notification.info({ message: 'Logged out successfully' });
  };

  const handleUpdateNetworkSettings = (values) => {
    const { newBase } = values;
    localStorage.setItem('amsam_api_base', newBase);
    setApiBase(newBase);
    notification.success({ message: 'API Server Endpoint Updated!', description: `Target server has been redirected to: ${newBase}` });
  };

  // If not logged in, render the login page
  if (!currentUser) {
    return (
      <Layout style={{ 
        minHeight: '100vh', 
        justifyContent: 'center', 
        alignItems: 'center', 
        background: `
          radial-gradient(circle at 15% 15%, rgba(30, 95, 168, 0.18) 0%, rgba(30, 95, 168, 0) 50%),
          radial-gradient(circle at 85% 85%, rgba(82, 196, 26, 0.15) 0%, rgba(82, 196, 26, 0) 50%),
          radial-gradient(circle at 50% 50%, rgba(114, 46, 209, 0.08) 0%, rgba(114, 46, 209, 0) 55%),
          linear-gradient(135deg, #F0F5FD 0%, #DFE8F6 100%)
        `,
        overflow: 'hidden'
      }}>

        <Card style={{ 
          width: 400, 
          borderRadius: 16, 
          boxShadow: '0 20px 40px rgba(10, 30, 80, 0.05), 0 1px 3px rgba(0, 0, 0, 0.01)', 
          background: 'rgba(255, 255, 255, 0.85)', 
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.7)',
          zIndex: 1
        }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <img src={logo} alt="Logo" style={{ height: 60, marginBottom: 8 }} />
            <Title level={3} style={{ margin: 0, color: 'var(--primary-blue)' }}>Amsam Agency ERP</Title>
            <Text type="secondary" style={{ color: '#595959', fontWeight: 500 }}>Sign in to your account</Text>
          </div>
          
          <Form form={loginForm} layout="vertical" onFinish={handleLogin} initialValues={{ selectRole: 'Team' }}>
            <Form.Item label="Select Role" name="selectRole" rules={[{ required: true }]}>
              <Radio.Group style={{ width: '100%', textAlign: 'center' }}>
                <Radio.Button value="Owner" style={{ width: '33%' }}>Owner</Radio.Button>
                <Radio.Button value="Admin" style={{ width: '33%' }}>Admin</Radio.Button>
                <Radio.Button value="Team" style={{ width: '34%' }}>Team</Radio.Button>
              </Radio.Group>
            </Form.Item>
            
            <Form.Item label="Username" name="username" rules={[{ required: true, message: 'Please enter your username' }]}>
              <Input prefix={<UserOutlined />} placeholder="e.g. megha, priya" />
            </Form.Item>

            <Form.Item label="Password" name="password" rules={[{ required: true, message: 'Please enter your password' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="Enter password" />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" block size="large">Sign In</Button>
            </Form.Item>
          </Form>
        </Card>
      </Layout>
    );
  }

  const handleSendDailyWhatsAppReport = async () => {
    try {
      const topSuppliers = [...activeSellers]
        .filter(s => s.balance > 0 && !ignoreSupplierPayable.includes(s.name))
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5);

      const topCustomers = [...activeCustomers]
        .filter(c => c.balance > 0 && !ignoreCustomerReceivable.includes(c.name))
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5);

      let text = `*AMSAM AGENCY / J V TRADERS - DAILY SUMMARY*\n`;
      text += `Date: ${dayjs().format('DD-MM-YYYY')}\n\n`;
      
      text += `*TOP 5 SUPPLIER OUTSTANDING (Payable):*\n`;
      if (topSuppliers.length === 0) {
        text += `No outstanding supplier payables.\n`;
      } else {
        topSuppliers.forEach((s, idx) => {
          text += `${idx + 1}. ${s.name}: ₹${(s.balance || 0).toLocaleString()}\n`;
        });
      }
      text += `\n`;

      text += `*TOP 5 CUSTOMER OUTSTANDING (Receivable):*\n`;
      if (topCustomers.length === 0) {
        text += `No outstanding customer receivables.\n`;
      } else {
        topCustomers.forEach((c, idx) => {
          const custReceipts = receipts.filter(rc => rc.customer === c.name);
          const custSales = sales.filter(s => s.customer === c.name);
          const timestamps = [
            ...custReceipts.map(r => new Date(r.date).getTime()),
            ...custSales.map(s => new Date(s.date).getTime())
          ].filter(t => !isNaN(t));
          
          let lastTxStr = 'No Tx';
          if (timestamps.length > 0) {
            const maxTimestamp = Math.max(...timestamps);
            const latestDate = dayjs(maxTimestamp);
            const diffDays = dayjs().diff(latestDate, 'day');
            lastTxStr = diffDays === 0 ? 'Today' : `${diffDays} days ago`;
          }
          text += `${idx + 1}. ${c.name}: ₹${(c.balance || 0).toLocaleString()} (${lastTxStr})\n`;
        });
      }
      text += `\n`;

      // 2+ Weeks Inactive Customers
      const twoWeeksAgo = dayjs().subtract(14, 'day');
      const inactiveCustomers = [...customers]
        .filter(c => !ignoreInactiveCustomer.includes(c.name))
        .map(c => {
          const custSales = sales.filter(s => s.customer === c.name);
          let diffDays = 99999;
          let lastDateStr = 'Never';
          if (custSales.length > 0) {
            const timestamps = custSales.map(s => new Date(s.date).getTime()).filter(t => !isNaN(t));
            if (timestamps.length > 0) {
              const maxTimestamp = Math.max(...timestamps);
              const latestSaleDate = dayjs(maxTimestamp);
              diffDays = dayjs().diff(latestSaleDate, 'day');
              lastDateStr = `${diffDays} days ago`;
            }
          }
          return { name: c.name, balance: c.balance || 0, diffDays, lastDateStr };
        })
        .filter(item => item.diffDays >= 14)
        .sort((a, b) => b.balance - a.balance || b.diffDays - a.diffDays);

      text += `*NO CEMENT PURCHASE IN 2+ WEEKS:*\n`;
      if (inactiveCustomers.length === 0) {
        text += `All customers purchased cement recently.\n`;
      } else {
        const displayList = inactiveCustomers.slice(0, 10);
        displayList.forEach((item, idx) => {
          text += `${idx + 1}. ${item.name}: ₹${(item.balance).toLocaleString()} (Last: ${item.lastDateStr})\n`;
        });
        if (inactiveCustomers.length > 10) {
          text += `+ ${inactiveCustomers.length - 10} more inactive customers.\n`;
        }
      }

      text += `\n_Report generated automatically or manually dispatched._`;

      const targetPhone = settings.ownerWhatsApp || '8248644610';
      shareOnWhatsApp(targetPhone, text);

      await axios.post(`${apiBase}/system/daily-check`);
      setDailyReportAlertPending(false);
    } catch (err) {
      console.error("Error sending daily report:", err);
      notification.error({ message: "Failed to send daily summary report" });
    }
  };

  const notificationContent = (
    <div style={{ maxWidth: 300 }}>
      <Title level={5} style={{ margin: 0, paddingBottom: 8, borderBottom: '1px solid #f0f0f0' }}>System Alerts</Title>
      <div style={{ maxHeight: 250, overflowY: 'auto', marginTop: 8 }}>
        {alertCustomers.length === 0 && alertSellers.length === 0 ? (
          <div style={{ padding: '12px 0', color: 'var(--text-muted)', textAlign: 'center' }}>No active alerts</div>
        ) : (
          <>
            {alertCustomers.map(c => (
              <div key={c.key} style={{ padding: '8px 0', borderBottom: '1px solid #f9f9f9' }}>
                <Text type="danger" strong>⚠️ Over Credit Limit</Text><br />
                <Text style={{ fontSize: 12 }}>Customer <Text strong>{c.name}</Text> balance is <strong>₹{(c.balance || 0).toLocaleString()}</strong> (Limit: ₹{(c.creditLimit || 0).toLocaleString()})</Text>
              </div>
            ))}
            {alertSellers.map(s => (
              <div key={s.key} style={{ padding: '8px 0', borderBottom: '1px solid #f9f9f9' }}>
                <Text style={{ color: '#fa8c16' }} strong>⚠️ High Supplier Outstanding</Text><br />
                <Text style={{ fontSize: 12 }}>Supplier <Text strong>{s.name}</Text> balance is <strong>₹{(s.balance || 0).toLocaleString()}</strong></Text>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );

  // If logged in, render the workspace layout
  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* ===== DARK SIDEBAR ===== */}
      <Sider width={240} className="dark-sidebar" style={{ position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 10 }}>
        <div className="sidebar-logo">
          <img src={logo} alt="Logo" />
          <div className="sidebar-logo-text">
            <h4>Amsam ERP</h4>
            <span>Accounts Management System</span>
          </div>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[activeTab]}
          defaultOpenKeys={['masters']}
          onClick={(e) => setActiveTab(e.key)}
        >
          {isTabVisible('0') && <Menu.Item key="0" icon={<HomeOutlined />}>Home</Menu.Item>}
          {isTabVisible('1') && <Menu.Item key="1" icon={<BarChartOutlined />}>Dashboard</Menu.Item>}
          {(isTabVisible('4') || isTabVisible('3') || isTabVisible('18') || isTabVisible('2') || isTabVisible('19')) && (
            <SubMenu key="masters" icon={<AppstoreOutlined />} title="Masters">
              {isTabVisible('4') && <Menu.Item key="4">Customers</Menu.Item>}
              {isTabVisible('3') && <Menu.Item key="3">Suppliers</Menu.Item>}
              {isTabVisible('18') && <Menu.Item key="18">Brands</Menu.Item>}
              {isTabVisible('2') && <Menu.Item key="2">Products</Menu.Item>}
              {isTabVisible('19') && <Menu.Item key="19">Bank Accounts</Menu.Item>}
            </SubMenu>
          )}
          {isTabVisible('6') && <Menu.Item key="6" icon={<ShoppingOutlined />}>Purchase</Menu.Item>}
          {isTabVisible('8') && <Menu.Item key="8" icon={<WalletOutlined />}>Supplier Payments</Menu.Item>}
          {isTabVisible('5') && <Menu.Item key="5" icon={<ShoppingOutlined />}>Sales</Menu.Item>}
          {isTabVisible('7') && <Menu.Item key="7" icon={<WalletOutlined />}>Customer Receipts</Menu.Item>}
          {isTabVisible('12') && <Menu.Item key="12" icon={<PercentageOutlined />}>Discounts</Menu.Item>}
          {isTabVisible('15') && <Menu.Item key="15" icon={<FileTextOutlined />}>Ledgers</Menu.Item>}
          {isTabVisible('16') && <Menu.Item key="16" icon={<BarChartOutlined />}>Reports</Menu.Item>}
          {isTabVisible('17') && <Menu.Item key="17" icon={<DollarOutlined />}>Profit / P&L</Menu.Item>}
          {isTabVisible('20') && <Menu.Item key="20" icon={<ShopOutlined />}>Inventory</Menu.Item>}
          {isTabVisible('21') && <Menu.Item key="21" icon={<CarOutlined />}>Freight & Unloading</Menu.Item>}
          {isTabVisible('22') && <Menu.Item key="22" icon={<HistoryOutlined />}>Price History</Menu.Item>}
          {role !== 'Team' && <Menu.Item key="10" icon={<TeamOutlined />}>Users</Menu.Item>}
          <Menu.Item key="11" icon={<SettingOutlined />}>Settings</Menu.Item>
        </Menu>
      </Sider>

      <Layout style={{ marginLeft: 240 }}>
        {/* ===== HEADER ===== */}
        <Header className="app-header">
          <div className="header-left">
            <CalendarOutlined style={{ color: 'var(--text-muted)' }} />
            <Text style={{ fontSize: 13, color: 'var(--text-muted)' }}>{getHeaderDateRange()}</Text>
          </div>
          {/* Global Quick Search */}
          <div style={{ flex: 1, maxWidth: 380, margin: '0 24px', position: 'relative' }} ref={globalSearchRef}>
            <Input
              prefix={<SearchOutlined style={{ color: '#8c8c8c' }} />}
              placeholder="Search invoice, customer, supplier..."
              value={globalSearch}
              onChange={e => { setGlobalSearch(e.target.value); setShowGlobalSearch(true); }}
              onFocus={() => setShowGlobalSearch(true)}
              onBlur={() => setTimeout(() => setShowGlobalSearch(false), 200)}
              allowClear
              style={{ borderRadius: 20, background: '#f5f5f5', border: 'none' }}
            />
            {showGlobalSearch && globalSearchResults.length > 0 && (
              <div style={{ position: 'absolute', top: 38, left: 0, right: 0, background: '#fff', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 9999, overflow: 'hidden' }}>
                {globalSearchResults.map((r, i) => (
                  <div
                    key={i}
                    onMouseDown={() => { r.nav(); setGlobalSearch(''); setShowGlobalSearch(false); }}
                    style={{ padding: '10px 16px', cursor: 'pointer', borderBottom: '1px solid #f5f5f5', display: 'flex', alignItems: 'flex-start', gap: 10 }}
                    className="global-search-result-item"
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: r.type === 'Sale' ? '#e6f4ff' : r.type === 'Purchase' ? '#f9f0ff' : r.type === 'Customer' ? '#f6ffed' : '#fff7e6', color: r.type === 'Sale' ? '#1890ff' : r.type === 'Purchase' ? '#722ed1' : r.type === 'Customer' ? '#52c41a' : '#fa8c16', whiteSpace: 'nowrap', marginTop: 2 }}>{r.type}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, color: '#1F2937' }}>{r.label}</div>
                      <div style={{ fontSize: 11, color: '#8c8c8c' }}>{r.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Popover content={notificationContent} title={null} trigger="click" placement="bottomRight">
              <Badge count={alertCustomers.length + alertSellers.length} size="small">
                <BellOutlined style={{ fontSize: 18, color: 'var(--text-muted)', cursor: 'pointer' }} />
              </Badge>
            </Popover>
            <Avatar style={{ background: 'var(--primary-blue)' }} icon={<UserOutlined />} />
            <span style={{ fontWeight: 600 }}>{currentUser.username} ({currentUser.role})</span>
            <Button size="small" type="text" danger icon={<LogoutOutlined />} onClick={handleLogout}>Logout</Button>
          </div>
        </Header>

        <Content className="main-content">

          {/* =================== 0. HOME =================== */}
          {activeTab === '0' && (
            <div>
              {/* Welcome Card */}
              <Card 
                style={{ 
                  background: 'linear-gradient(135deg, #1E5FA8 0%, #0B438F 100%)', 
                  borderRadius: '12px', 
                  color: '#fff', 
                  marginBottom: '24px',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                }}
              >
                <Row align="middle" justify="space-between">
                  <Col>
                    <Title level={2} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
                      Welcome, {currentUser?.name || currentUser?.username || 'User'}!
                    </Title>
                    <Paragraph style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '15px', marginTop: 8, marginBottom: 0 }}>
                      Amsam ERP accounts management dashboard. Access alerts, client outstandings, and quick tools.
                    </Paragraph>
                  </Col>
                  <Col style={{ textAlign: 'right' }}>
                    <Title level={4} style={{ color: 'rgba(255, 255, 255, 0.7)', margin: 0 }}>
                      {dayjs().format('dddd, DD MMMM YYYY')}
                    </Title>
                  </Col>
                </Row>
              </Card>

              <Row gutter={[16, 16]}>
                {/* Notifications & System Alerts */}
                <Col span={16}>
                  <Card title={<Space><AlertOutlined style={{ color: '#EF4444' }} /><span>System Alerts & Notifications</span></Space>} className="content-card" style={{ height: '100%' }}>
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {/* Alert for credit limits */}
                      {activeCustomers.filter(c => parseFloat(c.balance || 0) > parseFloat(c.creditLimit || 0)).length > 0 ? (
                        <Alert
                          message="Credit Limits Exceeded"
                          description={
                            <div style={{ maxHeight: 150, overflowY: 'auto', marginTop: 4 }}>
                              <ul style={{ paddingLeft: 16, margin: 0 }}>
                                {activeCustomers.filter(c => parseFloat(c.balance || 0) > parseFloat(c.creditLimit || 0)).map(c => (
                                  <li key={c.key}>
                                    <strong>{c.name}</strong>: Outstanding ₹{parseFloat(c.balance || 0).toLocaleString()} (Limit: ₹{parseFloat(c.creditLimit || 0).toLocaleString()})
                                  </li>
                                ))}
                              </ul>
                            </div>
                          }
                          type="error"
                          showIcon
                        />
                      ) : (
                        <Alert
                          message="All customers are within their credit limits."
                          type="success"
                          showIcon
                        />
                      )}

                      <Alert
                        message="Daily PDF Statement Reminders"
                        description="Before sending ledger PDFs to customers via WhatsApp, verify that their phone numbers are entered correctly in customer profiles."
                        type="info"
                        showIcon
                      />

                      <Alert
                        message="System Backup Information"
                        description="Automated backups are scheduled every morning. You can trigger a manual database backup anytime via the Settings tab."
                        type="warning"
                        showIcon
                      />
                    </div>
                  </Card>
                </Col>

                {/* Quick Actions Panel */}
                <Col span={8}>
                  <Card title="Quick Navigation & Tools" className="content-card" style={{ height: '100%' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <Button type="primary" block icon={<PlusOutlined />} onClick={() => setIsCustomerModalOpen(true)}>
                        Add New Customer
                      </Button>
                      <Button block icon={<PlusOutlined />} onClick={() => setIsSellerModalOpen(true)}>
                        Add New Supplier
                      </Button>
                      <Button block icon={<ShoppingOutlined />} onClick={() => { setSelectedSaleBrand(''); saleForm.resetFields(); saleForm.setFieldsValue({ date: dayjs(), classification: 'JV', items: [{ brand: undefined, type: undefined, qtyBags: undefined, rate: undefined }] }); setIsSaleModalOpen(true); }}>
                        New Sales Invoice
                      </Button>
                      <Button block icon={<WalletOutlined />} onClick={() => { setIsReceiptModalOpen(true); setEditingReceipt(null); receiptForm.resetFields(); }}>
                        New Customer Receipt
                      </Button>
                      <Button block icon={<FileTextOutlined />} onClick={() => setActiveTab('15')}>
                        Go to Customer Ledgers
                      </Button>
                    </div>
                  </Card>
                </Col>
              </Row>

              {/* Notify Owner WhatsApp Button */}
              <Card 
                style={{ 
                  marginTop: '24px', 
                  borderLeft: '5px solid #25D366',
                  borderRadius: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}
                className="content-card"
              >
                <Row align="middle" justify="space-between">
                  <Col>
                    <Title level={5} style={{ margin: 0, color: '#1A1A2E' }}>
                      Notify Owner (WhatsApp Daily Report)
                    </Title>
                    <Text type="secondary">
                      Clicking this button will open WhatsApp Web/App to send the daily outstanding status and sales totals to the owner's phone.
                    </Text>
                  </Col>
                  <Col>
                    <Button 
                      type="primary" 
                      style={{ background: '#25D366', borderColor: '#25D366' }} 
                      icon={<WhatsAppOutlined />} 
                      onClick={handleSendDailyWhatsAppReport}
                    >
                      Send Report to Owner
                    </Button>
                  </Col>
                </Row>
              </Card>
            </div>
          )}

          {/* =================== 1. DASHBOARD =================== */}
          {activeTab === '1' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <Title level={4} style={{ margin: 0 }}>Business Dashboard</Title>
                  <Text className="breadcrumb-text">Real-time performance analytics, stock counts, and financial overview</Text>
                </div>
                <Space>
                  {(role === 'Owner' || role === 'Admin') && (
                    <Button 
                      type="primary" 
                      style={{ background: '#25D366', borderColor: '#25D366' }} 
                      icon={<WhatsAppOutlined />} 
                      onClick={handleSendDailyWhatsAppReport}
                    >
                      Notify Owner
                    </Button>
                  )}
                  <Tag color="blue" style={{ fontSize: '13px', padding: '4px 10px', margin: 0 }}>
                    As on {dayjs().format('DD MMMM YYYY')}
                  </Tag>
                </Space>
              </div>

              {/* Dashboard Date Filter Bar */}
              <div style={{ background: '#fff', borderRadius: 12, padding: '14px 20px', marginBottom: 20, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', boxShadow: '0 4px 12px rgba(0,0,0,0.02)', border: '1px solid #f0f0f0' }}>
                <Text strong style={{ color: '#595959' }}>Business Filter:</Text>
                <Radio.Group value={dashFilterMode} onChange={e => { setDashFilterMode(e.target.value); setDashFilterDay(null); setDashFilterRange(null); }} buttonStyle="solid">
                  <Radio.Button value="today">Today</Radio.Button>
                  <Radio.Button value="day">Particular Day</Radio.Button>
                  <Radio.Button value="range">Date Range</Radio.Button>
                  <Radio.Button value="all">All Time</Radio.Button>
                </Radio.Group>
                {dashFilterMode === 'day' && (
                  <DatePicker value={dashFilterDay} onChange={setDashFilterDay} placeholder="Choose Date" style={{ width: 150 }} />
                )}
                {dashFilterMode === 'range' && (
                  <DatePicker.RangePicker value={dashFilterRange} onChange={setDashFilterRange} style={{ width: 280 }} />
                )}
                <Tag color="cyan" style={{ marginLeft: 'auto', fontSize: '13px', padding: '4px 10px', borderRadius: 6 }}>
                  Showing: {dashFilterMode === 'today' ? 'Today' : dashFilterMode === 'all' ? 'All Time' : dashFilterMode === 'day' ? (dashFilterDay ? dashFilterDay.format('DD-MM-YYYY') : 'Select Day') : (dashFilterRange && dashFilterRange[0] && dashFilterRange[1] ? `${dashFilterRange[0].format('DD-MM-YYYY')} to ${dashFilterRange[1].format('DD-MM-YYYY')}` : 'Select Range')}
                </Tag>
              </div>

              {/* 1. Main KPI Cards Grid (Row 1 - Period Specific Transactions) */}
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                  <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                    <div className="kpi-icon blue" style={{ background: '#E6F7FF', color: '#1890ff', fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><DollarOutlined /></div>
                    <div className="kpi-info">
                      <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sales Revenue</span>
                      <strong style={{ fontSize: '20px', color: '#262626' }}>₹ {periodSalesAmount.toLocaleString()}</strong>
                      <span style={{ fontSize: '11px', color: '#1890ff', display: 'block', marginTop: 4, fontWeight: 500 }}>
                        {periodBagsSold.toLocaleString()} Bags ({periodTonsSold.toFixed(2)} TN)
                      </span>
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                    <div className="kpi-icon purple" style={{ background: '#F9F0FF', color: '#722ed1', fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><ShoppingOutlined /></div>
                    <div className="kpi-info">
                      <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Purchase Cost</span>
                      <strong style={{ fontSize: '20px', color: '#262626' }}>₹ {periodPurchasesAmount.toLocaleString()}</strong>
                      <span style={{ fontSize: '11px', color: '#722ed1', display: 'block', marginTop: 4, fontWeight: 500 }}>
                        {periodBagsPurchased.toLocaleString()} Bags ({periodTonsPurchased.toFixed(2)} TN)
                      </span>
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                    <div className="kpi-icon green" style={{ background: '#F6FFED', color: '#52c41a', fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><WalletOutlined /></div>
                    <div className="kpi-info">
                      <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Money Credited</span>
                      <strong style={{ fontSize: '20px', color: '#262626' }}>₹ {periodCollections.toLocaleString()}</strong>
                      <span style={{ fontSize: '11px', color: '#52c41a', display: 'block', marginTop: 4, fontWeight: 500 }}>
                        Customer Collections
                      </span>
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                    <div className="kpi-icon red" style={{ background: '#FFF1F0', color: '#f5222d', fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><WalletOutlined /></div>
                    <div className="kpi-info">
                      <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Money Debited</span>
                      <strong style={{ fontSize: '20px', color: '#262626' }}>₹ {periodPayments.toLocaleString()}</strong>
                      <span style={{ fontSize: '11px', color: '#f5222d', display: 'block', marginTop: 4, fontWeight: 500 }}>
                        Supplier Payments
                      </span>
                    </div>
                  </div>
                </Col>
              </Row>

              {/* 2. Main KPI Cards Grid (Row 2 - Profit & Lifetime Outstanding Accounts) */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} sm={24} md={8}>
                  {(() => {
                    const hasProfitValue = periodProfit !== null && periodProfit !== undefined;
                    const isPositive = hasProfitValue && periodProfit >= 0;
                    const borderColor = !hasProfitValue ? '#faad14' : (isPositive ? '#52c41a' : '#f5222d');
                    const bgColor = !hasProfitValue ? '#FFFBE6' : (isPositive ? '#F6FFED' : '#FFF1F0');
                    const hasMissingPurchases = periodProfitStats.missingPurchaseProducts.length > 0;
                    let noteText = 'Period avg. purchase cost (excl. freight)';
                    if (periodProfitStats.salesCount === 0) {
                      noteText = 'No sales in selected period';
                    } else if (!hasProfitValue) {
                      noteText = 'No matching purchase in period — adjust filter';
                    } else if (hasMissingPurchases) {
                      noteText = `Partial: missing purchase for ${periodProfitStats.missingPurchaseProducts.length} item(s)`;
                    }
                    return (
                      <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0', borderLeft: `4px solid ${borderColor}` }}>
                        <div className="kpi-icon" style={{ background: bgColor, color: borderColor, fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><LineChartOutlined /></div>
                        <div className="kpi-info">
                          <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Net Profit (Period)</span>
                          <strong style={{ fontSize: '20px', color: borderColor }}>
                            {hasProfitValue ? `₹ ${periodProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'N/A'}
                          </strong>
                          <span style={{ fontSize: '11px', color: (!hasProfitValue || hasMissingPurchases) ? '#d46b08' : '#8C8C8C', display: 'block', marginTop: 4 }}>
                            {noteText}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                    <div className="kpi-icon orange" style={{ background: '#FFF7E6', color: '#fa8c16', fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><FileTextOutlined /></div>
                    <div className="kpi-info">
                      <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Receivables (Lifetime)</span>
                      <strong style={{ fontSize: '20px', color: '#fa8c16' }}>₹ {totalCustomerOutstanding.toLocaleString()}</strong>
                      <span style={{ fontSize: '11px', color: '#8C8C8C', display: 'block', marginTop: 4 }}>
                        Owed by {activeCustomers.length} Customers
                      </span>
                    </div>
                  </div>
                </Col>
                <Col xs={24} sm={12} md={8}>
                  <div className="kpi-card" style={{ display: 'flex', alignItems: 'center', background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                    <div className="kpi-icon red" style={{ background: '#FFF1F0', color: '#f5222d', fontSize: 24, borderRadius: 8, padding: 12, marginRight: 16 }}><ShopOutlined /></div>
                    <div className="kpi-info">
                      <span style={{ fontSize: '12px', color: '#8C8C8C', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Payables (Lifetime)</span>
                      <strong style={{ fontSize: '20px', color: '#f5222d' }}>₹ {totalSellerOutstanding.toLocaleString()}</strong>
                      <span style={{ fontSize: '11px', color: '#8C8C8C', display: 'block', marginTop: 4 }}>
                        We owe to {activeSellers.length} Suppliers
                      </span>
                    </div>
                  </div>
                </Col>
              </Row>

              {/* 3. Business Portfolio Summary Row */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} md={8}>
                  <Card title="Period cement volume metrics" size="small" style={{ borderRadius: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '10px 0' }}>
                      <div style={{ textAlign: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>Total Bags Sold</Text>
                        <Title level={4} style={{ margin: '4px 0 0 0', color: '#1890ff' }}>
                          {periodBagsSold.toLocaleString()}
                        </Title>
                      </div>
                      <Divider type="vertical" style={{ height: 40 }} />
                      <div style={{ textAlign: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>Tons Equivalent</Text>
                        <Title level={4} style={{ margin: '4px 0 0 0', color: '#52c41a' }}>
                          {periodTonsSold.toFixed(2)} TN
                        </Title>
                      </div>
                    </div>
                  </Card>
                </Col>
                <Col xs={12} md={8}>
                  <Card size="small" style={{ borderRadius: 10, display: 'flex', alignItems: 'center', height: '100%' }}>
                    <Statistic title="Total Active Customers" value={activeCustomers.length} prefix={<TeamOutlined />} valueStyle={{ color: '#722ed1' }} />
                  </Card>
                </Col>
                <Col xs={12} md={8}>
                  <Card size="small" style={{ borderRadius: 10, display: 'flex', alignItems: 'center', height: '100%' }}>
                    <Statistic title="Active Supplier Brands" value={brands.length} prefix={<ShoppingOutlined />} valueStyle={{ color: '#13c2c2' }} />
                  </Card>
                </Col>
              </Row>

              {/* Today's Sales vs Purchases + Top 3 Customers Row */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} md={12}>
                  <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0', height: '100%' }}>
                    <div style={{ fontSize: 12, color: '#8C8C8C', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12, fontWeight: 600 }}>📅 Today at a Glance — {dayjs().format('DD MMM YYYY')}</div>
                    <Row gutter={16}>
                      <Col span={12}>
                        <div style={{ background: 'linear-gradient(135deg, #e6f7ff, #bae7ff)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
                          <div style={{ fontSize: 11, color: '#1890ff', fontWeight: 600, marginBottom: 4 }}>TODAY'S SALES</div>
                          <div style={{ fontSize: 22, fontWeight: 700, color: '#1890ff' }}>₹ {todaySalesAmount.toLocaleString()}</div>
                          <div style={{ fontSize: 11, color: '#096dd9', marginTop: 4 }}>{activeSales.filter(s => (s.date||'').startsWith(todayStr)).length} invoices</div>
                        </div>
                      </Col>
                      <Col span={12}>
                        <div style={{ background: 'linear-gradient(135deg, #f9f0ff, #efdbff)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
                          <div style={{ fontSize: 11, color: '#722ed1', fontWeight: 600, marginBottom: 4 }}>TODAY'S PURCHASES</div>
                          <div style={{ fontSize: 22, fontWeight: 700, color: '#722ed1' }}>₹ {todayPurchasesAmount.toLocaleString()}</div>
                          <div style={{ fontSize: 11, color: '#531dab', marginTop: 4 }}>{activePurchases.filter(p => (p.date||'').startsWith(todayStr)).length} invoices</div>
                        </div>
                      </Col>
                    </Row>
                    <div style={{ marginTop: 12, padding: '10px 14px', background: todaySalesAmount >= todayPurchasesAmount ? '#f6ffed' : '#fff1f0', borderRadius: 8, fontSize: 12, color: todaySalesAmount >= todayPurchasesAmount ? '#52c41a' : '#f5222d', fontWeight: 600 }}>
                      {todaySalesAmount >= todayPurchasesAmount ? '📈' : '📉'} Today's net: ₹ {Math.abs(todaySalesAmount - todayPurchasesAmount).toLocaleString()} {todaySalesAmount >= todayPurchasesAmount ? 'surplus' : 'deficit'}
                    </div>
                  </div>
                </Col>
                <Col xs={24} md={12}>
                  <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0', height: '100%' }}>
                    <div style={{ fontSize: 12, color: '#8C8C8C', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12, fontWeight: 600 }}>🏆 Top 3 Customers by Outstanding</div>
                    {top3Customers.length === 0 ? (
                      <div style={{ color: '#8c8c8c', textAlign: 'center', padding: 20 }}>No outstanding balances</div>
                    ) : (
                      top3Customers.map((c, i) => (
                        <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < top3Customers.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: i === 0 ? '#FFD700' : i === 1 ? '#C0C0C0' : '#CD7F32', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: '#fff', flexShrink: 0 }}>{i + 1}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, color: '#1F2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                            <div style={{ fontSize: 11, color: '#8c8c8c' }}>Code: {c.code || '-'}</div>
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 14, color: '#fa8c16' }}>₹ {(c.balance || 0).toLocaleString()}</div>
                            <a style={{ fontSize: 11, color: '#1890ff' }} onClick={() => { setSelectedLedgerCustomer(c.name); setActiveTab('15'); }}>View Ledger →</a>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Col>
              </Row>

              {/* 3. Charts Section */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} lg={16}>
                  <Card title="Sales vs Collections Trend (Last 7 Days)" size="small" style={{ borderRadius: 12 }}>
                    <div style={{ height: 300, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dashboardTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#1890ff" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#1890ff" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorColl" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#52c41a" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#52c41a" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis dataKey="date" tickLine={false} axisLine={false} style={{ fontSize: 11, fill: '#8c8c8c' }} />
                          <YAxis tickLine={false} axisLine={false} style={{ fontSize: 11, fill: '#8c8c8c' }} />
                          <Tooltip />
                          <Legend verticalAlign="top" height={36} iconType="circle" />
                          <Area type="monotone" dataKey="Sales" stroke="#1890ff" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" name="Sales (₹)" />
                          <Area type="monotone" dataKey="Collections" stroke="#52c41a" strokeWidth={2} fillOpacity={1} fill="url(#colorColl)" name="Collections (₹)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>

                <Col xs={24} lg={8}>
                  <Card title="Brand Sales (All Brands)" size="small" style={{ borderRadius: 12 }}>
                    <div style={{ height: 300, width: '100%' }}>
                      {brandPieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={brandPieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            >
                              {brandPieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={['#1890ff', '#13c2c2', '#52c41a', '#fa8c16', '#eb2f96', '#722ed1', '#2f54eb', '#a0d911', '#fadb14', '#f5222d'][index % 10]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value) => `${value.toLocaleString()} Bags`} />
                            <Legend verticalAlign="bottom" height={36} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8c8c8c' }}>
                          No sales data available
                        </div>
                      )}
                    </div>
                  </Card>
                </Col>
              </Row>

              {/* Additional Visual Analytics Charts Row */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {/* 1. Month-on-Month Sales Performance BarChart */}
                <Col xs={24} md={12}>
                  <Card title="Month-on-Month Sales" size="small" style={{ borderRadius: 12 }}>
                    <div style={{ height: 260, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={momSalesData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis dataKey="month" tickLine={false} axisLine={false} style={{ fontSize: 10, fill: '#8c8c8c' }} />
                          <YAxis tickLine={false} axisLine={false} style={{ fontSize: 10, fill: '#8c8c8c' }} />
                          <Tooltip formatter={(value) => `₹ ${value.toLocaleString()}`} />
                          <Bar dataKey="Revenue" fill="#1890ff" radius={[4, 4, 0, 0]} name="Revenue (₹)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>

                {/* 2. Weekly Inflow vs Outflow */}
                <Col xs={24} md={12}>
                  <Card title="Weekly Inflow vs Outflow" size="small" style={{ borderRadius: 12 }}>
                    <div style={{ height: 260, width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyCashData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis dataKey="week" tickLine={false} axisLine={false} style={{ fontSize: 9, fill: '#8c8c8c' }} />
                          <YAxis tickLine={false} axisLine={false} style={{ fontSize: 10, fill: '#8c8c8c' }} />
                          <Tooltip formatter={(value) => `₹ ${value.toLocaleString()}`} />
                          <Legend verticalAlign="top" height={36} iconType="circle" />
                          <Bar dataKey="Inflow" fill="#52c41a" radius={[3, 3, 0, 0]} name="Inflow (₹)" />
                          <Bar dataKey="Outflow" fill="#f5222d" radius={[3, 3, 0, 0]} name="Outflow (₹)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </Col>
              </Row>

              {/* 4. Details Row */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {/* Top Debtors Table */}
                <Col xs={24} lg={14}>
                  <Card title="Top 5 Customer Outstandings (Debtors)" size="small" style={{ borderRadius: 12 }} extra={<Text type="secondary" style={{ fontSize: 12 }}>Actionable</Text>}>
                    <Table 
                      dataSource={topDebtors} 
                      pagination={false}
                      size="small"
                      columns={[
                        { title: 'Code', dataIndex: 'code', key: 'code', width: 80 },
                        { title: 'Customer Name', dataIndex: 'name', key: 'name', render: (t) => <a onClick={() => { setSelectedLedgerCustomer(t); setActiveTab('15'); }}>{t}</a> },
                        { 
                          title: 'Outstanding (₹)', 
                          dataIndex: 'balance', 
                          key: 'balance', 
                          align: 'right', 
                          render: (v, r) => (
                            <span style={{ fontWeight: 600, color: v > r.creditLimit ? '#f5222d' : '#262626' }}>
                              ₹ {v.toLocaleString()}
                            </span>
                          ) 
                        },
                        {
                          title: 'Limit Utilisation',
                          key: 'util',
                          render: (_, r) => {
                            const pct = r.creditLimit > 0 ? Math.min(100, Math.round((r.balance / r.creditLimit) * 100)) : 0;
                            let statusColor = '#52c41a';
                            if (pct > 90) statusColor = '#f5222d';
                            else if (pct > 70) statusColor = '#fa8c16';
                            return (
                              <div style={{ width: 120 }}>
                                <Progress percent={pct} strokeColor={statusColor} size="small" status={pct >= 100 ? 'exception' : 'active'} />
                              </div>
                            );
                          }
                        }
                      ]}
                    />
                  </Card>
                </Col>

                {/* Recent Activities Timeline */}
                <Col xs={24} lg={10}>
                  <Card title="Recent Activity Logs" size="small" style={{ borderRadius: 12 }}>
                    <div style={{ padding: '10px 10px 0 10px', height: 260, overflowY: 'auto' }}>
                      {dashboardRecentActivities.length > 0 ? (
                        <Timeline>
                          {dashboardRecentActivities.map(act => (
                            <Timeline.Item key={act.key} color={act.type === 'Sale' ? 'blue' : 'green'}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                                <Text strong style={{ fontSize: 12 }}>{act.type}</Text>
                                <Text type="secondary" style={{ fontSize: 10 }}>{act.date} {act.time}</Text>
                              </div>
                              <p style={{ margin: 0, fontSize: 12, color: '#595959' }}>{act.desc}</p>
                              <Text style={{ fontSize: 11, fontWeight: 600, color: act.type === 'Sale' ? '#1890ff' : '#52c41a' }}>
                                Amount: ₹ {act.amount.toLocaleString()} | logged by {act.user}
                              </Text>
                            </Timeline.Item>
                          ))}
                        </Timeline>
                      ) : (
                        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8c8c8c' }}>
                          No recent transactions found
                        </div>
                      )}
                    </div>
                  </Card>
                </Col>
              </Row>

              {/* 5. Classification Pie Chart & Info Panel */}
              <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                {!isStrictJVOnly && (
                  <Col xs={24} md={12}>
                    <Card title="Book Classifications Sales Share (JV vs AA)" size="small" style={{ borderRadius: 12 }}>
                      <Row align="middle">
                        <Col span={12}>
                          <div style={{ height: 180 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={dashboardClassData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={45}
                                  outerRadius={65}
                                  paddingAngle={4}
                                  dataKey="value"
                                >
                                  <Cell fill="#1890ff" />
                                  <Cell fill="#ff4d4f" />
                                </Pie>
                                <Tooltip formatter={(v) => `₹ ${v.toLocaleString()}`} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        </Col>
                        <Col span={12}>
                          <div>
                            <div style={{ marginBottom: 12 }}>
                              <Badge color="#1890ff" text={<Text strong>JV Book (Audit)</Text>} />
                              <div style={{ paddingLeft: 16, fontSize: 15, fontWeight: 700, color: '#1890ff' }}>
                                ₹ {jvAmt.toLocaleString()}
                              </div>
                            </div>
                            <div>
                              <Badge color="#ff4d4f" text={<Text strong>AA Book (Estimates)</Text>} />
                              <div style={{ paddingLeft: 16, fontSize: 15, fontWeight: 700, color: '#ff4d4f' }}>
                                ₹ {aaAmtVal.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        </Col>
                      </Row>
                    </Card>
                  </Col>
                )}

                <Col xs={24} md={isStrictJVOnly ? 24 : 12}>
                  <Card title="Quick Action Panel" size="small" style={{ borderRadius: 12, height: '100%' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: '10px 0' }}>
                      <Button type="primary" icon={<PlusOutlined />} onClick={() => { setSelectedSaleBrand(''); saleForm.resetFields(); saleForm.setFieldsValue({ date: dayjs(), classification: 'JV', items: [{ brand: undefined, type: undefined, qtyBags: undefined, rate: undefined }] }); setIsSaleModalOpen(true); }} style={{ height: 42, borderRadius: 6 }}>New Sales Entry</Button>
                      <Button icon={<PlusOutlined />} onClick={() => { setPurchasePricePerBag(0); setSelectedPurchaseBrand(''); purchaseForm.resetFields(); purchaseForm.setFieldsValue({ date: dayjs(), classification: 'JV', items: [{ brand: undefined, type: undefined, qtyBags: undefined, totalAmount: undefined }] }); setIsPurchaseModalOpen(true); }} style={{ height: 42, borderRadius: 6 }}>New Purchase Entry</Button>
                      <Button icon={<WalletOutlined />} onClick={() => { receiptForm.resetFields(); receiptForm.setFieldsValue({ date: dayjs(), classification: 'JV' }); setIsReceiptModalOpen(true); }} style={{ height: 42, borderRadius: 6 }}>Record Receipt</Button>
                      <Button icon={<TeamOutlined />} onClick={() => { customerForm.resetFields(); setIsCustomerModalOpen(true); }} style={{ height: 42, borderRadius: 6 }}>Add Customer</Button>
                    </div>
                    <div style={{ marginTop: 12, background: '#f9f9f9', padding: 12, borderRadius: 8, border: '1px solid #f0f0f0' }}>
                      <Text strong style={{ fontSize: 13, color: '#1F2937', display: 'block', marginBottom: 4 }}>💡 Pro-Tip</Text>
                      <Text style={{ fontSize: 12, color: '#4B5563' }}>
                        To print or download a party ledger, navigate to the <strong>Party Ledgers</strong> tab, search/select the client name, and click <strong>Download PDF Ledger</strong>. It will open the print layout ready to save.
                      </Text>
                    </div>
                  </Card>
                </Col>
              </Row>
            </div>
          )}

          {/* =================== 2. PRODUCTS =================== */}
          {activeTab === '2' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Products</Title><Text className="breadcrumb-text">Masters › Products</Text></div>
                <Space>
                  <Input placeholder="Search Products..." style={{ width: 250 }} value={searchProducts} onChange={e => setSearchProducts(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsProductModalOpen(true)}>Add Product</Button>
                </Space>
              </div>
              <div className="content-card">
                <Table dataSource={filteredProductsList} columns={[
                  { title: 'Code', dataIndex: 'code', key: 'code', ...getColumnProps('code', 'Code', 'string', filteredProductsList) },
                  { 
                    title: 'Brand', 
                    dataIndex: 'brand', 
                    key: 'brand',
                    render: (text, rec) => (
                      <Space>
                        {rec.brandLogo && <img src={rec.brandLogo} alt="Logo" style={{ height: 24, objectFit: 'contain' }} />}
                        <span>{text}</span>
                      </Space>
                    ),
                    ...getColumnProps('brand', 'Brand', 'string', filteredProductsList)
                  },
                  { title: 'Type', dataIndex: 'type', key: 'type', ...getColumnProps('type', 'Type', 'string', filteredProductsList) },
                  { title: 'Size', dataIndex: 'size', key: 'size', render: v => `${v} kg`, ...getColumnProps('size', 'Size', 'number', filteredProductsList) },
                  { title: 'HSN Code', dataIndex: 'hsn', key: 'hsn', ...getColumnProps('hsn', 'HSN Code', 'string', filteredProductsList) },
                  { title: 'Opening Stock', dataIndex: 'openingStock', key: 'openingStock', render: v => `${v || 0} Bags`, ...getColumnProps('openingStock', 'Opening Stock', 'number', filteredProductsList) },
                  { title: 'Action', key: 'action', render: (_, rec) => (
                    <Space>
                      <Button type="text" icon={<EditOutlined />} onClick={() => {
                        setEditingProduct(rec);
                        productForm.setFieldsValue({
                          brandName: rec.brand,
                          type: rec.type,
                          size: rec.size,
                          hsnCode: rec.hsn,
                          openingStock: rec.openingStock || 0
                        });
                        setIsProductModalOpen(true);
                      }} />
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Product', () => handleDeleteRecord('products', rec.key))} />
                    </Space>
                  ) }
                ]} />
              </div>
            </div>
          )}

          {/* =================== 3. SUPPLIERS =================== */}
          {activeTab === '3' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Suppliers</Title><Text className="breadcrumb-text">Masters › Suppliers</Text></div>
                <Space>
                  <Input placeholder="Search Suppliers..." style={{ width: 250 }} value={searchSellers} onChange={e => setSearchSellers(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsSellerModalOpen(true)}>Add Supplier</Button>
                </Space>
              </div>
              <div className="content-card">
                <Table dataSource={filteredSellersList} columns={[
                  { title: 'Code', dataIndex: 'code', key: 'code', ...getColumnProps('code', 'Code', 'string', filteredSellersList) },
                  { title: 'Name', dataIndex: 'name', key: 'name', ...getColumnProps('name', 'Name', 'string', filteredSellersList) },
                  { title: 'Phone', dataIndex: 'phone', key: 'phone', ...getColumnProps('phone', 'Phone', 'string', filteredSellersList) },
                  { title: 'City', dataIndex: 'city', key: 'city', ...getColumnProps('city', 'City', 'string', filteredSellersList) },
                  { title: 'Email', dataIndex: 'email', key: 'email', render: v => v || '—', ...getColumnProps('email', 'Email', 'string', filteredSellersList) },
                  { title: 'Opening Balance', dataIndex: 'openingBalance', render: v => `₹ ${parseFloat(v || 0).toLocaleString()}`, ...getColumnProps('openingBalance', 'Opening Balance', 'number', filteredSellersList) },
                  { title: 'Debit Limit', dataIndex: 'debitLimit', render: v => v ? `₹ ${parseFloat(v).toLocaleString()}` : 'No Limit', ...getColumnProps('debitLimit', 'Debit Limit', 'number', filteredSellersList) },
                  { 
                    title: 'Outstanding Balance', 
                    dataIndex: 'balance', 
                    render: (v, rec) => {
                      const opening = parseFloat(rec.openingBalance || 0);
                      const suppPurchases = (purchases || []).filter(p => p.seller === rec.name);
                      const totalPurchases = suppPurchases.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
                      const suppPayments = (sellerPayments || []).filter(p => p.seller === rec.name);
                      const totalPayments = suppPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
                      const suppDiscounts = (discounts || []).filter(d => d.seller === rec.name);
                      const totalDiscounts = suppDiscounts.reduce((sum, d) => sum + parseFloat(d.discountVal || 0), 0);
                      const finalBal = opening + totalPurchases - totalPayments - totalDiscounts;

                      return (
                        <Popover
                          trigger={['hover', 'click']}
                          placement="left"
                          title={
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#1E5FA8' }}>
                              <CalculatorOutlined />
                              <span>Maths Sum: {rec.name}</span>
                            </div>
                          }
                          content={
                            <div style={{ width: 290, fontSize: 12 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                <span style={{ color: '#6b7280' }}>Opening Balance:</span>
                                <strong style={{ color: '#d97706' }}>₹ {opening.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #e5e7eb' }}>
                                <span style={{ color: '#16a34a' }}>(+) Total Purchases:</span>
                                <strong style={{ color: '#16a34a' }}>+ ₹ {totalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #e5e7eb' }}>
                                <span style={{ color: '#dc2626' }}>(-) Payments Made:</span>
                                <strong style={{ color: '#dc2626' }}>- ₹ {totalPayments.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #e5e7eb' }}>
                                <span style={{ color: '#10B981' }}>(-) Total Discounts:</span>
                                <strong style={{ color: '#10B981' }}>- ₹ {totalDiscounts.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 2px 0', marginTop: 4, borderTop: '2px solid #1E5FA8' }}>
                                <strong style={{ color: '#1E5FA8' }}>(=) Outstanding Balance:</strong>
                                <strong style={{ color: finalBal > 0 ? '#d97706' : '#52c41a', fontSize: 13 }}>
                                  ₹ {finalBal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </strong>
                              </div>
                              <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4, fontStyle: 'italic' }}>
                                Maths Formula: Opening + Purchases - Payments - Discounts = Balance
                              </div>
                            </div>
                          }
                        >
                          <span style={{ cursor: 'pointer', borderBottom: '1px dotted #1E5FA8', fontWeight: 600, color: (v || 0) > 0 ? '#d97706' : '#52c41a' }}>
                            ₹ {parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} 🧮
                          </span>
                        </Popover>
                      );
                    },
                    ...getColumnProps('balance', 'Outstanding Balance', 'number', filteredSellersList) 
                  },
                  { title: 'Action', key: 'action', render: (_, rec) => (
                    <Space>
                      <Button type="text" icon={<EditOutlined />} onClick={() => {
                        setEditingSeller(rec);
                        sellerForm.setFieldsValue({
                          name: rec.name,
                          phone: rec.phone,
                          city: rec.city,
                          email: rec.email,
                          openingBalance: rec.openingBalance,
                          debitLimit: rec.debitLimit,
                          balance: rec.balance
                        });
                        setIsSellerModalOpen(true);
                      }} />
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Supplier', () => handleDeleteRecord('sellers', rec.key))} />
                    </Space>
                  ) }
                ]} />
              </div>
            </div>
          )}

          {/* =================== 4. CUSTOMERS =================== */}
          {activeTab === '4' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Customers</Title><Text className="breadcrumb-text">Masters › Customers</Text></div>
                <Space>
                  <Input placeholder="Search Customers..." style={{ width: 250 }} value={searchCustomers} onChange={e => setSearchCustomers(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCustomerModalOpen(true)}>Add Customer</Button>
                </Space>
              </div>
              <div className="content-card">
                <Row gutter={16}>
                  <Col span={24}>
                    <Table dataSource={filteredCustomersList} columns={[
                      { title: 'Code', dataIndex: 'code', key: 'code', ...getColumnProps('code', 'Code', 'string', filteredCustomersList) },
                      { title: 'Name', dataIndex: 'name', key: 'name', ...getColumnProps('name', 'Name', 'string', filteredCustomersList) },
                      { title: 'Phone', dataIndex: 'phone', key: 'phone', ...getColumnProps('phone', 'Phone', 'string', filteredCustomersList) },
                      { title: 'Alt Phone', dataIndex: 'phoneSecondary', key: 'phoneSecondary', render: v => v || '-', ...getColumnProps('phoneSecondary', 'Alt Phone', 'string', filteredCustomersList) },
                      { title: 'Sales Person', dataIndex: 'salespersonName', key: 'salespersonName', ...getColumnProps('salespersonName', 'Sales Person', 'string', filteredCustomersList) },
                      { 
                        title: 'Outstanding Balance', 
                        dataIndex: 'balance', 
                        render: (v, rec) => {
                          const opening = parseFloat(rec.openingBalance || 0);
                          const custSales = (sales || []).filter(s => s.customer === rec.name);
                          const totalSalesWithFU = custSales.reduce((sum, s) => {
                            const fRate = parseFloat(s.freightRate || 0);
                            const uRate = parseFloat(s.unloadingRate || 0);
                            const bags = parseInt(s.qtyBags || 0);
                            return sum + (s.amount || 0) + bags * (fRate + uRate);
                          }, 0);
                          const custReceipts = (receipts || []).filter(r => r.customer === rec.name);
                          const totalReceipts = custReceipts.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
                          const finalBal = opening + totalSalesWithFU - totalReceipts;

                          return (
                            <Popover
                              trigger={['hover', 'click']}
                              placement="left"
                              title={
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#1E5FA8' }}>
                                  <CalculatorOutlined />
                                  <span>Maths Sum: {rec.name}</span>
                                </div>
                              }
                              content={
                                <div style={{ width: 290, fontSize: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                    <span style={{ color: '#6b7280' }}>Opening Balance:</span>
                                    <strong style={{ color: '#d97706' }}>₹ {opening.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #e5e7eb' }}>
                                    <span style={{ color: '#16a34a' }}>(+) Total Sales (with F&U):</span>
                                    <strong style={{ color: '#16a34a' }}>+ ₹ {totalSalesWithFU.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #e5e7eb' }}>
                                    <span style={{ color: '#dc2626' }}>(-) Total Receipts Received:</span>
                                    <strong style={{ color: '#dc2626' }}>- ₹ {totalReceipts.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 2px 0', marginTop: 4, borderTop: '2px solid #1E5FA8' }}>
                                    <strong style={{ color: '#1E5FA8' }}>(=) Outstanding Balance:</strong>
                                    <strong style={{ color: finalBal > 0 ? '#f5222d' : '#52c41a', fontSize: 13 }}>
                                      ₹ {finalBal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </strong>
                                  </div>
                                  <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4, fontStyle: 'italic' }}>
                                    Maths Formula: Opening Bal + Sales - Receipts = Outstanding
                                  </div>
                                </div>
                              }
                            >
                              <span style={{ cursor: 'pointer', borderBottom: '1px dotted #1E5FA8', fontWeight: 600, color: (v || 0) > 0 ? '#f5222d' : '#52c41a' }}>
                                ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} 🧮
                              </span>
                            </Popover>
                          );
                        },
                        ...getColumnProps('balance', 'Outstanding Balance', 'number', filteredCustomersList) 
                      },
                      { 
                        title: 'Last Transaction', 
                        key: 'lastTx', 
                        ...getColumnProps(
                          rec => {
                            const custReceipts = receipts.filter(rc => rc.customer === rec.name);
                            const custSales = sales.filter(s => s.customer === rec.name);
                            const timestamps = [
                              ...custReceipts.map(r => new Date(r.date).getTime()),
                              ...custSales.map(s => new Date(s.date).getTime())
                            ].filter(t => !isNaN(t));
                            if (timestamps.length === 0) return 999999;
                            const maxTimestamp = Math.max(...timestamps);
                            const latestDate = dayjs(maxTimestamp);
                            return dayjs().diff(latestDate, 'day');
                          }, 
                          'Last Transaction', 
                          'number', 
                          filteredCustomersList
                        ),
                        render: (_, rec) => {
                          const custReceipts = receipts.filter(rc => rc.customer === rec.name);
                          const custSales = sales.filter(s => s.customer === rec.name);
                          const timestamps = [
                            ...custReceipts.map(r => new Date(r.date).getTime()),
                            ...custSales.map(s => new Date(s.date).getTime())
                          ].filter(t => !isNaN(t));
                          if (timestamps.length === 0) return <Tag color="default">No Transactions</Tag>;
                          const maxTimestamp = Math.max(...timestamps);
                          const latestDate = dayjs(maxTimestamp);
                          const diffDays = dayjs().diff(latestDate, 'day');
                          let color = 'green';
                          if (diffDays > 60) color = 'red';
                          else if (diffDays > 30) color = 'orange';
                          return (
                            <Tag color={color}>
                              {diffDays === 0 ? 'Today' : `${diffDays} days ago (${latestDate.format('DD-MM-YYYY')})`}
                            </Tag>
                          );
                        }
                      },
                      { title: 'Action', key: 'action', render: (_, rec) => (
                        <Space>
                          <Button type="text" style={{ color: '#25D366' }} icon={<SendOutlined />} onClick={() => shareOnWhatsApp(rec.phone, `Hi, this is Amsam Agency. We would like to send you an update on the outstanding amount of your account. Please find the details below:\n\nCustomer: ${rec.name}\nOutstanding Balance: ₹${(rec.balance || 0).toLocaleString()}\n\nPlease find the attachment for detailed ledger.`)} />
                          <Button type="text" icon={<EditOutlined />} onClick={() => {
                            setEditingCustomer(rec);
                            customerForm.setFieldsValue(rec);
                            setIsCustomerModalOpen(true);
                          }} />
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Customer', () => handleDeleteRecord('customers', rec.key))} />
                        </Space>
                      ) }
                    ]} />
                  </Col>
                </Row>
              </div>
            </div>
          )}

          {/* =================== 5. SALES =================== */}
          {activeTab === '5' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Sales Invoices</Title><Text className="breadcrumb-text">Sales › All Invoices</Text></div>
                <Space>
                  <DatePicker.RangePicker 
                    value={salesDateRange} 
                    onChange={val => setSalesDateRange(val || [null, null])} 
                    format="DD-MM-YYYY"
                    allowClear
                    placeholder={['Start Date', 'End Date']}
                  />
                  <Input placeholder="Search Sales..." style={{ width: 200 }} value={searchSales} onChange={e => setSearchSales(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { setSelectedSaleBrand(''); saleForm.resetFields(); saleForm.setFieldsValue({ date: dayjs(), classification: 'JV', items: [{ brand: undefined, type: undefined, qtyBags: undefined, rate: undefined }] }); setIsSaleModalOpen(true); }}>New Sale Entry</Button>
                </Space>
              </div>
              <div className="content-card">
                {(() => {
                  const salesColumns = [
                    { title: 'Invoice No', dataIndex: 'entryNo', key: 'entryNo', fixed: 'left', width: 140, ...getColumnProps('entryNo', 'Invoice No', 'string', filteredSalesList) },
                    { title: 'Date', dataIndex: 'date', key: 'date', fixed: 'left', width: 110, render: d => d ? dayjs(d).format('DD-MM-YYYY') : '', ...getColumnProps('date', 'Date', 'date', filteredSalesList) },
                    { title: 'Customer', dataIndex: 'customer', key: 'customer', fixed: 'left', width: 180, ...getColumnProps('customer', 'Customer', 'string', filteredSalesList) },
                    { title: 'Brand', dataIndex: 'brand', key: 'brand', width: 120, ...getColumnProps('brand', 'Brand', 'string', filteredSalesList) },
                    { title: 'Bags', dataIndex: 'qtyBags', key: 'qtyBags', width: 100, ...getColumnProps('qtyBags', 'Bags', 'number', filteredSalesList) },
                    { title: 'Rate (₹)', dataIndex: 'rate', key: 'rate', width: 100, ...getColumnProps('rate', 'Rate', 'number', filteredSalesList) },
                    { 
                      title: 'Amount (₹)', 
                      dataIndex: 'amount', 
                      width: 140, 
                      render: (v, rec) => {
                        const bags = parseInt(rec.qtyBags || 0);
                        const rate = parseFloat(rec.rate || 0);
                        const baseAmt = bags * rate;
                        const fRate = parseFloat(rec.freightRate || 0);
                        const uRate = parseFloat(rec.unloadingRate || 0);
                        const fAmt = bags * fRate;
                        const uAmt = bags * uRate;
                        const totalWithFU = baseAmt + fAmt + uAmt;

                        return (
                          <Popover
                            trigger={['hover', 'click']}
                            placement="top"
                            title={
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#1E5FA8' }}>
                                <CalculatorOutlined />
                                <span>Maths Sum: Invoice {rec.entryNo}</span>
                              </div>
                            }
                            content={
                              <div style={{ width: 280, fontSize: 12 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                  <span style={{ color: '#4b5563' }}>Base Cement ({bags} bags × ₹{rate}):</span>
                                  <strong>₹ {baseAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                </div>
                                {fRate > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                    <span style={{ color: '#16a34a' }}>(+) Freight ({bags} × ₹{fRate}):</span>
                                    <strong style={{ color: '#16a34a' }}>+ ₹ {fAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                {uRate > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                    <span style={{ color: '#16a34a' }}>(+) Unloading ({bags} × ₹{uRate}):</span>
                                    <strong style={{ color: '#16a34a' }}>+ ₹ {uAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 2px 0', marginTop: 4, borderTop: '2px solid #1E5FA8' }}>
                                  <strong style={{ color: '#1E5FA8' }}>(=) Total Receivable:</strong>
                                  <strong style={{ color: '#1E5FA8', fontSize: 13 }}>
                                    ₹ {totalWithFU.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                  </strong>
                                </div>
                                <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4, fontStyle: 'italic' }}>
                                  Maths Formula: (Bags × Rate) + Freight + Unloading = Total
                                </div>
                              </div>
                            }
                          >
                            <span style={{ cursor: 'pointer', borderBottom: '1px dotted #1E5FA8', fontWeight: 600 }}>
                              ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} 🧮
                            </span>
                          </Popover>
                        );
                      },
                      ...getColumnProps('amount', 'Amount', 'number', filteredSalesList) 
                    },
                    { title: 'Vehicle No', dataIndex: 'vehicleNo', key: 'vehicleNo', width: 130, ...getColumnProps('vehicleNo', 'Vehicle No', 'string', filteredSalesList) },
                    { title: 'Despatch From', dataIndex: 'despatchFrom', key: 'despatchFrom', width: 140, ...getColumnProps('despatchFrom', 'Despatch From', 'string', filteredSalesList) },
                    { title: 'Sales Person', dataIndex: 'salespersonName', key: 'salespersonName', width: 150, ...getColumnProps('salespersonName', 'Sales Person', 'string', filteredSalesList) },
                  ];
                  if (role === 'Owner' || role === 'Admin') {
                    salesColumns.push({ title: 'Added By', dataIndex: 'addedBy', key: 'addedBy', width: 120, render: v => v || 'Staff' });
                  }
                  salesColumns.push({
                    title: 'Action',
                    key: 'action',
                    fixed: 'right',
                    width: 120,
                    render: (_, rec) => (
                      <Space>
                        <Button type="text" icon={<EyeOutlined />} onClick={() => setViewingSaleInvoice(rec)} />
                        <Button type="text" icon={<EditOutlined />} onClick={() => {
                          // Collect ALL items belonging to this saleId (multi-item sale support)
                          const allSaleItems = sales
                            .filter(s => s.saleId === rec.saleId)
                            .sort((a, b) => a.key.localeCompare(b.key))
                            .map(s => ({ brand: s.brand, type: s.type, qtyBags: s.qtyBags, rate: s.rate }));
                          setEditingSale(rec);
                          saleForm.setFieldsValue({
                            ...rec,
                            date: dayjs(rec.date),
                            items: allSaleItems
                          });
                          setIsSaleModalOpen(true);
                        }} />
                        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Sale Record', () => handleDeleteRecord('sales', rec.key))} />
                      </Space>
                    )
                  });
                  return <Table dataSource={filteredSalesList} columns={salesColumns} scroll={{ x: 'max-content' }} />;
                })()}
              </div>
            </div>
          )}

          {/* =================== 6. PURCHASES =================== */}
          {activeTab === '6' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Purchases</Title><Text className="breadcrumb-text">Purchases › All Entries</Text></div>
                <Space>
                  <DatePicker.RangePicker 
                    value={purchaseDateRange} 
                    onChange={val => setPurchaseDateRange(val || [null, null])} 
                    format="DD-MM-YYYY"
                    allowClear
                    placeholder={['Start Date', 'End Date']}
                  />
                  <Input placeholder="Search Purchases..." style={{ width: 200 }} value={searchPurchases} onChange={e => setSearchPurchases(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { setPurchasePricePerBag(0); setSelectedPurchaseBrand(''); purchaseForm.resetFields(); purchaseForm.setFieldsValue({ date: dayjs(), classification: 'JV', items: [{ brand: undefined, type: undefined, qtyBags: undefined, totalAmount: undefined }] }); setIsPurchaseModalOpen(true); }}>New Purchase Entry</Button>
                </Space>
              </div>
              <div className="content-card">
                {(() => {
                  const purchaseColumns = [
                    { title: 'Purchase Code', dataIndex: 'entryNo', key: 'entryNo', fixed: 'left', width: 150, ...getColumnProps('entryNo', 'Purchase Code', 'string', filteredPurchasesList) },
                    { title: 'Supplier Invoice No', dataIndex: 'invoiceNo', key: 'invoiceNo', fixed: 'left', width: 150, ...getColumnProps('invoiceNo', 'Supplier Invoice No', 'string', filteredPurchasesList) },
                    { title: 'Date', dataIndex: 'date', key: 'date', fixed: 'left', width: 110, render: d => d ? dayjs(d).format('DD-MM-YYYY') : '', ...getColumnProps('date', 'Date', 'date', filteredPurchasesList) },
                    { title: 'Supplier', dataIndex: 'seller', key: 'seller', fixed: 'left', width: 180, ...getColumnProps('seller', 'Supplier', 'string', filteredPurchasesList) },
                    { title: 'Brand', dataIndex: 'brand', key: 'brand', width: 120, ...getColumnProps('brand', 'Brand', 'string', filteredPurchasesList) },
                    { title: 'Type/Grade', dataIndex: 'type', key: 'type', width: 120, ...getColumnProps('type', 'Type/Grade', 'string', filteredPurchasesList) },
                    { title: 'Qty Bags', dataIndex: 'qtyBags', key: 'qtyBags', width: 100, ...getColumnProps('qtyBags', 'Qty Bags', 'number', filteredPurchasesList) },
                    { title: 'Original Rate', dataIndex: 'costRate', width: 120, render: v => `₹ ${(v || 0).toFixed(2)}`, ...getColumnProps('costRate', 'Original Rate', 'number', filteredPurchasesList) },
                    { title: 'Applied Discount', dataIndex: 'appliedDiscount', key: 'appliedDiscount', width: 150, render: (val, rec) => val !== 'None' ? `${val} (₹${rec.perBagDiscount}/bag)` : 'None', ...getColumnProps('appliedDiscount', 'Applied Discount', 'string', filteredPurchasesList) },
                    { title: 'Net Cost / Bag', dataIndex: 'netCostRate', width: 120, render: v => `₹ ${(v || 0).toFixed(2)}`, ...getColumnProps('netCostRate', 'Net Cost / Bag', 'number', filteredPurchasesList) },
                    { title: 'Original Amount', dataIndex: 'amount', width: 130, render: v => `₹ ${(v || 0).toLocaleString()}`, ...getColumnProps('amount', 'Original Amount', 'number', filteredPurchasesList) },
                    { 
                      title: 'Net Amount', 
                      dataIndex: 'discountedAmount', 
                      width: 140, 
                      render: (v, rec) => {
                        const bags = parseInt(rec.qtyBags || 0);
                        const origCost = parseFloat(rec.costRate || 0);
                        const origAmt = parseFloat(rec.amount || (bags * origCost));
                        const perBagDisc = parseFloat(rec.perBagDiscount || 0);
                        const totalDisc = bags * perBagDisc;
                        const netAmt = parseFloat(rec.discountedAmount || (origAmt - totalDisc));

                        return (
                          <Popover
                            trigger={['hover', 'click']}
                            placement="top"
                            title={
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#1E5FA8' }}>
                                <CalculatorOutlined />
                                <span>Maths Sum: Purchase {rec.entryNo}</span>
                              </div>
                            }
                            content={
                              <div style={{ width: 280, fontSize: 12 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                  <span style={{ color: '#4b5563' }}>Original Gross ({bags} bags × ₹{origCost.toFixed(2)}):</span>
                                  <strong>₹ {origAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                </div>
                                {perBagDisc > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', borderBottom: '1px dashed #e5e7eb' }}>
                                    <span style={{ color: '#10B981' }}>(-) Discount ({bags} × ₹{perBagDisc.toFixed(2)}/bag):</span>
                                    <strong style={{ color: '#10B981' }}>- ₹ {totalDisc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 2px 0', marginTop: 4, borderTop: '2px solid #1E5FA8' }}>
                                  <strong style={{ color: '#1E5FA8' }}>(=) Net Supplier Payable:</strong>
                                  <strong style={{ color: '#1E5FA8', fontSize: 13 }}>
                                    ₹ {netAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                  </strong>
                                </div>
                                <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4, fontStyle: 'italic' }}>
                                  Maths Formula: Gross Amount - Discount = Net Payable
                                </div>
                              </div>
                            }
                          >
                            <span style={{ cursor: 'pointer', borderBottom: '1px dotted #1E5FA8', fontWeight: 600 }}>
                              ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} 🧮
                            </span>
                          </Popover>
                        );
                      },
                      ...getColumnProps('discountedAmount', 'Net Amount', 'number', filteredPurchasesList) 
                    },
                    { title: 'Vehicle No', dataIndex: 'vehicleNo', key: 'vehicleNo', width: 130, ...getColumnProps('vehicleNo', 'Vehicle No', 'string', filteredPurchasesList) },
                    { title: 'Shipping Location', dataIndex: 'despatchFrom', key: 'despatchFrom', width: 160, render: v => v || '—', ...getColumnProps('despatchFrom', 'Shipping Location', 'string', filteredPurchasesList) },
                    { title: 'Remarks', dataIndex: 'remarks', key: 'remarks', width: 150, render: v => v || '—', ...getColumnProps('remarks', 'Remarks', 'string', filteredPurchasesList) },
                  ];
                  if (role === 'Owner' || role === 'Admin') {
                    purchaseColumns.push({ title: 'Added By', dataIndex: 'addedBy', key: 'addedBy', width: 120, render: v => v || 'Staff' });
                  }
                  purchaseColumns.push({
                    title: 'Action',
                    key: 'action',
                    fixed: 'right',
                    width: 100,
                    render: (_, rec) => (
                       <Space>
                         <Button type="text" icon={<EditOutlined />} onClick={() => {
                           const record = rec;
                           // Collect ALL items belonging to this purchaseId (multi-item purchase support)
                           const allPurchaseItems = purchases
                             .filter(p => p.purchaseId === rec.purchaseId)
                             .sort((a, b) => a.key.localeCompare(b.key))
                             .map(p => ({ brand: p.brand, type: p.type, qtyBags: p.qtyBags, totalAmount: p.amount }));
                           setEditingPurchase(record);
                           setSelectedPurchaseBrand(rec.brand || '');
                           purchaseForm.setFieldsValue({
                             classification: record.classification,
                             seller: record.seller,
                             customer: record.customer === 'Direct Load' ? null : record.customer,
                             date: dayjs(record.date),
                             invoiceNo: record.invoiceNo,
                             vehicleNo: record.vehicleNo,
                             despatchFrom: record.despatchFrom,
                             remarks: record.remarks,
                             items: allPurchaseItems
                           });
                           setIsPurchaseModalOpen(true);
                         }} />
                         <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Purchase Record', () => handleDeleteRecord('purchases', rec.key))} />
                       </Space>
                    )
                  });
                  return <Table dataSource={filteredPurchasesList} columns={purchaseColumns} scroll={{ x: 'max-content' }} />;
                })()}
              </div>
            </div>
          )}

          {/* =================== 7. CUSTOMER RECEIPTS =================== */}
          {activeTab === '7' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Customer Receipts</Title><Text className="breadcrumb-text">Accounts › Receipts</Text></div>
                <Space>
                  <DatePicker.RangePicker 
                    value={receiptDateRange} 
                    onChange={val => setReceiptDateRange(val || [null, null])} 
                    format="DD-MM-YYYY"
                    allowClear
                    placeholder={['Start Date', 'End Date']}
                  />
                  <Input placeholder="Search Receipts..." style={{ width: 200 }} value={searchReceipts} onChange={e => setSearchReceipts(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { receiptForm.resetFields(); receiptForm.setFieldsValue({ date: dayjs(), classification: 'JV' }); setIsReceiptModalOpen(true); }}>New Receipt</Button>
                </Space>
              </div>
              <div className="content-card">
                {(() => {
                  const receiptColumns = [
                    { title: 'Receipt No', dataIndex: 'receiptNo', key: 'receiptNo', ...getColumnProps('receiptNo', 'Receipt No', 'string', filteredReceiptsList) },
                    { title: 'Date', dataIndex: 'date', key: 'date', render: d => d ? dayjs(d).format('DD-MM-YYYY') : '', ...getColumnProps('date', 'Date', 'date', filteredReceiptsList) },
                    { title: 'Customer', dataIndex: 'customer', key: 'customer', ...getColumnProps('customer', 'Customer', 'string', filteredReceiptsList) },
                    { title: 'Amount', dataIndex: 'amount', render: v => `₹ ${(v || 0).toLocaleString()}`, ...getColumnProps('amount', 'Amount', 'number', filteredReceiptsList) },
                    { title: 'Mode', dataIndex: 'mode', key: 'mode', ...getColumnProps('mode', 'Mode', 'string', filteredReceiptsList) },
                    { title: 'Bank Account/Details', dataIndex: 'bankName', key: 'bankName', ...getColumnProps('bankName', 'Bank Account/Details', 'string', filteredReceiptsList) },
                    { title: 'Reference', dataIndex: 'reference', key: 'reference', render: ref => ref || '—', ...getColumnProps('reference', 'Reference', 'string', filteredReceiptsList) },
                  ];
                  if (role === 'Owner' || role === 'Admin') {
                    receiptColumns.push({ title: 'Added By', dataIndex: 'addedBy', key: 'addedBy', render: v => v || 'Staff' });
                  }
                  receiptColumns.push({
                    title: 'Action',
                    key: 'action',
                    render: (_, rec) => {
                      const cust = customers.find(c => c.name === rec.customer);
                      return (
                        <Space>
                          <Button type="text" style={{ color: '#25D366' }} icon={<SendOutlined />} onClick={() => shareOnWhatsApp(cust?.phone, `Dear ${rec.customer},\n\nGreetings from Amsam Agency! 🙏\n\nWe have received your payment of ₹${(rec.amount || 0).toLocaleString()} on ${dayjs(rec.date).format('DD-MM-YYYY')} via ${rec.mode}. Thank you so much for your prompt payment!\n\nReceipt No: ${rec.receiptNo || '—'}\nReference: ${rec.reference || '—'}\n\nYour current outstanding balance is ₹${(cust?.balance || 0).toLocaleString()}.\n\nWe truly appreciate your business and look forward to serving you! 😊\n\nWarm regards,\nAmsam Agency\nPunjai Pulliampatti`)} />
                          <Button type="text" icon={<EditOutlined />} onClick={() => {
                            setEditingReceipt(rec);
                            receiptForm.setFieldsValue({
                              ...rec,
                              date: dayjs(rec.date)
                            });
                            setIsReceiptModalOpen(true);
                          }} />
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Receipt Record', () => handleDeleteRecord('receipts', rec.key))} />
                        </Space>
                      );
                    }
                  });
                  return <Table dataSource={filteredReceiptsList} columns={receiptColumns} />;
                })()}
              </div>
            </div>
          )}

          {/* =================== 8. SUPPLIER PAYMENTS =================== */}
          {activeTab === '8' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Supplier Payments</Title><Text className="breadcrumb-text">Accounts › Supplier Payments</Text></div>
                <Space>
                  <DatePicker.RangePicker 
                    value={paymentDateRange} 
                    onChange={val => setPaymentDateRange(val || [null, null])} 
                    format="DD-MM-YYYY"
                    allowClear
                    placeholder={['Start Date', 'End Date']}
                  />
                  <Input placeholder="Search Payments..." style={{ width: 200 }} value={searchSellerPayments} onChange={e => setSearchSellerPayments(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { sellerPaymentForm.resetFields(); sellerPaymentForm.setFieldsValue({ date: dayjs() }); setIsSellerPaymentModalOpen(true); }}>New Supplier Payment</Button>
                </Space>
              </div>
              <div className="content-card">
                {(() => {
                  const supplierPaymentColumns = [
                    { title: 'Payment No', dataIndex: 'paymentNo', key: 'paymentNo', ...getColumnProps('paymentNo', 'Payment No', 'string', filteredSellerPaymentsList) },
                    { title: 'Date', dataIndex: 'date', key: 'date', render: d => d ? dayjs(d).format('DD-MM-YYYY') : '', ...getColumnProps('date', 'Date', 'date', filteredSellerPaymentsList) },
                    { title: 'Supplier', dataIndex: 'seller', key: 'seller', ...getColumnProps('seller', 'Supplier', 'string', filteredSellerPaymentsList) },
                    { title: 'Amount Paid', dataIndex: 'amount', render: v => `₹ ${(v || 0).toLocaleString()}`, ...getColumnProps('amount', 'Amount Paid', 'number', filteredSellerPaymentsList) },
                    { title: 'Mode', dataIndex: 'mode', key: 'mode', ...getColumnProps('mode', 'Mode', 'string', filteredSellerPaymentsList) },
                    { title: 'Bank Account / Source', dataIndex: 'bankDetails', key: 'bankDetails', ...getColumnProps('bankDetails', 'Bank Account / Source', 'string', filteredSellerPaymentsList) },
                    { title: 'Reference (UTR/Cheque)', dataIndex: 'reference', key: 'reference', render: ref => ref || '—', ...getColumnProps('reference', 'Reference', 'string', filteredSellerPaymentsList) },
                  ];
                  if (role === 'Owner' || role === 'Admin') {
                    supplierPaymentColumns.push({ title: 'Added By', dataIndex: 'addedBy', key: 'addedBy', render: v => v || 'Staff' });
                  }
                  supplierPaymentColumns.push({
                    title: 'Action',
                    key: 'action',
                    render: (_, rec) => (
                      <Space>
                        <Button type="text" icon={<EditOutlined />} onClick={() => {
                          setEditingSellerPayment(rec);
                          sellerPaymentForm.setFieldsValue({
                            ...rec,
                            date: dayjs(rec.date)
                          });
                          setIsSellerPaymentModalOpen(true);
                        }} />
                        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Supplier Payment Record', () => handleDeleteRecord('seller-payments', rec.key))} />
                      </Space>
                    )
                  });
                  return <Table dataSource={filteredSellerPaymentsList} columns={supplierPaymentColumns} />;
                })()}
              </div>
            </div>
          )}

          {/* =================== 12. DISCOUNTS =================== */}
          {activeTab === '12' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div><Title level={4} style={{ margin: 0 }}>Discounts</Title><Text className="breadcrumb-text">Settings › Discount Schemes</Text></div>
                <Space>
                  <DatePicker.RangePicker 
                    value={discountDateRange} 
                    onChange={val => setDiscountDateRange(val || [null, null])} 
                    format="DD-MM-YYYY"
                    allowClear
                    placeholder={['Start Date', 'End Date']}
                  />
                  <Input placeholder="Search Discounts..." style={{ width: 200 }} value={searchDiscounts} onChange={e => setSearchDiscounts(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingDiscount(null); discountForm.resetFields(); setIsDiscountModalOpen(true); }}>Create Discount Scheme</Button>
                </Space>
              </div>
              <div className="content-card">
                <Table dataSource={filteredDiscountsList} columns={[
                  { title: 'Scheme Name', dataIndex: 'name', key: 'name', ...getColumnProps('name', 'Scheme Name', 'string', filteredDiscountsList) },
                  { title: 'Supplier', dataIndex: 'seller', key: 'seller', ...getColumnProps('seller', 'Supplier', 'string', filteredDiscountsList) },
                  { title: 'Total Discount (₹)', dataIndex: 'discountVal', render: v => `₹ ${parseFloat(v || 0).toLocaleString()}`, ...getColumnProps('discountVal', 'Total Discount', 'number', filteredDiscountsList) },
                  { title: 'Discount per Bag (₹)', dataIndex: 'perBagDiscount', render: v => `₹ ${parseFloat(v || 0).toLocaleString()}`, ...getColumnProps('perBagDiscount', 'Discount per Bag', 'number', filteredDiscountsList) },
                  { title: 'From Date', dataIndex: 'fromDate', key: 'fromDate', render: d => d ? dayjs(d).format('DD-MM-YYYY') : '', ...getColumnProps('fromDate', 'From Date', 'date', filteredDiscountsList) },
                  { title: 'To Date', dataIndex: 'toDate', key: 'toDate', render: d => d ? dayjs(d).format('DD-MM-YYYY') : '', ...getColumnProps('toDate', 'To Date', 'date', filteredDiscountsList) },
                  { 
                    title: 'Action', 
                    key: 'action', 
                    render: (_, rec) => (
                      <Space>
                        <Button 
                          type="text" 
                          icon={<EyeOutlined style={{ color: '#1E5FA8' }} />} 
                          title="View Eligible Entries & Calculations" 
                          onClick={() => {
                            setViewingDiscount(rec);
                            setIsDiscountViewModalOpen(true);
                          }} 
                        />
                        <Button type="text" icon={<EditOutlined />} onClick={() => {
                          setEditingDiscount(rec);
                          discountForm.setFieldsValue({
                            name: rec.name,
                            seller: rec.seller,
                            productIds: rec.productIds,
                            dates: [dayjs(rec.fromDate), dayjs(rec.toDate)],
                            discountVal: rec.discountVal,
                            despatchLocations: rec.despatchLocations || []
                          });
                          setIsDiscountModalOpen(true);
                        }} />
                        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Discount Scheme', () => handleDeleteRecord('discounts', rec.key))} />
                      </Space>
                    ) 
                  }
                ]} />
              </div>
            </div>
          )}

          {/* =================== 15. LEDGERS TAB =================== */}
          {activeTab === '15' && (
            <div>
              <Title level={4} style={{ marginBottom: 4 }}>Party Ledger Statements</Title>
              <Text className="breadcrumb-text">Financials › Statements › Party Ledgers</Text>
              
              <div style={{ marginTop: 16, marginBottom: 16, padding: '16px', background: 'var(--bg-gray)', borderRadius: 8 }}>
                <Space wrap size="large">
                  {!isStrictJVOnly && (
                    <div>
                      <Text strong>Class Filter:</Text>
                      <Radio.Group value={ledgerClassFilter} onChange={e => setLedgerClassFilter(e.target.value)} style={{ marginLeft: 8 }}>
                        <Radio.Button value="ALL">All Transactions</Radio.Button>
                        <Radio.Button value="JV">JV Book Only</Radio.Button>
                        <Radio.Button value="AA">AA Book Only</Radio.Button>
                      </Radio.Group>
                    </div>
                  )}
                  <div>
                    <Text strong>Date Range:</Text>
                    <DatePicker.RangePicker 
                      value={ledgerDateRange} 
                      onChange={setLedgerDateRange} 
                      style={{ width: 260, marginLeft: 8 }} 
                    />
                    {ledgerDateRange && <Button type="text" danger onClick={() => setLedgerDateRange(null)} style={{ marginLeft: 4 }}>Clear</Button>}
                  </div>
                </Space>
              </div>

              <Tabs defaultActiveKey="custLedger">
                <Tabs.TabPane tab="Customer Ledger" key="custLedger">
                  <div style={{ marginBottom: 20, display: 'flex', gap: 16, alignItems: 'center' }}>
                    <Select 
                      showSearch
                      placeholder="Search / Select Customer" 
                      style={{ width: 300 }} 
                      value={selectedLedgerCustomer || undefined}
                      onChange={setSelectedLedgerCustomer}
                      options={customers.map(c => ({ value: c.name, label: c.name }))}
                    />
                    <Button type="primary" icon={<SendOutlined />} disabled={!selectedLedgerCustomer} onClick={() => {
                      const cust = customers.find(c => c.name === selectedLedgerCustomer);
                      if (cust) {
                        const ledgerData = getCustomerLedgerDataFiltered(selectedLedgerCustomer);
                        const summary = getLedgerSummary(ledgerData, true);
                        handleShareLedger(
                          `${cust.name.replace(/[^a-zA-Z0-9]/g, '_')}_Statement`, 
                          'print-area-customer', 
                          cust.phone, 
                          `Hi, this is Amsam Agency. We would like to send you an update on the outstanding amount of your account. Please find the details below:\n\nCustomer: ${cust.name}\nOutstanding Balance: ₹${summary.closingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n\nPlease find the attachment for detailed ledger.`
                        );
                      }
                    }}>Share Outstanding Statement</Button>
                    <Button icon={<DownloadOutlined />} disabled={!selectedLedgerCustomer} onClick={() => handlePrintLedger(selectedLedgerCustomer, 'print-area-customer')}>Download PDF Ledger</Button>
                  </div>

                  {selectedLedgerCustomer && (() => {
                    const cust = customers.find(c => c.name === selectedLedgerCustomer);
                    if (!cust) return null;
                    const ledgerData = getCustomerLedgerDataFiltered(selectedLedgerCustomer);
                    const summary = getLedgerSummary(ledgerData, true);
                    const startDateStr = ledgerDateRange ? ledgerDateRange[0].format('DD MMM YYYY') : '01 Jul 2026';
                    const endDateStr = ledgerDateRange ? ledgerDateRange[1].format('DD MMM YYYY') : dayjs().format('DD MMM YYYY');

                    return (
                      <Card className="ledger-sheet-card" style={{ borderTop: '4px solid #1E5FA8', padding: '12px 16px', background: '#fff' }} id="print-area-customer">
                        {/* 1. Header (visible on screen & print) */}
                        <div className="ledger-sheet-header" style={{ borderBottom: '2px solid #1E5FA8', paddingBottom: 8, marginBottom: 12 }}>
                          <Row align="middle">
                            <Col span={10}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <img src={logo} alt="Amsam Logo" style={{ height: 48, objectFit: 'contain' }} />
                                <div>
                                  <div style={{ fontSize: 20, fontWeight: 700, color: '#1E5FA8', lineHeight: 1 }}>Amsam ERP</div>
                                  <div style={{ fontSize: 8, color: '#6B7280', marginTop: 3, letterSpacing: '0.5px' }}>Accounts Management System</div>
                                </div>
                              </div>
                            </Col>
                            <Col span={14} style={{ textAlign: 'right', fontSize: '10px', color: '#1A1A2E' }}>
                              <Title level={5} style={{ margin: 0, color: '#1A1A2E', fontWeight: 700 }}>{settings.companyName || 'Amsam Agency'}</Title>
                              {settings.companyAddress && <div style={{ fontSize: '9.5px', color: '#4B5563', marginTop: 1, fontWeight: 500 }}>{settings.companyAddress}</div>}
                              <div style={{ marginTop: 2, fontSize: '9.5px', color: '#4B5563', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                <PhoneOutlined style={{ marginRight: 4, color: '#1E5FA8' }} />{settings.companyPhone || '+91 8248644610, +91 9842775578'}
                              </div>
                              <div style={{ marginTop: 1, fontSize: '9.5px', color: '#4B5563', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                <MailOutlined style={{ marginRight: 4, color: '#1E5FA8' }} />jvtraders961@gmail.com | <GlobalOutlined style={{ marginRight: 4, color: '#1E5FA8' }} />www.amsamagency.com | <InstagramOutlined style={{ marginRight: 4, color: '#1E5FA8' }} />@amsam_agency
                              </div>
                            </Col>
                          </Row>
                        </div>

                        {/* 2. Title */}
                        <div style={{ textAlign: 'center', marginBottom: 12 }}>
                          <div style={{ fontSize: 16, fontWeight: 800, color: '#0D2137', letterSpacing: '1px' }}>CUSTOMER LEDGER</div>
                          <div style={{ fontSize: 10, color: '#4B5563', marginTop: 2 }}>
                            {startDateStr} to {endDateStr}
                          </div>
                        </div>

                        {/* 3. Customer Info & Metadata */}
                        <Row style={{ marginBottom: 12, fontSize: '11.5px' }} gutter={16}>
                          <Col span={14}>
                            <div style={{ display: 'grid', gridTemplateColumns: '100px 15px 1fr', rowGap: 4 }}>
                              <span style={{ color: '#4B5563' }}>Customer Name</span><span>:</span><strong style={{ color: '#1D4ED8' }}>{cust.name}</strong>
                              <span style={{ color: '#4B5563' }}>Customer Code</span><span>:</span><strong>{cust.code}</strong>
                              <span style={{ color: '#4B5563' }}>Phone</span><span>:</span><span>{cust.phone}</span>
                              <span style={{ color: '#4B5563' }}>Address</span><span>:</span><span style={{ whiteSpace: 'pre-wrap' }}>{cust.address}</span>
                            </div>
                          </Col>
                          <Col span={10}>
                            <div style={{ display: 'grid', gridTemplateColumns: '80px 15px 1fr', rowGap: 4 }}>
                              <span style={{ color: '#4B5563' }}>As on Date</span><span>:</span><span>{endDateStr}</span>
                              <span style={{ color: '#4B5563' }}>Print Date</span><span>:</span><span>{dayjs().format('DD MMM YYYY')}</span>
                            </div>
                          </Col>
                        </Row>

                        {/* 4. Account Summary */}
                        <div style={{ 
                          border: '1px solid #1E5FA8', 
                          borderRadius: '8px', 
                          padding: '8px 12px', 
                          marginBottom: '12px',
                          background: '#F8FAFC'
                        }}>
                          <div style={{ 
                            textAlign: 'center', 
                            fontWeight: 'bold', 
                            color: '#1E5FA8', 
                            fontSize: '9.5px', 
                            letterSpacing: '1px',
                            textTransform: 'uppercase',
                            marginBottom: '8px'
                          }}>
                            Account Summary
                          </div>
                          <Row justify="space-between" align="middle" style={{ textAlign: 'center' }}>
                            <Col span={6} style={{ borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#EBF3FF', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <WalletOutlined style={{ fontSize: 14, color: '#1E5FA8' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>OPENING BALANCE</span>
                                <strong style={{ fontSize: '11px', color: '#1A1A2E', marginTop: 1 }}>
                                  ₹ {formatBalance(summary.openingBalance, true)}
                                </strong>
                              </div>
                            </Col>
                            <Col span={6} style={{ borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#ECFDF5', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <ArrowUpOutlined style={{ fontSize: 14, color: '#10B981' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>TOTAL SALES (INVOICE)</span>
                                <strong style={{ fontSize: '11px', color: '#10B981', marginTop: 1 }}>
                                  ₹ {formatAmount(summary.totalSales)}
                                </strong>
                              </div>
                            </Col>
                            <Col span={6} style={{ borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#FEF2F2', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <ArrowDownOutlined style={{ fontSize: 14, color: '#EF4444' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>TOTAL RECEIPTS</span>
                                <strong style={{ fontSize: '11px', color: '#EF4444', marginTop: 1 }}>
                                  ₹ {formatAmount(summary.totalReceipts)}
                                </strong>
                              </div>
                            </Col>
                            <Col span={6} style={{ padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#EBF3FF', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <BankOutlined style={{ fontSize: 14, color: '#1E5FA8' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>CLOSING BALANCE</span>
                                <strong style={{ fontSize: '11px', color: '#1A1A2E', marginTop: 1 }}>
                                  ₹ {formatBalance(summary.closingBalance, true)}
                                </strong>
                              </div>
                            </Col>
                          </Row>
                        </div>

                        {/* 5. Main Table */}
                        <div className="ledger-table-container" style={{ marginBottom: 10 }}>
                          <Table 
                            className="ledger-table"
                            dataSource={ledgerData}
                            pagination={false}
                            tableLayout="fixed"
                            style={{ width: '100%' }}
                            rowClassName={(record, index) => index % 2 === 0 ? 'even-row' : 'odd-row'}
                            columns={[
                              { title: 'Date', dataIndex: 'date', key: 'date', width: '10%', align: 'center', className: 'nowrap-cell', render: d => d ? dayjs(d).format('DD/MM/YYYY') : '' },
                              { title: 'Particulars', dataIndex: 'desc', key: 'desc', width: '28%', align: 'left', render: text => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word', lineHeight: 1.35 }}>{text}</div> },
                              { title: 'Price/Bag', dataIndex: 'priceBag', key: 'priceBag', width: '10%', align: 'right', className: 'nowrap-cell', render: v => v && v > 0 ? `₹ ${formatAmount(v)}` : '—' },
                              { title: 'Debit (₹)', dataIndex: 'debit', width: '11%', align: 'right', className: 'nowrap-cell', render: v => v && v > 0 ? formatAmount(v) : '—' },
                              { title: 'Credit (₹)', dataIndex: 'credit', width: '11%', align: 'right', className: 'nowrap-cell', render: v => v && v > 0 ? formatAmount(v) : '—' },
                              { title: 'Balance (₹)', dataIndex: 'bal', width: '14%', align: 'right', className: 'nowrap-cell', render: v => <span style={{ fontWeight: 'bold' }}>{formatBalance(v, true)}</span> },
                              { title: 'Remarks', dataIndex: 'reference', key: 'reference', width: '16%', align: 'left', render: ref => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{ref || '—'}</div> }
                            ]}
                            summary={() => {
                              let totalDebit = 0;
                              let totalCredit = 0;
                              
                              ledgerData.forEach(({ debit, credit, isOpening }) => {
                                if (!isOpening) {
                                  totalDebit += debit || 0;
                                  totalCredit += credit || 0;
                                }
                              });

                              return (
                                <Table.Summary fixed>
                                  <Table.Summary.Row style={{ background: '#F8FAFC', fontWeight: 'bold' }}>
                                    <Table.Summary.Cell index={0} colSpan={2} align="right" className="nowrap-cell" style={{ paddingRight: '20px' }}>TOTAL</Table.Summary.Cell>
                                    <Table.Summary.Cell index={2} align="right" className="nowrap-cell">—</Table.Summary.Cell>
                                    <Table.Summary.Cell index={3} align="right" className="nowrap-cell" style={{ color: '#EF4444' }}>
                                      {formatAmount(totalDebit)}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={4} align="right" className="nowrap-cell" style={{ color: '#10B981' }}>
                                      {formatAmount(totalCredit)}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={5} align="right" className="nowrap-cell">
                                      {formatBalance(summary.closingBalance, true)}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={6} align="center">—</Table.Summary.Cell>
                                  </Table.Summary.Row>
                                </Table.Summary>
                              );
                            }}
                          />
                        </div>

                        {/* 6. Words & Signature Area */}
                        <div style={{ 
                          marginTop: 10, 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          fontSize: '11.5px', 
                          color: '#1A1A2E' 
                        }}>
                          <div>
                            <strong>Amount in Words :</strong> <span style={{ marginLeft: 8 }}>{numberToWords(summary.closingBalance)}</span>
                          </div>
                          <div>
                            <strong>Prepared By :</strong> <span style={{ marginLeft: 6, fontWeight: 600 }}>{currentUser?.name || currentUser?.username || 'Staff'}</span>
                          </div>
                        </div>

                        {/* 7. Footer Brands */}
                        <div style={{ 
                          marginTop: 12, 
                          borderTop: '1px solid #E2E8F0', 
                          paddingTop: 8, 
                          fontSize: '10px', 
                          color: '#4B5563' 
                        }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '12px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={chettinadLogo} alt="Chettinad" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Chettinad</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={dalmiaLogo} alt="Dalmia" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Dalmia</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={ultratechLogo} alt="UltraTech" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>UltraTech</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={accLogo} alt="ACC" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>ACC</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={ramcoLogo} alt="Ramco" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Ramco</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={mahaLogo} alt="Maha" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Maha Cement</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={hardworkerLogo} alt="Hardworker" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Hardworker Tile Adhesive</span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })()}
                </Tabs.TabPane>

                <Tabs.TabPane tab="Supplier Ledger" key="suppLedger">
                  <div style={{ marginBottom: 20, display: 'flex', gap: 16, alignItems: 'center' }}>
                    <Select 
                      showSearch
                      placeholder="Search / Select Supplier" 
                      style={{ width: 300 }} 
                      value={selectedLedgerSeller || undefined}
                      onChange={setSelectedLedgerSeller}
                      options={sellers.map(s => ({ value: s.name, label: s.name }))}
                    />
                    <Button 
                      type="primary" 
                      icon={<SendOutlined />} 
                      disabled={!selectedLedgerSeller} 
                      onClick={() => {
                        const sel = sellers.find(s => s.name === selectedLedgerSeller);
                        if (sel) {
                          const ledgerData = getSupplierLedgerDataFiltered(selectedLedgerSeller);
                          const summary = getLedgerSummary(ledgerData, false);
                          handleShareLedger(
                            `${sel.name.replace(/[^a-zA-Z0-9]/g, '_')}_Statement`, 
                            'print-area-supplier', 
                            sel.phone, 
                            `Hi, this is Amsam Agency. We would like to send you an update on our ledger statement. Please find the details below:\n\nSupplier: ${sel.name}\nOutstanding Balance we owe: ₹${summary.closingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n\nPlease find the attachment for detailed ledger.`
                          );
                        }
                      }}
                    >
                      Share Outstanding Statement
                    </Button>
                    <Button icon={<DownloadOutlined />} disabled={!selectedLedgerSeller} onClick={() => handlePrintLedger(selectedLedgerSeller, 'print-area-supplier')}>Download PDF Ledger</Button>
                  </div>

                  {selectedLedgerSeller && (() => {
                    const sel = sellers.find(s => s.name === selectedLedgerSeller);
                    if (!sel) return null;
                    const ledgerData = getSupplierLedgerDataFiltered(selectedLedgerSeller);
                    const summary = getLedgerSummary(ledgerData, false);
                    const startDateStr = ledgerDateRange ? ledgerDateRange[0].format('DD MMM YYYY') : '01 Jul 2026';
                    const endDateStr = ledgerDateRange ? ledgerDateRange[1].format('DD MMM YYYY') : dayjs().format('DD MMM YYYY');

                    return (
                      <Card className="ledger-sheet-card" style={{ borderTop: '4px solid #10B981', padding: '12px 16px', background: '#fff' }} id="print-area-supplier">
                        {/* 1. Header (visible on screen & print) */}
                        <div className="ledger-sheet-header" style={{ borderBottom: '2px solid #10B981', paddingBottom: 8, marginBottom: 12 }}>
                          <Row align="middle">
                            <Col span={10}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <img src={logo} alt="Amsam Logo" style={{ height: 48, objectFit: 'contain' }} />
                                <div>
                                  <div style={{ fontSize: 20, fontWeight: 700, color: '#1E5FA8', lineHeight: 1 }}>Amsam ERP</div>
                                  <div style={{ fontSize: 8, color: '#6B7280', marginTop: 3, letterSpacing: '0.5px' }}>Accounts Management System</div>
                                </div>
                              </div>
                            </Col>
                            <Col span={14} style={{ textAlign: 'right', fontSize: '10px', color: '#1A1A2E' }}>
                              <Title level={5} style={{ margin: 0, color: '#1A1A2E', fontWeight: 700 }}>{settings.companyName || 'Amsam Agency'}</Title>
                              {settings.companyAddress && <div style={{ fontSize: '9.5px', color: '#4B5563', marginTop: 1, fontWeight: 500 }}>{settings.companyAddress}</div>}
                              <div style={{ marginTop: 2, fontSize: '9.5px', color: '#4B5563', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                <PhoneOutlined style={{ marginRight: 4, color: '#10B981' }} />{settings.companyPhone || '+91 8248644610, +91 9842775578'}
                              </div>
                              <div style={{ marginTop: 1, fontSize: '9.5px', color: '#4B5563', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                <MailOutlined style={{ marginRight: 4, color: '#10B981' }} />jvtraders961@gmail.com | <GlobalOutlined style={{ marginRight: 4, color: '#10B981' }} />www.amsamagency.com | <InstagramOutlined style={{ marginRight: 4, color: '#10B981' }} />@amsam_agency
                              </div>
                            </Col>
                          </Row>
                        </div>

                        {/* 2. Title */}
                        <div style={{ textAlign: 'center', marginBottom: 12 }}>
                          <div style={{ fontSize: 16, fontWeight: 800, color: '#0D2137', letterSpacing: '1px' }}>SUPPLIER LEDGER</div>
                          <div style={{ fontSize: 10, color: '#4B5563', marginTop: 2 }}>
                            {startDateStr} to {endDateStr}
                          </div>
                        </div>

                        {/* 3. Supplier Info & Metadata */}
                        <Row style={{ marginBottom: 12, fontSize: '11.5px' }} gutter={16}>
                          <Col span={14}>
                            <div style={{ display: 'grid', gridTemplateColumns: '100px 15px 1fr', rowGap: 4 }}>
                              <span style={{ color: '#4B5563' }}>Supplier Name</span><span>:</span><strong style={{ color: '#059669' }}>{sel.name}</strong>
                              <span style={{ color: '#4B5563' }}>Supplier Code</span><span>:</span><strong>{sel.code}</strong>
                              <span style={{ color: '#4B5563' }}>Phone</span><span>:</span><span>{sel.phone}</span>
                              <span style={{ color: '#4B5563' }}>Email</span><span>:</span><span>{sel.email || '—'}</span>
                              <span style={{ color: '#4B5563' }}>Address</span><span>:</span><span>{sel.address || sel.city || '—'}</span>
                            </div>
                          </Col>
                          <Col span={10}>
                            <div style={{ display: 'grid', gridTemplateColumns: '80px 15px 1fr', rowGap: 4 }}>
                              <span style={{ color: '#4B5563' }}>As on Date</span><span>:</span><span>{endDateStr}</span>
                              <span style={{ color: '#4B5563' }}>Print Date</span><span>:</span><span>{dayjs().format('DD MMM YYYY')}</span>
                            </div>
                          </Col>
                        </Row>

                        {/* 4. Account Summary */}
                        <div style={{ 
                          border: '1px solid #10B981', 
                          borderRadius: '8px', 
                          padding: '8px 12px', 
                          marginBottom: '12px',
                          background: '#F8FAFC'
                        }}>
                          <div style={{ 
                            textAlign: 'center', 
                            fontWeight: 'bold', 
                            color: '#10B981', 
                            fontSize: '9.5px', 
                            letterSpacing: '1px',
                            textTransform: 'uppercase',
                            marginBottom: '8px'
                          }}>
                            Account Summary
                          </div>
                          <Row justify="space-between" align="middle" style={{ textAlign: 'center' }}>
                            <Col span={6} style={{ borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#EBF3FF', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <WalletOutlined style={{ fontSize: 14, color: '#10B981' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>OPENING BALANCE</span>
                                <strong style={{ fontSize: '11px', color: '#1A1A2E', marginTop: 1 }}>
                                  ₹ {formatBalance(summary.openingBalance, false)}
                                </strong>
                              </div>
                            </Col>
                            <Col span={6} style={{ borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#ECFDF5', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <ArrowUpOutlined style={{ fontSize: 14, color: '#10B981' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>TOTAL PURCHASES (BILL)</span>
                                <strong style={{ fontSize: '11px', color: '#10B981', marginTop: 1 }}>
                                  ₹ {formatAmount(summary.totalPurchases)}
                                </strong>
                              </div>
                            </Col>
                            <Col span={6} style={{ borderRight: '1px solid #E2E8F0', padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#FEF2F2', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <ArrowDownOutlined style={{ fontSize: 14, color: '#EF4444' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>TOTAL PAYMENTS</span>
                                <strong style={{ fontSize: '11px', color: '#EF4444', marginTop: 1 }}>
                                  ₹ {formatAmount(summary.totalPayments)}
                                </strong>
                              </div>
                            </Col>
                            <Col span={6} style={{ padding: '0 4px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <div style={{ background: '#EBF3FF', padding: 6, borderRadius: '50%', marginBottom: 4 }}>
                                  <BankOutlined style={{ fontSize: 14, color: '#10B981' }} />
                                </div>
                                <span style={{ fontSize: '8.5px', color: '#6B7280', fontWeight: 600 }}>CLOSING BALANCE</span>
                                <strong style={{ fontSize: '11px', color: '#1A1A2E', marginTop: 1 }}>
                                  ₹ {formatBalance(summary.closingBalance, false)}
                                </strong>
                              </div>
                            </Col>
                          </Row>
                        </div>

                        {/* 5. Main Table */}
                        <div className="ledger-table-container" style={{ marginBottom: 10 }}>
                          <Table 
                            className="ledger-table"
                            dataSource={ledgerData}
                            pagination={false}
                            tableLayout="fixed"
                            style={{ width: '100%' }}
                            rowClassName={(record, index) => index % 2 === 0 ? 'even-row' : 'odd-row'}
                            columns={[
                              { title: 'Date', dataIndex: 'date', key: 'date', width: '10%', align: 'center', className: 'nowrap-cell', render: d => d ? dayjs(d).format('DD/MM/YYYY') : '' },
                              { title: 'Particulars', dataIndex: 'desc', key: 'desc', width: '28%', align: 'left', render: text => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word', lineHeight: 1.35 }}>{text}</div> },
                              { title: 'Price/Bag', dataIndex: 'priceBag', key: 'priceBag', width: '10%', align: 'right', className: 'nowrap-cell', render: v => v && v > 0 ? `₹ ${formatAmount(v)}` : '—' },
                              { title: 'Debit (₹)', dataIndex: 'debit', width: '11%', align: 'right', className: 'nowrap-cell', render: v => v && v > 0 ? formatAmount(v) : '—' },
                              { title: 'Credit (₹)', dataIndex: 'credit', width: '11%', align: 'right', className: 'nowrap-cell', render: v => v && v > 0 ? formatAmount(v) : '—' },
                              { title: 'Balance (₹)', dataIndex: 'bal', width: '14%', align: 'right', className: 'nowrap-cell', render: v => <span style={{ fontWeight: 'bold' }}>{formatBalance(v, false)}</span> },
                              { title: 'Remarks', dataIndex: 'reference', key: 'reference', width: '16%', align: 'left', render: ref => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{ref || '—'}</div> }
                            ]}
                            summary={() => {
                              let totalDebit = 0;
                              let totalCredit = 0;
                              
                              ledgerData.forEach(({ debit, credit, isOpening }) => {
                                if (!isOpening) {
                                  totalDebit += debit || 0;
                                  totalCredit += credit || 0;
                                }
                              });

                              return (
                                <Table.Summary fixed>
                                  <Table.Summary.Row style={{ background: '#F8FAFC', fontWeight: 'bold' }}>
                                    <Table.Summary.Cell index={0} colSpan={2} align="right" className="nowrap-cell" style={{ paddingRight: '20px' }}>TOTAL</Table.Summary.Cell>
                                    <Table.Summary.Cell index={2} align="right" className="nowrap-cell">—</Table.Summary.Cell>
                                    <Table.Summary.Cell index={3} align="right" className="nowrap-cell" style={{ color: '#EF4444' }}>
                                      {formatAmount(totalDebit)}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={4} align="right" className="nowrap-cell" style={{ color: '#10B981' }}>
                                      {formatAmount(totalCredit)}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={5} align="right" className="nowrap-cell">
                                      {formatBalance(summary.closingBalance, false)}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={6} align="center">—</Table.Summary.Cell>
                                  </Table.Summary.Row>
                                </Table.Summary>
                              );
                            }}
                          />
                        </div>

                        {/* 6. Words & Signature Area */}
                        <div style={{ 
                          marginTop: 10, 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          fontSize: '11.5px', 
                          color: '#1A1A2E' 
                        }}>
                          <div>
                            <strong>Amount in Words :</strong> <span style={{ marginLeft: 8 }}>{numberToWords(summary.closingBalance)}</span>
                          </div>
                          <div>
                            <strong>Prepared By :</strong> <span style={{ marginLeft: 6, fontWeight: 600 }}>{currentUser?.name || currentUser?.username || 'Staff'}</span>
                          </div>
                        </div>

                        {/* 7. Footer Brands */}
                        <div style={{ 
                          marginTop: 12, 
                          borderTop: '1px solid #E2E8F0', 
                          paddingTop: 8, 
                          fontSize: '10px', 
                          color: '#4B5563' 
                        }}>
                          <div style={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '12px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={chettinadLogo} alt="Chettinad" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Chettinad</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={dalmiaLogo} alt="Dalmia" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Dalmia</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={ultratechLogo} alt="UltraTech" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>UltraTech</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={accLogo} alt="ACC" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>ACC</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={ramcoLogo} alt="Ramco" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Ramco</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={mahaLogo} alt="Maha" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Maha Cement</span>
                            </div>
                            <span style={{ color: '#E2E8F0' }}>|</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '9px', fontWeight: 600 }}>
                              <img src={hardworkerLogo} alt="Hardworker" style={{ height: '14px', objectFit: 'contain' }} />
                              <span>Hardworker Tile Adhesive</span>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })()}

                </Tabs.TabPane>

                <Tabs.TabPane tab="Freight & Unloading (Sales)" key="freightSales">
                  <div style={{ padding: '8px 0' }}>
                    <div style={{ marginBottom: 20, display: 'flex', gap: 16, alignItems: 'center' }}>
                      <Select 
                        showSearch
                        placeholder="Search / Select Customer" 
                        style={{ width: 300 }} 
                        value={selectedFreightCustomer || undefined}
                        onChange={setSelectedFreightCustomer}
                        options={customers.map(c => ({ value: c.name, label: c.name }))}
                      />
                      <Button 
                        type="primary" 
                        icon={<SendOutlined />} 
                        disabled={!selectedFreightCustomer} 
                        onClick={() => {
                          const cust = customers.find(c => c.name === selectedFreightCustomer);
                          if (cust) {
                            const filteredSalesList = activeSales.filter(s => {
                              if (s.customer !== selectedFreightCustomer) return false;
                              if (ledgerDateRange && ledgerDateRange[0] && ledgerDateRange[1]) {
                                const d = dayjs(s.date);
                                return !d.isBefore(ledgerDateRange[0], 'day') && !d.isAfter(ledgerDateRange[1], 'day');
                              }
                              return true;
                            });
                            const totalFreight = filteredSalesList.reduce((sum, s) => sum + ((s.qtyBags || 0) * (s.freightRate || 0)), 0);
                            const totalUnloading = filteredSalesList.reduce((sum, s) => sum + ((s.qtyBags || 0) * (s.unloadingRate || 0)), 0);
                            const grandTotalFU = totalFreight + totalUnloading;

                            shareOnWhatsApp(cust.phone, `Hi, this is Amsam Agency. We would like to send you an update on the Freight & Unloading statement of your account. Please find the details below:\n\nCustomer: ${cust.name}\nTotal Freight + Unloading: ₹${grandTotalFU.toLocaleString()}\n\nPlease find the attachment for detailed statement.`);
                          }
                        }}
                      >
                        Share Statement
                      </Button>
                      <Button 
                        icon={<DownloadOutlined />} 
                        disabled={!selectedFreightCustomer} 
                        onClick={() => handlePrintLedger(selectedFreightCustomer + '_Freight_Statement', 'print-area-freight')}
                      >
                        Download PDF Ledger
                      </Button>
                    </div>

                    {selectedFreightCustomer && (() => {
                      const cust = customers.find(c => c.name === selectedFreightCustomer);
                      if (!cust) return null;

                      const filteredSalesList = activeSales.filter(s => {
                        if (s.customer !== selectedFreightCustomer) return false;
                        if (ledgerDateRange && ledgerDateRange[0] && ledgerDateRange[1]) {
                          const d = dayjs(s.date);
                          return !d.isBefore(ledgerDateRange[0], 'day') && !d.isAfter(ledgerDateRange[1], 'day');
                        }
                        return true;
                      });

                      const totalBags = filteredSalesList.reduce((sum, s) => sum + (s.qtyBags || 0), 0);
                      const totalFreight = filteredSalesList.reduce((sum, s) => sum + ((s.qtyBags || 0) * (s.freightRate || 0)), 0);
                      const totalUnloading = filteredSalesList.reduce((sum, s) => sum + ((s.qtyBags || 0) * (s.unloadingRate || 0)), 0);
                      const grandTotalFU = totalFreight + totalUnloading;

                      const startDateStr = ledgerDateRange ? ledgerDateRange[0].format('DD MMM YYYY') : '01 Jul 2026';
                      const endDateStr = ledgerDateRange ? ledgerDateRange[1].format('DD MMM YYYY') : dayjs().format('DD MMM YYYY');

                      return (
                        <Card className="ledger-sheet-card" style={{ borderTop: '4px solid #1E5FA8', padding: '24px', background: '#fff' }} id="print-area-freight">
                          {/* Header */}
                          <div className="ledger-sheet-header" style={{ borderBottom: '2px solid #1E5FA8', paddingBottom: 16, marginBottom: 20 }}>
                            <Row align="middle">
                              <Col span={10}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                  <img src={logo} alt="Amsam Logo" style={{ height: 60, objectFit: 'contain' }} />
                                  <div>
                                    <div style={{ fontSize: 24, fontWeight: 700, color: '#1E5FA8', lineHeight: 1 }}>Amsam ERP</div>
                                    <div style={{ fontSize: 10, color: '#6B7280', marginTop: 4, letterSpacing: '0.5px' }}>Accounts Management System</div>
                                  </div>
                                </div>
                              </Col>
                              <Col span={14} style={{ textAlign: 'right', fontSize: '12px', color: '#1A1A2E' }}>
                                <Title level={4} style={{ margin: 0, color: '#1A1A2E', fontWeight: 700 }}>Amsam Agency</Title>
                                <Title level={4} style={{ margin: '0 0 4px 0', color: '#1E5FA8', fontWeight: 700 }}>J V Traders</Title>
                                <div style={{ marginTop: 2, whiteSpace: 'nowrap' }}><PhoneOutlined style={{ marginRight: 6, color: '#1E5FA8' }} />+91 82486 44610, +91 98427 75578</div>
                                <div style={{ marginTop: 2 }}>
                                  <GlobalOutlined style={{ marginRight: 6, color: '#1E5FA8' }} />www.amsamagency.com
                                  <InstagramOutlined style={{ marginLeft: 12, marginRight: 6, color: '#1E5FA8' }} />@amsam_agency
                                </div>
                              </Col>
                            </Row>
                          </div>

                          {/* Title */}
                          <div style={{ textAlign: 'center', marginBottom: 24 }}>
                            <div style={{ fontSize: 20, fontWeight: 800, color: '#0D2137', letterSpacing: '1px' }}>FREIGHT & UNLOADING STATEMENT</div>
                            <div style={{ fontSize: 13, color: '#4B5563', marginTop: 4 }}>
                              {startDateStr} to {endDateStr}
                            </div>
                          </div>

                          {/* Customer Info */}
                          <Row style={{ marginBottom: 24, fontSize: '13px' }} gutter={32}>
                            <Col span={14}>
                              <div style={{ display: 'grid', gridTemplateColumns: '120px 15px 1fr', rowGap: 6 }}>
                                <span style={{ color: '#4B5563' }}>Customer Name</span><span>:</span><strong style={{ color: '#1D4ED8' }}>{cust.name}</strong>
                                <span style={{ color: '#4B5563' }}>Customer Code</span><span>:</span><strong>{cust.code}</strong>
                                <span style={{ color: '#4B5563' }}>Phone</span><span>:</span><span>{cust.phone}</span>
                                <span style={{ color: '#4B5563' }}>Address</span><span>:</span><span style={{ whiteSpace: 'pre-wrap' }}>{cust.address}</span>
                              </div>
                            </Col>
                            <Col span={10}>
                              <div style={{ display: 'grid', gridTemplateColumns: '100px 15px 1fr', rowGap: 6 }}>
                                <span style={{ color: '#4B5563' }}>As on Date</span><span>:</span><span>{endDateStr}</span>
                                <span style={{ color: '#4B5563' }}>Print Date</span><span>:</span><span>{dayjs().format('DD MMM YYYY')}</span>
                              </div>
                            </Col>
                          </Row>

                          {/* Summary Box */}
                          <div style={{ 
                            border: '1px solid #1E5FA8', 
                            borderRadius: '8px', 
                            padding: '16px', 
                            marginBottom: '24px',
                            background: '#F8FAFC'
                          }}>
                            <Row justify="space-between" align="middle" style={{ textAlign: 'center' }}>
                              <Col span={12} style={{ borderRight: '1px solid #E2E8F0' }}>
                                <span style={{ fontSize: '10px', color: '#6B7280', fontWeight: 600 }}>TOTAL BAGS</span>
                                <h3 style={{ margin: '4px 0 0 0', color: '#1A1A2E' }}>{totalBags}</h3>
                              </Col>
                              <Col span={12}>
                                <span style={{ fontSize: '10px', color: '#6B7280', fontWeight: 600 }}>COMBINED F&U TOTAL</span>
                                <h3 style={{ margin: '4px 0 0 0', color: '#10B981' }}>₹ {grandTotalFU.toLocaleString()}</h3>
                              </Col>
                            </Row>
                          </div>

                          {/* Table */}
                          <div className="ledger-table-container">
                            <Table 
                              dataSource={filteredSalesList} 
                              pagination={false}
                              rowClassName={(record, index) => index % 2 === 0 ? 'even-row' : 'odd-row'}
                              columns={[
                                { title: 'Date', dataIndex: 'date', key: 'date', render: d => d ? dayjs(d).format('DD/MM/YYYY') : '', ...getColumnProps('date', 'Date', 'date', filteredSalesList) },
                                { title: 'Invoice No', dataIndex: 'entryNo', key: 'entryNo', ...getColumnProps('entryNo', 'Invoice No', 'string', filteredSalesList) },
                                { title: 'Product Details', key: 'product', render: (_, r) => `${r.brand} - ${r.type}`, ...getColumnProps(r => `${r.brand} - ${r.type}`, 'Product Details', 'string', filteredSalesList) },
                                { title: 'Vehicle No', dataIndex: 'vehicleNo', key: 'vehicleNo', ...getColumnProps('vehicleNo', 'Vehicle No', 'string', filteredSalesList) },
                                { title: 'Despatch From', dataIndex: 'despatchFrom', key: 'despatchFrom', ...getColumnProps('despatchFrom', 'Despatch From', 'string', filteredSalesList) },
                                { title: 'Sales Person', dataIndex: 'salespersonName', key: 'salespersonName', ...getColumnProps('salespersonName', 'Sales Person', 'string', filteredSalesList) },
                                { title: 'Added By', dataIndex: 'addedBy', key: 'addedBy', render: v => v || 'Staff', ...getColumnProps('addedBy', 'Added By', 'string', filteredSalesList) },
                                { title: 'Qty (Bags)', dataIndex: 'qtyBags', key: 'qtyBags', align: 'right', ...getColumnProps('qtyBags', 'Qty (Bags)', 'number', filteredSalesList) },
                                { title: 'Freight Rate (₹)', dataIndex: 'freightRate', key: 'freightRate', align: 'right', render: v => (v || 0).toFixed(2), ...getColumnProps('freightRate', 'Freight Rate', 'number', filteredSalesList) },
                                { title: 'Unloading Rate (₹)', dataIndex: 'unloadingRate', key: 'unloadingRate', align: 'right', render: v => (v || 0).toFixed(2), ...getColumnProps('unloadingRate', 'Unloading Rate', 'number', filteredSalesList) },
                                { title: 'Total F&U (₹)', key: 'totalFU', align: 'right', render: (_, r) => <span style={{ fontWeight: 'bold' }}>{(r.qtyBags * ((r.freightRate || 0) + (r.unloadingRate || 0))).toLocaleString()}</span>, ...getColumnProps(r => r.qtyBags * ((r.freightRate || 0) + (r.unloadingRate || 0)), 'Total F&U', 'number', filteredSalesList) },
                              ]} 
                              rowKey="key" 
                              summary={() => (
                                <Table.Summary fixed>
                                  <Table.Summary.Row style={{ background: '#F8FAFC', fontWeight: 'bold' }}>
                                    <Table.Summary.Cell index={0} colSpan={7} align="right">TOTAL</Table.Summary.Cell>
                                    <Table.Summary.Cell index={7} align="right">{totalBags}</Table.Summary.Cell>
                                    <Table.Summary.Cell index={8} align="right">—</Table.Summary.Cell>
                                    <Table.Summary.Cell index={9} align="right">—</Table.Summary.Cell>
                                    <Table.Summary.Cell index={10} align="right" style={{ color: '#10B981' }}>{grandTotalFU.toLocaleString()}</Table.Summary.Cell>
                                  </Table.Summary.Row>
                                </Table.Summary>
                              )}
                            />
                          </div>

                          {/* Words & Signatures */}
                          <div style={{ marginTop: 16 }}>
                            <div style={{ fontSize: '13px', color: '#1A1A2E', marginBottom: 12 }}>
                              <strong>Amount in Words :</strong> <span style={{ marginLeft: 8 }}>{numberToWords(grandTotalFU)}</span>
                            </div>
                            
                            <div style={{ display: 'flex', justifyContent: 'flex-start', padding: '0 40px' }}>
                              <div style={{ textAlign: 'center', width: 220 }}>
                                <span style={{ fontSize: '13px', color: '#4B5563' }}>Prepared By</span>
                                <div style={{ height: 30 }} />
                                <div style={{ borderTop: '1px solid #9CA3AF', paddingTop: 6, fontSize: '13px', fontWeight: 600, color: '#1A1A2E' }}>
                                  {currentUser?.name || currentUser?.username || 'Staff'}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Footer Contact Bar */}
                          <div style={{ 
                            marginTop: 20, 
                            borderTop: '1px solid #E2E8F0', 
                            paddingTop: 12, 
                            textAlign: 'center', 
                            fontSize: '11px', 
                            color: '#4B5563' 
                          }}>
                            <Space size="large">
                              <span><PhoneOutlined style={{ color: '#1E5FA8', marginRight: 4 }} />+91 82486 44610</span>
                              <span>|</span>
                              <span>+91 98427 75578</span>
                              <span>|</span>
                              <span><MailOutlined style={{ color: '#1E5FA8', marginRight: 4 }} />jvtraders961@gmail.com</span>
                              <span>|</span>
                              <span><GlobalOutlined style={{ color: '#1E5FA8', marginRight: 4 }} />www.amsamagency.com</span>
                              <span>|</span>
                              <span><InstagramOutlined style={{ color: '#1E5FA8', marginRight: 4 }} />@amsam_agency</span>
                            </Space>
                          </div>
                        </Card>
                      );
                    })()}
                  </div>
                </Tabs.TabPane>
              </Tabs>
            </div>
          )}

          {/* =================== 16. DEDICATED REPORTS PAGE =================== */}
          {activeTab === '16' && (() => {
            const isReportVisible = (reportKey) => {
              if (role === 'Owner' || role === 'Admin') return true;
              return settings[`reportVisible_${reportKey}`] !== 'false';
            };

            const hasAnyVisibleReport = ['daybook', 'brand', 'salesperson', 'date', 'quarter', 'outstanding'].some(k => isReportVisible(k));

            if (!hasAnyVisibleReport && role === 'Team') {
              return (
                <div style={{ textAlign: 'center', padding: '80px 0', background: '#fff', borderRadius: 12 }}>
                  <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
                  <Title level={4}>Access Restricted</Title>
                  <Text type="secondary">No reports are authorized for your account. Please contact your administrator.</Text>
                </div>
              );
            }

            const defaultReportTab = ['daybook', 'brand', 'salesperson', 'date', 'quarter', 'outstanding'].find(k => isReportVisible(k)) || 'daybook';

            const filteredSales = activeSales.filter(s => {
              if (!reportDateRange || !reportDateRange[0] || !reportDateRange[1]) return true;
              const start = reportDateRange[0].format('YYYY-MM-DD');
              const end = reportDateRange[1].format('YYYY-MM-DD');
              return s.date >= start && s.date <= end;
            });

            // Calculations
            const totalBags = filteredSales.reduce((a,c) => a + c.qtyBags, 0);
            const avgRate = filteredSales.length > 0 ? (filteredSales.reduce((a,c) => a + c.rate, 0) / filteredSales.length).toFixed(2) : '0.00';

            // Outstanding customers calculations
            // Determine date boundaries from outstandingDateRange filter
            const hasOutstandingDateFilter = outstandingDateRange && outstandingDateRange[0] && outstandingDateRange[1];
            const fromDateStr = hasOutstandingDateFilter ? outstandingDateRange[0].format('YYYY-MM-DD') : null;
            const toDateStr   = hasOutstandingDateFilter ? outstandingDateRange[1].format('YYYY-MM-DD') : null;
            // Day before fromDate = opening of the period (previous balance)
            const prevDateStr = hasOutstandingDateFilter ? outstandingDateRange[0].subtract(1, 'day').format('YYYY-MM-DD') : null;

            // Helper: outstanding balance for a customer as-of a target date string (date <= targetDate)
            const custBalanceAsOf = (cust, targetDate) => {
              const custSales = activeSales.filter(s => s.customerId === cust.key && (s.date || '') <= targetDate);
              const totalSalesWithFU = custSales.reduce((sum, s) => {
                const fRate = parseFloat(s.freightRate || 0);
                const uRate = parseFloat(s.unloadingRate || 0);
                const bags  = parseInt(s.qtyBags || 0);
                return sum + (s.amount || 0) + bags * (fRate + uRate);
              }, 0);
              const totalReceipts  = activeReceipts.filter(r => r.customerId === cust.key && (r.date || '') <= targetDate)
                                      .reduce((sum, r) => sum + (r.amount || 0), 0);
              const totalDiscounts = activeDiscounts.filter(d => d.customerId === cust.key)
                                      .reduce((sum, d) => sum + (parseFloat(d.discountVal) || 0), 0);
              return (cust.openingBalance || 0) + totalSalesWithFU - totalReceipts - totalDiscounts;
            };

            let outstandingList = (activeCustomers || [])
              .map(c => {
                // Previous Balance = balance at END of day before fromDate (opening of period)
                const previousBalance = hasOutstandingDateFilter
                  ? custBalanceAsOf(c, prevDateStr)
                  : (c.balance || 0);
                // Closing Balance = balance at END of toDate
                const closingBalance = hasOutstandingDateFilter
                  ? custBalanceAsOf(c, toDateStr)
                  : (c.balance || 0);

                // Period sales (sales.amount only, no freight — as cost of sales for the customer)
                const periodSales = hasOutstandingDateFilter
                  ? activeSales.filter(s => s.customerId === c.key && s.date >= fromDateStr && s.date <= toDateStr)
                      .reduce((sum, s) => {
                        const fRate = parseFloat(s.freightRate || 0);
                        const uRate = parseFloat(s.unloadingRate || 0);
                        const bags  = parseInt(s.qtyBags || 0);
                        return sum + (s.amount || 0) + bags * (fRate + uRate);
                      }, 0)
                  : 0;

                // Period receipts (customer payments received)
                const periodReceipts = hasOutstandingDateFilter
                  ? activeReceipts.filter(r => r.customerId === c.key && r.date >= fromDateStr && r.date <= toDateStr)
                      .reduce((sum, r) => sum + (r.amount || 0), 0)
                  : 0;

                // Last transaction date (all time)
                const allDates = [
                  ...activeSales.filter(s => s.customerId === c.key).map(s => s.date),
                  ...activeReceipts.filter(r => r.customerId === c.key).map(r => r.date),
                ].filter(Boolean);
                allDates.sort((a, b) => b.localeCompare(a));
                const lastTxDate = allDates.length > 0 ? dayjs(allDates[0]).format('DD-MM-YYYY') : '—';

                return {
                  key: c.key,
                  code: c.code,
                  name: c.name,
                  phone: c.phone,
                  address: c.address || '—',
                  lastTxDate,
                  salespersonName: c.salespersonName || 'Direct / None',
                  balance: closingBalance,        // keep for WhatsApp backward compat
                  previousBalance,
                  closingBalance,
                  periodSales,
                  periodReceipts,
                };
              })
              // Show rows with any activity in the period or non-zero closing balance
              .filter(c => hasOutstandingDateFilter
                ? (c.closingBalance !== 0 || c.periodSales > 0 || c.periodReceipts > 0)
                : (c.closingBalance > 0)
              );

            if (outstandingSalesperson !== 'All') {
              outstandingList = outstandingList.filter(c => c.salespersonName === outstandingSalesperson);
            }

            if (outstandingSort === 'highToLow') {
              outstandingList.sort((a, b) => b.closingBalance - a.closingBalance);
            } else {
              outstandingList.sort((a, b) => a.name.localeCompare(b.name));
            }

            const totalOutstandingAmount  = outstandingList.reduce((sum, c) => sum + c.closingBalance, 0);
            const totalPreviousAmount     = outstandingList.reduce((sum, c) => sum + c.previousBalance, 0);
            const totalPeriodSales        = outstandingList.reduce((sum, c) => sum + c.periodSales, 0);
            const totalPeriodReceipts     = outstandingList.reduce((sum, c) => sum + c.periodReceipts, 0);


            const filteredPurchases = activePurchases.filter(p => {
              if (!reportDateRange || !reportDateRange[0] || !reportDateRange[1]) return true;
              const start = reportDateRange[0].format('YYYY-MM-DD');
              const end = reportDateRange[1].format('YYYY-MM-DD');
              return p.date >= start && p.date <= end;
            });

            // Brand-wise sales
            const brandSalesMap = {};
            filteredSales.forEach(s => {
              brandSalesMap[s.brand] = (brandSalesMap[s.brand] || 0) + s.qtyBags;
            });
            const brandSalesData = Object.keys(brandSalesMap).map(brand => {
              const bags = brandSalesMap[brand];
              const brandSales = filteredSales.filter(s => s.brand === brand);
              const totalSalesAmt = brandSales.reduce((sum, s) => sum + (s.amount || 0), 0);
              const avgSalesPrice = bags > 0 ? (totalSalesAmt / bags) : 0;

              const brandPurchases = filteredPurchases.filter(p => p.brand === brand);
              const totalPurchasesBags = brandPurchases.reduce((sum, p) => sum + (p.qtyBags || 0), 0);
              const totalPurchasesAmt = brandPurchases.reduce((sum, p) => sum + (p.discountedAmount !== undefined ? p.discountedAmount : p.amount || 0), 0);
              
              let avgPurchasePrice = 0;
              if (totalPurchasesBags > 0) {
                avgPurchasePrice = totalPurchasesAmt / totalPurchasesBags;
              } else {
                const allBrandPurchases = activePurchases.filter(p => p.brand === brand);
                const allBags = allBrandPurchases.reduce((sum, p) => sum + (p.qtyBags || 0), 0);
                const allAmt = allBrandPurchases.reduce((sum, p) => sum + (p.discountedAmount !== undefined ? p.discountedAmount : p.amount || 0), 0);
                avgPurchasePrice = allBags > 0 ? allAmt / allBags : 0;
              }

              return {
                brand,
                bags,
                avgSalesPrice: parseFloat(avgSalesPrice.toFixed(2)),
                avgPurchasePrice: parseFloat(avgPurchasePrice.toFixed(2))
              };
            });

            // Salesperson-wise sales
            const spSalesMap = {};
            filteredSales.forEach(s => {
              const name = s.salespersonName || 'Direct / None';
              spSalesMap[name] = (spSalesMap[name] || 0) + s.qtyBags;
            });
            const spSalesData = Object.keys(spSalesMap).map(sp => ({ sp, bags: spSalesMap[sp] }));

            // Date-wise sales
            const dateSalesMap = {};
            filteredSales.forEach(s => {
              const dStr = dayjs(s.date).format('DD-MM-YYYY');
              dateSalesMap[dStr] = (dateSalesMap[dStr] || 0) + s.qtyBags;
            });
            const dateSalesData = Object.keys(dateSalesMap)
              .map(date => ({ date, bags: dateSalesMap[date] }))
              .sort((a, b) => b.date.localeCompare(a.date));

            // Quarter-wise sales
            const quarterSalesMap = { 'Q1 (Jan-Mar)': 0, 'Q2 (Apr-Jun)': 0, 'Q3 (Jul-Sep)': 0, 'Q4 (Oct-Dec)': 0 };
            filteredSales.forEach(s => {
              const month = dayjs(s.date).month();
              if (month >= 0 && month <= 2) quarterSalesMap['Q1 (Jan-Mar)'] += s.qtyBags;
              else if (month >= 3 && month <= 5) quarterSalesMap['Q2 (Apr-Jun)'] += s.qtyBags;
              else if (month >= 6 && month <= 8) quarterSalesMap['Q3 (Jul-Sep)'] += s.qtyBags;
              else quarterSalesMap['Q4 (Oct-Dec)'] += s.qtyBags;
            });
            const quarterSalesData = Object.keys(quarterSalesMap).map(quarter => ({ quarter, bags: quarterSalesMap[quarter] }));

            return (
              <div>
                <Title level={4}>Dedicated Reports</Title>
                <Text className="breadcrumb-text">Overview & Key Indicators</Text>
                
                <div style={{ marginTop: 16, marginBottom: 16, padding: '16px', background: 'var(--bg-gray)', borderRadius: 8 }}>
                  <Space wrap size="large">
                    <div>
                      <Text strong>Quick Period:</Text>
                      <Space style={{ marginLeft: 8 }}>
                        <Button
                          size="small"
                          type={reportDateRange && reportDateRange[0]?.isSame(dayjs().subtract(1,'month').startOf('month'),'day') && reportDateRange[1]?.isSame(dayjs().subtract(1,'month').endOf('month'),'day') ? 'primary' : 'default'}
                          onClick={() => setReportDateRange([dayjs().subtract(1,'month').startOf('month'), dayjs().subtract(1,'month').endOf('month')])}
                        >Last Month</Button>
                        <Button
                          size="small"
                          type={reportDateRange && reportDateRange[0]?.isSame(dayjs().startOf('month'),'day') && reportDateRange[1]?.isSame(dayjs().endOf('month'),'day') ? 'primary' : 'default'}
                          onClick={() => setReportDateRange([dayjs().startOf('month'), dayjs().endOf('month')])}
                        >This Month</Button>
                        <Button
                          size="small"
                          type={reportDateRange && reportDateRange[0]?.isSame(dayjs().startOf('quarter'),'day') && reportDateRange[1]?.isSame(dayjs().endOf('quarter'),'day') ? 'primary' : 'default'}
                          onClick={() => setReportDateRange([dayjs().startOf('quarter'), dayjs().endOf('quarter')])}
                        >This Quarter</Button>
                        <Button
                          size="small"
                          type={reportDateRange && reportDateRange[0]?.isSame(dayjs().startOf('year'),'day') && reportDateRange[1]?.isSame(dayjs().endOf('year'),'day') ? 'primary' : 'default'}
                          onClick={() => setReportDateRange([dayjs().startOf('year'), dayjs().endOf('year')])}
                        >This Year</Button>
                        <Button
                          size="small"
                          type={!reportDateRange ? 'primary' : 'default'}
                          onClick={() => setReportDateRange(null)}
                        >All Time</Button>
                      </Space>
                    </div>
                    <div>
                      <Text strong>Custom Date Range:</Text>
                      <DatePicker.RangePicker 
                        value={reportDateRange} 
                        onChange={setReportDateRange} 
                        style={{ width: 260, marginLeft: 8 }} 
                        allowClear
                        format="DD-MM-YYYY"
                      />
                    </div>
                  </Space>
                </div>

                {(role === 'Owner' || role === 'Admin') && (
                  <Row gutter={16}>
                    <Col span={8}>
                      <Card title="Sales Volume" style={{ borderLeft: '4px solid #1E5FA8' }}>
                        <Statistic title="Total Bags Sold" value={totalBags} suffix=" Bags" />
                      </Card>
                    </Col>
                    <Col span={8}>
                      <Card title="Average Sales Price / Bag" style={{ borderLeft: '4px solid #10B981' }}>
                        <Statistic title="Avg Rate" value={avgRate} prefix="₹ " />
                      </Card>
                    </Col>
                    <Col span={8}>
                      <Card title="Total Outstanding Receivables" style={{ borderLeft: '4px solid #F59E0B' }}>
                        <Statistic title="Outstanding" value={totalCustomerOutstanding} prefix="₹ " />
                      </Card>
                    </Col>
                  </Row>
                )}

                <Tabs defaultActiveKey={defaultReportTab} style={{ marginTop: 24 }}>
                  {isReportVisible('daybook') && (
                    <Tabs.TabPane tab="Day Book" key="daybook">
                    {(() => {
                      const dbDateStr = daybookDate.format('YYYY-MM-DD');
                      const daySales = activeSales.filter(s => s.date === dbDateStr);
                      const dayPurchases = activePurchases.filter(p => p.date === dbDateStr);
                      const dayReceipts = activeReceipts.filter(r => r.date === dbDateStr);
                      const dayPayments = sellerPayments.filter(sp => sp.date === dbDateStr);

                      const daySalesTotal = daySales.reduce((sum, s) => {
                        return sum + (s.qtyBags * s.rate);
                      }, 0);

                      const dayPurchasesTotal = dayPurchases.reduce((sum, p) => sum + p.amount, 0);
                      const dayReceiptsTotal = dayReceipts.reduce((sum, r) => sum + r.amount, 0);
                      const dayPaymentsTotal = dayPayments.reduce((sum, sp) => sum + sp.amount, 0);

                      const dayTransactions = [];

                      daySales.forEach(s => {
                        const amt = s.qtyBags * s.rate;
                        dayTransactions.push({
                          key: `sale-${s.id}-${s.itemId}`,
                          time: s.createdAt ? dayjs(s.createdAt).format('hh:mm A') : '—',
                          type: 'Sales',
                          party: s.customer,
                          particulars: `${s.brand} ${s.type} (${s.qtyBags} Bags @ ₹${s.rate})`,
                          amount: amt,
                          partyType: 'Customer',
                          outstanding: getCustomerOutstandingAsOf(s.customer, dbDateStr)
                        });
                      });

                      dayPurchases.forEach(p => {
                        dayTransactions.push({
                          key: `purchase-${p.id}`,
                          time: p.createdAt ? dayjs(p.createdAt).format('hh:mm A') : '—',
                          type: 'Purchase',
                          party: p.seller,
                          particulars: `${p.brand} ${p.type} (${p.qtyBags} Bags @ ₹${p.costRate})`,
                          amount: p.amount,
                          partyType: 'Supplier',
                          outstanding: getSellerOutstandingAsOf(p.seller, dbDateStr)
                        });
                      });

                      dayReceipts.forEach(r => {
                        dayTransactions.push({
                          key: `receipt-${r.id}`,
                          time: r.createdAt ? dayjs(r.createdAt).format('hh:mm A') : '—',
                          type: 'Receipt',
                          party: r.customer,
                          particulars: `Received via ${r.mode} (${r.reference || ''})`,
                          amount: r.amount,
                          partyType: 'Customer',
                          outstanding: getCustomerOutstandingAsOf(r.customer, dbDateStr)
                        });
                      });

                      dayPayments.forEach(sp => {
                        dayTransactions.push({
                          key: `payment-${sp.id}`,
                          time: sp.createdAt ? dayjs(sp.createdAt).format('hh:mm A') : '—',
                          type: 'Supplier Payment',
                          party: sp.seller,
                          particulars: `Paid via ${sp.mode} (${sp.reference || ''})`,
                          amount: sp.amount,
                          partyType: 'Supplier',
                          outstanding: getSellerOutstandingAsOf(sp.seller, dbDateStr)
                        });
                      });

                      const typePriority = {
                        'Purchase': 1,
                        'Sales': 2,
                        'Receipt': 3,
                        'Supplier Payment': 4
                      };
                      dayTransactions.sort((a, b) => {
                        const pA = typePriority[a.type] || 5;
                        const pB = typePriority[b.type] || 5;
                        if (pA !== pB) return pA - pB;
                        return a.time.localeCompare(b.time);
                      });

                      const uniqueCustomersToday = Array.from(new Set([
                        ...daySales.map(s => s.customer),
                        ...dayReceipts.map(r => r.customer)
                      ]));

                      const uniqueSuppliersToday = Array.from(new Set([
                        ...dayPurchases.map(p => p.seller),
                        ...dayPayments.map(sp => sp.seller)
                      ]));

                      return (
                        <>
                          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                            <Space wrap>
                              <Text strong>Select Date: </Text>
                              <DatePicker 
                                value={daybookDate} 
                                onChange={(val) => setDaybookDate(val || dayjs())} 
                                format="DD-MM-YYYY" 
                                allowClear={false}
                              />
                            </Space>
                            <Space wrap>
                              <Button 
                                icon={<DownloadOutlined />} 
                                type="primary" 
                                onClick={() => handlePrintLedger(`DayBook_${daybookDate.format('YYYY-MM-DD')}`, 'print-daybook-area')}
                              >
                                Download Day Book PDF
                              </Button>
                              <Button 
                                icon={<WhatsAppOutlined />} 
                                style={{ backgroundColor: '#25D366', borderColor: '#25D366', color: '#fff' }}
                                onClick={async () => {
                                  const dateStr = daybookDate.format('YYYY-MM-DD');
                                  const elementId = 'print-daybook-area';
                                  const element = document.getElementById(elementId);
                                  if (!element) return;
                                  
                                  const opt = getHtml2PdfOptions(elementId, `DayBook_${dateStr}.pdf`);

                                  notification.info({
                                    message: 'Generating Day Book PDF',
                                    description: 'Preparing and saving Day Book report...',
                                    placement: 'bottomRight'
                                  });

                                  const triggerWhatsApp = () => {
                                    const waNumber = settings.ownerWhatsApp || '';
                                    const waMode = settings.whatsappOpenMode || 'app';
                                    
                                    let detailsText = '';
                                    if (dayTransactions.length === 0) {
                                      detailsText = 'No transactions recorded today.';
                                    } else {
                                      dayTransactions.forEach(t => {
                                        const timeStr = t.time;
                                        if (t.type === 'Sales') {
                                          detailsText += `• [${timeStr}] Sales: ${t.party} - ${t.particulars} (Outstanding: ₹${t.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })})\n`;
                                        } else if (t.type === 'Purchase') {
                                          detailsText += `• [${timeStr}] Purchase: ${t.party} - ${t.particulars} (Outstanding: ₹${t.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })})\n`;
                                        } else if (t.type === 'Receipt') {
                                          detailsText += `• [${timeStr}] Receipt: ${t.party} paid ₹${t.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (Outstanding: ₹${t.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })})\n`;
                                        } else if (t.type === 'Supplier Payment') {
                                          detailsText += `• [${timeStr}] Payment: Paid ₹${t.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} to ${t.party} (Outstanding: ₹${t.outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })})\n`;
                                        }
                                      });
                                    }

                                    const messageText = `Hello, here is the Day Book report for ${daybookDate.format('DD-MM-YYYY')}.

Summary:
- Total Sales: ₹${daySalesTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
- Total Purchases: ₹${dayPurchasesTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
- Total Receipts: ₹${dayReceiptsTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
- Total Payments: ₹${dayPaymentsTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}

Activity Log (Oldest to Newest):
${detailsText}
Please check the attached PDF for more details.`;
                                    
                                    const encodedMsg = encodeURIComponent(messageText);
                                    const url = waMode === 'app'
                                      ? `whatsapp://send?phone=${waNumber.replace(/[^0-9]/g, '')}&text=${encodedMsg}`
                                      : `https://web.whatsapp.com/send?phone=${waNumber.replace(/[^0-9]/g, '')}&text=${encodedMsg}`;
                                    window.open(url, '_blank');
                                  };
 
                                  if (window.electronAPI && window.electronAPI.saveAndOpenPDF) {
                                    try {
                                      html2pdf().set(opt).from(element).output('blob').then(async (blob) => {
                                        const reader = new FileReader();
                                        reader.onloadend = async () => {
                                          const base64 = reader.result.split(',')[1];
                                          const res = await window.electronAPI.saveAndOpenPDF(settings.pdfExportPath || 'D:\\Amsam PDFs', `DayBook_${dateStr}.pdf`, base64);
                                          if (res && res.success) {
                                            notification.success({
                                              message: 'PDF Saved',
                                              description: `Day Book saved to ${res.filePath}. Opening WhatsApp...`,
                                              duration: 5,
                                              placement: 'bottomRight'
                                            });
                                            triggerWhatsApp();
                                          } else {
                                            notification.error({
                                              message: 'Failed to Save PDF',
                                              description: res?.error || 'Could not write PDF to local drive.',
                                              placement: 'bottomRight'
                                            });
                                          }
                                        };
                                        reader.readAsDataURL(blob);
                                      });
                                    } catch (e) {
                                      notification.error({ message: 'Error writing Day Book PDF file.' });
                                    }
                                  } else {
                                    // Browser fallback
                                    html2pdf().set(opt).from(element).save().then(() => {
                                      triggerWhatsApp();
                                    });
                                  }
                                }}
                              >
                                Send to Owner WhatsApp
                              </Button>
                            </Space>
                          </div>
 
                          <div id="print-daybook-area" style={{ padding: '24px', background: '#fff', borderRadius: '8px', border: '1px solid #f0f0f0' }}>
                            {/* Header */}
                            <div style={{ textAlign: 'center', marginBottom: 12, borderBottom: '1px solid #e2e8f0', paddingBottom: 8 }}>
                              <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#1E5FA8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                {settings.companyName || 'AMSAM AGENCY'}
                              </div>
                              <div style={{ fontSize: '11px', fontWeight: 600, color: '#4B5563', marginTop: 1 }}>
                                DAY BOOK STATEMENT — {daybookDate.format('DD MMMM YYYY')}
                              </div>
                            </div>

                            {/* Full-width Transaction Table */}
                            <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: 8, color: '#1E5FA8' }}>Transaction Log</div>
                            <Table 
                              dataSource={dayTransactions} 
                              pagination={false}
                              rowKey="key"
                              size="small"
                              tableLayout="fixed"
                              style={{ width: '100%' }}
                              columns={[
                                { title: 'Time', dataIndex: 'time', key: 'time', width: '8%', align: 'center' },
                                { 
                                  title: 'Type', 
                                  dataIndex: 'type', 
                                  key: 'type', 
                                  width: '12%',
                                  align: 'center',
                                  render: text => {
                                    let color = 'blue';
                                    if (text === 'Purchase') color = 'green';
                                    if (text === 'Receipt') color = 'orange';
                                    if (text === 'Supplier Payment') color = 'red';
                                    return <Tag color={color}>{text}</Tag>;
                                  }
                                },
                                { title: 'Party Name', dataIndex: 'party', key: 'party', width: '22%', render: p => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word', fontWeight: 600 }}>{p}</div> },
                                { title: 'Particulars', dataIndex: 'particulars', key: 'particulars', width: '28%', render: text => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{text}</div> },
                                { 
                                  title: 'Amount', 
                                  dataIndex: 'amount', 
                                  key: 'amount', 
                                  align: 'right', 
                                  width: '15%',
                                  render: val => <span style={{ whiteSpace: 'nowrap' }}>₹{parseFloat(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span> 
                                },
                                {
                                  title: 'Outstanding Bal',
                                  dataIndex: 'outstanding',
                                  key: 'outstanding',
                                  align: 'right',
                                  width: '15%',
                                  render: (val, record) => {
                                    const formatted = `₹${parseFloat(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
                                    if (record.partyType === 'Customer') {
                                      return <span style={{ color: val > 0 ? '#DC2626' : '#10B981', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{formatted}</span>;
                                    } else {
                                      return <span style={{ color: val > 0 ? '#D97706' : '#10B981', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{formatted}</span>;
                                    }
                                  }
                                }
                              ]}
                            />

                            {/* Summary panel at the bottom */}
                            <div style={{ marginTop: 24, borderTop: '1px solid #e2e8f0', paddingTop: 16 }}>
                              <Row gutter={24}>
                                {/* Active Party Outstandings */}
                                <Col span={14}>
                                  <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: 8, color: '#1E5FA8' }}>Active Party Outstandings</div>
                                  <Row gutter={16}>
                                    {uniqueCustomersToday.length > 0 && (
                                      <Col span={12}>
                                        <Text type="secondary" style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: 6 }}>CUSTOMERS</Text>
                                        {uniqueCustomersToday.map(custName => {
                                          const bal = getCustomerOutstandingAsOf(custName, dbDateStr);
                                          return (
                                            <div key={custName} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: 4 }}>
                                              <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={custName}>{custName}</span>
                                              <Text strong type={bal > 0 ? "danger" : "success"}>₹{bal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                                            </div>
                                          );
                                        })}
                                      </Col>
                                    )}
                                    {uniqueSuppliersToday.length > 0 && (
                                      <Col span={12}>
                                        <Text type="secondary" style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: 6 }}>SUPPLIERS</Text>
                                        {uniqueSuppliersToday.map(selName => {
                                          const bal = getSellerOutstandingAsOf(selName, dbDateStr);
                                          return (
                                            <div key={selName} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: 4 }}>
                                              <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={selName}>{selName}</span>
                                              <Text strong type={bal > 0 ? "warning" : "success"}>₹{bal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                                            </div>
                                          );
                                        })}
                                      </Col>
                                    )}
                                    {uniqueCustomersToday.length === 0 && uniqueSuppliersToday.length === 0 && (
                                      <Col span={24}>
                                        <div style={{ fontSize: '12px', color: '#9CA3AF', fontStyle: 'italic' }}>No active parties today.</div>
                                      </Col>
                                    )}
                                  </Row>
                                </Col>

                                {/* Daily Summary */}
                                <Col span={10} style={{ borderLeft: '1px solid #f0f0f0', paddingLeft: 24 }}>
                                  <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: 8, color: '#1E5FA8' }}>Daily Summary</div>
                                  <Card size="small" style={{ background: '#fcfcfc' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                      <Text type="secondary">Total Sales:</Text>
                                      <Text strong>₹{daySalesTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                      <Text type="secondary">Total Purchases:</Text>
                                      <Text strong>₹{dayPurchasesTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                      <Text type="secondary">Total Receipts:</Text>
                                      <Text strong>₹{dayReceiptsTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                      <Text type="secondary">Total Payments:</Text>
                                      <Text strong>₹{dayPaymentsTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                                    </div>
                                  </Card>
                                </Col>
                              </Row>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                    </Tabs.TabPane>
                  )}
                  {isReportVisible('brand') && (
                    <Tabs.TabPane tab="Brand-wise Sales" key="brand">
                      <div className="content-card">
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                          <Button 
                            type="primary" 
                            icon={<DownloadOutlined />} 
                            onClick={() => handlePrintLedger(`Brand_Wise_Sales_${dayjs().format('YYYY-MM-DD')}`, 'print-brand-sales-area')}
                          >
                            Export PDF Report
                          </Button>
                        </div>
                        <div id="print-brand-sales-area" style={{ padding: '16px', background: '#fff', borderRadius: '8px' }}>
                          <div style={{ textAlign: 'center', borderBottom: '2px solid #1E5FA8', paddingBottom: 12, marginBottom: 16 }}>
                            <Title level={3} style={{ margin: 0, color: '#1E5FA8' }}>{settings.companyName || 'AMSAM AGENCY'}</Title>
                            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>BRAND-WISE SALES REPORT</div>
                            <Text type="secondary" style={{ fontSize: 11 }}>Generated on: {dayjs().format('DD-MM-YYYY hh:mm A')}</Text>
                          </div>
                          <Table 
                            dataSource={brandSalesData} 
                            pagination={false}
                            tableLayout="fixed"
                            style={{ width: '100%' }}
                            columns={[
                              { title: 'Brand Name', dataIndex: 'brand', key: 'brand', width: '30%', render: v => <span style={{ fontWeight: 600 }}>{v}</span> },
                              { title: 'Bags Sold', dataIndex: 'bags', key: 'bags', width: '22%', align: 'right', render: v => `${v.toLocaleString()} Bags` },
                              { title: 'Avg Sales Price/Bag', dataIndex: 'avgSalesPrice', key: 'avgSalesPrice', width: '24%', align: 'right', render: v => `₹ ${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` },
                              { title: 'Avg Purchase Price/Bag', dataIndex: 'avgPurchasePrice', key: 'avgPurchasePrice', width: '24%', align: 'right', render: v => `₹ ${v.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` }
                            ]} 
                          />
                        </div>
                      </div>
                    </Tabs.TabPane>
                  )}
                  {isReportVisible('salesperson') && (
                    <Tabs.TabPane tab="Salesperson-wise Sales" key="salesperson">
                      <div className="content-card">
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                          <Button 
                            type="primary" 
                            icon={<DownloadOutlined />} 
                            onClick={() => handlePrintLedger(`Salesperson_Wise_Sales_${dayjs().format('YYYY-MM-DD')}`, 'print-sp-sales-area')}
                          >
                            Export PDF Report
                          </Button>
                        </div>
                        <div id="print-sp-sales-area" style={{ padding: '16px', background: '#fff', borderRadius: '8px' }}>
                          <div style={{ textAlign: 'center', borderBottom: '2px solid #1E5FA8', paddingBottom: 12, marginBottom: 16 }}>
                            <Title level={3} style={{ margin: 0, color: '#1E5FA8' }}>{settings.companyName || 'AMSAM AGENCY'}</Title>
                            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>SALESPERSON-WISE SALES REPORT</div>
                            <Text type="secondary" style={{ fontSize: 11 }}>Generated on: {dayjs().format('DD-MM-YYYY hh:mm A')}</Text>
                          </div>
                          <Table 
                            dataSource={spSalesData} 
                            pagination={false}
                            tableLayout="fixed"
                            style={{ width: '100%' }}
                            columns={[
                              { title: 'Sales Person Name', dataIndex: 'sp', key: 'sp', width: '50%', render: v => <span style={{ fontWeight: 600 }}>{v}</span> },
                              { title: 'Bags Sold', dataIndex: 'bags', key: 'bags', width: '50%', align: 'right', render: v => `${v.toLocaleString()} Bags` }
                            ]} 
                          />
                        </div>
                      </div>
                    </Tabs.TabPane>
                  )}
                  {isReportVisible('date') && (
                    <Tabs.TabPane tab="Date-wise Sales" key="date">
                      <div className="content-card">
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                          <Button 
                            type="primary" 
                            icon={<DownloadOutlined />} 
                            onClick={() => handlePrintLedger(`Date_Wise_Sales_${dayjs().format('YYYY-MM-DD')}`, 'print-date-sales-area')}
                          >
                            Export PDF Report
                          </Button>
                        </div>
                        <div id="print-date-sales-area" style={{ padding: '16px', background: '#fff', borderRadius: '8px' }}>
                          <div style={{ textAlign: 'center', borderBottom: '2px solid #1E5FA8', paddingBottom: 12, marginBottom: 16 }}>
                            <Title level={3} style={{ margin: 0, color: '#1E5FA8' }}>{settings.companyName || 'AMSAM AGENCY'}</Title>
                            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>DATE-WISE SALES REPORT</div>
                            <Text type="secondary" style={{ fontSize: 11 }}>Generated on: {dayjs().format('DD-MM-YYYY hh:mm A')}</Text>
                          </div>
                          <Table 
                            dataSource={dateSalesData} 
                            pagination={false}
                            tableLayout="fixed"
                            style={{ width: '100%' }}
                            columns={[
                              { title: 'Date', dataIndex: 'date', key: 'date', width: '50%', render: v => <span style={{ fontWeight: 600 }}>{v}</span> },
                              { title: 'Bags Sold', dataIndex: 'bags', key: 'bags', width: '50%', align: 'right', render: v => `${v.toLocaleString()} Bags` }
                            ]} 
                          />
                        </div>
                      </div>
                    </Tabs.TabPane>
                  )}
                  {isReportVisible('quarter') && (
                    <Tabs.TabPane tab="Quarter-wise Sales" key="quarter">
                      <div className="content-card">
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                          <Button 
                            type="primary" 
                            icon={<DownloadOutlined />} 
                            onClick={() => handlePrintLedger(`Quarter_Wise_Sales_${dayjs().format('YYYY-MM-DD')}`, 'print-quarter-sales-area')}
                          >
                            Export PDF Report
                          </Button>
                        </div>
                        <div id="print-quarter-sales-area" style={{ padding: '16px', background: '#fff', borderRadius: '8px' }}>
                          <div style={{ textAlign: 'center', borderBottom: '2px solid #1E5FA8', paddingBottom: 12, marginBottom: 16 }}>
                            <Title level={3} style={{ margin: 0, color: '#1E5FA8' }}>{settings.companyName || 'AMSAM AGENCY'}</Title>
                            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>QUARTER-WISE SALES REPORT</div>
                            <Text type="secondary" style={{ fontSize: 11 }}>Generated on: {dayjs().format('DD-MM-YYYY hh:mm A')}</Text>
                          </div>
                          <Table 
                            dataSource={quarterSalesData} 
                            pagination={false}
                            tableLayout="fixed"
                            style={{ width: '100%' }}
                            columns={[
                              { title: 'Quarter Period', dataIndex: 'quarter', key: 'quarter', width: '50%', render: v => <span style={{ fontWeight: 600 }}>{v}</span> },
                              { title: 'Bags Sold', dataIndex: 'bags', key: 'bags', width: '50%', align: 'right', render: v => `${v.toLocaleString()} Bags` }
                            ]} 
                          />
                        </div>
                      </div>
                    </Tabs.TabPane>
                  )}
                  {isReportVisible('outstanding') && (
                    <Tabs.TabPane tab="Outstanding Report" key="outstanding">
                    <div className="content-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                        <Space wrap size="middle">
                          <div>
                            <Text strong>Period: </Text>
                            <DatePicker.RangePicker
                              value={outstandingDateRange}
                              onChange={val => setOutstandingDateRange(val || null)}
                              format="DD-MM-YYYY"
                              allowClear
                              placeholder={['From Date', 'To Date']}
                              style={{ marginLeft: 8 }}
                            />
                          </div>
                          <div>
                            <Text strong>Sales Person: </Text>
                            <Select 
                              value={outstandingSalesperson} 
                              onChange={setOutstandingSalesperson} 
                              style={{ width: 200, marginLeft: 8 }}
                            >
                              <Select.Option value="All">All Salespersons</Select.Option>
                              {salespersons.map(sp => (
                                <Select.Option key={sp.id} value={sp.name}>{sp.name}</Select.Option>
                              ))}
                            </Select>
                          </div>
                          <div>
                            <Text strong>Sort: </Text>
                            <Select 
                              value={outstandingSort} 
                              onChange={setOutstandingSort} 
                              style={{ width: 200, marginLeft: 8 }}
                            >
                              <Select.Option value="highToLow">High to Low (Closing)</Select.Option>
                              <Select.Option value="none">Alphabetical (A-Z)</Select.Option>
                            </Select>
                          </div>
                        </Space>
                        <Space wrap>
                          <Button 
                            type="primary" 
                            icon={<DownloadOutlined />} 
                            onClick={() => handlePrintLedger(`Outstanding_${outstandingSalesperson}_${dayjs().format('YYYY-MM-DD')}`, 'print-outstanding-area')}
                          >
                            Export PDF Report
                          </Button>
                          <AntdTooltip title={outstandingSalesperson === 'All' ? 'Send Top 10 Outstanding summary to Owner WhatsApp & export complete PDF' : `Send collection alert to ${outstandingSalesperson}'s WhatsApp & export PDF`}>
                            <span>
                              <Button 
                                type="default" 
                                style={{ color: '#25D366', borderColor: '#25D366' }}
                                icon={<WhatsAppOutlined />} 
                                onClick={() => {
                                  const isAll = outstandingSalesperson === 'All';
                                  const targetPhone = isAll 
                                    ? (settings.ownerWhatsApp || '8248644610')
                                    : (salespersons.find(sp => sp.name === outstandingSalesperson)?.phone || '');

                                  // Sort by highest closing balance to extract Top 10
                                  const sortedByHighest = [...outstandingList].sort((a, b) => (parseFloat(b.closingBalance) || 0) - (parseFloat(a.closingBalance) || 0));
                                  const top10 = sortedByHighest.slice(0, 10);

                                  let textMsg = `*AMSAM AGENCY - ${isAll ? 'CUSTOMER OUTSTANDING REPORT' : 'SALESPERSON OUTSTANDING ALERT'}*\n\n`;
                                  if (!isAll) {
                                    textMsg += `Hi *${outstandingSalesperson}*,\n`;
                                    textMsg += `Here is your customer collection alert as of ${dayjs().format('DD-MM-YYYY')}:\n\n`;
                                  } else {
                                    textMsg += `*As of:* ${dayjs().format('DD-MM-YYYY hh:mm A')}\n`;
                                    textMsg += `*Total Customers with Balance:* ${outstandingList.length}\n`;
                                    textMsg += `*Total Outstanding:* ₹${totalOutstandingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n\n`;
                                  }

                                  textMsg += `*Top ${top10.length} High Outstanding Customers:*\n`;
                                  top10.forEach((c, idx) => {
                                    textMsg += `${idx + 1}. *${c.name}* (${c.code}): ₹${parseFloat(c.closingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n`;
                                  });

                                  if (outstandingList.length > 10) {
                                    textMsg += `\n...and *${outstandingList.length - 10}* other customer accounts.\n`;
                                  }

                                  textMsg += `\n*TOTAL OUTSTANDING: ₹${totalOutstandingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}*\n\n`;
                                  textMsg += `📄 _The complete Outstanding Statement with all ${outstandingList.length} customers is attached in the exported PDF report._`;

                                  // Export full PDF with all customers list
                                  handlePrintLedger(`Outstanding_${outstandingSalesperson}_${dayjs().format('YYYY-MM-DD')}`, 'print-outstanding-area');

                                  // Open WhatsApp with Top 10 text summary
                                  shareOnWhatsApp(targetPhone, textMsg);
                                }}
                              >
                                Share Alert on WhatsApp
                              </Button>
                            </span>
                          </AntdTooltip>
                        </Space>
                      </div>

                      <div id="print-outstanding-area" style={{ padding: '24px', background: '#fff', borderRadius: '8px', border: '1px solid #f0f0f0' }}>
                        <div style={{ textAlign: 'center', borderBottom: '2px solid #1E5FA8', paddingBottom: 16, marginBottom: 20 }}>
                          <Title level={3} style={{ margin: 0, color: '#1E5FA8' }}>AMSAM AGENCY</Title>
                          <Text type="secondary">Cement Distributors | Punjai Puliampatti</Text>
                          <div style={{ marginTop: 8 }}>
                            <Title level={4} style={{ margin: 0, fontWeight: 700 }}>CUSTOMER OUTSTANDING STATEMENT</Title>
                            <Text style={{ fontSize: 12 }}>
                              Sales Person: <strong>{outstandingSalesperson}</strong>
                              {hasOutstandingDateFilter
                                ? ` | Period: ${outstandingDateRange[0].format('DD-MM-YYYY')} to ${outstandingDateRange[1].format('DD-MM-YYYY')}`
                                : ` | As on: ${dayjs().format('DD-MM-YYYY hh:mm A')}`}
                            </Text>
                          </div>
                        </div>

                        <Row gutter={16} style={{ marginBottom: 20 }}>
                          <Col span={6}>
                            <Card size="small" style={{ background: '#f6f9fc', borderLeft: '4px solid #1890ff' }}>
                              <Statistic title="Total Customers" value={outstandingList.length} />
                            </Card>
                          </Col>
                          <Col span={6}>
                            <Card size="small" style={{ background: '#fff7e6', borderLeft: '4px solid #faad14' }}>
                              <Statistic title="Total Previous Balance" value={totalPreviousAmount} prefix="₹ " precision={2} valueStyle={{ color: '#faad14' }} />
                            </Card>
                          </Col>
                          <Col span={6}>
                            <Card size="small" style={{ background: '#f6ffed', borderLeft: '4px solid #52c41a' }}>
                              <Statistic title="Period Sales" value={totalPeriodSales} prefix="₹ " precision={2} valueStyle={{ color: '#52c41a' }} />
                            </Card>
                          </Col>
                          <Col span={6}>
                            <Card size="small" style={{ background: '#fff1f0', borderLeft: '4px solid #f5222d' }}>
                              <Statistic title="Total Closing Balance" value={totalOutstandingAmount} prefix="₹ " precision={2} valueStyle={{ color: '#f5222d' }} />
                            </Card>
                          </Col>
                        </Row>

                        <Table 
                          dataSource={outstandingList} 
                          pagination={false}
                          size="small"
                          bordered
                          tableLayout="fixed"
                          style={{ width: '100%' }}
                          columns={[
                            { title: 'S.No', key: 'sno', width: '5%', align: 'center', render: (_, __, idx) => idx + 1 },
                            { title: 'Customer Name', dataIndex: 'name', key: 'name', width: '23%', render: n => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word', fontWeight: 600 }}>{n}</div> },
                            { title: 'Address', dataIndex: 'address', key: 'address', width: '20%', render: a => <div style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{a || '—'}</div> },
                            { 
                              title: 'Previous Balance (₹)', 
                              dataIndex: 'previousBalance', 
                              key: 'previousBalance', 
                              width: '13%',
                              align: 'right', 
                              render: v => <span style={{ color: v > 0 ? '#d48806' : v < 0 ? '#52c41a' : '#595959', whiteSpace: 'nowrap' }}>
                                ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            },
                            { 
                              title: 'Sales (₹)', 
                              dataIndex: 'periodSales', 
                              key: 'periodSales', 
                              width: '13%',
                              align: 'right', 
                              render: v => <span style={{ color: '#1890ff', whiteSpace: 'nowrap' }}>
                                ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            },
                            { 
                              title: 'Receipts (₹)', 
                              dataIndex: 'periodReceipts', 
                              key: 'periodReceipts', 
                              width: '13%',
                              align: 'right', 
                              render: v => <span style={{ color: '#52c41a', whiteSpace: 'nowrap' }}>
                                ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            },
                            { 
                              title: 'Closing Balance (₹)', 
                              dataIndex: 'closingBalance', 
                              key: 'closingBalance', 
                              width: '13%',
                              align: 'right', 
                              render: (v, r) => {
                                const prev = parseFloat(r.previousAmount || 0);
                                const sAmt = parseFloat(r.periodSales || 0);
                                const rAmt = parseFloat(r.periodReceipts || 0);
                                const cBal = prev + sAmt - rAmt;

                                return (
                                  <Popover
                                    trigger={['hover', 'click']}
                                    placement="top"
                                    title={
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#1E5FA8' }}>
                                        <CalculatorOutlined />
                                        <span>Maths Sum: {r.name}</span>
                                      </div>
                                    }
                                    content={
                                      <div style={{ width: 280, fontSize: 12 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                          <span style={{ color: '#4b5563' }}>Previous Bal (before start date):</span>
                                          <strong style={{ color: prev >= 0 ? '#d48806' : '#16a34a' }}>
                                            ₹ {prev.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                          </strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                          <span style={{ color: '#16a34a' }}>(+) Period Sales:</span>
                                          <strong style={{ color: '#16a34a' }}>+ ₹ {sAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                                          <span style={{ color: '#dc2626' }}>(-) Period Receipts:</span>
                                          <strong style={{ color: '#dc2626' }}>- ₹ {rAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 2px 0', marginTop: 4, borderTop: '2px solid #1E5FA8' }}>
                                          <strong style={{ color: '#1E5FA8' }}>(=) Closing Balance:</strong>
                                          <strong style={{ color: cBal > 0 ? '#f5222d' : cBal < 0 ? '#16a34a' : '#1E5FA8', fontSize: 13 }}>
                                            ₹ {cBal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                          </strong>
                                        </div>
                                        <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4, fontStyle: 'italic' }}>
                                          Maths Formula: Previous + Sales - Receipts = Closing
                                        </div>
                                      </div>
                                    }
                                  >
                                    <strong style={{ cursor: 'pointer', borderBottom: '1px dotted #1E5FA8', color: v > 0 ? '#f5222d' : v < 0 ? '#52c41a' : '#595959', whiteSpace: 'nowrap' }}>
                                      ₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} 🧮
                                    </strong>
                                  </Popover>
                                );
                              }
                            }
                          ]}
                          summary={() => (
                            <Table.Summary fixed>
                              <Table.Summary.Row style={{ background: '#fafafa', fontWeight: 'bold' }}>
                                <Table.Summary.Cell index={0} colSpan={3} align="right">TOTALS</Table.Summary.Cell>
                                <Table.Summary.Cell index={3} align="right" style={{ color: '#d48806' }}>
                                  ₹ {totalPreviousAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={4} align="right" style={{ color: '#1890ff' }}>
                                  ₹ {totalPeriodSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={5} align="right" style={{ color: '#52c41a' }}>
                                  ₹ {totalPeriodReceipts.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={6} align="right" style={{ color: '#f5222d' }}>
                                  ₹ {totalOutstandingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </Table.Summary.Cell>
                              </Table.Summary.Row>
                            </Table.Summary>
                          )}
                        />

                        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', padding: '0 20px' }}>
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ height: 25 }} />
                            <div style={{ borderTop: '1px dashed #bfbfbf', width: 150, paddingTop: 4, fontSize: 11 }}>Prepared By</div>
                          </div>
                          <div style={{ textAlign: 'center' }}>
                            <div style={{ height: 25 }} />
                            <div style={{ borderTop: '1px dashed #bfbfbf', width: 150, paddingTop: 4, fontSize: 11 }}>Authorized Signatory</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Tabs.TabPane>
                  )}
                </Tabs>
              </div>
            );
          })()}

          {/* =================== 17. PROFIT & LOSS STATEMENT (RESTRICTED BY DEFAULT) =================== */}
          {activeTab === '17' && isTabVisible('17') && (() => {
            const profitData = getProfitData(plFilterMode, plDateRange, plDay, plMonth, plYear, plTillDate, plBrand);

            let periodSubtitle = 'All Recorded Dates';
            if (plFilterMode === 'range' && plDateRange && plDateRange[0] && plDateRange[1]) {
              periodSubtitle = `${plDateRange[0].format('DD-MM-YYYY')} to ${plDateRange[1].format('DD-MM-YYYY')}`;
            } else if (plFilterMode === 'day' && plDay) {
              periodSubtitle = plDay.format('DD-MM-YYYY');
            } else if (plFilterMode === 'month' && plMonth) {
              periodSubtitle = plMonth.format('MMMM YYYY');
            } else if (plFilterMode === 'year' && plYear) {
              periodSubtitle = `Year ${plYear.format('YYYY')}`;
            } else if (plFilterMode === 'upto' && plTillDate) {
              periodSubtitle = `Till Date: ${plTillDate.format('DD-MM-YYYY')}`;
            }

            const brandLabel = plBrand === 'All' ? 'All Brands' : plBrand;
            const hasMissingPurchases = profitData.missingPurchaseProducts.length > 0;
            const profitValueColor = profitData.totalProfit === null
              ? '#faad14'
              : (profitData.totalProfit >= 0 ? '#10B981' : '#EF4444');

            return (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <Title level={4} style={{ margin: 0 }}>Profit / Loss & Margin Statement</Title>
                    <Text className="breadcrumb-text">Accounts › Profit & Loss Analysis</Text>
                  </div>
                  <Button 
                    icon={<DownloadOutlined />} 
                    type="primary" 
                    onClick={() => handlePrintLedger(`Profit_Loss_Statement_${plBrand}_${dayjs().format('YYYY-MM-DD')}`, 'print-profit-area')}
                  >
                    Export PDF Report
                  </Button>
                </div>

                {/* Filter Toolbar */}
                <Card size="small" style={{ marginBottom: 16, background: '#FAFAFA', borderRadius: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                    <Space wrap align="center">
                      <div>
                        <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Date Filter Mode:</Text>
                        <Select value={plFilterMode} onChange={setPlFilterMode} style={{ width: 170 }}>
                          <Select.Option value="day">Select Day</Select.Option>
                          <Select.Option value="month">Select Month</Select.Option>
                          <Select.Option value="year">Select Year</Select.Option>
                          <Select.Option value="range">Custom Date Range</Select.Option>
                          <Select.Option value="upto">Till Date</Select.Option>
                          <Select.Option value="all">All Dates</Select.Option>
                        </Select>
                      </div>

                      {plFilterMode === 'day' && (
                        <div>
                          <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Select Day:</Text>
                          <DatePicker 
                            value={plDay} 
                            onChange={setPlDay} 
                            format="DD-MM-YYYY" 
                            allowClear={false}
                          />
                        </div>
                      )}

                      {plFilterMode === 'range' && (
                        <div>
                          <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Period Range:</Text>
                          <DatePicker.RangePicker 
                            value={plDateRange} 
                            onChange={val => setPlDateRange(val || [null, null])} 
                            format="DD-MM-YYYY" 
                            allowClear
                          />
                        </div>
                      )}

                      {plFilterMode === 'month' && (
                        <div>
                          <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Select Month:</Text>
                          <DatePicker 
                            picker="month" 
                            value={plMonth} 
                            onChange={setPlMonth} 
                            format="MMMM YYYY" 
                            allowClear={false}
                          />
                        </div>
                      )}

                      {plFilterMode === 'year' && (
                        <div>
                          <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Select Year:</Text>
                          <DatePicker 
                            picker="year" 
                            value={plYear} 
                            onChange={setPlYear} 
                            format="YYYY" 
                            allowClear={false}
                          />
                        </div>
                      )}

                      {plFilterMode === 'upto' && (
                        <div>
                          <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Till Date (As of):</Text>
                          <DatePicker 
                            value={plTillDate} 
                            onChange={setPlTillDate} 
                            format="DD-MM-YYYY" 
                            allowClear={false}
                          />
                        </div>
                      )}

                      <div>
                        <Text strong style={{ fontSize: 12, display: 'block', color: 'var(--text-muted)' }}>Brand Filter:</Text>
                        <Select 
                          value={plBrand} 
                          onChange={setPlBrand} 
                          style={{ width: 180 }}
                          showSearch
                        >
                          <Select.Option value="All">All Brands</Select.Option>
                          {brands.map(b => <Select.Option key={b.id} value={b.name}>{b.name}</Select.Option>)}
                        </Select>
                      </div>
                    </Space>

                    <div>
                      <Button 
                        icon={<ReloadOutlined />} 
                        onClick={() => {
                          setPlFilterMode('range');
                          setPlDateRange([dayjs().startOf('month'), dayjs().endOf('month')]);
                          setPlDay(dayjs());
                          setPlMonth(dayjs());
                          setPlYear(dayjs());
                          setPlTillDate(dayjs());
                          setPlBrand('All');
                        }}
                      >
                        Reset Filters
                      </Button>
                    </div>
                  </div>
                </Card>

                <div id="print-profit-area" style={{ padding: '16px', background: '#fff', borderRadius: '8px' }}>
                  <div style={{ textAlign: 'center', borderBottom: '2px solid #1E5FA8', paddingBottom: 12, marginBottom: 16 }}>
                    <Title level={3} style={{ margin: 0, color: '#1E5FA8' }}>{settings.companyName || 'AMSAM AGENCY'}</Title>
                    <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>PROFIT / LOSS & MARGIN STATEMENT</div>
                    <div style={{ fontSize: 12, marginTop: 4, color: '#475569' }}>
                      Brand: <strong>{brandLabel}</strong> | Period: <strong>{periodSubtitle}</strong>
                    </div>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      Generated on: {dayjs().format('DD-MM-YYYY hh:mm A')} • Avg. purchase cost uses only purchases in the selected period ({profitData.salesCount} sale, {profitData.purchasesCount} purchase entries)
                    </Text>
                  </div>

                  {/* Missing Data Validation Alerts */}
                  {profitData.salesCount === 0 && profitData.purchasesCount === 0 && (
                    <Alert
                      type="error"
                      showIcon
                      style={{ marginBottom: 16 }}
                      message="No sales or purchase records found for the selected period"
                      description={`0 sales and 0 purchases matched Period: ${periodSubtitle} | Brand: ${brandLabel}. Please adjust the date or brand filter.`}
                    />
                  )}

                  {profitData.salesCount === 0 && profitData.purchasesCount > 0 && (
                    <Alert
                      type="warning"
                      showIcon
                      style={{ marginBottom: 16 }}
                      message="No sales records found for the selected period"
                      description={`0 sales matched Period: ${periodSubtitle} | Brand: ${brandLabel} (${profitData.purchasesCount} purchase record(s) found). Profit / Loss cannot be calculated without sales — please adjust the date or brand filter.`}
                    />
                  )}

                  {profitData.salesCount > 0 && profitData.purchasesCount === 0 && (
                    <Alert
                      type="error"
                      showIcon
                      style={{ marginBottom: 16 }}
                      message="No purchase records found for the selected period"
                      description={`Found ${profitData.salesCount} sale record(s), but 0 purchase records matched Period: ${periodSubtitle} | Brand: ${brandLabel}. Cost of Goods Sold and Net Profit cannot be calculated without purchase records. Adjust the date filter (for example, include the previous day) or check purchase entries.`}
                    />
                  )}

                  {profitData.salesCount > 0 && profitData.purchasesCount > 0 && hasMissingPurchases && (
                    <Alert
                      type="warning"
                      showIcon
                      style={{ marginBottom: 16 }}
                      message="Missing purchase records for some sold products in this period"
                      description={`No purchase entries found in ${periodSubtitle} for: ${profitData.missingPurchaseProducts.join(', ')}. Cost of Goods Sold and Net Profit below exclude those rows instead of guessing a cost rate. Please adjust the date filter (e.g., include the previous day) or verify purchase entries.`}
                    />
                  )}

                {/* Profit Metrics Grid */}
                <Row gutter={16} style={{ marginBottom: 20 }}>
                  <Col span={6}>
                    <Card style={{ borderLeft: '4px solid #1E5FA8' }} bodyStyle={{ padding: '16px' }}>
                      <Statistic title="Total Bags Sold" value={profitData.totalBagsSold} suffix=" Bags" valueStyle={{ fontSize: '20px' }} />
                      <div style={{ fontSize: '11px', marginTop: 4, color: 'var(--text-muted)' }}>
                        Purchased in period: {profitData.totalBagsPurchased.toLocaleString()} Bags
                      </div>
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card style={{ borderLeft: '4px solid #10B981' }} bodyStyle={{ padding: '16px' }}>
                      <Statistic title="Total Sales Revenue" value={profitData.totalRevenue} precision={2} prefix="₹ " valueStyle={{ fontSize: '20px' }} />
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card style={{ borderLeft: '4px solid #EF4444' }} bodyStyle={{ padding: '16px' }}>
                      {profitData.totalCost === null ? (
                        <Statistic title="Cost of Goods Sold" value="N/A" valueStyle={{ fontSize: '20px', color: '#faad14' }} />
                      ) : (
                        <Statistic title="Cost of Goods Sold" value={profitData.totalCost} precision={2} prefix="₹ " valueStyle={{ fontSize: '20px' }} />
                      )}
                      {hasMissingPurchases && profitData.totalCost !== null && (
                        <div style={{ fontSize: '11px', marginTop: 4, color: '#d46b08' }}>Partial (excl. missing rows)</div>
                      )}
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card style={{ borderLeft: '4px solid #8B5CF6' }} bodyStyle={{ padding: '16px' }}>
                      {profitData.totalProfit === null ? (
                        <Statistic title="Net Profit" value="N/A" valueStyle={{ fontSize: '20px', color: '#faad14' }} />
                      ) : (
                        <Statistic 
                          title="Net Profit" 
                          value={profitData.totalProfit} 
                          precision={2}
                          prefix="₹ " 
                          valueStyle={{ fontSize: '20px', color: profitValueColor }} 
                        />
                      )}
                      <div style={{ fontSize: '12px', marginTop: 4, color: 'var(--text-muted)' }}>
                        {profitData.totalProfit === null ? (
                          <span style={{ color: '#d46b08' }}>Missing purchase cost</span>
                        ) : (
                          <>
                            Margin: <span style={{ fontWeight: 600, color: profitValueColor }}>{profitData.avgMarginPercentage.toFixed(2)}%</span>
                            {hasMissingPurchases && <span style={{ fontSize: '11px', color: '#d46b08', marginLeft: 6 }}>(Partial)</span>}
                          </>
                        )}
                      </div>
                    </Card>
                  </Col>
                </Row>

                <div className="content-card" style={{ marginTop: 16 }}>
                  <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong>Profit Contribution Breakdown per Sales Invoice</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>Showing {profitData.items.length} total invoice entries</Text>
                  </div>
                  <Table 
                    dataSource={profitData.items} 
                    pagination={{
                      pageSize: 20,
                      showSizeChanger: true,
                      pageSizeOptions: ['10', '20', '50', '100'],
                      showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} entries`
                    }}
                    tableLayout="fixed"
                    style={{ width: '100%' }}
                    columns={[
                      { title: 'Date', dataIndex: 'date', key: 'date', width: '9%', align: 'center' },
                      { title: 'Invoice No', dataIndex: 'entryNo', key: 'entryNo', width: '10%' },
                      { title: 'Customer', dataIndex: 'customer', key: 'customer', width: '18%', render: c => <span style={{ fontWeight: 600 }}>{c}</span> },
                      { title: 'Brand / Type', key: 'brandType', width: '15%', render: (_, rec) => `${rec.brand} - ${rec.type}` },
                      { title: 'Qty Bags', dataIndex: 'qtyBags', key: 'qtyBags', width: '9%', align: 'right', render: v => `${v} bags` },
                      { title: 'Sale Rate', dataIndex: 'rate', width: '9%', align: 'right', render: v => `₹${Number(v || 0).toFixed(2)}` },
                      { 
                        title: 'Cost Rate', 
                        dataIndex: 'purchaseCostRate', 
                        width: '9%', 
                        align: 'right', 
                        render: v => (v === null || v === undefined)
                          ? <Tag color="error" style={{ margin: 0, fontSize: 10 }}>No Purchase</Tag>
                          : `₹${Number(v).toFixed(2)}`
                      },
                      { title: 'Sales Revenue', dataIndex: 'amount', width: '10%', align: 'right', render: v => `₹${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
                      { 
                        title: 'Profit (₹)', 
                        dataIndex: 'profit', 
                        width: '11%',
                        align: 'right',
                        render: (v, rec) => (v === null || v === undefined) ? (
                          <span style={{ color: '#d46b08', fontSize: '11px', fontWeight: 600 }}>N/A</span>
                        ) : (
                          <span style={{ color: v >= 0 ? '#10B981' : '#EF4444', fontWeight: 600 }}>
                            ₹{Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style={{ fontSize: '10.5px', fontWeight: 'normal' }}>({((v / (rec.amount || 1)) * 100).toFixed(1)}%)</span>
                          </span>
                        ) 
                      }
                    ]} 
                  />
                </div>
                </div>
              </div>
            );
          })()}

          {/* =================== 10. USER MANAGEMENT (OWNER & ADMIN) =================== */}
          {activeTab === '10' && (role === 'Owner' || role === 'Admin') && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <Title level={4} style={{ margin: 0 }}>User Accounts & Session Status</Title>
                  <Text className="breadcrumb-text">Control Center › User Administration & Active Logins</Text>
                </div>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setRegisterVisible(true)}>Create User Account</Button>
              </div>
              
              <Tabs defaultActiveKey="usersList">
                <Tabs.TabPane tab="User List Directory" key="usersList">
                  <div className="content-card">
                    <Table 
                      dataSource={appUsers.filter(u => u.isActive !== false)}
                      rowKey="id"
                      columns={[
                        { 
                          title: 'Username', 
                          dataIndex: 'username', 
                          key: 'username',
                          render: (text) => text && text.startsWith('JV') ? text.substring(2) : text
                        },
                        { title: 'Role / Designation', dataIndex: 'role', key: 'role', render: r => <Tag color={r === 'Owner' ? 'red' : r === 'Admin' ? 'blue' : 'green'}>{r}</Tag> },
                        { title: 'Password', dataIndex: 'hasPassword', key: 'password', render: (hasPwd, rec) => rec.role === 'Admin' ? '•••••••• (.env protected)' : (hasPwd ? '•••••••• (Encrypted)' : 'Managed via .env') },
                        { title: 'Action', key: 'action', render: (_, rec) => (
                          rec.role !== 'Admin' && rec.username !== currentUser.username ? (
                            <Space>
                              <Button type="text" icon={<EditOutlined />} onClick={() => {
                                setEditingUser(rec);
                                registerForm.setFieldsValue({
                                  selectRole: rec.role,
                                  username: rec.username && rec.username.startsWith('JV') ? rec.username.substring(2) : rec.username,
                                  password: ''
                                });
                                setRegisterVisible(true);
                              }} />
                              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => {
                                confirmDelete('User Account', async () => {
                                  try {
                                    await axios.delete(`${apiBase}/users/${rec.id}`);
                                    await fetchUsers();
                                    notification.success({ message: 'User Account Deactivated' });
                                  } catch (err) {
                                    notification.error({ message: 'Delete Failed', description: err.response?.data?.error || err.message });
                                  }
                                });
                              }} />
                            </Space>
                          ) : null
                        ) }
                      ]}
                    />
                  </div>
                </Tabs.TabPane>
                <Tabs.TabPane tab="Active Sessions Log" key="activeSessions">
                  <div className="content-card">
                    <Table 
                      dataSource={[
                        {
                          key: 'session-1',
                          username: currentUser.username,
                          role: currentUser.role,
                          loginTime: dayjs().format('DD-MMM-YYYY HH:mm'),
                          device: 'ERP Desktop Client Client v1.0.0 (Windows OS)',
                          status: 'Connected (Active Session)'
                        }
                      ]}
                      columns={[
                        { title: 'Connected User', dataIndex: 'username', key: 'username' },
                        { title: 'Role', dataIndex: 'role', key: 'role', render: r => <Tag color="blue">{r}</Tag> },
                        { title: 'Login Timestamp', dataIndex: 'loginTime', key: 'loginTime' },
                        { title: 'System Access Method', dataIndex: 'device', key: 'device' },
                        { title: 'Status', dataIndex: 'status', status: 'status', render: text => <Tag color="green">{text}</Tag> }
                      ]}
                      pagination={false}
                    />
                  </div>
                </Tabs.TabPane>
              </Tabs>
            </div>
          )}

          {/* =================== 11. SETTINGS & SYSTEM CONTROLS =================== */}
          {activeTab === '11' && (
            <div>
              <Title level={4}>Settings & System Controls</Title>
              <div className="content-card">
                <Tabs defaultActiveKey={role === 'Team' ? 'sBackup' : 'sCompany'}>
                  
                  {/* TAB A: COMPANY CONFIG */}
                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="Company Info & Exports" key="sCompany">
                    <div style={{ padding: '8px 0', maxWidth: 600 }}>
                      <Form form={companyForm} layout="vertical" onFinish={handleUpdateSettings}>
                        <Form.Item label="Company Name / Header Title" name="companyName" rules={[{ required: true }]}>
                          <Input placeholder="e.g. AMSAM AGENCY / J V TRADERS" />
                        </Form.Item>
                        <Form.Item label="Address details (Ledger print header)" name="companyAddress" rules={[{ required: true }]}>
                          <Input.TextArea rows={2} placeholder="e.g. Thangasalai Street, Punjai Pulliampatti - 638459" />
                        </Form.Item>
                        <Form.Item label="Contact Phone Numbers" name="companyPhone" rules={[{ required: true }]}>
                          <Input placeholder="e.g. +91 82486 44610, +91 98417 75578" />
                        </Form.Item>
                        <Form.Item label="Company Email Address" name="companyEmail" rules={[{ required: true, type: 'email' }]}>
                          <Input placeholder="e.g. jvtraders961@gmail.com" />
                        </Form.Item>
                        <Form.Item label="PDF Export Storage Directory" name="pdfExportPath" rules={[{ required: true }]} extra="Local path where exported Ledger and Statement PDF files will be saved. After export, File Explorer will open this directory automatically.">
                          <Input placeholder="e.g. D:\Amsam PDFs\" />
                        </Form.Item>
                        <Form.Item>
                          <Button type="primary" htmlType="submit">Save Header Info</Button>
                        </Form.Item>
                      </Form>
                    </div>
                  </Tabs.TabPane>
                  )}

                  {/* TAB B: WHATSAPP SETTINGS */}
                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="WhatsApp Configuration" key="sWhatsApp">
                      <div style={{ padding: '8px 0', maxWidth: 600 }}>
                      <Form form={whatsappSettingsForm} layout="vertical" onFinish={(values) => {
                        handleUpdateSettings({
                          whatsappEnabled: values.whatsappEnabled ? 'true' : 'false',
                          whatsappOpenMode: values.whatsappOpenMode || 'app',
                          whatsappSenderPhone: values.whatsappSenderPhone,
                          whatsappQuickDays: String(values.whatsappQuickDays),
                          ownerWhatsApp: values.ownerWhatsApp
                        });
                      }}>
                        <Form.Item label="Enable WhatsApp Sharing Features" name="whatsappEnabled" valuePropName="checked">
                          <Switch checkedChildren="Enabled" unCheckedChildren="Disabled" />
                        </Form.Item>

                        <Form.Item
                          label="WhatsApp Open Mode"
                          name="whatsappOpenMode"
                          initialValue="app"
                          extra={
                            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                              <strong>Open as App</strong> uses the <code>whatsapp://</code> URI — opens the installed WhatsApp app directly (recommended for PC/phone).<br />
                              <strong>Open as Web</strong> uses <code>wa.me</code> — opens WhatsApp Web in the browser.
                            </span>
                          }
                        >
                          <Radio.Group buttonStyle="solid">
                            <Radio.Button value="app">📱 Open as App (Recommended)</Radio.Button>
                            <Radio.Button value="web">🌐 Open as Web (wa.me)</Radio.Button>
                          </Radio.Group>
                        </Form.Item>

                        <Form.Item label="Sender WhatsApp Phone Configuration" name="whatsappSenderPhone" rules={[{ required: true }]}>
                          <Select>
                            <Select.Option value="Staff Own Device">Staff Own Device (Default Web/App Link)</Select.Option>
                            <Select.Option value="Owner Personal Number">Owner Personal Number</Select.Option>
                            <Select.Option value="Company Main Phone">Company Main Phone</Select.Option>
                          </Select>
                        </Form.Item>
                        <Form.Item label="Owner WhatsApp Number (for daily reminders)" name="ownerWhatsApp" rules={[{ required: true }]}>
                          <Input placeholder="e.g. 8248644610" />
                        </Form.Item>
                        <Form.Item label="Quick Ledger Statement Period (Days)" name="whatsappQuickDays" rules={[{ required: true }]}>
                          <Input type="number" min={1} max={30} placeholder="8" />
                        </Form.Item>
                        <Form.Item>
                          <Button type="primary" htmlType="submit">Save WhatsApp Settings</Button>
                        </Form.Item>
                      </Form>
                    </div>
                  </Tabs.TabPane>
                  )}

                  {/* TAB C: AUTOMATED SQL & EXCEL BACKUPS */}
                  <Tabs.TabPane tab="Automated DB & Excel Backups" key="sBackup">
                    <div style={{ padding: '8px 0' }}>
                      <Alert 
                        message="Database SQL & Excel Backup Settings" 
                        description={
                          <div>
                            <p>Here you can configure automated daily backups of both the SQL Database (`pg_dump`) and the Excel Spreadsheet workbook.</p>
                            <p style={{ fontWeight: 'bold', color: 'darkorange' }}>
                              ⚠️ Backup Folder Access Notice: The system will attempt to write backups to "D:\Backups\" by default. 
                              If this drive does not exist, you must change this directory path below to a valid writeable directory on your system (e.g. "C:\Backups\").
                            </p>
                          </div>
                        } 
                        type="warning" 
                        showIcon 
                        style={{ marginBottom: 16 }} 
                      />

                      <Row gutter={24}>
                        {role !== 'Team' ? (
                          <>
                            <Col span={14}>
                              <Form form={dbBackupForm} layout="vertical" onFinish={handleUpdateSettings}>
                                <Form.Item label="Local Backup Storage Directory" name="backupFolder" rules={[{ required: true }]}>
                                  <Input placeholder="e.g. D:\Backups\" />
                                </Form.Item>
                                <Form.Item label="Scheduled Automated Backup Time (Daily, 24-hr format)" name="backupTime" rules={[{ required: true }]}>
                                  <Input placeholder="e.g. 23:00" />
                                </Form.Item>
                                <Form.Item label="Backup Retention Period (Days)" name="backupKeepDays" rules={[{ required: true }]}>
                                  <Input type="number" placeholder="30" />
                                </Form.Item>
                                <Form.Item label="Cloud Synchronized folder path (e.g. Local Google Drive folder)" name="backupCloudPath">
                                  <Input placeholder="e.g. G:\My Drive\AmsamBackups" />
                                </Form.Item>
                                <Form.Item>
                                  <Button type="primary" htmlType="submit">Save Backup Configuration</Button>
                                </Form.Item>
                              </Form>
                            </Col>

                            <Col span={10} style={{ borderLeft: '1px solid #f0f0f0', paddingLeft: 24, textAlign: 'center' }}>
                              <Title level={5}>Manual Action</Title>
                              <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Run an immediate SQL database and Excel spreadsheet backup now.</p>
                              <Button 
                                type="primary" 
                                size="large" 
                                icon={<DownloadOutlined />} 
                                loading={backupLoading} 
                                onClick={handleTriggerBackup}
                                style={{ marginBottom: 16 }}
                              >
                                Backup SQL & Excel Now
                              </Button>

                              <Divider style={{ margin: '12px 0' }} />

                              <Title level={5}>Balance Synchronization</Title>
                              <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Recalculate & synchronize all Customer & Supplier ledger balances across all transactions.</p>
                              <Button 
                                size="large" 
                                icon={<ReloadOutlined />} 
                                loading={recalculatingBalances} 
                                onClick={handleRecalculateBalances}
                                style={{ borderColor: '#10B981', color: '#10B981' }}
                              >
                                Recalculate & Sync Balances
                              </Button>
                            </Col>
                          </>
                        ) : (
                          <Col span={24} style={{ textAlign: 'center', padding: '24px 0' }}>
                            <Title level={5}>Manual Action</Title>
                            <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>Run an immediate SQL database and Excel spreadsheet backup now.</p>
                            <Space size="middle">
                              <Button 
                                type="primary" 
                                size="large" 
                                icon={<DownloadOutlined />} 
                                loading={backupLoading} 
                                onClick={handleTriggerBackup}
                              >
                                Backup SQL & Excel Now
                              </Button>
                              <Button 
                                size="large" 
                                icon={<ReloadOutlined />} 
                                loading={recalculatingBalances} 
                                onClick={handleRecalculateBalances}
                                style={{ borderColor: '#10B981', color: '#10B981' }}
                              >
                                Recalculate & Sync Balances
                              </Button>
                            </Space>
                          </Col>
                        )}
                      </Row>
                    </div>
                  </Tabs.TabPane>

                  {/* TAB D: EXCEL BACKUP & RESTORE */}
                  <Tabs.TabPane tab="Excel Backup & Restore" key="sExcel">
                    <div style={{ padding: '8px 0' }}>
                      <Alert 
                        message="Excel-Based Database Backup & Restore Tool" 
                        description={
                          <div>
                            <p>Export your entire system database (all 18 tables) into a single spreadsheet workbook. This is highly recommended as a readable backup format.</p>
                            <p style={{ color: 'red', fontWeight: 'bold' }}>
                              ⚠️ CRITICAL RESTORE NOTICE: Restoring data from an Excel file will completely overwrite your existing database. 
                              All current records will be deleted permanently. Ensure you have backed up your database first!
                            </p>
                          </div>
                        } 
                        type="info" 
                        showIcon 
                        style={{ marginBottom: 20 }} 
                      />

                      <Row gutter={24} align="middle">
                        {role !== 'Team' ? (
                          <>
                            <Col span={12} style={{ textAlign: 'center', padding: '24px 0', borderRight: '1px solid #f0f0f0' }}>
                              <Title level={4}>Export Data</Title>
                              <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Generate and download a complete spreadsheet containing all system records.</p>
                              <Button 
                                type="primary" 
                                size="large" 
                                style={{ background: '#10B981', borderColor: '#10B981' }} 
                                icon={<FileExcelOutlined />} 
                                loading={excelBackupLoading} 
                                onClick={handleExcelExport}
                              >
                                Export Database to Excel
                              </Button>
                            </Col>

                            <Col span={12} style={{ textAlign: 'center', padding: '24px 0' }}>
                              <Title level={4}>Restore Data</Title>
                              <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Upload a previously exported Excel backup workbook to overwrite the database.</p>
                              <Upload 
                                accept=".xlsx" 
                                beforeUpload={confirmRestore} 
                                showUploadList={false}
                              >
                                <Button 
                                  danger 
                                  size="large" 
                                  icon={<UploadOutlined />} 
                                  loading={excelRestoreLoading}
                                >
                                  Restore Database from Excel
                                </Button>
                              </Upload>
                            </Col>
                          </>
                        ) : (
                          <Col span={24} style={{ textAlign: 'center', padding: '24px 0' }}>
                            <Title level={4}>Export Data</Title>
                            <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Generate and download a complete spreadsheet containing all system records.</p>
                            <Button 
                              type="primary" 
                              size="large" 
                              style={{ background: '#10B981', borderColor: '#10B981' }} 
                              icon={<FileExcelOutlined />} 
                              loading={excelBackupLoading} 
                              onClick={handleExcelExport}
                            >
                              Export Database to Excel
                            </Button>
                          </Col>
                        )}
                      </Row>
                    </div>
                  </Tabs.TabPane>

                  {/* TAB E: SALESPERSONS */}
                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="Sales Persons Config" key="sSalespersons">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                      <Text strong>Manage Sales Persons</Text>
                      <Button type="primary" onClick={() => setIsSpModalOpen(true)}>Add Sales Person</Button>
                    </div>
                    <Table dataSource={salespersons} columns={[
                      { title: 'Name', dataIndex: 'name', key: 'name' },
                      { title: 'Phone', dataIndex: 'phone', key: 'phone' },
                      { title: 'Action', key: 'action', render: (_, rec) => (
                        <Space>
                          <Button type="text" icon={<EditOutlined />} onClick={() => {
                            setEditingSalesperson(rec);
                            spForm.setFieldsValue({
                              name: rec.name,
                              phone: rec.phone
                            });
                            setIsSpModalOpen(true);
                          }} />
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Sales Person', () => handleDeleteRecord('salespersons', rec.id))} />
                        </Space>
                      ) }
                    ]} />
                  </Tabs.TabPane>
                  )}

                  {/* TAB F: NETWORK TABS (Admin and Owner) */}
                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="Network Server Config" key="sNetwork">
                      <div style={{ padding: '8px 0' }}>
                        <Alert 
                          message="Network Configurations" 
                          description="Change the endpoint below to direct your ERP application to query a local LAN server (e.g. http://192.168.1.50:3001/api) or a cloud-hosted server." 
                          type="info" 
                          showIcon 
                          style={{ marginBottom: 16 }} 
                        />
                        <Form form={networkForm} layout="vertical" onFinish={handleUpdateNetworkSettings} initialValues={{ newBase: apiBase }}>
                          <Form.Item label="Server Target Endpoint Address (API_BASE)" name="newBase" rules={[{ required: true }]}>
                            <Input prefix={<GlobalOutlined />} placeholder="e.g. http://192.168.1.50:3001/api" />
                          </Form.Item>
                          <Form.Item>
                            <Button type="primary" htmlType="submit">Update Network Target</Button>
                          </Form.Item>
                        </Form>
                      </div>
                    </Tabs.TabPane>
                  )}

                  {/* TAB G: TEAM ACCESS */}
                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="Team Tab Visibility" key="sTeam">
                      <div style={{ padding: '8px 0' }}>
                      <Alert 
                        message="Control Team Member Access" 
                        description="Toggle which tabs are visible to Team members. Owner and Admin always have full access. Changes take effect immediately." 
                        type="info" 
                        showIcon 
                        style={{ marginBottom: 16 }} 
                      />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 32px' }}>
                        {[
                          { key: '1', label: 'Dashboard' },
                          { key: '4', label: 'Customers' },
                          { key: '3', label: 'Suppliers' },
                          { key: '18', label: 'Brands' },
                          { key: '2', label: 'Products' },
                          { key: '19', label: 'Bank Accounts' },
                          { key: '6', label: 'Purchase' },
                          { key: '8', label: 'Supplier Payments' },
                          { key: '5', label: 'Sales' },
                          { key: '7', label: 'Customer Receipts' },
                          { key: '12', label: 'Discounts' },
                          { key: '15', label: 'Ledgers' },
                          { key: '16', label: 'Reports' },
                          { key: '17', label: 'Profit / P&L' },
                          { key: '20', label: 'Inventory' },
                          { key: '21', label: 'Freight & Unloading' }
                        ].map(tab => (
                          <div key={tab.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: 'var(--bg-gray)', borderRadius: 8 }}>
                            <Text strong>{tab.label}</Text>
                            <Switch 
                              checked={teamTabVisibility[tab.key] !== false} 
                              onChange={(checked) => setTeamTabVisibility(prev => ({ ...prev, [tab.key]: checked }))} 
                              checkedChildren="Visible" 
                              unCheckedChildren="Hidden" 
                            />
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: 24, borderTop: '1px solid #f0f0f0', paddingTop: 16 }}>
                        <div style={{ fontSize: 16, fontWeight: 600, color: '#1F2937', marginBottom: 4 }}>Team Report Permissions</div>
                        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
                          Select which reports are visible to Team members under the Reports tab.
                        </Text>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 32px' }}>
                          {[
                            { key: 'daybook', label: 'Day Book' },
                            { key: 'brand', label: 'Brand-wise Sales' },
                            { key: 'salesperson', label: 'Salesperson-wise Sales' },
                            { key: 'date', label: 'Date-wise Sales' },
                            { key: 'quarter', label: 'Quarter-wise Sales' },
                            { key: 'outstanding', label: 'Outstanding Report' }
                          ].map(report => (
                            <div key={report.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: 'var(--bg-gray)', borderRadius: 8 }}>
                              <Text strong>{report.label}</Text>
                              <Switch 
                                checked={settings[`reportVisible_${report.key}`] !== 'false'} 
                                onChange={async (checked) => {
                                  await handleUpdateSettings({
                                    ...settings,
                                    [`reportVisible_${report.key}`]: checked ? 'true' : 'false'
                                  });
                                }} 
                                checkedChildren="Visible" 
                                unCheckedChildren="Hidden" 
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Tabs.TabPane>
                  )}

                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="Audit Logs" key="sAuditLogs">
                      <div style={{ padding: '8px 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                          <Text type="secondary">Background audit logs showing created, updated, and deleted transactions.</Text>
                          <Space>
                            <Input.Search 
                              placeholder="Search audit logs..." 
                              value={searchAuditLogs} 
                              onChange={e => setSearchAuditLogs(e.target.value)} 
                              style={{ width: 250 }} 
                              allowClear 
                            />
                            <Button type="default" onClick={fetchAuditLogs} icon={<ReloadOutlined />}>Refresh Logs</Button>
                          </Space>
                        </div>
                        <Table
                          dataSource={filteredAuditLogsList}
                          pagination={{ pageSize: 15 }}
                          size="small"
                          columns={[
                            {
                              title: 'Timestamp',
                              dataIndex: 'timestamp',
                              key: 'timestamp',
                              render: d => d ? dayjs(d).format('DD-MM-YYYY hh:mm:ss A') : '',
                              width: 200
                            },
                            {
                              title: 'Action',
                              dataIndex: 'action',
                              key: 'action',
                              render: text => {
                                let color = 'blue';
                                if (text.startsWith('CREATE')) color = 'green';
                                if (text.startsWith('DELETE')) color = 'red';
                                if (text.startsWith('UPDATE')) color = 'orange';
                                return <Tag color={color}>{text}</Tag>;
                              },
                              width: 150
                            },
                            {
                              title: 'Operator',
                              key: 'operator',
                              render: (_, r) => {
                                if (r.user) {
                                  return `${r.user.name} (${r.user.username}) - ${r.user.role}`;
                                }
                                return 'Staff';
                              },
                              width: 200
                            },
                            {
                              title: 'Description details',
                              dataIndex: 'details',
                              key: 'details'
                            }
                          ]}
                        />
                      </div>
                    </Tabs.TabPane>
                  )}

                  {/* TAB H: IGNORE IN AUTOMATED MESSAGES */}
                  {(role === 'Owner' || role === 'Admin') && (
                    <Tabs.TabPane tab="Ignore in Automated Messages" key="sIgnoreLists">
                      <div style={{ padding: '8px 0' }}>
                        <Alert
                          message="Ignore Lists for Daily WhatsApp Summary"
                          description="Names added here will be excluded from the automated daily WhatsApp report. Useful for dormant accounts or customers who have permanently stopped buying."
                          type="info"
                          showIcon
                          style={{ marginBottom: 20 }}
                        />
                        <Row gutter={24}>
                          {/* Section 1: Supplier Payable Ignore */}
                          <Col span={8}>
                            <Card
                              size="small"
                              title={<span style={{ color: '#ef4444', fontWeight: 700 }}>🏭 Top 5 Supplier Outstanding (Payable)</span>}
                              style={{ borderColor: '#fca5a5', marginBottom: 8 }}
                            >
                              <Space.Compact style={{ width: '100%', marginBottom: 10 }}>
                                <Select
                                  showSearch
                                  style={{ flex: 1 }}
                                  placeholder="Select or type supplier name"
                                  value={ignoreSupplierInput || undefined}
                                  onChange={v => setIgnoreSupplierInput(v)}
                                  filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                  options={sellers.filter(s => !ignoreSupplierPayable.includes(s.name)).map(s => ({ label: s.name, value: s.name }))}
                                />
                                <Button
                                  type="primary"
                                  danger
                                  onClick={() => {
                                    if (ignoreSupplierInput && !ignoreSupplierPayable.includes(ignoreSupplierInput)) {
                                      setIgnoreSupplierPayable(prev => [...prev, ignoreSupplierInput]);
                                      setIgnoreSupplierInput('');
                                    }
                                  }}
                                >Add</Button>
                              </Space.Compact>
                              {ignoreSupplierPayable.length === 0 ? (
                                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>No suppliers ignored</div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  {ignoreSupplierPayable.map(name => (
                                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fef2f2', borderRadius: 6, padding: '4px 10px' }}>
                                      <span style={{ fontSize: 13 }}>{name}</span>
                                      <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => setIgnoreSupplierPayable(prev => prev.filter(n => n !== name))} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </Card>
                          </Col>

                          {/* Section 2: Customer Receivable Ignore */}
                          <Col span={8}>
                            <Card
                              size="small"
                              title={<span style={{ color: '#2563eb', fontWeight: 700 }}>👤 Top 5 Customer Outstanding (Receivable)</span>}
                              style={{ borderColor: '#93c5fd', marginBottom: 8 }}
                            >
                              <Space.Compact style={{ width: '100%', marginBottom: 10 }}>
                                <Select
                                  showSearch
                                  style={{ flex: 1 }}
                                  placeholder="Select or type customer name"
                                  value={ignoreCustomerInput || undefined}
                                  onChange={v => setIgnoreCustomerInput(v)}
                                  filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                  options={customers.filter(c => !ignoreCustomerReceivable.includes(c.name)).map(c => ({ label: c.name, value: c.name }))}
                                />
                                <Button
                                  type="primary"
                                  onClick={() => {
                                    if (ignoreCustomerInput && !ignoreCustomerReceivable.includes(ignoreCustomerInput)) {
                                      setIgnoreCustomerReceivable(prev => [...prev, ignoreCustomerInput]);
                                      setIgnoreCustomerInput('');
                                    }
                                  }}
                                >Add</Button>
                              </Space.Compact>
                              {ignoreCustomerReceivable.length === 0 ? (
                                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>No customers ignored</div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  {ignoreCustomerReceivable.map(name => (
                                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#eff6ff', borderRadius: 6, padding: '4px 10px' }}>
                                      <span style={{ fontSize: 13 }}>{name}</span>
                                      <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => setIgnoreCustomerReceivable(prev => prev.filter(n => n !== name))} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </Card>
                          </Col>

                          {/* Section 3: Inactive Customer Ignore */}
                          <Col span={8}>
                            <Card
                              size="small"
                              title={<span style={{ color: '#d97706', fontWeight: 700 }}>⏳ No Cement Purchase in 2+ Weeks</span>}
                              style={{ borderColor: '#fcd34d', marginBottom: 8 }}
                            >
                              <Space.Compact style={{ width: '100%', marginBottom: 10 }}>
                                <Select
                                  showSearch
                                  style={{ flex: 1 }}
                                  placeholder="Select or type customer name"
                                  value={ignoreInactiveInput || undefined}
                                  onChange={v => setIgnoreInactiveInput(v)}
                                  filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                  options={customers.filter(c => !ignoreInactiveCustomer.includes(c.name)).map(c => ({ label: c.name, value: c.name }))}
                                />
                                <Button
                                  type="primary"
                                  style={{ background: '#d97706', borderColor: '#d97706' }}
                                  onClick={() => {
                                    if (ignoreInactiveInput && !ignoreInactiveCustomer.includes(ignoreInactiveInput)) {
                                      setIgnoreInactiveCustomer(prev => [...prev, ignoreInactiveInput]);
                                      setIgnoreInactiveInput('');
                                    }
                                  }}
                                >Add</Button>
                              </Space.Compact>
                              {ignoreInactiveCustomer.length === 0 ? (
                                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '8px 0' }}>No customers ignored</div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  {ignoreInactiveCustomer.map(name => (
                                    <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fffbeb', borderRadius: 6, padding: '4px 10px' }}>
                                      <span style={{ fontSize: 13 }}>{name}</span>
                                      <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => setIgnoreInactiveCustomer(prev => prev.filter(n => n !== name))} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </Card>
                          </Col>
                        </Row>
                      </div>
                    </Tabs.TabPane>
                  )}

                </Tabs>
              </div>
            </div>
          )}

          {/* =================== 18. BRANDS MASTER =================== */}
          {activeTab === '18' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <Title level={4} style={{ margin: 0 }}>Brands Master</Title>
                  <Text className="breadcrumb-text">Masters › Brands</Text>
                </div>
                <Space>
                  <Input placeholder="Search Brands..." style={{ width: 250 }} value={searchBrands} onChange={e => setSearchBrands(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingBrand(null); brandForm.resetFields(); setIsBrandModalOpen(true); }}>Add Brand</Button>
                </Space>
              </div>
              <div className="content-card">
                <Table 
                  dataSource={filteredBrandsList} 
                  columns={[
                    { title: 'ID', dataIndex: 'id', key: 'id' },
                    { title: 'Brand Name', dataIndex: 'name', key: 'name' },
                    { title: 'Brand Code', dataIndex: 'billCode', key: 'billCode' },
                    { 
                      title: 'Logo', 
                      dataIndex: 'logo', 
                      key: 'logo',
                      render: (logo) => logo ? <img src={logo} alt="Logo" style={{ height: 40, objectFit: 'contain', borderRadius: 4 }} /> : <Text type="secondary">No Logo</Text>
                    },
                    { 
                      title: 'Action', 
                      key: 'action', 
                      render: (_, rec) => (
                        <Space>
                          <Button type="text" icon={<EditOutlined />} onClick={() => {
                            setEditingBrand(rec);
                            brandForm.setFieldsValue(rec);
                            setIsBrandModalOpen(true);
                          }} />
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Brand', () => handleDeleteRecord('brands', rec.id))} />
                        </Space>
                      ) 
                    }
                  ]} 
                />
              </div>
            </div>
          )}

          {/* =================== 19. BANK ACCOUNTS =================== */}
          {activeTab === '19' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <Title level={4} style={{ margin: 0 }}>Bank Account Book</Title>
                  <Text className="breadcrumb-text">Masters › Bank Accounts</Text>
                </div>
                <Space>
                  <Input placeholder="Search Bank Accounts..." style={{ width: 250 }} value={searchBanks} onChange={e => setSearchBanks(e.target.value)} prefix={<SearchOutlined />} allowClear />
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingBank(null); bankForm.resetFields(); setIsBankModalOpen(true); }}>Create Bank Account</Button>
                </Space>
              </div>

              <div className="content-card">
                <Table 
                  dataSource={filteredBanksList} 
                  columns={[
                    { title: 'Account Name', dataIndex: 'accountName', key: 'accountName' },
                    { title: 'Bank Name', dataIndex: 'bankName', key: 'bankName' },
                    { title: 'Branch', dataIndex: 'branch', key: 'branch' },
                    { title: 'Account Number', dataIndex: 'accountNo', key: 'accountNo' },
                    { title: 'IFSC Code', dataIndex: 'ifsc', key: 'ifsc' },
                    { title: 'Opening Balance', dataIndex: 'openingBalance', render: v => `₹ ${parseFloat(v).toLocaleString()}` },
                    { title: 'Closing Balance', dataIndex: 'balance', render: v => `₹ ${parseFloat(v).toLocaleString()}` },
                    { 
                      title: 'Action', 
                      key: 'action', 
                      render: (_, rec) => (
                        <Space>
                          <Button type="link" icon={<FileTextOutlined />} onClick={() => {
                            // Open Bank Ledger Modal
                            setEditingBank(rec);
                            setIsBankLedgerModalOpen(true);
                            fetchBankLedger(rec.id);
                          }}>View Ledger</Button>
                          <Button type="text" icon={<EditOutlined />} onClick={() => {
                            setEditingBank(rec);
                            bankForm.setFieldsValue(rec);
                            setIsBankModalOpen(true);
                          }} />
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => confirmDelete('Bank Account', () => handleDeleteRecord('bank-accounts', rec.id))} />
                        </Space>
                      ) 
                    }
                  ]} 
                />
              </div>
            </div>
          )}

          {/* =================== 20. INVENTORY (STOCKS) =================== */}
          {activeTab === '20' && (() => {
            // ---- date filter helpers ----
            const invInRange = (dateStr) => {
              if (invFilterMode === 'all') return true;
              const d = dayjs(dateStr);
              if (invFilterMode === 'range' && invFilterRange && invFilterRange[0] && invFilterRange[1]) {
                return !d.isBefore(invFilterRange[0], 'day') && !d.isAfter(invFilterRange[1], 'day');
              }
              if (invFilterMode === 'upto' && invFilterUpto) {
                return !d.isAfter(invFilterUpto, 'day');
              }
              return true;
            };

            const invBeforeStart = (dateStr) => {
              if (invFilterMode === 'range' && invFilterRange && invFilterRange[0]) {
                return dayjs(dateStr).isBefore(invFilterRange[0], 'day');
              }
              return false;
            };

            // ---- Cement Stock calculations ----
            const cementStockRows = products.map(p => {
              // Transactions before filter start date
              const purchasesBefore = activePurchases
                .filter(pur => pur.brand.toLowerCase() === p.brand.toLowerCase() && pur.type.toLowerCase() === p.type.toLowerCase() && invBeforeStart(pur.date));
              const salesBefore = activeSales
                .filter(s => s.brand.toLowerCase() === p.brand.toLowerCase() && s.type.toLowerCase() === p.type.toLowerCase() && invBeforeStart(s.date));
              const totalInBefore = purchasesBefore.reduce((a, x) => a + x.qtyBags, 0);
              const totalOutBefore = salesBefore.reduce((a, x) => a + x.qtyBags, 0);

              // Starting stock for the selected period
              const inceptionOpening = p.openingStock || 0;
              const startingStock = inceptionOpening + totalInBefore - totalOutBefore;

              // Transactions in range
              const purchaseHistory = activePurchases
                .filter(pur => pur.brand.toLowerCase() === p.brand.toLowerCase() && pur.type.toLowerCase() === p.type.toLowerCase() && invInRange(pur.date))
                .map(pur => ({ date: pur.date, invoiceNo: pur.invoiceNo || pur.entryNo, partner: pur.seller, bags: pur.qtyBags, type: 'IN' }));
              const saleHistory = activeSales
                .filter(s => s.brand.toLowerCase() === p.brand.toLowerCase() && s.type.toLowerCase() === p.type.toLowerCase() && invInRange(s.date))
                .map(s => ({ date: s.date, invoiceNo: s.entryNo, partner: s.customer, bags: s.qtyBags, type: 'OUT' }));
              const totalIn = purchaseHistory.reduce((a, x) => a + x.bags, 0);
              const totalOut = saleHistory.reduce((a, x) => a + x.bags, 0);

              const closingStock = startingStock + totalIn - totalOut;
              const history = [...purchaseHistory, ...saleHistory].sort((a, b) => a.date.localeCompare(b.date));
              return { key: p.key, brand: p.brand, type: p.type, openingStock: startingStock, inceptionOpening, totalIn, totalOut, closingStock, history };
            });

            // ---- Despatch Stock calculations (Always All Time, Ignore date filters) ----
            const despatchStockRows = despatchLocations.map(loc => {
              const inceptionOpening = loc.openingStock || 0;

              // All transactions for this location
              const purchaseHistory = activePurchases
                .filter(pur => (pur.despatchFrom || '') === loc.name)
                .map(pur => ({ date: pur.date, invoiceNo: pur.invoiceNo || pur.entryNo, partner: pur.seller, bags: pur.qtyBags, type: 'IN' }));
              const saleHistory = activeSales
                .filter(s => (s.despatchFrom || '') === loc.name)
                .map(s => ({ date: s.date, invoiceNo: s.entryNo, partner: s.customer, bags: s.qtyBags, type: 'OUT' }));
              
              const totalIn = purchaseHistory.reduce((a, x) => a + x.bags, 0);
              const totalOut = saleHistory.reduce((a, x) => a + x.bags, 0);

              const closingStock = inceptionOpening + totalIn - totalOut;
              const history = [...purchaseHistory, ...saleHistory].sort((a, b) => a.date.localeCompare(b.date));
              return { key: String(loc.id), name: loc.name, openingStock: inceptionOpening, inceptionOpening, totalIn, totalOut, closingStock, history };
            });

            const filteredDespatchStockRows = despatchStockRows.filter(row =>
              (row.name || '').toLowerCase().includes(searchStock.toLowerCase())
            );

            const filteredCementStockRows = cementStockRows.filter(row =>
              (row.brand || '').toLowerCase().includes(searchStock.toLowerCase()) ||
              (row.type || '').toLowerCase().includes(searchStock.toLowerCase())
            );

            const renderInvFilterBar = () => (
              <div style={{ background: '#fff', borderRadius: 12, padding: '14px 20px', marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', boxShadow: '0 4px 12px rgba(0,0,0,0.02)', border: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Text strong style={{ color: '#595959' }}>Stock Filter:</Text>
                  <Radio.Group value={invFilterMode} onChange={e => { setInvFilterMode(e.target.value); setInvFilterRange(null); setInvFilterUpto(null); }} buttonStyle="solid">
                    <Radio.Button value="all">All Time</Radio.Button>
                    <Radio.Button value="range">Date Range</Radio.Button>
                    <Radio.Button value="upto">Up to Date</Radio.Button>
                  </Radio.Group>
                  {invFilterMode === 'range' && (
                    <DatePicker.RangePicker value={invFilterRange} onChange={setInvFilterRange} style={{ width: 300 }} />
                  )}
                  {invFilterMode === 'upto' && (
                    <DatePicker value={invFilterUpto} onChange={setInvFilterUpto} placeholder="Up to this date" />
                  )}
                  {(invFilterMode !== 'all') && (
                    <Button type="text" danger onClick={() => { setInvFilterMode('all'); setInvFilterRange(null); setInvFilterUpto(null); }}>Clear Filter</Button>
                  )}
                </div>
                <Input placeholder="Search Stock/Location..." style={{ width: 250 }} value={searchStock} onChange={e => setSearchStock(e.target.value)} prefix={<SearchOutlined />} allowClear />
              </div>
            );

            return (
              <div>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <Title level={4} style={{ margin: 0 }}>Inventory Management</Title>
                    <Text className="breadcrumb-text">Warehouse Control › Stock Ledgers</Text>
                  </div>
                  {activeInventoryTab === 'despatch' && (
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingDespatch(null); despatchForm.resetFields(); setIsDespatchModalOpen(true); }}>Add Location</Button>
                  )}
                </div>

                {/* Sub-Tabs */}
                <Tabs activeKey={activeInventoryTab} onChange={setActiveInventoryTab}>
                  <Tabs.TabPane tab="Despatch Location & Stocks" key="despatch">
                    <div style={{ background: '#fff', borderRadius: 12, padding: '14px 20px', marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 12px rgba(0,0,0,0.02)', border: '1px solid #f0f0f0' }}>
                      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Text strong style={{ color: '#595959' }}>Search Location:</Text>
                      </div>
                      <Input placeholder="Search Location..." style={{ width: 250 }} value={searchStock} onChange={e => setSearchStock(e.target.value)} prefix={<SearchOutlined />} allowClear />
                    </div>
                    <div className="content-card">
                      <Table
                        dataSource={filteredDespatchStockRows}
                        rowKey="key"
                        columns={[
                          { title: 'Location Name', dataIndex: 'name', key: 'name', width: 180 },
                          { title: 'Opening Stock (Bags)', dataIndex: 'openingStock', key: 'openingStock', render: (v, rec) => <span style={{ fontWeight: 600 }}>{v} <Text type="secondary" style={{ fontSize: 10, fontWeight: 400 }}>(Inception: {rec.inceptionOpening})</Text></span> },
                          { title: 'Total Inward (Purchases)', dataIndex: 'totalIn', key: 'totalIn', render: v => <span style={{ color: '#10B981', fontWeight: 600 }}>+{v}</span> },
                          { title: 'Total Outward (Sales)', dataIndex: 'totalOut', key: 'totalOut', render: v => <span style={{ color: '#EF4444', fontWeight: 600 }}>-{v}</span> },
                          { title: 'Closing Stock (Bags)', dataIndex: 'closingStock', key: 'closingStock', render: v => (
                            <span style={{ fontWeight: 700, fontSize: 16, color: v < 0 ? '#EF4444' : v < 50 ? '#F59E0B' : '#262626' }}>{v}</span>
                          )},
                          { title: 'Actions', key: 'action', render: (_, rec) => (
                            <Space>
                              <Button type="link" icon={<EyeOutlined />} onClick={() => setStockLedgerModal({ type: 'despatch', item: rec })}>History</Button>
                              <Button type="text" icon={<EditOutlined />} onClick={() => {
                                const loc = despatchLocations.find(l => l.name === rec.name);
                                if (loc) { setEditingDespatch(loc); despatchForm.setFieldsValue({ name: loc.name, address: loc.address, openingStock: loc.openingStock || 0 }); setIsDespatchModalOpen(true); }
                              }} />
                              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => {
                                const loc = despatchLocations.find(l => l.name === rec.name);
                                if (loc) confirmDelete('Location', () => handleDeleteRecord('despatch-locations', loc.id));
                              }} />
                            </Space>
                          )}
                        ]}
                      />
                    </div>
                  </Tabs.TabPane>

                  <Tabs.TabPane tab="Cement Stock" key="cement">
                    {renderInvFilterBar()}
                    <div className="content-card">
                      <Table
                        dataSource={filteredCementStockRows}
                        rowKey="key"
                        columns={[
                          { title: 'Brand', dataIndex: 'brand', key: 'brand', width: 140 },
                          { title: 'Type / Grade', dataIndex: 'type', key: 'type', width: 120 },
                          { title: 'Opening Stock (Bags)', dataIndex: 'openingStock', key: 'openingStock', render: (v, rec) => <span style={{ fontWeight: 600 }}>{v} <Text type="secondary" style={{ fontSize: 10, fontWeight: 400 }}>(Inception: {rec.inceptionOpening})</Text></span> },
                          { title: 'Total Inward (Purchases)', dataIndex: 'totalIn', key: 'totalIn', render: v => <span style={{ color: '#10B981', fontWeight: 600 }}>+{v}</span> },
                          { title: 'Total Outward (Sales)', dataIndex: 'totalOut', key: 'totalOut', render: v => <span style={{ color: '#EF4444', fontWeight: 600 }}>-{v}</span> },
                          { title: 'Closing Stock (Bags)', dataIndex: 'closingStock', key: 'closingStock', render: v => (
                            <span style={{ fontWeight: 700, fontSize: 16, color: v < 0 ? '#EF4444' : v < 50 ? '#F59E0B' : '#262626' }}>{v}</span>
                          )},
                          { title: 'Actions', key: 'action', render: (_, rec) => (
                            <Button type="link" icon={<EyeOutlined />} onClick={() => setStockLedgerModal({ type: 'cement', item: rec })}>History</Button>
                          )}
                        ]}
                      />
                    </div>
                  </Tabs.TabPane>
                </Tabs>

                {/* Stock Ledger History Modal */}
                <Modal
                  title={stockLedgerModal ? (stockLedgerModal.type === 'cement' ? `Stock History: ${stockLedgerModal.item.brand} - ${stockLedgerModal.item.type}` : `Stock History: ${stockLedgerModal.item.name}`) : ''}
                  open={!!stockLedgerModal}
                  onCancel={() => setStockLedgerModal(null)}
                  width={700}
                  footer={[<Button key="close" onClick={() => setStockLedgerModal(null)}>Close</Button>]}
                >
                  {stockLedgerModal && (() => {
                    const history = stockLedgerModal.item.history || [];
                    const openingStock = stockLedgerModal.item.openingStock || 0;
                    let running = openingStock;
                    const rows = history.map((h, i) => {
                      if (h.type === 'IN') running += h.bags;
                      else running -= h.bags;
                      return { ...h, key: i, balance: running };
                    });
                    return (
                      <>
                        <div style={{ marginBottom: 12, display: 'flex', gap: 24 }}>
                          <div><Text type="secondary">Opening Stock:</Text> <Text strong>{openingStock} Bags</Text></div>
                          <div><Text type="secondary">Current Balance:</Text> <Text strong style={{ color: stockLedgerModal.item.closingStock < 0 ? '#EF4444' : '#10B981' }}>{stockLedgerModal.item.closingStock} Bags</Text></div>
                        </div>
                        {rows.length === 0 ? (
                          <Alert message="No transactions found for the selected filter period." type="info" showIcon />
                        ) : (
                          <Table
                            dataSource={rows}
                            size="small"
                            pagination={{ pageSize: 20 }}
                            columns={[
                              { title: 'Date', dataIndex: 'date', key: 'date', render: d => dayjs(d).format('DD-MM-YYYY'), width: 100 },
                              { title: 'Invoice No', dataIndex: 'invoiceNo', key: 'invoiceNo' },
                              { title: 'Party', dataIndex: 'partner', key: 'partner' },
                              { title: 'Bags', dataIndex: 'bags', key: 'bags', render: (v, r) => (
                                <span style={{ fontWeight: 700, color: r.type === 'IN' ? '#10B981' : '#EF4444' }}>
                                  {r.type === 'IN' ? `+${v}` : `-${v}`}
                                </span>
                              )},
                              { title: 'Balance', dataIndex: 'balance', key: 'balance', render: v => <span style={{ fontWeight: 600 }}>{v}</span> }
                            ]}
                          />
                        )}
                      </>
                    );
                  })()}
                </Modal>
              </div>
            );
          })()}

          {/* =================== 21. FREIGHT & UNLOADING (ALL SALES) =================== */}
          {activeTab === '21' && (() => {
            const columns = [
              { title: 'Invoice No', dataIndex: 'entryNo', key: 'entryNo' },
              { title: 'Date', dataIndex: 'date', key: 'date', render: d => d ? dayjs(d).format('DD-MM-YYYY') : '' },
              { title: 'Customer', dataIndex: 'customer', key: 'customer' },
              { title: 'Product Details', key: 'product', render: (_, r) => `${r.brand} - ${r.type}` },
              { title: 'Vehicle No', dataIndex: 'vehicleNo', key: 'vehicleNo' },
              { title: 'Despatch From', dataIndex: 'despatchFrom', key: 'despatchFrom' },
              { title: 'Sales Person', dataIndex: 'salespersonName', key: 'salespersonName' },
              { title: 'Added By', dataIndex: 'addedBy', key: 'addedBy', render: v => v || 'Staff' },
              { title: 'Qty (Bags)', dataIndex: 'qtyBags', key: 'qtyBags' },
              { title: 'Freight Rate / Bag (₹)', dataIndex: 'freightRate', key: 'freightRate', render: v => `₹ ${(v || 0).toFixed(2)}` },
              { title: 'Unloading Rate / Bag (₹)', dataIndex: 'unloadingRate', key: 'unloadingRate', render: v => `₹ ${(v || 0).toFixed(2)}` },
              { title: 'Total F & U Amount', key: 'totalFU', render: (_, r) => `₹ ${(r.qtyBags * ((r.freightRate || 0) + (r.unloadingRate || 0))).toLocaleString()}` },
              {
                title: 'Actions',
                key: 'actions',
                render: (_, r) => (
                  <Space>
                    <Button 
                      type="text" 
                      icon={<EditOutlined />} 
                      onClick={() => {
                        setEditingFreightSale(r);
                        freightEditForm.setFieldsValue({
                          freightRate: r.freightRate || 0,
                          unloadingRate: r.unloadingRate || 0
                        });
                        setIsFreightEditModalOpen(true);
                      }} 
                    />
                  </Space>
                )
              }
            ];

            return (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <Title level={4} style={{ margin: 0 }}>Freight & Unloading (All Sales)</Title>
                    <Text className="breadcrumb-text">Logistics › All Shipments</Text>
                  </div>
                  <Input placeholder="Search Freight & Unloading..." style={{ width: 280 }} value={searchFreight} onChange={e => setSearchFreight(e.target.value)} prefix={<SearchOutlined />} allowClear />
                </div>
                <div className="content-card">
                  <Table dataSource={filteredFreightList} columns={columns} rowKey="key" />
                </div>
              </div>
            );
          })()}

          {/* =================== 22. CUSTOMER PRICE HISTORY LOG =================== */}
          {activeTab === '22' && (() => {
            // Get filtered list of sales for history log
            const historySales = sales.filter(s => {
              const matchesCustomer = !historyCustomer || s.customer === historyCustomer;
              const matchesBrand = !historyBrand || s.brand === historyBrand;
              const matchesType = !historyType || s.type === historyType;
              
              let matchesDate = true;
              if (historyDateRange && historyDateRange[0] && historyDateRange[1]) {
                const sDate = dayjs(s.date);
                matchesDate = sDate.isAfter(historyDateRange[0].startOf('day')) && 
                              sDate.isBefore(historyDateRange[1].endOf('day'));
              }
              return matchesCustomer && matchesBrand && matchesType && matchesDate;
            }).sort((a, b) => a.date.localeCompare(b.date));

            // Extract price history chart data
            const chartData = historySales.map(s => ({
              date: dayjs(s.date).format('DD/MM/YY'),
              rate: parseFloat(s.rate || 0),
              invoiceNo: s.entryNo
            }));

            // Calculate historical stats
            const rates = historySales.map(s => parseFloat(s.rate || 0));
            const avgRate = rates.length > 0 ? (rates.reduce((sum, r) => sum + r, 0) / rates.length).toFixed(2) : 0;
            const maxRate = rates.length > 0 ? Math.max(...rates).toFixed(2) : 0;
            const minRate = rates.length > 0 ? Math.min(...rates).toFixed(2) : 0;
            const totalBags = historySales.reduce((sum, s) => sum + parseInt(s.qtyBags || 0), 0);

            // Options list
            const customerList = Array.from(new Set(customers.map(c => c.name)));
            const brandList = Array.from(new Set(products.map(p => p.brand)));
            const typeList = historyBrand 
              ? Array.from(new Set(products.filter(p => p.brand === historyBrand).map(p => p.type)))
              : Array.from(new Set(products.map(p => p.type)));

            return (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <Title level={4} style={{ margin: 0 }}>Customer Price History Log</Title>
                    <Text className="breadcrumb-text">Intelligence › Price Analysis Logs</Text>
                  </div>
                </div>

                {/* Filter Panel */}
                <Card className="content-card" style={{ marginBottom: 16 }}>
                  <Row gutter={16} align="middle">
                    <Col span={6}>
                      <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: 4 }}>Select Customer</div>
                      <Select 
                        style={{ width: '100%' }} 
                        placeholder="Search Customer" 
                        showSearch
                        allowClear
                        value={historyCustomer || undefined} 
                        onChange={setHistoryCustomer}
                      >
                        {customerList.map(name => <Select.Option key={name} value={name}>{name}</Select.Option>)}
                      </Select>
                    </Col>
                    <Col span={5}>
                      <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: 4 }}>Select Brand</div>
                      <Select 
                        style={{ width: '100%' }} 
                        placeholder="Select Brand" 
                        allowClear
                        value={historyBrand || undefined} 
                        onChange={val => {
                          setHistoryBrand(val);
                          setHistoryType(''); // Reset type filter on brand change
                        }}
                      >
                        {brandList.map(name => <Select.Option key={name} value={name}>{name}</Select.Option>)}
                      </Select>
                    </Col>
                    <Col span={5}>
                      <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: 4 }}>Select Type</div>
                      <Select 
                        style={{ width: '100%' }} 
                        placeholder="Select Type" 
                        allowClear
                        value={historyType || undefined} 
                        onChange={setHistoryType}
                      >
                        {typeList.map(name => <Select.Option key={name} value={name}>{name}</Select.Option>)}
                      </Select>
                    </Col>
                    <Col span={6}>
                      <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: 4 }}>Date Range</div>
                      <DatePicker.RangePicker 
                        style={{ width: '100%' }} 
                        value={historyDateRange} 
                        onChange={setHistoryDateRange} 
                      />
                    </Col>
                    <Col span={2}>
                      <div style={{ height: 22 }} />
                      <Button type="default" block icon={<ReloadOutlined />} onClick={() => {
                        setHistoryCustomer('');
                        setHistoryBrand('');
                        setHistoryType('');
                        setHistoryDateRange(null);
                      }}>Reset</Button>
                    </Col>
                  </Row>
                </Card>

                {/* Main Content Area: Table on Left, Metrics on Right */}
                <Row gutter={16} style={{ marginBottom: 16 }}>
                  {/* Left Side: History Table */}
                  <Col span={18}>
                    <div className="content-card">
                      <Table 
                        dataSource={historySales} 
                        rowKey="key"
                        columns={[
                          { title: 'Date', dataIndex: 'date', render: d => dayjs(d).format('DD-MM-YYYY') },
                          { title: 'Invoice No', dataIndex: 'entryNo' },
                          { title: 'Customer', dataIndex: 'customer' },
                          { title: 'Brand', dataIndex: 'brand' },
                          { title: 'Type', dataIndex: 'type' },
                          { title: 'Rate / Bag', dataIndex: 'rate', align: 'right', render: v => `₹ ${parseFloat(v || 0).toFixed(2)}` },
                          { title: 'Qty (Bags)', dataIndex: 'qtyBags', align: 'right' },
                          { title: 'Sales Person', dataIndex: 'salespersonName' },
                          { title: 'Remarks', dataIndex: 'remarks', render: v => v || '-' }
                        ]}
                      />
                    </div>
                  </Col>

                  {/* Right Side: Vertically Stacked Metrics */}
                  <Col span={6}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <Card style={{ borderLeft: '4px solid #1E5FA8' }} className="content-card" bodyStyle={{ padding: '16px' }}>
                        <Statistic title="Avg Selling Rate" value={avgRate} precision={2} prefix="₹" suffix="/bag" />
                      </Card>
                      <Card style={{ borderLeft: '4px solid #10B981' }} className="content-card" bodyStyle={{ padding: '16px' }}>
                        <Statistic title="Highest Rate" value={maxRate} precision={2} prefix="₹" suffix="/bag" />
                      </Card>
                      <Card style={{ borderLeft: '4px solid #EF4444' }} className="content-card" bodyStyle={{ padding: '16px' }}>
                        <Statistic title="Lowest Rate" value={minRate} precision={2} prefix="₹" suffix="/bag" />
                      </Card>
                      <Card style={{ borderLeft: '4px solid #F59E0B' }} className="content-card" bodyStyle={{ padding: '16px' }}>
                        <Statistic title="Total Bags Sold" value={totalBags} suffix=" Bags" />
                      </Card>
                    </div>
                  </Col>
                </Row>

                {/* Price Trend Chart Card (Last) */}
                {chartData.length > 0 && (
                  <Card title="Historical Price Trend Chart" className="content-card" style={{ marginBottom: 16 }}>
                    <div style={{ height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#1E5FA8" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#1E5FA8" stopOpacity={0.0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis domain={['auto', 'auto']} label={{ value: 'Rate (₹)', angle: -90, position: 'insideLeft' }} />
                          <Tooltip formatter={(value, name, props) => [`₹ ${value}`, `Rate (Inv: ${props.payload.invoiceNo})`]} />
                          <Area type="monotone" dataKey="rate" stroke="#1E5FA8" fillOpacity={1} fill="url(#colorRate)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                )}
              </div>
            );
          })()}

        </Content>

        <Footer className="app-footer">
          © 2026 Amsam Agency. All rights reserved.
        </Footer>
      </Layout>

      {/* =================== MODALS & FORMS =================== */}

      {/* ADD/EDIT CUSTOMER */}
      <Modal title={editingCustomer ? "Edit Customer Details" : "Add New Customer"} open={isCustomerModalOpen} onCancel={() => { setIsCustomerModalOpen(false); setEditingCustomer(null); customerForm.resetFields(); }} footer={null}>
        <Form 
          form={customerForm} 
          layout="vertical" 
          onFinish={handleAddCustomer}
          onValuesChange={(changedValues) => {
            if (changedValues.openingBalance !== undefined) {
              customerForm.setFieldsValue({ balance: changedValues.openingBalance });
            }
          }}
        >
          <Form.Item label="Customer Name" name="name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="WhatsApp Number (Primary)" name="phone" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Alternative Phone (Optional)" name="phoneSecondary"><Input /></Form.Item>
          <Form.Item label="City / Address" name="address" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Sales Person" name="salespersonId">
            <Select placeholder="Allocate Sales Person" allowClear>
              {salespersons.map(sp => <Select.Option key={sp.id} value={sp.id}>{sp.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item label="Credit Limit" name="creditLimit" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item label="Opening Balance" name="openingBalance" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Customer</Button></Form.Item>
        </Form>
      </Modal>

      {/* EDIT FREIGHT & UNLOADING RATES */}
      <Modal 
        title="Edit Freight & Unloading Rates" 
        open={isFreightEditModalOpen} 
        onCancel={() => { setIsFreightEditModalOpen(false); setEditingFreightSale(null); freightEditForm.resetFields(); }} 
        footer={null}
      >
        <Form 
          form={freightEditForm} 
          layout="vertical" 
          onFinish={handleEditFreight}
        >
          <Form.Item label="Freight per Bag (₹)" name="freightRate" rules={[{ required: true }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item label="Unloading per Bag (₹)" name="unloadingRate" rules={[{ required: true }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>Update Rates</Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* ADD/EDIT SUPPLIER */}
      <Modal title={editingSeller ? "Edit Supplier Details" : "Add New Supplier"} open={isSellerModalOpen} onCancel={() => { setIsSellerModalOpen(false); setEditingSeller(null); sellerForm.resetFields(); }} footer={null}>
        <Form 
          form={sellerForm} 
          layout="vertical" 
          onFinish={handleAddSeller}
          onValuesChange={(changedValues) => {
            if (changedValues.openingBalance !== undefined) {
              sellerForm.setFieldsValue({ balance: changedValues.openingBalance });
            }
          }}
        >
          <Form.Item label="Supplier Name" name="name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Phone Number" name="phone" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Address / City" name="city" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Email Address" name="email"><Input /></Form.Item>
          <Form.Item label="Opening Balance" name="openingBalance" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item label="Debit Limit" name="debitLimit">
            <InputNumber min={0} style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Supplier</Button></Form.Item>
        </Form>
      </Modal>

      {/* ADD/EDIT PRODUCT */}
      <Modal title={editingProduct ? "Edit Product" : "Add Product"} open={isProductModalOpen} onCancel={() => { setIsProductModalOpen(false); setEditingProduct(null); productForm.resetFields(); }} footer={null}>
        <Form form={productForm} layout="vertical" onFinish={handleAddProduct}>
          <Form.Item label="Brand Name" name="brandName" rules={[{ required: true, message: 'Please specify the brand' }]}>
            <Select showSearch placeholder="Select Brand">
              {brands.map(b => <Select.Option key={b.id} value={b.name}>{b.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item label="Type/Grade" name="type" rules={[{ required: true, message: 'Please specify the type/grade' }]}>
            <Input placeholder="e.g. RCF" />
          </Form.Item>
          <Form.Item label="Bag Size (kg)" name="size" initialValue="50" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} precision={0} />
          </Form.Item>
          <Form.Item label="HSN Code" name="hsnCode" initialValue="25232900" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Opening Stock (Bags)" name="openingStock" initialValue={0} rules={[{ required: true }]}>
            <InputNumber min={0} placeholder="e.g. 500" style={{ width: '100%' }} precision={0} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>{editingProduct ? "Save Product" : "Add Product"}</Button></Form.Item>
        </Form>
      </Modal>

      {/* ADD/EDIT SALES INVOICE */}
      <Modal title={editingSale ? "Edit Sales Entry" : "New Sales Entry"} open={isSaleModalOpen} onCancel={() => { setIsSaleModalOpen(false); setEditingSale(null); saleForm.resetFields(); }} footer={null} width={1000}>
        {(() => {
          const activeItem = itemsWatch[activeHistoryIndex] || itemsWatch[0];
          const activeBrand = activeItem?.brand;
          const activeType = activeItem?.type;
          const priceHistory = getPriceHistoryList(selectedCustomerWatch, activeBrand, activeType);

          return (
            <Form 
              form={saleForm} 
              layout="vertical" 
              onFinish={handleAddSale}
              onValuesChange={(changedValues) => {
                if (changedValues.items) {
                  const idx = changedValues.items.findIndex(item => item !== undefined);
                  if (idx !== -1) {
                    setActiveHistoryIndex(idx);
                  }
                }
              }}
            >
              <Row gutter={16}>
                {!isStrictJVOnly ? (
                  <Col span={12}><Form.Item label="Classification" name="classification" rules={[{ required: true }]}><Radio.Group><Radio.Button value="JV">JV</Radio.Button><Radio.Button value="AA">AA</Radio.Button></Radio.Group></Form.Item></Col>
                ) : (
                  <Col span={12} style={{ display: 'none' }}><Form.Item name="classification" initialValue="JV"><Input /></Form.Item></Col>
                )}
                <Col span={12}><Form.Item label="Date" name="date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
              </Row>
              <Form.Item label="Select Customer" name="customer" rules={[{ required: true }]}>
                <Select 
                  showSearch 
                  optionFilterProp="label" 
                  placeholder="Select customer" 
                  optionLabelProp="label"
                  onChange={(val)=>{
                    const cust = customers.find(c => c.name === val);
                    if (cust && cust.salespersonId) {
                      saleForm.setFieldsValue({ salespersonId: cust.salespersonId });
                    }
                  }}
                >
                  {customers.map(c => (
                    <Select.Option key={c.key} value={c.name} label={c.name}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{c.name}</span>
                        <span style={{ fontSize: '11px', color: '#8c8c8c' }}>Code: {c.code} | Address: {c.address}</span>
                      </div>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
              {selectedCustomerWatch && (() => {
                const selectedCust = customers.find(c => c.name === selectedCustomerWatch);
                return selectedCust ? (
                  <div style={{ marginBottom: 16, padding: '10px 14px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <Text type="secondary" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#1E5FA8' }}>Selected Customer Info Confirmation</Text>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: '#1E293B', marginTop: 2 }}>{selectedCust.name} ({selectedCust.code})</div>
                    <div style={{ fontSize: '12px', marginTop: 4, color: '#475569' }}><strong>Address:</strong> {selectedCust.address}</div>
                    <div style={{ fontSize: '12px', color: '#475569' }}><strong>Phone:</strong> {selectedCust.phone}</div>
                  </div>
                ) : null;
              })()}
              <Form.Item label="Sales Person" name="salespersonId">
                <Select showSearch optionFilterProp="children" placeholder="Select Sales Person" allowClear>
                  {salespersons.map(sp => <Select.Option key={sp.id} value={sp.id}>{sp.name}</Select.Option>)}
                </Select>
              </Form.Item>

              {/* DYNAMIC LANDSCAPE MULTI-ITEM GRID */}
              <div style={{ marginTop: 16, marginBottom: 8, fontWeight: 600, color: '#4B5563' }}>Cement Sales Items</div>
              <Row gutter={16} style={{ marginBottom: 8, fontWeight: 'bold', fontSize: '13px' }}>
                <Col span={6}>Brand</Col>
                <Col span={6}>Type/Grade</Col>
                <Col span={4}>Quantity (Bags)</Col>
                <Col span={5}>Rate per Bag (₹)</Col>
                <Col span={3}>Action</Col>
              </Row>

              <Form.List name="items">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...restField }) => {
                      const itemBrand = itemsWatch[name]?.brand;
                      const itemType = itemsWatch[name]?.type;
                      const lastRate = getLastSoldRate(selectedCustomerWatch, itemBrand, itemType);

                      return (
                        <Row key={key} gutter={16} align="top" style={{ marginBottom: 12 }}>
                          <Col span={6}>
                            <Form.Item
                              {...restField}
                              name={[name, 'brand']}
                              rules={[{ required: true, message: 'Select brand' }]}
                            >
                              <Select 
                                showSearch 
                                placeholder="Select Brand" 
                                onChange={() => {
                                  const items = saleForm.getFieldValue('items');
                                  items[name].type = undefined;
                                  saleForm.setFieldsValue({ items });
                                }}
                              >
                                {brands.map(b => <Select.Option key={b.id} value={b.name}>{b.name}</Select.Option>)}
                              </Select>
                            </Form.Item>
                          </Col>
                          <Col span={6}>
                            <Form.Item
                              {...restField}
                              name={[name, 'type']}
                              rules={[{ required: true, message: 'Select type' }]}
                            >
                              <Select showSearch placeholder="Select Type" disabled={!itemBrand}>
                                {products.filter(p => p.brand === itemBrand).map(p => (
                                  <Select.Option key={p.key} value={p.type}>{p.type}</Select.Option>
                                ))}
                              </Select>
                            </Form.Item>
                          </Col>
                          <Col span={4}>
                            <Form.Item
                              {...restField}
                              name={[name, 'qtyBags']}
                              rules={[{ required: true, message: 'Qty' }]}
                            >
                              <InputNumber placeholder="Qty" min={0} style={{ width: '100%' }} precision={0} />
                            </Form.Item>
                          </Col>
                          <Col span={5}>
                            <Form.Item
                              {...restField}
                              name={[name, 'rate']}
                              rules={[{ required: true, message: 'Rate' }]}
                            >
                              <InputNumber placeholder="Rate" min={0} step={0.01} style={{ width: '100%' }} precision={2} />
                            </Form.Item>
                            {/* Real-time Rate Trend display box as requested! */}
                            {selectedCustomerWatch && itemBrand && itemType && (
                              <div style={{ marginTop: 2 }}>
                                {lastRate !== null ? (
                                  <div style={{ fontSize: '11px', color: '#10B981', lineHeight: '1.2' }}>
                                    Last rate: <strong>₹{lastRate}</strong>
                                  </div>
                                ) : (
                                  <div style={{ fontSize: '11px', color: '#9CA3AF', lineHeight: '1.2' }}>
                                    No past sales
                                  </div>
                                )}
                              </div>
                            )}
                          </Col>
                          <Col span={3} style={{ textAlign: 'center' }}>
                            {fields.length > 1 && (
                              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} style={{ marginTop: 4 }} />
                            )}
                          </Col>
                        </Row>
                      );
                    })}
                    <Form.Item>
                      <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />} style={{ marginBottom: 16 }}>
                        Add Another Cement Item
                      </Button>
                    </Form.Item>
                  </>
                )}
              </Form.List>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Freight per Bag (₹)" name="freightRate" initialValue={0} rules={[{ required: true }]}>
                    <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Unloading per Bag (₹)" name="unloadingRate" initialValue={0} rules={[{ required: true }]}>
                    <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col span={8}><Form.Item label="Vehicle Number" name="vehicleNo"><Input /></Form.Item></Col>
                <Col span={8}><Form.Item label="Remarks" name="remarks"><Input /></Form.Item></Col>
                <Col span={8}>
                  <Form.Item label="Despatch From" name="despatchFrom" rules={[{ required: true }]}>
                    <Select showSearch placeholder="Select Despatch Location">
                      {despatchLocations.map(d => <Select.Option key={d.id} value={d.name}>{d.name}</Select.Option>)}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              {/* Price History Table section showing last 5 unique rates */}
              {selectedCustomerWatch && activeBrand && activeType && (
                <div style={{ marginTop: 20, borderTop: '1px solid #e8e8e8', paddingTop: 16, marginBottom: 16 }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: 8, color: '#1E5FA8' }}>
                    Price History for {selectedCustomerWatch} - {activeBrand} {activeType} (Last 5 Unique Rates)
                  </div>
                  <Table
                    dataSource={priceHistory}
                    size="small"
                    pagination={false}
                    rowKey="key"
                    columns={[
                      { title: 'Date', dataIndex: 'date', render: d => dayjs(d).format('DD-MM-YYYY'), width: 120 },
                      { title: 'Invoice No', dataIndex: 'entryNo', width: 150 },
                      { title: 'Qty (Bags)', dataIndex: 'qtyBags', align: 'right', width: 100 },
                      { title: 'Rate / Bag', dataIndex: 'rate', align: 'right', render: r => `₹ ${parseFloat(r).toFixed(2)}`, width: 120 },
                      { title: 'Sales Person', dataIndex: 'salespersonName' }
                    ]}
                  />
                </div>
              )}

              <Form.Item><Button type="primary" htmlType="submit" block>Save Sales Entry</Button></Form.Item>
            </Form>
          );
        })()}
      </Modal>

      {/* ADD/EDIT PURCHASE */}
      <Modal title={editingPurchase ? "Edit Purchase Entry" : "New Purchase Entry"} open={isPurchaseModalOpen} onCancel={() => { setIsPurchaseModalOpen(false); setEditingPurchase(null); purchaseForm.resetFields(); setPurchasePricePerBag(0); setSelectedPurchaseBrand(''); }} footer={null} width={1000}>
        <Form form={purchaseForm} layout="vertical" onFinish={handleAddPurchase} onValuesChange={handlePurchaseFormValuesChange}>
          <Row gutter={16}>
            {!isStrictJVOnly ? (
              <Col span={12}><Form.Item label="Classification" name="classification" rules={[{ required: true }]}><Radio.Group><Radio.Button value="JV">JV</Radio.Button><Radio.Button value="AA">AA</Radio.Button></Radio.Group></Form.Item></Col>
            ) : (
              <Col span={12} style={{ display: 'none' }}><Form.Item name="classification" initialValue="JV"><Input /></Form.Item></Col>
            )}
            <Col span={12}><Form.Item label="Date" name="date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item label="Supplier Invoice No" name="invoiceNo" rules={[{ required: true }]}><Input placeholder="Invoice/Bill No" /></Form.Item>
          <Form.Item label="Select Supplier" name="seller" rules={[{ required: true }]}>
            <Select 
              showSearch 
              placeholder="Select Supplier" 
              optionFilterProp="label"
              optionLabelProp="label"
            >
              {sellers.map(s => (
                <Select.Option key={s.key} value={s.name} label={s.name}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: 600 }}>{s.name}</span>
                    <span style={{ fontSize: '11px', color: '#8c8c8c' }}>Code: {s.code} | Address: {s.address}</span>
                  </div>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          {selectedSupplierWatch && (() => {
            const selectedSel = sellers.find(s => s.name === selectedSupplierWatch);
            return selectedSel ? (
              <div style={{ marginBottom: 16, padding: '10px 14px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <Text type="secondary" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#10B981' }}>Selected Supplier Info Confirmation</Text>
                <div style={{ fontWeight: 700, fontSize: '14px', color: '#1E293B', marginTop: 2 }}>{selectedSel.name} ({selectedSel.code})</div>
                <div style={{ fontSize: '12px', marginTop: 4, color: '#475569' }}><strong>Address:</strong> {selectedSel.address}</div>
                <div style={{ fontSize: '12px', color: '#475569' }}><strong>Phone:</strong> {selectedSel.phone}</div>
              </div>
            ) : null;
          })()}

          {/* DYNAMIC LANDSCAPE MULTI-ITEM GRID FOR PURCHASES */}
          <div style={{ marginTop: 16, marginBottom: 8, fontWeight: 600, color: '#4B5563' }}>Purchase Items</div>
          <Row gutter={16} style={{ marginBottom: 8, fontWeight: 'bold', fontSize: '13px' }}>
            <Col span={6}>Brand</Col>
            <Col span={6}>Type/Grade</Col>
            <Col span={4}>Quantity (Bags)</Col>
            <Col span={5}>Total Amount (₹)</Col>
            <Col span={3}>Action</Col>
          </Row>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => {
                  const itemBrand = purchaseItemsWatch[name]?.brand;
                  const qty = parseInt(purchaseItemsWatch[name]?.qtyBags || 0);
                  const amt = parseFloat(purchaseItemsWatch[name]?.totalAmount || 0);
                  const calcPricePerBag = qty > 0 ? (amt / qty).toFixed(2) : '0.00';

                  return (
                    <Row key={key} gutter={16} align="top" style={{ marginBottom: 12 }}>
                      <Col span={6}>
                        <Form.Item
                          {...restField}
                          name={[name, 'brand']}
                          rules={[{ required: true, message: 'Select brand' }]}
                        >
                          <Select 
                            showSearch 
                            placeholder="Select Brand" 
                            onChange={() => {
                              const items = purchaseForm.getFieldValue('items');
                              items[name].type = undefined;
                              purchaseForm.setFieldsValue({ items });
                            }}
                          >
                            {brands.map(b => <Select.Option key={b.id} value={b.name}>{b.name}</Select.Option>)}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={6}>
                        <Form.Item
                          {...restField}
                          name={[name, 'type']}
                          rules={[{ required: true, message: 'Select type' }]}
                        >
                          <Select showSearch placeholder="Select Type" disabled={!itemBrand}>
                            {products.filter(p => p.brand === itemBrand).map(p => (
                              <Select.Option key={p.key} value={p.type}>{p.type}</Select.Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Form.Item
                          {...restField}
                          name={[name, 'qtyBags']}
                          rules={[{ required: true, message: 'Qty' }]}
                        >
                          <InputNumber placeholder="Qty" min={0} style={{ width: '100%' }} precision={0} />
                        </Form.Item>
                      </Col>
                      <Col span={5}>
                        <Form.Item
                          {...restField}
                          name={[name, 'totalAmount']}
                          rules={[{ required: true, message: 'Amount' }]}
                        >
                          <InputNumber placeholder="Amount" min={0} step={0.01} style={{ width: '100%' }} precision={2} />
                        </Form.Item>
                        <div style={{ marginTop: 2, fontSize: '11px', color: '#1E5FA8', lineHeight: '1.2' }}>
                          Price/Bag: <strong>₹{calcPricePerBag}</strong>
                        </div>
                      </Col>
                      <Col span={3} style={{ textAlign: 'center' }}>
                        {fields.length > 1 && (
                          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} style={{ marginTop: 4 }} />
                        )}
                      </Col>
                    </Row>
                  );
                })}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />} style={{ marginBottom: 16 }}>
                    Add Another Cement Item
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>

          <Form.Item label="Shipping Location" name="despatchFrom" rules={[{ required: true }]}>
            <Select showSearch placeholder="Select Shipping Location" optionFilterProp="children">
              {despatchLocations.map(d => <Select.Option key={d.id} value={d.name}>{d.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item label="Vehicle Number" name="vehicleNo" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Remarks" name="remarks"><Input placeholder="Enter remarks (optional)" /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Purchase Entry</Button></Form.Item>
        </Form>
      </Modal>

      {/* RECORD/EDIT CUSTOMER RECEIPT */}
      <Modal title={editingReceipt ? "Edit Receipt" : "Record Customer Receipt"} open={isReceiptModalOpen} onCancel={() => { setIsReceiptModalOpen(false); setEditingReceipt(null); receiptForm.resetFields(); }} footer={null}>
        <Form form={receiptForm} layout="vertical" onFinish={handleAddReceipt}>
          <Row gutter={16}>
            {!isStrictJVOnly ? (
              <Col span={12}><Form.Item label="Classification" name="classification"><Radio.Group><Radio.Button value="JV">JV</Radio.Button><Radio.Button value="AA">AA</Radio.Button></Radio.Group></Form.Item></Col>
            ) : (
              <Col span={12} style={{ display: 'none' }}><Form.Item name="classification" initialValue="JV"><Input /></Form.Item></Col>
            )}
            <Col span={12}><Form.Item label="Date" name="date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item label="Customer" name="customer" rules={[{ required: true }]}>
            <Select showSearch placeholder="Select customer" optionFilterProp="label">
              {customers.map(c => <Select.Option key={c.key} value={c.name} label={c.name}>{c.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item label="Amount (₹)" name="amount" rules={[{ required: true }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item label="Payment Mode" name="mode" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio value="Bank">Bank / NEFT</Radio>
              <Radio value="Cash">Cash</Radio>
              <Radio value="UPI">UPI</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item noStyle dependencies={['mode']}>
            {({ getFieldValue }) => {
              const mode = getFieldValue('mode');
              if (mode === 'Bank') {
                return (
                  <Form.Item label="Select Bank Account" name="bankAccountId" rules={[{ required: true, message: 'Please select a bank account' }]}>
                    <Select placeholder="Select active bank for receipt">
                      {bankAccounts.map(b => (
                        <Select.Option key={b.id} value={b.id}>{`${b.accountName} (${b.bankName})`}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                );
              }
              return null;
            }}
          </Form.Item>
          <Form.Item label="Reference" name="reference"><Input /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Receipt</Button></Form.Item>
        </Form>
      </Modal>

      {/* RECORD/EDIT SUPPLIER PAYMENT */}
      <Modal title={editingSellerPayment ? "Edit Supplier Payment" : "Record Supplier Payment"} open={isSellerPaymentModalOpen} onCancel={() => { setIsSellerPaymentModalOpen(false); setEditingSellerPayment(null); sellerPaymentForm.resetFields(); }} footer={null}>
        <Form form={sellerPaymentForm} layout="vertical" onFinish={handleAddSellerPayment}>
          <Form.Item label="Payment Date" name="date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="Select Supplier" name="seller" rules={[{ required: true }]}>
            <Select showSearch placeholder="Select supplier" optionFilterProp="label">
              {sellers.map(s => <Select.Option key={s.key} value={s.name} label={s.name}>{s.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item label="Amount Paid (₹)" name="amount" rules={[{ required: true }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item label="Payment Mode" name="mode" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio value="Bank">Bank Transfer</Radio>
              <Radio value="Cash">Cash</Radio>
              <Radio value="UPI">UPI</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item noStyle dependencies={['mode']}>
            {({ getFieldValue }) => {
              const mode = getFieldValue('mode');
              if (mode === 'Bank') {
                return (
                  <Form.Item label="Select Bank Account" name="bankAccountId" rules={[{ required: true, message: 'Please select a bank account' }]}>
                    <Select placeholder="Select source bank for payment">
                      {bankAccounts.map(b => (
                        <Select.Option key={b.id} value={b.id}>{`${b.accountName} (${b.bankName})`}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                );
              }
              return null;
            }}
          </Form.Item>
          <Form.Item label="Reference (UTR / Cheque No)" name="reference"><Input /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Payment</Button></Form.Item>
        </Form>
      </Modal>

      {/* CREATE MULTI-PRODUCT DISCOUNT SCHEME */}
      <Modal title={editingDiscount ? "Edit Discount Scheme" : "Create Discount Scheme"} open={isDiscountModalOpen} onCancel={() => { setIsDiscountModalOpen(false); setEditingDiscount(null); discountForm.resetFields(); }} footer={null} width={650}>
        <Form form={discountForm} layout="vertical" onFinish={handleAddDiscount}>
          <Form.Item label="Discount Scheme / Campaign Name" name="name" rules={[{ required: true, message: 'Please enter scheme name' }]}><Input placeholder="e.g. September Target Incentive" /></Form.Item>
          
          <Form.Item label="Target Supplier (Only purchases from this supplier will be discounted)" name="seller" rules={[{ required: true, message: 'Please select supplier' }]}>
            <Select 
              showSearch 
              placeholder="Select Supplier"
              onChange={() => {
                discountForm.setFieldsValue({ productIds: [] });
              }}
            >
              {sellers.map(s => <Select.Option key={s.key} value={s.name}>{s.name} ({s.code})</Select.Option>)}
            </Select>
          </Form.Item>

          {selectedDiscountSupplierWatch && (() => {
            const currentSel = sellers.find(s => s.name === selectedDiscountSupplierWatch);
            const suppliedBrands = currentSel?.brands ? currentSel.brands.split(',').map(b => b.trim().toLowerCase()) : [];
            const filteredProducts = suppliedBrands.length > 0 
              ? products.filter(p => suppliedBrands.includes(p.brand.toLowerCase()))
              : products;
            const displayProducts = filteredProducts.length > 0 ? filteredProducts : products;

            return (
              <div style={{ marginBottom: 16, padding: '10px 14px', background: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <Text type="secondary" style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: '#10B981' }}>Selected Supplier</Text>
                <div style={{ fontWeight: 700, fontSize: '13px', color: '#1E293B' }}>{currentSel?.name}</div>
                {suppliedBrands.length > 0 && (
                  <div style={{ fontSize: '11px', color: '#64748B', marginTop: 2 }}>Supplied Brands: {currentSel.brands}</div>
                )}
              </div>
            );
          })()}

          <Form.Item label="Select Target Products (Multi-select)" name="productIds" rules={[{ required: true, message: 'Please select at least one product' }]}>
            <Select 
              mode="multiple" 
              placeholder="Select products applicable for this scheme"
              showSearch
              optionFilterProp="label"
            >
              {products.map(p => (
                <Select.Option key={p.key} value={p.key} label={`${p.brand} - ${p.type}`}>
                  <span style={{ fontWeight: 600, color: '#1E5FA8' }}>[{p.brand}]</span> {p.type}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Applicable Despatch Locations (Optional — leave blank for All Locations)" name="despatchLocations">
            <Select mode="multiple" placeholder="All locations (leave blank) or pick specific shipping plants" allowClear>
              {despatchLocations.map(d => <Select.Option key={d.id} value={d.name}>{d.name}</Select.Option>)}
            </Select>
          </Form.Item>

          <Form.Item label="Scheme Date Range (Purchases within this period will qualify)" name="dates" rules={[{ required: true, message: 'Select campaign date range' }]}>
            <DatePicker.RangePicker style={{ width: '100%' }} format="DD-MM-YYYY" />
          </Form.Item>

          <Form.Item label="Total Discount Amount Pool (₹)" name="discountVal" rules={[{ required: true, message: 'Enter total discount amount' }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} precision={2} placeholder="e.g. 50000.00" />
          </Form.Item>

          <Form.Item style={{ marginTop: 20 }}>
            <Button type="primary" htmlType="submit" block size="large">
              {editingDiscount ? "Update Discount Scheme" : "Save Discount Scheme"}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* VIEW DISCOUNT SCHEME ELIGIBLE ENTRIES & CALCULATION BREAKDOWN */}
      <Modal 
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalculatorOutlined style={{ color: '#1E5FA8', fontSize: 20 }} />
            <span style={{ fontSize: 16, fontWeight: 700 }}>Discount Scheme Audit & Calculation Breakdown</span>
          </div>
        }
        open={isDiscountViewModalOpen}
        onCancel={() => {
          setIsDiscountViewModalOpen(false);
          setViewingDiscount(null);
        }}
        footer={[
          <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => {
            const printContent = document.getElementById('print-discount-breakdown-area');
            if (printContent) {
              const opt = getHtml2PdfOptions('print-discount-breakdown-area', `Discount_${(viewingDiscount?.name || 'Scheme').replace(/[^a-zA-Z0-9]/g, '_')}_Breakdown.pdf`);
              html2pdf().set(opt).from(printContent).save();
            }
          }}>
            Download / Print PDF Statement
          </Button>,
          <Button key="close" onClick={() => {
            setIsDiscountViewModalOpen(false);
            setViewingDiscount(null);
          }}>
            Close
          </Button>
        ]}
        width={1100}
        style={{ top: 20 }}
      >
        {viewingDiscount && (() => {
          const pProductIds = Array.isArray(viewingDiscount.productIds) ? viewingDiscount.productIds.map(String) : [];
          const dLocs = viewingDiscount.despatchLocations || [];

          // 1. MATCHING PURCHASES
          const matchingPurchases = activePurchases.filter(p => {
            if (p.seller !== viewingDiscount.seller && String(p.sellerId) !== String(viewingDiscount.sellerId)) return false;
            const pDateStr = p.date ? dayjs(p.date).format('YYYY-MM-DD') : '';
            if (pDateStr < viewingDiscount.fromDate || pDateStr > viewingDiscount.toDate) return false;

            const prodMatch = products.find(prod => prod.brand === p.brand && prod.type === p.type);
            if (p.cementTypeId) {
              if (!pProductIds.includes(String(p.cementTypeId))) return false;
            } else if (prodMatch) {
              if (!pProductIds.includes(String(prodMatch.key))) return false;
            }

            if (dLocs.length > 0) {
              const pLoc = (p.despatchFrom || '').toLowerCase().trim();
              if (!dLocs.some(loc => loc.toLowerCase().trim() === pLoc)) return false;
            }
            return true;
          });

          // 2. MATCHING SALES IN PERIOD
          const matchingSales = activeSales.filter(s => {
            const sDateStr = s.date ? dayjs(s.date).format('YYYY-MM-DD') : '';
            if (sDateStr < viewingDiscount.fromDate || sDateStr > viewingDiscount.toDate) return false;

            const prodMatch = products.find(prod => prod.brand === s.brand && prod.type === s.type);
            if (s.cementTypeId) {
              if (!pProductIds.includes(String(s.cementTypeId))) return false;
            } else if (prodMatch) {
              if (!pProductIds.includes(String(prodMatch.key))) return false;
            }

            if (dLocs.length > 0) {
              const sLoc = (s.despatchFrom || '').toLowerCase().trim();
              if (!dLocs.some(loc => loc.toLowerCase().trim() === sLoc)) return false;
            }
            return true;
          });

          // Calculations
          const totalPurchaseBags = matchingPurchases.reduce((sum, p) => sum + (p.qtyBags || 0), 0);
          const totalPurchaseOrigAmt = matchingPurchases.reduce((sum, p) => sum + (p.amount || 0), 0);
          const totalDiscountPool = parseFloat(viewingDiscount.discountVal || 0);
          const perBagDiscount = totalPurchaseBags > 0 ? (totalDiscountPool / totalPurchaseBags) : 0;
          const totalClaimedDiscount = totalPurchaseBags * perBagDiscount;
          const totalPurchaseNetAmt = totalPurchaseOrigAmt - totalClaimedDiscount;

          const totalSalesBags = matchingSales.reduce((sum, s) => sum + (s.qtyBags || 0), 0);
          const totalSalesAmt = matchingSales.reduce((sum, s) => sum + (s.amount || 0), 0);

          const coveredProductsList = products.filter(p => pProductIds.includes(String(p.key)));

          return (
            <div id="print-discount-breakdown-area">
              {/* Scheme Summary Card */}
              <Card size="small" style={{ background: '#f8fafc', borderRadius: 8, marginBottom: 16, border: '1px solid #e2e8f0' }}>
                <Row gutter={[16, 12]} align="middle">
                  <Col span={12}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#1E5FA8' }}>{viewingDiscount.name}</div>
                    <div style={{ fontSize: 13, color: '#475569', marginTop: 2 }}>
                      <strong>Supplier:</strong> {viewingDiscount.seller}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                      <strong>Date Period:</strong> {dayjs(viewingDiscount.fromDate).format('DD-MM-YYYY')} to {dayjs(viewingDiscount.toDate).format('DD-MM-YYYY')}
                    </div>
                  </Col>
                  <Col span={12} style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: '#64748B' }}>
                      <strong>Despatch Location:</strong> {dLocs.length > 0 ? dLocs.join(', ') : 'All Shipping Locations'}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <Text type="secondary" style={{ fontSize: 11, marginRight: 4 }}>Applicable Products:</Text>
                      {coveredProductsList.length > 0 ? (
                        coveredProductsList.map(prod => (
                          <Tag key={prod.key} color="blue" style={{ marginBottom: 2 }}>{prod.brand} - {prod.type}</Tag>
                        ))
                      ) : (
                        <Tag color="cyan">Multi Products</Tag>
                      )}
                    </div>
                  </Col>
                </Row>
              </Card>

              {/* Formula & Key Metrics */}
              <Alert
                type="info"
                showIcon
                icon={<CalculatorOutlined style={{ fontSize: 18, color: '#1E5FA8' }} />}
                style={{ marginBottom: 16, borderRadius: 8 }}
                message={
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    Calculation Formula:
                    <span style={{ color: '#1E5FA8', marginLeft: 8 }}>
                      Total Scheme Pool (₹ {totalDiscountPool.toLocaleString('en-IN', { minimumFractionDigits: 2 })}) ÷ Total Eligible Purchases ({totalPurchaseBags.toLocaleString()} Bags) = ₹ {perBagDiscount.toFixed(2)} / Bag Discount
                    </span>
                  </div>
                }
              />

              <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                  <Card size="small" style={{ background: '#eff6ff', borderColor: '#bfdbfe', borderRadius: 8 }}>
                    <Statistic
                      title={<span style={{ color: '#1e40af', fontWeight: 600, fontSize: 12 }}>Total Discount Pool</span>}
                      value={totalDiscountPool}
                      prefix="₹ "
                      precision={2}
                      valueStyle={{ color: '#1e40af', fontWeight: 700 }}
                    />
                  </Card>
                </Col>
                <Col span={6}>
                  <Card size="small" style={{ background: '#f0fdf4', borderColor: '#bbf7d0', borderRadius: 8 }}>
                    <Statistic
                      title={<span style={{ color: '#166534', fontWeight: 600, fontSize: 12 }}>Eligible Inward Bags</span>}
                      value={totalPurchaseBags}
                      suffix="Bags"
                      valueStyle={{ color: '#166534', fontWeight: 700 }}
                    />
                  </Card>
                </Col>
                <Col span={6}>
                  <Card size="small" style={{ background: '#fffbeb', borderColor: '#fde68a', borderRadius: 8 }}>
                    <Statistic
                      title={<span style={{ color: '#92400e', fontWeight: 600, fontSize: 12 }}>Calculated Rate / Bag</span>}
                      value={perBagDiscount}
                      prefix="₹ "
                      precision={2}
                      suffix="/ bag"
                      valueStyle={{ color: '#d97706', fontWeight: 700 }}
                    />
                  </Card>
                </Col>
                <Col span={6}>
                  <Card size="small" style={{ background: '#fdf2f8', borderColor: '#fbcfe8', borderRadius: 8 }}>
                    <Statistic
                      title={<span style={{ color: '#9d174d', fontWeight: 600, fontSize: 12 }}>Matching Sales in Period</span>}
                      value={matchingSales.length}
                      suffix={`(${totalSalesBags} Bags)`}
                      valueStyle={{ color: '#9d174d', fontWeight: 700 }}
                    />
                  </Card>
                </Col>
              </Row>

              {/* Tabs for Purchases and Sales */}
              <Tabs defaultActiveKey="purchases">
                <Tabs.TabPane tab={<span><ShoppingOutlined /> Eligible Supplier Purchases ({matchingPurchases.length})</span>} key="purchases">
                  <Table
                    dataSource={matchingPurchases}
                    size="small"
                    bordered
                    pagination={matchingPurchases.length > 10 ? { pageSize: 10 } : false}
                    rowKey="key"
                    columns={[
                      { title: 'S.No', key: 'sno', width: 50, align: 'center', render: (_, __, idx) => idx + 1 },
                      { title: 'Date', dataIndex: 'date', key: 'date', width: 95, render: d => d ? dayjs(d).format('DD-MM-YYYY') : '' },
                      { title: 'Purchase Code', dataIndex: 'entryNo', key: 'entryNo', width: 110, render: v => <strong style={{ color: '#1E5FA8' }}>{v}</strong> },
                      { title: 'Supplier Bill No', dataIndex: 'invoiceNo', key: 'invoiceNo', width: 110, render: v => v || '—' },
                      { title: 'Product', key: 'product', width: 130, render: (_, r) => `${r.brand} - ${r.type}` },
                      { title: 'Despatch From', dataIndex: 'despatchFrom', key: 'despatchFrom', width: 110, render: v => v || '—' },
                      { title: 'Vehicle No', dataIndex: 'vehicleNo', key: 'vehicleNo', width: 100, render: v => v || '—' },
                      { title: 'Qty (Bags)', dataIndex: 'qtyBags', key: 'qtyBags', align: 'right', width: 85, render: v => <strong>{v}</strong> },
                      { title: 'Cost / Bag', dataIndex: 'costRate', align: 'right', width: 90, render: v => `₹ ${(v || 0).toFixed(2)}` },
                      { title: 'Discount/Bag', align: 'right', width: 95, render: () => <span style={{ color: '#10B981', fontWeight: 600 }}>-₹ {perBagDiscount.toFixed(2)}</span> },
                      { title: 'Net Cost/Bag', align: 'right', width: 95, render: (_, r) => <span style={{ fontWeight: 600 }}>₹ {Math.max(0, (r.costRate || 0) - perBagDiscount).toFixed(2)}</span> },
                      { title: 'Discount Amt', align: 'right', width: 105, render: (_, r) => <span style={{ color: '#10B981', fontWeight: 700 }}>₹ {((r.qtyBags || 0) * perBagDiscount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span> },
                      { title: 'Net Subtotal', align: 'right', width: 115, render: (_, r) => <strong>₹ {Math.max(0, (r.amount || 0) - ((r.qtyBags || 0) * perBagDiscount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong> },
                    ]}
                    summary={() => (
                      <Table.Summary fixed>
                        <Table.Summary.Row style={{ background: '#f8fafc', fontWeight: 'bold' }}>
                          <Table.Summary.Cell index={0} colSpan={7} align="right">TOTALS</Table.Summary.Cell>
                          <Table.Summary.Cell index={7} align="right">{totalPurchaseBags.toLocaleString()} Bags</Table.Summary.Cell>
                          <Table.Summary.Cell index={8} align="right">—</Table.Summary.Cell>
                          <Table.Summary.Cell index={9} align="right">—</Table.Summary.Cell>
                          <Table.Summary.Cell index={10} align="right">—</Table.Summary.Cell>
                          <Table.Summary.Cell index={11} align="right" style={{ color: '#10B981' }}>
                            ₹ {totalClaimedDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </Table.Summary.Cell>
                          <Table.Summary.Cell index={12} align="right" style={{ color: '#1E5FA8' }}>
                            ₹ {totalPurchaseNetAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </Table.Summary.Cell>
                        </Table.Summary.Row>
                      </Table.Summary>
                    )}
                  />
                </Tabs.TabPane>

                <Tabs.TabPane tab={<span><UserOutlined /> Corresponding Customer Sales in Period ({matchingSales.length})</span>} key="sales">
                  <Table
                    dataSource={matchingSales}
                    size="small"
                    bordered
                    pagination={matchingSales.length > 10 ? { pageSize: 10 } : false}
                    rowKey="key"
                    columns={[
                      { title: 'S.No', key: 'sno', width: 50, align: 'center', render: (_, __, idx) => idx + 1 },
                      { title: 'Date', dataIndex: 'date', key: 'date', width: 100, render: d => d ? dayjs(d).format('DD-MM-YYYY') : '' },
                      { title: 'Sale Invoice', dataIndex: 'entryNo', key: 'entryNo', width: 120, render: v => <strong style={{ color: '#1E5FA8' }}>{v}</strong> },
                      { title: 'Customer Name', dataIndex: 'customer', key: 'customer', width: 180, render: v => <strong style={{ color: '#1f2937' }}>{v}</strong> },
                      { title: 'Product', key: 'product', width: 140, render: (_, r) => `${r.brand} - ${r.type}` },
                      { title: 'Despatch From', dataIndex: 'despatchFrom', key: 'despatchFrom', width: 120, render: v => v || '—' },
                      { title: 'Sales Person', dataIndex: 'salespersonName', key: 'salespersonName', width: 120, render: v => v || '—' },
                      { title: 'Qty (Bags)', dataIndex: 'qtyBags', key: 'qtyBags', align: 'right', width: 90, render: v => <strong>{v}</strong> },
                      { title: 'Sale Rate / Bag', dataIndex: 'rate', align: 'right', width: 110, render: v => `₹ ${(v || 0).toFixed(2)}` },
                      { title: 'Sale Amount', dataIndex: 'amount', align: 'right', width: 130, render: v => <strong>₹ {(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong> },
                    ]}
                    summary={() => (
                      <Table.Summary fixed>
                        <Table.Summary.Row style={{ background: '#f8fafc', fontWeight: 'bold' }}>
                          <Table.Summary.Cell index={0} colSpan={7} align="right">TOTALS</Table.Summary.Cell>
                          <Table.Summary.Cell index={7} align="right">{totalSalesBags.toLocaleString()} Bags</Table.Summary.Cell>
                          <Table.Summary.Cell index={8} align="right">—</Table.Summary.Cell>
                          <Table.Summary.Cell index={9} align="right" style={{ color: '#1E5FA8' }}>
                            ₹ {totalSalesAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </Table.Summary.Cell>
                        </Table.Summary.Row>
                      </Table.Summary>
                    )}
                  />
                </Tabs.TabPane>
              </Tabs>
            </div>
          );
        })()}
      </Modal>

      {/* CREATE/EDIT SALES PERSON */}
      <Modal title={editingSalesperson ? "Edit Sales Person" : "Add Sales Person"} open={isSpModalOpen} onCancel={() => { setIsSpModalOpen(false); setEditingSalesperson(null); spForm.resetFields(); }} footer={null}>
        <Form form={spForm} layout="vertical" onFinish={handleAddSalesPerson}>
          <Form.Item label="Name" name="name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Phone" name="phone"><Input /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>{editingSalesperson ? "Save Sales Person" : "Add Sales Person"}</Button></Form.Item>
        </Form>
      </Modal>

      {/* VIEW & SHARE INDIVIDUAL SALES INVOICE */}
      <Modal title="Tax Invoice Details" open={!!viewingSaleInvoice} onCancel={() => setViewingSaleInvoice(null)} footer={[
        <Button key="close" onClick={() => setViewingSaleInvoice(null)}>Close</Button>,
        <Button key="share" type="primary" icon={<SendOutlined />} onClick={() => shareOnWhatsApp('98417 12345', `AMSAM AGENCY TAX INVOICE:\nNo: ${viewingSaleInvoice?.entryNo}\nCustomer: ${viewingSaleInvoice?.customer}\nAmount: ₹${viewingSaleInvoice?.amount?.toLocaleString()}`)}>Share Invoice</Button>
      ]}>
        {viewingSaleInvoice && (
          <div style={{ padding: '10px' }}>
            <div style={{ textAlign: 'center', marginBottom: 12 }}>
              <Title level={4}>{settings.companyName || 'AMSAM AGENCY'}</Title>
              <Text>{settings.companyAddress || 'Door no.: 32, Thangasalai street, Punjai Pulliampatti - 638459.'}</Text>
            </div>
            <Divider />
            <Row>
              <Col span={12}><p><strong>Invoice No:</strong> {viewingSaleInvoice.entryNo}</p></Col>
              <Col span={12}><p><strong>Date:</strong> {viewingSaleInvoice.date}</p></Col>
            </Row>
            <p><strong>Customer Name:</strong> {viewingSaleInvoice.customer}</p>
            <p><strong>Product Details:</strong> {viewingSaleInvoice.brand} - {viewingSaleInvoice.type}</p>
            <Row>
              <Col span={8}><p><strong>Qty Bags:</strong> {viewingSaleInvoice.qtyBags}</p></Col>
              <Col span={8}><p><strong>Rate/Bag:</strong> ₹{viewingSaleInvoice.rate}</p></Col>
              <Col span={8}><p><strong>Total Amount:</strong> ₹{viewingSaleInvoice.amount?.toLocaleString()}</p></Col>
            </Row>
            <p><strong>Vehicle Number:</strong> {viewingSaleInvoice.vehicleNo || '—'}</p>
            <p><strong>Despatch From:</strong> {viewingSaleInvoice.despatchFrom || '—'}</p>
            <p><strong>Remarks:</strong> {viewingSaleInvoice.remarks || '—'}</p>
          </div>
        )}
      </Modal>

      {/* User Registration/Edit modal */}
      <Modal title={editingUser ? "Edit User Account" : "Register Account"} open={registerVisible} onCancel={() => { setRegisterVisible(false); setEditingUser(null); registerForm.resetFields(); }} footer={null}>
        <Form form={registerForm} layout="vertical" onFinish={handleRegister} initialValues={{ selectRole: 'Team' }}>
          <Form.Item label="Select Role" name="selectRole" rules={[{ required: true }]}>
            <Radio.Group style={{ width: '100%', textAlign: 'center' }}>
              <Radio.Button value="Owner" style={{ width: '33%' }}>Owner</Radio.Button>
              <Radio.Button value="Admin" style={{ width: '33%' }}>Admin</Radio.Button>
              <Radio.Button value="Team" style={{ width: '34%' }}>Team</Radio.Button>
            </Radio.Group>
          </Form.Item>
          <Form.Item label="Username" name="username" rules={[{ required: true }]}>
            <Input placeholder="Enter username (e.g. megha)" />
          </Form.Item>
          <Form.Item
            label={editingUser ? "New Password (leave blank to keep current)" : "Create Password"}
            name="password"
            rules={editingUser ? [{ min: 8, message: 'Password must be at least 8 characters' }] : [{ required: true, message: 'Password is required' }, { min: 8, message: 'Password must be at least 8 characters' }]}
          >
            <Input.Password placeholder={editingUser ? "Leave blank to keep existing password" : "Minimum 8 characters"} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>{editingUser ? "Save User Account" : "Register Account"}</Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* ADD/EDIT BRAND */}
      <Modal title={editingBrand ? "Edit Brand Details" : "Add New Brand"} open={isBrandModalOpen} onCancel={() => { setIsBrandModalOpen(false); setEditingBrand(null); brandForm.resetFields(); }} footer={null}>
        <Form form={brandForm} layout="vertical" onFinish={handleAddBrand}>
          <Form.Item label="Brand Name" name="name" rules={[{ required: true }]}><Input placeholder="e.g. UltraTech" /></Form.Item>
          <Form.Item label="Brand Code" name="billCode" rules={[{ required: true }]}><Input placeholder="e.g. UTC" /></Form.Item>
          <Form.Item label="Upload Brand Logo" name="logo">
            <Upload maxCount={1} beforeUpload={() => false} showUploadList={false} onChange={(info) => {
              const file = info.file;
              const reader = new FileReader();
              reader.onload = (e) => {
                brandForm.setFieldsValue({ logo: e.target.result });
                notification.success({ message: 'Logo processed successfully!' });
              };
              reader.readAsDataURL(file);
            }}>
              <Button icon={<UploadOutlined />}>Click to Upload Logo</Button>
            </Upload>
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Brand</Button></Form.Item>
        </Form>
      </Modal>

      {/* ADD/EDIT BANK ACCOUNT */}
      <Modal title={editingBank ? "Edit Bank Account Details" : "Create Bank Account"} open={isBankModalOpen} onCancel={() => { setIsBankModalOpen(false); setEditingBank(null); bankForm.resetFields(); }} footer={null}>
        <Form form={bankForm} layout="vertical" onFinish={handleAddBank}>
          <Form.Item label="Account Name / Holder Name" name="accountName" rules={[{ required: true }]}><Input placeholder="e.g. Amsam Agency Current A/C" /></Form.Item>
          <Form.Item label="Bank Name" name="bankName" rules={[{ required: true }]}><Input placeholder="e.g. HDFC Bank" /></Form.Item>
          <Form.Item label="Branch" name="branch" rules={[{ required: true }]}><Input placeholder="e.g. Punjai Pulliampatti" /></Form.Item>
          <Form.Item label="Account Number" name="accountNo" rules={[{ required: true }]}><Input placeholder="e.g. 5020001234567" /></Form.Item>
          <Form.Item label="IFSC Code" name="ifsc" rules={[{ required: true }]}><Input placeholder="e.g. HDFC0001234" /></Form.Item>
          <Form.Item label="Opening Balance" name="openingBalance" rules={[{ required: true }]}>
            <InputNumber placeholder="0" style={{ width: '100%' }} precision={2} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Bank Account</Button></Form.Item>
        </Form>
      </Modal>

      {/* ADD/EDIT DESPATCH LOCATION */}
      <Modal title={editingDespatch ? "Edit Location Details" : "Add Despatch Location"} open={isDespatchModalOpen} onCancel={() => { setIsDespatchModalOpen(false); setEditingDespatch(null); despatchForm.resetFields(); }} footer={null}>
        <Form form={despatchForm} layout="vertical" onFinish={handleAddDespatch}>
          <Form.Item label="Location Name / Godown" name="name" rules={[{ required: true }]}><Input placeholder="e.g. Godown A, Punjai Pulliampatti" /></Form.Item>
          <Form.Item label="Address" name="address"><Input placeholder="Full address (optional)" /></Form.Item>
          <Form.Item label="Opening Despatch Stock (Bags)" name="openingStock" initialValue={0} rules={[{ required: true }]}>
            <InputNumber min={0} placeholder="e.g. 200" style={{ width: '100%' }} precision={0} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>Save Location</Button></Form.Item>
        </Form>
      </Modal>

      <Modal 
        title={`Bank Ledger: ${editingBank ? editingBank.accountName : ''} (${editingBank ? editingBank.bankName : ''})`} 
        open={isBankLedgerModalOpen} 
        width={800}
        onCancel={() => { setIsBankLedgerModalOpen(false); setEditingBank(null); setBankLedgerTransactions([]); setBankLedgerClosingBalance(0); setBankLedgerDates(null); }} 
        footer={null}
      >
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Text strong>Filter by Date Range:</Text>
            <DatePicker.RangePicker 
              value={bankLedgerDates}
              onChange={(dates) => {
                setBankLedgerDates(dates);
                if (editingBank) {
                  fetchBankLedger(editingBank.id, dates);
                }
              }} 
            />
            <Button onClick={() => { setBankLedgerDates(null); if (editingBank) fetchBankLedger(editingBank.id, null); }}>Clear Filter</Button>
          </Space>
        </div>

        <Table 
          dataSource={bankLedgerTransactions} 
          columns={[
            { title: 'Date', dataIndex: 'date', render: d => new Date(d).toLocaleDateString('en-GB') },
            { title: 'Particulars / Description', dataIndex: 'description' },
            { title: 'Type', dataIndex: 'type', render: t => <Tag color={t === 'CREDIT' ? 'green' : 'red'}>{t}</Tag> },
            { title: 'Amount', dataIndex: 'amount', render: (amt, rec) => <span style={{ color: rec.type === 'CREDIT' ? '#10B981' : '#EF4444', fontWeight: 'bold' }}>{rec.type === 'CREDIT' ? '+' : '-'} ₹ {parseFloat(amt).toLocaleString()}</span> },
            { title: 'Balance', dataIndex: 'balance', render: bal => <span style={{ fontWeight: 'bold' }}>₹ {parseFloat(bal).toLocaleString()}</span> },
            { title: 'Reference', dataIndex: 'reference', render: ref => ref || '—' }
          ]} 
        />
        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <Card size="small" style={{ display: 'inline-block', background: 'var(--bg-gray)' }}>
            <Statistic title="Closing Total" value={bankLedgerClosingBalance} prefix="₹ " precision={2} />
          </Card>
        </div>
      </Modal>

      {/* DAILY REMINDER WHATSAPP MODAL */}
      <Modal
        title={<span><WhatsAppOutlined style={{ color: '#25D366', marginRight: 8 }} />Daily Summary WhatsApp Reminder</span>}
        open={dailyReportAlertPending}
        onCancel={() => {
          setDailyReportAlertPending(false);
        }}
        footer={[
          <Button key="send" type="primary" style={{ background: '#25D366', borderColor: '#25D366' }} icon={<WhatsAppOutlined />} onClick={handleSendDailyWhatsAppReport}>
            Send to Owner WhatsApp
          </Button>,
        ]}
      >
        <p>The daily summary report is ready to be sent to the Owner's WhatsApp.</p>
        <p>This includes the <strong>Top 5 Supplier Payables</strong> and <strong>Top 5 Customer Receivables</strong> (with transaction activity age).</p>
      </Modal>

      {/* CUSTOM CONFIRM DELETION MODAL */}
      <Modal
        title="Confirm Deletion"
        open={deleteModalVisible}
        onCancel={() => setDeleteModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setDeleteModalVisible(false)}>
            No, Cancel
          </Button>,
          <Button
            key="delete"
            type="primary"
            danger
            disabled={!deleteCheckboxChecked}
            onClick={() => {
              if (deleteConfirmCallback) {
                deleteConfirmCallback();
              }
              setDeleteModalVisible(false);
            }}
          >
            Yes, Delete
          </Button>,
        ]}
      >
        <div style={{ padding: '12px 0' }}>
          <p>Are you sure you want to delete this <strong>{deleteTargetTitle}</strong>? This action cannot be undone.</p>
          <div style={{ marginTop: 20, padding: '10px', background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '4px' }}>
            <Checkbox
              checked={deleteCheckboxChecked}
              onChange={(e) => setDeleteCheckboxChecked(e.target.checked)}
            >
              <span style={{ fontWeight: 600, color: '#991B1B' }}>
                check this box before deleting and click on delete
              </span>
            </Checkbox>
          </div>
        </div>
      </Modal>
      {/* ===== BACKUP REMINDER CHATBOT BUBBLE ===== */}
      <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
        {showBackupReminder && (
          <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', border: '1px solid #f0f0f0', padding: 20, maxWidth: 310 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 28 }}>🤖</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#1F2937' }}>Amsam Assistant</div>
                <div style={{ fontSize: 11, color: '#52c41a', fontWeight: 600 }}>● Online</div>
              </div>
            </div>
            <div style={{ background: '#F8FAFC', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#374151', lineHeight: 1.6, marginBottom: 14 }}>
              👋 Hey! Don't forget to take today's backup before you close.<br /><br />
              <strong>Auto-backup:</strong> {settings?.backupTime ? `Scheduled at ${settings.backupTime}` : 'Not configured'}<br />
              <span style={{ fontSize: 11, color: '#8c8c8c' }}>Your data is precious! 💾</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                type="primary"
                size="small"
                style={{ borderRadius: 8, flex: 1 }}
                onClick={() => {
                  handleExcelExport();
                  dismissBackupReminder();
                }}
              >
                📥 Export Excel Now
              </Button>
              <Button size="small" style={{ borderRadius: 8 }} onClick={dismissBackupReminder}>Dismiss</Button>
            </div>
          </div>
        )}
        <button
          onClick={() => setShowBackupReminder(v => !v)}
          style={{ width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg, #1890ff, #096dd9)', border: 'none', cursor: 'pointer', boxShadow: '0 4px 16px rgba(24,144,255,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}
          title="Backup Assistant"
        >
          🤖
        </button>
      </div>

    </Layout>
  );
}

export default App;
