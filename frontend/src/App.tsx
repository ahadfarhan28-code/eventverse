import { useState, useEffect } from "react";
import { LandingPage } from "./components/LandingPage";
import { CustomerDashboard } from "./components/CustomerDashboard";
import { VendorDashboard } from "./components/VendorDashboard";
import { AdminDashboard } from "./components/AdminDashboard";
import { AuthModal } from "./components/AuthModal";
import { BrowseServices } from "./components/BrowseServices";
import { ServiceDetail } from "./components/ServiceDetail";
import { HowItWorks } from "./components/HowItWorks";
import { PricingWithFAQ } from "./components/PricingWithFAQ";
import { VendorBenefits } from "./components/VendorBenefits";
import { ContentPage } from "./components/ContentPage";
import { VerifyEmail } from "./components/VerifyEmail";
import { ResetPassword } from "./components/ResetPassword";
import { authAPI } from "./services/api";

export type UserRole = "customer" | "vendor" | "admin" | null;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Service {
  id: number;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  image: string;
  price_per_person: number;
  location: string;
  description: string;
  availability: string;
  vendor_id?: number;
  vendorName?: string;
  vendorEmail?: string;
}

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authRole, setAuthRole] = useState<"customer" | "vendor">("customer");
  const [selectedTier, setSelectedTier] = useState<"basic" | "professional" | "enterprise">("basic");
  const [currentView, setCurrentView] = useState<
    | "landing"
    | "browse"
    | "detail"
    | "how-it-works"
    | "pricing"
    | "vendor-benefits"
    | "content"
  >("landing");
  const [showLandingWhileLoggedIn, setShowLandingWhileLoggedIn] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedContentPage, setSelectedContentPage] = useState<string>("about-us");
  const [minRating, setMinRating] = useState<number>(0);
  const [priceRange, setPriceRange] = useState<string>("");
  // NEW: vendorId filter for featured vendor navigation
  const [selectedVendorId, setSelectedVendorId] = useState<number | undefined>(undefined);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");
    if (storedUser && storedToken) {
      try {
        const user = JSON.parse(storedUser);
        setCurrentUser(user);
        authAPI.getCurrentUser().catch(() => {
          localStorage.removeItem("user");
          localStorage.removeItem("token");
          setCurrentUser(null);
        });
      } catch {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }
  }, []);

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setShowAuthModal(false);
  };

  const handleSignOut = () => {
    authAPI.logout();
    setCurrentUser(null);
    setCurrentView("landing");
    setShowLandingWhileLoggedIn(false);
  };

  const handleNavigateHome = () => {
    setCurrentView("landing");
    setShowLandingWhileLoggedIn(true);
  };

  const handleNavigateToPortal = () => {
    setShowLandingWhileLoggedIn(false);
  };

  const openAuthModal = (
    mode: "signin" | "signup",
    role: "customer" | "vendor" = "customer",
    tier?: "basic" | "professional" | "enterprise"
  ) => {
    setAuthMode(mode);
    setAuthRole(role);
    if (tier) setSelectedTier(tier);
    setShowAuthModal(true);
  };

  const handleSelectPlan = (tier: "basic" | "professional" | "enterprise") => {
    setSelectedTier(tier);
    openAuthModal("signup", "vendor", tier);
  };

  // UPDATED: handleNavigate now accepts optional vendorId as 6th parameter
  const handleNavigate = (
    view:
      | "landing"
      | "browse"
      | "detail"
      | "how-it-works"
      | "pricing"
      | "vendor-benefits"
      | "content",
    page?: string,
    location?: string,
    rating?: number,
    price?: string,
    vendorId?: number
  ) => {
    if (view === "browse") {
      if (page) setSelectedCategory(page);
      else setSelectedCategory("all");
      if (location) setSelectedLocation(location);
      if (rating !== undefined) setMinRating(rating);
      if (price) setPriceRange(price);
      // Set vendorId filter — undefined clears it
      setSelectedVendorId(vendorId);
    }
    if (view === "content" && page) {
      setSelectedContentPage(page);
    }
    setCurrentView(view);
  };

  const handleViewService = (service: Service) => {
    setSelectedService(service);
    setCurrentView("detail");
  };

  const handleBookService = (service: Service) => {
    if (!currentUser) {
      openAuthModal("signup", "customer");
    } else if (currentUser.role === "customer") {
      setSelectedService(service);
    }
  };

  if (
    window.location.pathname === "/verify-email" ||
    (window.location.pathname === "/" &&
      window.location.search.includes("token=") &&
      !window.location.search.includes("reset"))
  ) {
    return <VerifyEmail />;
  }

  if (
    window.location.pathname === "/reset-password" ||
    (window.location.search.includes("token=") &&
      window.location.pathname.includes("reset"))
  ) {
    return <ResetPassword />;
  }

  if (currentUser?.role === "customer" && !showLandingWhileLoggedIn) {
    return (
      <CustomerDashboard
        user={currentUser}
        onSignOut={handleSignOut}
        onNavigateHome={handleNavigateHome}
      />
    );
  }

  if (currentUser?.role === "vendor" && !showLandingWhileLoggedIn) {
    return (
      <VendorDashboard
        user={currentUser}
        onSignOut={handleSignOut}
        onNavigateHome={handleNavigateHome}
      />
    );
  }

  if (currentUser?.role === "admin" && !showLandingWhileLoggedIn) {
    return (
      <AdminDashboard
        user={currentUser}
        onSignOut={handleSignOut}
        onNavigateHome={handleNavigateHome}
      />
    );
  }

  const AuthOverlay = showAuthModal ? (
    <AuthModal
      mode={authMode}
      role={authRole}
      tier={selectedTier}
      onClose={() => setShowAuthModal(false)}
      onAuthSuccess={handleAuthSuccess}
    />
  ) : null;

  if (currentView === "browse") {
    return (
      <>
        <BrowseServices
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onNavigate={handleNavigate}
          onViewService={handleViewService}
          onBookService={handleBookService}
          onOpenAuth={openAuthModal}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onNavigateHome={handleNavigateHome}
          initialLocation={selectedLocation}
          initialMinRating={minRating}
          initialPriceRange={priceRange}
          initialVendorId={selectedVendorId}
        />
        {AuthOverlay}
      </>
    );
  }

  if (currentView === "detail" && selectedService) {
    return (
      <>
        <ServiceDetail
          service={selectedService}
          onNavigate={handleNavigate}
          onBookService={handleBookService}
          onOpenAuth={openAuthModal}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onNavigateHome={handleNavigateHome}
        />
        {AuthOverlay}
      </>
    );
  }

  if (currentView === "how-it-works") {
    return (
      <>
        <HowItWorks
          onNavigate={handleNavigate}
          onOpenAuth={openAuthModal}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onNavigateHome={handleNavigateHome}
        />
        {AuthOverlay}
      </>
    );
  }

  if (currentView === "pricing") {
    return (
      <>
        <PricingWithFAQ
          onNavigate={handleNavigate}
          onOpenAuth={openAuthModal}
          currentUser={currentUser}
          onSelectPlan={handleSelectPlan}
        />
        {AuthOverlay}
      </>
    );
  }

  if (currentView === "vendor-benefits") {
    return (
      <>
        <VendorBenefits
          onNavigate={handleNavigate}
          onOpenAuth={openAuthModal}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onNavigateHome={handleNavigateHome}
        />
        {AuthOverlay}
      </>
    );
  }

  if (currentView === "content") {
    return (
      <>
        <ContentPage
          pageName={selectedContentPage}
          onNavigate={handleNavigate}
          onNavigateHome={handleNavigateHome}
        />
        {AuthOverlay}
      </>
    );
  }

  return (
    <>
      <LandingPage
        onOpenAuth={openAuthModal}
        onNavigate={handleNavigate}
        onViewService={handleViewService}
        currentUser={currentUser}
        onSignOut={handleSignOut}
        onNavigateHome={handleNavigateHome}
        onNavigateToPortal={handleNavigateToPortal}
      />
      {AuthOverlay}
    </>
  );
}

export default App;