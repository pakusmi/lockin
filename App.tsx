import React, { useState, useEffect } from 'react';
import { 
  Phone, 
  MapPin, 
  Clock, 
  Calendar, 
  MessageCircle, 
  ChevronRight, 
  Stethoscope, 
  User, 
  Menu,
  X,
  HeartPulse,
  Activity,
  ShieldCheck,
  LogOut,
  Mail,
  Lock,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { CLINIC_DATA } from './constants';
import { getClinicInfo } from './services/clinicInfo';
import { auth } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendEmailVerification,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [clinicInfo, setClinicInfo] = useState<string>('');
  const [loadingInfo, setLoadingInfo] = useState(true);
  
  // Auth State
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && !currentUser.emailVerified) {
        // We keep the user object if we are in the verification flow
        // so we can call sendEmailVerification again if needed.
        setUser(currentUser);
        setVerificationEmail(currentUser.email || '');
      } else {
        setUser(currentUser);
        if (currentUser?.emailVerified) {
          setVerificationSent(false);
        }
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    async function fetchInfo() {
      try {
        const info = await getClinicInfo();
        setClinicInfo(info || '');
      } catch (error) {
        console.error("Failed to fetch clinic info:", error);
      } finally {
        setLoadingInfo(false);
      }
    }
    fetchInfo();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    try {
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        await sendEmailVerification(userCredential.user);
        setVerificationEmail(email);
        setVerificationSent(true);
      } else {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        if (!userCredential.user.emailVerified) {
          setVerificationEmail(email);
          setVerificationSent(true);
          // We don't sign out here anymore, we let the UI block them
        } else {
          setIsAuthOpen(false); // Close drawer on success
        }
      }
    } catch (error: any) {
      console.error("Auth error:", error.code, error.message);
      if (isSignUp) {
        if (error.code === 'auth/email-already-in-use') {
          setAuthError("User already exists. Please sign in");
        } else {
          setAuthError(error.message);
        }
      } else {
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
          setAuthError("Email or password is incorrect");
        } else {
          setAuthError(error.message);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setVerificationSent(false);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setResending(true);
    setResendMessage('');
    try {
      await sendEmailVerification(auth.currentUser);
      setResendMessage('Verification email resent! Please check your inbox.');
    } catch (error: any) {
      console.error("Resend error:", error);
      setResendMessage('Failed to resend. Please try again later.');
    } finally {
      setResending(false);
    }
  };

  const handleWhatsAppAppointment = () => {
    const message = encodeURIComponent("Hello Aashia Clinic, I would like to book an appointment.");
    window.open(`https://wa.me/${CLINIC_DATA.whatsapp}?text=${message}`, '_blank');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 relative overflow-x-hidden">
      {/* Auth Side Drawer */}
      <AnimatePresence>
        {isAuthOpen && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAuthOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
            />
            
            {/* Drawer */}
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-[70] overflow-y-auto"
            >
              <div className="p-8 md:p-10">
                <div className="flex justify-between items-center mb-10">
                  <div className="bg-emerald-600 p-2.5 rounded-xl">
                    <HeartPulse className="text-white w-6 h-6" />
                  </div>
                  <button 
                    onClick={() => setIsAuthOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>

                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {verificationSent ? 'Verify your email' : (isSignUp ? 'Create your account' : 'Welcome back')}
                  </h2>
                  <p className="text-slate-500 text-sm mt-1">
                    {verificationSent 
                      ? `We have sent you a verification email to ${verificationEmail}. Please verify it and log in.`
                      : (isSignUp ? 'Join Aashia Clinic today' : 'Sign in to access your dashboard')}
                  </p>
                </div>

                {verificationSent || (user && !user.emailVerified) ? (
                  <div className="space-y-6">
                    <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 flex items-center gap-4">
                      <div className="bg-emerald-600 p-2 rounded-lg shrink-0">
                        <Mail className="text-white w-5 h-5" />
                      </div>
                      <p className="text-sm text-emerald-800 font-medium">
                        Check your inbox and click the verification link to activate your account.
                      </p>
                    </div>

                    <div className="text-center space-y-4">
                      <p className="text-xs text-slate-500 italic">
                        Don't see the email? Check your spam folder or try resending.
                      </p>
                      
                      {resendMessage && (
                        <p className={`text-xs font-bold ${resendMessage.includes('Failed') ? 'text-red-500' : 'text-emerald-600'}`}>
                          {resendMessage}
                        </p>
                      )}

                      <button 
                        onClick={handleResendVerification}
                        disabled={resending}
                        className="text-sm font-bold text-emerald-600 hover:text-emerald-700 transition-colors flex items-center justify-center gap-2 mx-auto disabled:opacity-50"
                      >
                        {resending && <Loader2 className="w-4 h-4 animate-spin" />}
                        Resend Verification Email
                      </button>
                    </div>

                    <button 
                      onClick={handleLogout}
                      className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2"
                    >
                      Back to Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleAuth} className="space-y-5">
                    {isSignUp && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Username</label>
                        <div className="relative">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input 
                            type="text" 
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="usmi_edit"
                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                          />
                        </div>
                      </motion.div>
                    )}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input 
                          type="email" 
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input 
                          type="password" 
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                        />
                      </div>
                    </div>

                    {authError && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="bg-red-50 text-red-600 text-sm p-4 rounded-xl border border-red-100 font-medium"
                      >
                        {authError}
                      </motion.div>
                    )}

                    <button 
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-70 flex items-center justify-center gap-2"
                    >
                      {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                      {isSignUp ? 'Create Account' : 'Sign In'}
                    </button>
                  </form>
                )}

                {!(verificationSent || (user && !user.emailVerified)) && (
                  <div className="mt-8 text-center">
                    <button 
                      onClick={() => {
                        setIsSignUp(!isSignUp);
                        setAuthError('');
                      }}
                      className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors"
                    >
                      {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-emerald-600 p-2 rounded-lg">
                <HeartPulse className="text-white w-6 h-6" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">{CLINIC_DATA.name}</span>
            </div>
            
            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-8">
              {user && user.emailVerified && (
                <span className="text-sm font-bold text-emerald-600">
                  Hello, {user.displayName || user.email?.split('@')[0] || 'User'}!
                </span>
              )}
              <a href="#about" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">About</a>
              <a href="#services" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Services</a>
              <a href="#timings" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Timings</a>
              <a href="#location" className="text-sm font-medium text-slate-600 hover:text-emerald-600 transition-colors">Location</a>
              
              {user ? (
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-slate-600 hover:text-red-600 transition-colors font-medium text-sm"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              ) : (
                <button 
                  onClick={() => setIsAuthOpen(true)}
                  className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 transition-colors font-bold text-sm"
                >
                  <User className="w-4 h-4" />
                  Sign In
                </button>
              )}

              <button 
                onClick={handleWhatsAppAppointment}
                className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2 rounded-full font-medium hover:bg-emerald-700 transition-all shadow-md shadow-emerald-200"
              >
                <MessageCircle className="w-4 h-4" />
                Book Appointment
              </button>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-slate-600">
                {isMenuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-4 shadow-xl"
            >
              {user && user.emailVerified && (
                <div className="px-2 py-2 border-b border-slate-100">
                  <p className="text-sm font-bold text-emerald-600">Hello, {user.displayName || user.email?.split('@')[0] || 'User'}!</p>
                </div>
              )}
              <a href="#about" onClick={() => setIsMenuOpen(false)} className="block text-lg font-medium text-slate-700">About</a>
              <a href="#services" onClick={() => setIsMenuOpen(false)} className="block text-lg font-medium text-slate-700">Services</a>
              <a href="#timings" onClick={() => setIsMenuOpen(false)} className="block text-lg font-medium text-slate-700">Timings</a>
              <a href="#location" onClick={() => setIsMenuOpen(false)} className="block text-lg font-medium text-slate-700">Location</a>
              
              {user ? (
                <button 
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex justify-center items-center gap-2 bg-slate-100 text-slate-700 px-5 py-3 rounded-xl font-medium"
                >
                  <LogOut className="w-5 h-5" />
                  Logout
                </button>
              ) : (
                <button 
                  onClick={() => {
                    setIsAuthOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex justify-center items-center gap-2 bg-emerald-50 text-emerald-600 px-5 py-3 rounded-xl font-bold"
                >
                  <User className="w-5 h-5" />
                  Sign In
                </button>
              )}

              <button 
                onClick={handleWhatsAppAppointment}
                className="w-full flex justify-center items-center gap-2 bg-emerald-600 text-white px-5 py-3 rounded-xl font-medium"
              >
                <MessageCircle className="w-5 h-5" />
                Book Appointment
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative py-20 overflow-hidden">
          <div className="absolute top-0 right-0 -z-10 w-1/2 h-full bg-emerald-50/50 rounded-l-[100px]" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
              >
                <span className="inline-block px-4 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-wider mb-6">
                  Trusted Healthcare in Karachi
                </span>
                <h1 className="text-5xl md:text-6xl font-bold text-slate-900 leading-[1.1] mb-6">
                  Your Health is Our <span className="text-emerald-600">Priority</span>
                </h1>
                <p className="text-lg text-slate-600 mb-8 max-w-lg">
                  Professional medical care with a personal touch. Aashia Clinic provides comprehensive healthcare services for you and your family in the heart of Karachi.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={handleWhatsAppAppointment}
                    className="flex items-center gap-2 bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 group"
                  >
                    Book via WhatsApp
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                  <a 
                    href={`tel:${CLINIC_DATA.phone}`}
                    className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-8 py-4 rounded-2xl font-bold hover:bg-slate-50 transition-all"
                  >
                    <Phone className="w-5 h-5 text-emerald-600" />
                    {CLINIC_DATA.phone}
                  </a>
                </div>
                
                <div className="mt-12 flex items-center gap-8">
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold text-slate-900">10+</span>
                    <span className="text-sm text-slate-500">Years Experience</span>
                  </div>
                  <div className="w-px h-10 bg-slate-200" />
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold text-slate-900">5k+</span>
                    <span className="text-sm text-slate-500">Happy Patients</span>
                  </div>
                </div>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="relative"
              >
                <div className="aspect-square rounded-[40px] overflow-hidden shadow-2xl">
                  <img 
                    src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&q=80&w=1000" 
                    alt="Clinic Interior" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-3xl shadow-xl border border-slate-100 max-w-[200px]">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-emerald-100 p-2 rounded-lg">
                      <ShieldCheck className="text-emerald-600 w-5 h-5" />
                    </div>
                    <span className="font-bold text-slate-900">Certified</span>
                  </div>
                  <p className="text-xs text-slate-500">Professional healthcare standards maintained daily.</p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* About Section (AI Generated Content) */}
        <section id="about" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">About Aashia Clinic</h2>
              <div className="w-20 h-1.5 bg-emerald-600 mx-auto rounded-full" />
            </div>
            
            <div className="prose prose-slate max-w-4xl mx-auto">
              {loadingInfo ? (
                <div className="flex flex-col items-center gap-4 py-12">
                  <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-500 animate-pulse">Gathering clinic information...</p>
                </div>
              ) : (
                <div className="bg-slate-50 p-8 md:p-12 rounded-[32px] border border-slate-100 shadow-sm">
                  <ReactMarkdown>{clinicInfo}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="py-24 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
              <div className="max-w-xl">
                <h2 className="text-4xl font-bold text-slate-900 mb-4 text-left">Our Specializations</h2>
                <p className="text-slate-600 text-left">We provide a wide range of medical services to ensure the well-being of our community.</p>
              </div>
              <button className="text-emerald-600 font-bold flex items-center gap-2 hover:gap-3 transition-all">
                View all services <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                { title: "General Consultation", icon: Stethoscope, desc: "Expert medical advice for all your health concerns." },
                { title: "Family Medicine", icon: Activity, desc: "Comprehensive care for patients of all ages." },
                { title: "Emergency Care", icon: HeartPulse, desc: "Immediate attention for urgent medical situations." },
                { title: "Vaccinations", icon: ShieldCheck, desc: "Essential immunizations for children and adults." },
                { title: "Health Checkups", icon: Activity, desc: "Routine screenings to maintain optimal health." },
                { title: "Specialist Referrals", icon: User, desc: "Connecting you with the right experts when needed." },
              ].map((service, i) => (
                <motion.div 
                  key={i}
                  whileHover={{ y: -5 }}
                  className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="bg-emerald-50 w-14 h-14 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
                    <service.icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">{service.title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{service.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Timings Section */}
        <section id="timings" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-4xl font-bold text-slate-900 mb-6">Clinic Timings</h2>
                <p className="text-slate-600 mb-10">We are available throughout the week to serve your medical needs. Please check our availability below.</p>
                
                <div className="space-y-4">
                  {CLINIC_DATA.timings.map((t, i) => (
                    <div key={i} className="flex justify-between items-center p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-emerald-600" />
                        <span className="font-bold text-slate-700">{t.day}</span>
                      </div>
                      <span className="text-slate-600 font-medium">{t.hours}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="bg-slate-900 rounded-[40px] p-10 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-600/20 blur-[100px] -mr-32 -mt-32" />
                <Calendar className="w-16 h-16 text-emerald-500 mb-8" />
                <h3 className="text-3xl font-bold mb-4">Book Your Visit</h3>
                <p className="text-slate-400 mb-8 leading-relaxed">
                  Avoid long waiting times by booking your appointment in advance. Simply click the button below to connect with us on WhatsApp.
                </p>
                <button 
                  onClick={handleWhatsAppAppointment}
                  className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-3"
                >
                  <MessageCircle className="w-6 h-6" />
                  Schedule Now
                </button>
                <p className="mt-6 text-center text-sm text-slate-500">
                  Response time: Usually within 15 minutes
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Location Section */}
        <section id="location" className="py-24 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-slate-900 mb-4">Find Us</h2>
              <p className="text-slate-600">Located conveniently in Garden West Area, Karachi.</p>
            </div>
            
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="bg-emerald-50 w-12 h-12 rounded-xl flex items-center justify-center text-emerald-600 mb-6">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-slate-900 mb-2">Address</h4>
                  <p className="text-slate-500 text-sm leading-relaxed mb-4">{CLINIC_DATA.address}</p>
                  <p className="text-xs font-mono text-slate-400">Plus Code: {CLINIC_DATA.plusCode}</p>
                </div>
                
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="bg-emerald-50 w-12 h-12 rounded-xl flex items-center justify-center text-emerald-600 mb-6">
                    <Phone className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-slate-900 mb-2">Contact</h4>
                  <p className="text-slate-500 text-sm leading-relaxed">{CLINIC_DATA.phone}</p>
                </div>
                
                <a 
                  href={CLINIC_DATA.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-center hover:bg-slate-800 transition-all"
                >
                  Open in Google Maps
                </a>
              </div>
              
              <div className="lg:col-span-2 bg-white p-4 rounded-[40px] border border-slate-100 shadow-sm h-[500px] flex items-center justify-center bg-slate-50/50">
                <div className="text-center">
                  <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center text-emerald-600 mb-4 mx-auto">
                    <MapPin className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Interactive Map</h3>
                  <p className="text-slate-500">Coming Soon</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-emerald-600 p-2 rounded-lg">
                  <HeartPulse className="text-white w-6 h-6" />
                </div>
                <span className="text-2xl font-bold tracking-tight text-white">{CLINIC_DATA.name}</span>
              </div>
              <p className="max-w-sm mb-8 leading-relaxed">
                Providing quality healthcare services to the Karachi community. Our mission is to ensure every patient receives the best medical attention.
              </p>
              <div className="flex gap-4">
                {/* Social icons could go here */}
              </div>
            </div>
            
            <div>
              <h4 className="text-white font-bold mb-6">Quick Links</h4>
              <ul className="space-y-4 text-sm">
                <li><a href="#about" className="hover:text-emerald-500 transition-colors">About Us</a></li>
                <li><a href="#services" className="hover:text-emerald-500 transition-colors">Our Services</a></li>
                <li><a href="#timings" className="hover:text-emerald-500 transition-colors">Clinic Timings</a></li>
                <li><a href="#location" className="hover:text-emerald-500 transition-colors">Find Location</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-white font-bold mb-6">Contact Us</h4>
              <ul className="space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-emerald-500 shrink-0" />
                  <span>{CLINIC_DATA.address}</span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-emerald-500 shrink-0" />
                  <span>{CLINIC_DATA.phone}</span>
                </li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
            <p>© 2026 {CLINIC_DATA.name}. All rights reserved.</p>
            <div className="flex gap-8">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
