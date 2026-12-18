'use client';
import axios from 'axios';
import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { getBackendUrl } from '@/lib/backendUrl';

const NAV_LINKS = [
  { label: 'Products', href: '/products' },
  { label: '3D Printing', href: '/3d-printing' },
  { label: 'Quotes', href: '/quote' },
  { label: 'Orders', href: '/orders' },
  { label: 'Consultancy', href: '/consultancy' },
];

export default function Navigation() {
  const pathname = usePathname();
  const { cart } = useCart();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const [showSignIn, setShowSignIn] = useState(false);
  const [showSignUp, setShowSignUp] = useState(false);

  const [signInUsername, setSignInUsername] = useState('');
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signUpUsername, setSignUpUsername] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpHome, setSignUpHome] = useState('');
  const [signUpCity, setSignUpCity] = useState('');
  const [signUpState, setSignUpState] = useState('');
  const [signUpCountry, setSignUpCountry] = useState('');
  const [signUpPincode, setSignUpPincode] = useState('');
  const [user, setUser] = useState('Guest User');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get(`${getBackendUrl()}/customer/me`, {
          withCredentials: true,
        });
        setUser(res.data.username);
        setShowSignIn(false);
        setIsProfileOpen(false);
      } catch {
        setUser('Guest User');
      }
    };

    fetchUser();
    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      const response = await axios.post(
        `${getBackendUrl()}/customer/login`,
        {
          username: signInUsername,
          email: signInEmail,
          password: signInPassword,
        },
        { withCredentials: true }
      );
      setUser(response.data.data.username);
      setShowSignIn(false);
      setIsProfileOpen(false);
      setSignInPassword('');
      window.dispatchEvent(new Event('layerforge-auth-change'));
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Failed to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${getBackendUrl()}/customer/logout`, {}, { withCredentials: true });
      setUser('Guest User');
      setIsProfileOpen(false);
      window.dispatchEvent(new Event('layerforge-auth-change'));
    } catch {
      // Ignore logout failure
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    const address = `${signUpHome}, ${signUpCity}, ${signUpState}, ${signUpCountry}, ${signUpPincode}`;
    try {
      const response = await axios.post(
        `${getBackendUrl()}/customer/register`,
        {
          username: signUpUsername,
          email: signUpEmail,
          password: signUpPassword,
          address,
        },
        { withCredentials: true }
      );
      if (response.data?.data?.username) {
        setUser(response.data.data.username);
      }
      setShowSignUp(false);
      setIsProfileOpen(false);
      setSignUpPassword('');
      window.dispatchEvent(new Event('layerforge-auth-change'));
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Failed to sign up. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const userInitial = user && user !== 'Guest User' ? user.charAt(0).toUpperCase() : 'G';

  return (
    <div>
      {/* Blue & Yellow 3-Zone Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-blue-400/15 bg-[#071126]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 text-white shrink-0">
            <img
              src="/LayerForge.png"
              alt="LayerForge"
              className="h-7 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <span className="text-base font-bold tracking-tight text-white">
              Layer<span className="text-yellow-400">Forge</span>
            </span>
          </Link>

          {/* Navigation links */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-yellow-300'
                      : 'text-blue-200/80 hover:text-white hover:bg-blue-500/10'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-bar"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-2 -bottom-0.5 h-[2px] rounded-full bg-yellow-400"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Cart & Account */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/cart"
              aria-label="Shopping cart"
              className={`relative flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                pathname === '/cart'
                  ? 'border-yellow-400/60 bg-yellow-400/15 text-yellow-300'
                  : 'border-blue-400/20 bg-[#0d1c3d] text-blue-100 hover:border-yellow-400/40'
              }`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span className="hidden sm:inline">Cart</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow-400 px-1.5 text-[11px] font-bold text-slate-950 tabular-nums">
                  {totalItems}
                </span>
              )}
            </Link>

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                aria-label="Account menu"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="flex h-9 items-center gap-2 rounded-lg border border-blue-400/20 bg-[#0d1c3d] px-2.5 text-sm text-blue-100 hover:border-yellow-400/40 transition-colors"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-yellow-400/15 text-xs font-semibold text-yellow-300">
                  {userInitial}
                </span>
                <span className="hidden lg:inline max-w-[110px] truncate text-xs font-medium">
                  {user === 'Guest User' ? 'Sign In' : user}
                </span>
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-blue-400/20 bg-[#0d1c3d] p-4 shadow-2xl">
                  <div className="flex items-center gap-3 pb-3 border-b border-blue-400/15">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-400/15 text-sm font-bold text-yellow-300">
                      {userInitial}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{user}</p>
                      <p className="text-xs text-blue-200/70">
                        {user === 'Guest User' ? 'Sign in to place orders & quotes' : 'Authenticated customer'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {user === 'Guest User' ? (
                      <>
                        <button
                          type="button"
                          className="flex-1 rounded-lg bg-yellow-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-yellow-300 transition-colors"
                          onClick={() => {
                            setAuthError('');
                            setShowSignIn(true);
                            setIsProfileOpen(false);
                          }}
                        >
                          Sign In
                        </button>
                        <button
                          type="button"
                          className="flex-1 rounded-lg border border-blue-400/25 bg-[#071126] px-3 py-2 text-xs font-medium text-blue-100 hover:border-yellow-400/40 transition-colors"
                          onClick={() => {
                            setAuthError('');
                            setShowSignUp(true);
                            setIsProfileOpen(false);
                          }}
                        >
                          Create Account
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="w-full rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors"
                        onClick={handleLogout}
                      >
                        Sign Out
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Sign In Modal */}
      {showSignIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040a17]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl border border-blue-400/25 bg-[#0d1c3d] p-6 text-white shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-1">Sign In</h2>
            <p className="text-xs text-blue-200/75 mb-4">Access your quotations, 3D print jobs, and orders.</p>
            {authError && (
              <p className="mb-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {authError}
              </p>
            )}
            <form onSubmit={handleSignIn} className="space-y-3">
              <input
                type="text"
                value={signInUsername}
                onChange={(e) => setSignInUsername(e.target.value)}
                placeholder="Username"
                required
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <input
                type="email"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                placeholder="Email"
                required
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <input
                type="password"
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-yellow-400 py-2.5 text-sm font-semibold text-slate-950 hover:bg-yellow-300 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
              <button
                type="button"
                className="w-full py-1.5 text-xs text-blue-200/70 hover:text-white"
                onClick={() => setShowSignIn(false)}
              >
                Cancel
              </button>
            </form>
            <p className="mt-3 text-center text-xs text-blue-200/75">
              New to LayerForge?{' '}
              <button
                type="button"
                className="text-yellow-400 hover:underline"
                onClick={() => {
                  setAuthError('');
                  setShowSignIn(false);
                  setShowSignUp(true);
                }}
              >
                Create Account
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Sign Up Modal */}
      {showSignUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040a17]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-xl border border-blue-400/25 bg-[#0d1c3d] p-6 text-white shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-1">Create Account</h2>
            <p className="text-xs text-blue-200/75 mb-4">Set up your LayerForge shipping and billing profile.</p>
            {authError && (
              <p className="mb-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {authError}
              </p>
            )}
            <form onSubmit={handleSignUp} className="space-y-3">
              <input
                type="text"
                value={signUpUsername}
                onChange={(e) => setSignUpUsername(e.target.value)}
                placeholder="Username"
                required
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <input
                type="email"
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
                placeholder="Email"
                required
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <input
                type="password"
                value={signUpPassword}
                onChange={(e) => setSignUpPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                required
                minLength={6}
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <input
                type="text"
                value={signUpHome}
                onChange={(e) => setSignUpHome(e.target.value)}
                placeholder="Street / Unit No."
                required
                className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={signUpCity}
                  onChange={(e) => setSignUpCity(e.target.value)}
                  placeholder="City"
                  required
                  className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
                />
                <input
                  type="text"
                  value={signUpState}
                  onChange={(e) => setSignUpState(e.target.value)}
                  placeholder="State"
                  required
                  className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={signUpCountry}
                  onChange={(e) => setSignUpCountry(e.target.value)}
                  placeholder="Country"
                  required
                  className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
                />
                <input
                  type="text"
                  value={signUpPincode}
                  onChange={(e) => setSignUpPincode(e.target.value)}
                  placeholder="Pincode"
                  required
                  className="w-full rounded-lg border border-blue-400/20 bg-[#071126] px-3.5 py-2 text-sm text-white placeholder-slate-400 focus:border-yellow-400/70 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-yellow-400 py-2.5 text-sm font-semibold text-slate-950 hover:bg-yellow-300 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Creating account...' : 'Create Account'}
              </button>
              <button
                type="button"
                className="w-full py-1.5 text-xs text-blue-200/70 hover:text-white"
                onClick={() => setShowSignUp(false)}
              >
                Cancel
              </button>
            </form>
            <p className="mt-3 text-center text-xs text-blue-200/75">
              Already have an account?{' '}
              <button
                type="button"
                className="text-yellow-400 hover:underline"
                onClick={() => {
                  setAuthError('');
                  setShowSignUp(false);
                  setShowSignIn(true);
                }}
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-blue-400/20 bg-[#071126]/95 backdrop-blur-md px-2 py-2"
        aria-label="Mobile navigation"
      >
        <div className="flex items-center justify-around">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  isActive ? 'text-yellow-300 bg-blue-500/15' : 'text-blue-200/80'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
