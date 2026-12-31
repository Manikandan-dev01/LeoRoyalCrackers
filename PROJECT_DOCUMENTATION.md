# Leo Royal Crackers – Full-Stack Project Documentation

---

## 1. Project Overview & Business Description

**Leo Royal Crackers** is a full-stack e-commerce and store management platform designed specifically for fireworks/cracker retail and wholesale operations. It seamlessly caters to two distinct audiences:

1. **Customers (Public Visitors)**:
   - Browse crackers categorized by type (Sparklers, Rockets, Chakras, Flower Pots, Atom Bombs, etc.).
   - Explore curated **Combo Offer packs** (e.g., ₹2,999, ₹4,999, ₹9,999 packs) with visual breakdowns of included items.
   - Add items to a responsive sliding cart drawer with real-time total savings calculation.
   - Place orders directly without requiring account creation or login, triggering instant WhatsApp order confirmations to the store.

2. **Admin (Store Owners & Counter Operators)**:
   - Secure login and cryptographic token authentication.
   - Counter Billing: Generate store bills through the cart without triggering customer WhatsApp popups.
   - Order Management: Monitor incoming orders, filter pending vs. completed orders, record payments, and trigger courier dispatch WhatsApp updates.
   - Tax Invoice & PDF Generation: Print official invoices and download customer PDFs with the dynamic naming format: `CustomerName_Last4Digits.pdf`.
   - Nested Combo Offer Display: Nested combo products display inside both preview modals and PDF invoice prints.
   - Combo Offer Builder: Build custom bundle offers with discount margins and dynamic product allocations.
   - Product Catalog Management: Add, edit, toggle active status, and soft-delete products.
   - Store Session Control: Active/Closed toggle to manage operating hours.

---

## 2. Technology Stack

### Frontend (React Application)
| Technology | Version / Tool | Purpose |
|---|---|---|
| **Framework** | React 19 + TypeScript | UI component framework and type safety |
| **Build Tool** | Vite 7.x (Rolldown/OXC) | Fast development server and production bundler |
| **UI Library** | Material-UI (MUI v6) | Material Design components, icons, dialogs, responsive tables |
| **State & API Cache** | TanStack React Query v5 | Server state caching, background refetching, mutation handling |
| **HTTP Client** | Axios | REST API communication with authorization interceptors |
| **PDF Generation** | jsPDF + jspdf-autotable | High-resolution PDF invoices and printable order summaries |
| **Animations** | Framer Motion + Canvas Confetti | Smooth festive bursts, ember animations, and modal transitions |
| **Notifications** | SweetAlert2 + MUI Snackbar | User-friendly feedback toasts and confirmation prompts |

### Backend (Python Django API)
| Technology | Version / Tool | Purpose |
|---|---|---|
| **Language** | Python 3.13 | High-performance modern backend language |
| **Framework** | Django 5.x | Web framework, ORM, database migrations, configuration |
| **REST Toolkit** | Django REST Framework (DRF) | Serializers, API views, status codes, JSON responses |
| **Database** | PostgreSQL | Enterprise relational database |
| **DB Driver** | `psycopg` (v3) | Modern asynchronous/synchronous PostgreSQL adapter |
| **Security / Auth** | Django `TimestampSigner` | Cryptographic signed session tokens with expiration |
| **CORS** | `django-cors-headers` | Cross-Origin Resource Sharing handling between Vite and Django |

---

## 3. Role-Based Access Control (RBAC) Architecture

The application enforces a strict role separation between **Admin** and **Customer**.

```
                           [ WEBSITE VISITOR ]
                                    │
                  ┌─────────────────┴─────────────────┐
                  ▼                                   ▼
          CUSTOMER ACCESS                        ADMIN ACCESS
       (Public / No Account)              (Authenticated Store Admin)
                  │                                   │
                  │                                   ▼
                  │                        /login (or /admin)
                  │                                   │
                  │                        [ Password Hash Verify ]
                  │                                   │
                  │                                   ▼
                  │                          GetStart Component
                  │                                   │
                  │                         (Click image to enter)
                  │                                   │
                  ▼                                   ▼
           Customer Home (/)                  Admin Home & Dashboard
       ┌────────────────────────┐         ┌───────────────────────────┐
       │ • Public Cracker Grid  │         │ • Sidebar Visible         │
       │ • Combo Pack Cards     │         │ • Order Management        │
       │ • Cart Drawer Checkout │         │ • Invoices & Reports      │
       │ • WhatsApp Order Trigger│        │ • Product Management      │
       │ • Sidebar HIDDEN       │         │ • Store Active Switch     │
       │ • Admin Menus HIDDEN   │         │ • Counter Billing         │
       │ • Direct Admin URLs    │         │   (WhatsApp SUPPRESSED)   │
       │   REDIRECTED to /home  │         │ • Logout Option           │
       └────────────────────────┘         └───────────────────────────┘
```

### RBAC Permission Matrix

| Feature / URL Path | Customer | Admin | Behavior Description |
|---|:---:|:---:|---|
| **Home (`/`, `/home`)** | Yes | Yes | Public cracker store with catalog and cart drawer |
| **Admin Login (`/admin`, `/login`)** | No | Yes | Authenticates admin credentials and issues signed token |
| **GetStart Screen (`/getstart`)** | No | Yes | Festive welcome portal displayed immediately after login |
| **Admin Sidebar & Menus** | Hidden | Visible | Drawer navigation with icons, active highlight, and logout |
| **Order Management (`/Customer`)** | No | Yes | Order statuses, payment recording, PDF invoice, WhatsApp dispatch |
| **Invoices & Billing (`/invoice`)** | No | Yes | Date-range sales reports, search, pagination, summary totals |
| **Product Management (`/productdetails`)** | No | Yes | Add product modal, price updates, active toggles, PDF export |
| **Combo Builder (`/addoffers`)** | No | Yes | Package bundle maker, item pickers, margin calculations |
| **Store Switch (`/CloseSession`)** | No | Yes | Toggle store status between "Active" and "Closed" |
| **Admin Sign Up (`/signup`)** | No | Yes | Protected: only authenticated admins can create new admin accounts |
| **WhatsApp upon Cart Checkout** | Yes | **Suppressed** | Customers send order to shop; Admins generate local counter bills silently |

---

## 4. Folder Structure & Directory Map

```text
project_new/
│
├── Python-back/                        # Python Django REST Backend
│   ├── Management/                     # Core Project Configuration
│   │   ├── settings.py                 # DB settings, CORS, installed apps, DRF config
│   │   ├── urls.py                     # Root routing table
│   │   └── wsgi.py / asgi.py           # Web server interfaces
│   │
│   ├── Employee/                       # Primary Application Module
│   │   ├── models.py                   # ORM models (Customer, Product, Offer, SignUp)
│   │   ├── Serializer.py               # DRF serializers (nested products, validation)
│   │   ├── views.py                    # API logic with TimestampSigner RBAC checks
│   │   ├── whatsapp_order.py           # Endpoint handling PDF uploads for WhatsApp
│   │   └── admin.py                    # Django Admin registrations
│   │
│   ├── manage.py                       # Django CLI management script
│   └── requirements.txt                # Python package dependencies
│
└── React-Frond/                        # React Frontend Root
    └── React-App/                      # Vite + React Application Directory
        ├── src/
        │   ├── Admin/                  # Admin-Specific Views
        │   │   ├── AdminsApicalls.tsx  # Auth API service (loginAdmin, createSignUp)
        │   │   ├── CloseSession.tsx    # Store closed emergency / off-hours screen
        │   │   ├── GetStart.tsx        # Post-login festive welcome portal
        │   │   ├── Login.tsx           # Festive animated login screen
        │   │   └── SignUp.tsx          # Admin account creation form
        │   │
        │   ├── Customer/               # Customer Order Tracking & Invoices
        │   │   └── CustomerDetails.tsx # Order table, combo modal, PDF generator, WhatsApp
        │   │
        │   ├── Home/                   # Public Homepage & Navigation
        │   │   ├── ContactUs.tsx       # Store address, telephone, maps, hours
        │   │   ├── Home.tsx            # Main public view with banner slider & catalog
        │   │   ├── Navbar.tsx          # Responsive navbar with role-aware controls
        │   │   └── Sidebar.tsx         # Admin sliding navigation menu
        │   │
        │   ├── Invoice/                # Financial Reporting
        │   │   └── InvoiceDetails.tsx  # Sales invoice dashboard with range filters
        │   │
        │   ├── Product/                # Product Catalog & Ordering
        │   │   ├── CartDrawer.tsx      # Responsive cart, checkout form, role-aware WhatsApp
        │   │   ├── CategoryNav.tsx     # Quick-scroll pill navigation for cracker types
        │   │   ├── ProductApicalls.tsx # Centralized REST client for all resources
        │   │   ├── Productdetails.tsx  # Admin product catalog manager & PDF export
        │   │   ├── ProductList.tsx     # Cracker grid cards, combo cards, counter buttons
        │   │   └── ProductTypeSelect.tsx# Category selector modal & manager
        │   │
        │   ├── offers/                 # Combo Package Management
        │   │   ├── AddOffers.tsx       # Combo offer builder wrapper
        │   │   └── OfferBuilder.tsx    # Bundle creation, item selection, pricing logic
        │   │
        │   ├── components/             # Shared & Reusable UI Components
        │   │   ├── AdminRoute.tsx      # Route guard redirecting non-admins to /home
        │   │   └── FireworkAnimations.tsx# Canvas firework and particle effects
        │   │
        │   ├── context/                # Global Context Providers
        │   │   └── AuthContext.tsx     # Admin session state, tokens, login/logout
        │   │
        │   ├── config/                 # Environment & Configuration
        │   │   └── api.ts              # Centralized BASE_URL configuration
        │   │
        │   ├── hooks/                  # Custom React Hooks
        │   │   └── useIsMobile.ts      # Responsive viewport breakpoint detector
        │   │
        │   ├── assets/                 # Brand logos, banners, carousel images
        │   ├── App.tsx                 # Master routing table & QueryClientProvider
        │   ├── main.tsx                # React DOM entrypoint
        │   └── index.css               # Global baseline stylesheet
        │
        ├── package.json                # NPM packages & build scripts
        ├── tsconfig.json               # TypeScript compiler rules
        └── vite.config.ts              # Vite server & bundler configuration
```

---

## 5. Database Schema & Models

### 1. `SignUp` (`signup`)
Stores administrative user accounts with hashed passwords.
- `id` (BigAutoField, PK)
- `name` (CharField, max 100): Username used for login.
- `age` (IntegerField)
- `gender` (CharField, max 15)
- `password` (CharField, max 255): Stored securely using Django's `make_password()` hasher.
- `confirmpassword` (CharField, max 255): Cleared on persistence.

### 2. `Product` (`product`)
Individual crackers available in store inventory.
- `id` (BigAutoField, PK)
- `product_name` (CharField, max 255)
- `product_type` (CharField, max 100): e.g., "Sparklers", "Chakras", "Rockets".
- `mrp_price` (DecimalField, 10,2): Standard Maximum Retail Price.
- `offers` (DecimalField, 5,2): Discount percentage (e.g., `80.00` = 80% off).
- `net_amount` (DecimalField, 10,2): Final selling price after discount.
- `stock_date` (DateField): Batch or stocking date.
- `product_image` (TextField): Base64 or URL.
- `product_description` (TextField)
- `flag` (BooleanField, default True): Used for soft deletion.

### 3. `ProductTypes` (`product_types`)
Stores dynamic category groupings.
- `id` (BigAutoField, PK)
- `type_name` (CharField, unique)

### 4. `Customer` (`customer`)
Parent order record for each purchase.
- `customer_uid` (CharField, max 50, unique, indexed): e.g., `CUS-1793813588267-5578`.
- `cus_name` (CharField): Customer's name.
- `cus_mobileNumber` (CharField, max 20)
- `area`, `city`, `state` (CharField)
- `note` (TextField): Special delivery instructions.
- `Hand_fee` (DecimalField): Packing / Handling fee.
- `total_products` (IntegerField): Total unique line items.
- `total_mrp` (DecimalField): Sum of raw MRP amounts.
- `total_net_amount` (DecimalField): Final bill amount payable.
- `Payment` (CharField): `'Yes'` (Paid) or `'No'` (Unpaid).
- `sentTocustomer` (CharField): `'Pending'` or `'Completed'`.
- `flag` (BooleanField, default True)
- `created_at` (DateTimeField, auto_now_add=True)

### 5. `CustomerProducts` (`customer_products`)
Line items associated with an order (child rows of `Customer`).
- `id` (BigAutoField, PK)
- `customer` (ForeignKey &rarr; `Customer.customer_uid`, CASCADE)
- `product_id` (IntegerField): Product ID or Combo Offer ID code.
- `product_type` (CharField): Cracker category or "Combo Offer".
- `product_name` (CharField): Name or Combo title (e.g., "Combo Offer ₹4999").
- `quantity` (IntegerField)
- `mrp_price`, `offers`, `net_amount` (DecimalField)
- `has_offer` (BooleanField): Indicates if the line item was part of a special offer.

### 6. `OfferSingleData` (`offer_single_data`)
Combo pack summary header.
- `offer_id` (CharField, unique, indexed): Format `OFFER-{targetPrice}-{timestamp}`.
- `total_products`, `total_quantity` (IntegerField)
- `total_mrp`, `total_netprice` (DecimalField)
- `banner_image` (TextField)
- `created_at` (DateTimeField)

### 7. `OfferProducts` (`offer_products`)
Individual cracker items included inside a combo pack.
- `id` (BigAutoField, PK)
- `offer` (ForeignKey &rarr; `OfferSingleData.offer_id`, CASCADE)
- `product_type`, `product_name` (CharField)
- `quantity` (IntegerField)
- `mrp_price`, `offer_price`, `net_price` (DecimalField)
- `product_image` (TextField)

---

## 6. Complete REST API Reference

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `GET` | `/Student/` | Public | Admin login verification (`?name=...&password=...`). Returns signed token. |
| `POST` | `/Student/` | Protected (Admin) | Creates a new admin account (Initial setup open if table is empty). |
| `GET` | `/Student/verify/` | Protected (Admin) | Validates the current `Authorization: Bearer <token>`. |
| `GET` | `/products/` | Public | Retrieves all active products (`flag=True`). |
| `POST` | `/products/` | Protected (Admin) | Creates a new cracker product. |
| `PUT` | `/products/` | Protected (Admin) | Updates product details or price. |
| `DELETE`| `/products/` | Protected (Admin) | Soft-deletes a product by setting `flag=False`. |
| `GET` | `/product-types/` | Public | Retrieves all product categories. |
| `POST` | `/product-types/` | Protected (Admin) | Creates a new category type. |
| `PUT` | `/product-types/` | Protected (Admin) | Updates category name. |
| `DELETE`| `/product-types/` | Protected (Admin) | Deletes a category type. |
| `POST` | `/customers/` | Public | Creates a parent customer order summary. |
| `GET` | `/customers/` | Protected (Admin) | Fetches orders list (`?status=pending` or `?status=completed`). |
| `PUT` | `/customers/` | Protected (Admin) | Updates order payment status or completion status. |
| `POST` | `/customer-products/` | Public | Bulk inserts order line items. |
| `GET` | `/customer-products/` | Protected (Admin) | Retrieves line items for an order (`?customer_uid=...`). |
| `GET` | `/offers/` | Public | Retrieves all active combo packages and nested products. |
| `POST` | `/offers/` | Protected (Admin) | Creates a new combo pack header. |
| `PUT` | `/offers/` | Protected (Admin) | Updates a combo pack. |
| `DELETE`| `/offers/` | Protected (Admin) | Deletes a combo pack (Cascades to child products). |
| `GET` | `/offer-products/` | Public | Fetches products inside an offer (`?offer_id=...`). |
| `POST` | `/offer-products/` | Protected (Admin) | Bulk inserts products inside a combo pack. |
| `POST` | `/whatsapp-order/` | Public | Receives PDF blob and metadata for WhatsApp integration. |

---

## 7. Key Features & Workflows

### 1. Dynamic PDF Filename Generation
When downloading customer invoices from Order Management:
- **Requirement**: Format strictly follows `CustomerName_Last4Digits.pdf`.
- **Implementation**:
  ```typescript
  const getPdfFileName = (customerName: string, customerUid: string): string => {
      const cleanName = (customerName || "Customer").trim().replace(/[^a-zA-Z0-9]/g, "") || "Customer";
      const endMatch = (customerUid || "").match(/(\d{4})$/);
      let last4 = endMatch ? endMatch[1] : (customerUid || "").replace(/\D/g, "").slice(-4) || "0000";
      return `${cleanName}_${last4}.pdf`;
  };
  ```
- **Example**: An order for "Selvam" with ID `CUS-1793813588267-5578` automatically downloads as `Selvam_5578.pdf`.

### 2. Nested Combo Product Resolution in Print & Modal
- **Multi-layered Resolution**:
  1. Direct ID / Suffix match against `offer_id` (e.g. `398` matching `0398`).
  2. Extraction of target price from product title (e.g., `4999` from `"Combo Offer ₹4999"`).
  3. Preloaded nested `offer.products` traversal with fallback to `/offer-products/`.
- **Modal Display**: Clicking the gift icon on any combo line item displays a popup listing each item, category, and quantity.
- **Invoice Table Print**: In `generatePDF()`, child products inside combo offers are printed directly below the combo row as sub-items:
  ```text
  3  Combo Offer - ₹4,999           1    -        -     4,999.00
       ↳ Sparklers - 10cm Electric   2    -        -        -
       ↳ Chakras - Ground Chakkars   1    -        -        -
  ```

### 3. Customer Courier Dispatch Notification
When marking an order status from **Pending** to **Completed**:
- Opens WhatsApp with the customer's phone number (automatically prefixes `91` if 10 digits).
- Populates the exact courier dispatch message:
  ```text
  Hi {CustomerName},

  Your order has been packed and will be dispatched via courier shortly.
  Please let us know once you receive it.

  Have a safe and Happy Diwali with your friends and family!

  Thanks,
  Leo Royal Crackers
  ```

### 4. Admin Counter Billing (WhatsApp Suppression)
- In `CartDrawer.tsx`, the submission handler inspects the user role via `useAuth()`.
- If `isAdmin === true`:
  - Inserts the customer and items into the database.
  - Clears cart and displays `"Bill generated successfully!"`.
  - **No WhatsApp tab or URL is launched.**
- If `isAdmin === false` (Public customer):
  - Saves the order and immediately opens WhatsApp with the order breakdown.

---

## 8. Setup, Installation & Running the Project

### Prerequisites
- Node.js 20.x or 22.x
- Python 3.11, 3.12, or 3.13
- PostgreSQL database running locally or remotely

### Backend Setup (`Python-back`)
1. Open terminal and navigate to backend folder:
   ```powershell
   cd project_new\Python-back
   ```
2. Activate Python virtual environment:
   ```powershell
   .\.venv_new\Scripts\Activate.ps1
   ```
3. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Verify database configurations in `Management/settings.py` or `.env`:
   - `DB_NAME`: `crackers_db` (or your database name)
   - `DB_USER`: `postgres`
   - `DB_PASSWORD`: `admin` (or your local password)
   - `DB_HOST`: `localhost`
   - `DB_PORT`: `5432`
5. Run migrations:
   ```powershell
   python manage.py migrate
   ```
6. Start Django development server:
   ```powershell
   python manage.py runserver
   ```
   *Runs at:* `http://127.0.0.1:8000/`

### Frontend Setup (`React-Frond/React-App`)
1. Open a second terminal and navigate to the React app folder:
   ```powershell
   cd project_new\React-Frond\React-App
   ```
2. Install npm dependencies:
   ```powershell
   npm install
   ```
3. Verify `src/config/api.ts`:
   ```typescript
   export const BASE_URL = "http://127.0.0.1:8000/";
   ```
4. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   *Runs at:* `http://localhost:5173/`

5. To verify production build:
   ```powershell
   npm run build
   ```

---

## 9. Quick Testing Guide

| Action | URL | Expected Result |
|---|---|---|
| **Customer Storefront** | `http://localhost:5173/` | Home page loads directly. No sidebar, no GetStart, no admin buttons. |
| **Direct Admin Route Try** | `http://localhost:5173/Customer` | Unauthenticated customer is redirected to `/home`. |
| **Admin Login** | `http://localhost:5173/admin` | Login screen loads. Enter admin username & password. |
| **Post-Login Portal** | `http://localhost:5173/getstart` | Festive GetStart welcome screen appears. Click image to enter. |
| **Admin Navigation** | `http://localhost:5173/home` | Hamburger menu visible. Sidebar opens with all management links. |
| **Admin Counter Billing** | Cart Drawer Checkout | Order saves to database. Toast confirms without launching WhatsApp. |
| **Customer Ordering** | Cart Drawer Checkout | Order saves and opens WhatsApp with order details. |
| **PDF Download** | `/Customer` &rarr; Download | PDF saves as `CustomerName_Last4Digits.pdf` with combo rows. |
