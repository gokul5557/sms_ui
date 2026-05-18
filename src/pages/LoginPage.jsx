import React, { useState } from 'react';
import { Mail, Lock, LogIn, ShieldCheck, User, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';

const pageVariants = {
  initial: { opacity: 0 },
  in: { opacity: 1 },
  out: { opacity: 0 }
};

const pageTransition = {
  duration: 0.3,
  ease: 'easeInOut'
};

const LoginPage = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [creds, setCreds] = useState({ username: '', password: '' });
  const [otp, setOtp] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/method/sms.sms.signin.api.login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usr: creds.username, pwd: creds.password })
      });
      const data = await res.json();
      
      if (res.ok) {
        if (data.message?.mfa_required || data.message?.message === 'MFA required') {
          setStep(2);
        } else {
          toast.success("Logged in successfully!");
          navigate("/dashboard");
        }
      } else {
        setError(getFrappeError(data, 'Invalid credentials'));
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/method/sms.sms.signin.api.verify_mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usr: creds.username, otp })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Logged in successfully!");
        navigate("/dashboard");
      } else {
        setError(getFrappeError(data, 'Invalid OTP'));
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      className="auth-layout"
      initial="initial"
      animate="in"
      exit="out"
      variants={pageVariants}
      transition={pageTransition}
    >
      <div className="auth-container">
        <div className="glass-card animate-in" style={{ padding: '3rem 2.5rem', width: '100%', maxWidth: '420px' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={{ display: 'inline-flex', padding: '1rem', background: 'var(--primary-light)', borderRadius: '1rem', marginBottom: '1.5rem' }}>
              <Sparkles size={32} color="var(--primary)" />
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.025em' }}>
              {step === 1 ? 'Welcome Back' : 'Verify Identity'}
            </h2>
            <p style={{ color: 'var(--text-muted)' }}>
              {step === 1 ? 'Enter your details to access your account' : `Enter the verification code sent to your email`}
            </p>
          </div>

          {error && (
            <div className="animate-in" style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ff5c5c', borderRadius: '0.75rem', marginBottom: '1.5rem', fontSize: '0.875rem', textAlign: 'center' }}>
              {error}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleLogin} className="animate-in delay-100">
              <div className="input-group">
                <label>Username or Email</label>
                <div className="input-icon-wrapper">
                  <input 
                    type="text" 
                    placeholder="name@company.com" 
                    value={creds.username}
                    onChange={(e) => setCreds({...creds, username: e.target.value})}
                    required
                  />
                  <User size={18} />
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                <label>Password</label>
                <div className="input-icon-wrapper">
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    value={creds.password}
                    onChange={(e) => setCreds({...creds, password: e.target.value})}
                    required
                  />
                  <Lock size={18} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', fontSize: '0.875rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" style={{ width: '1rem', height: '1rem', accentColor: 'var(--primary)' }} />
                  <span style={{ color: 'var(--text-muted)' }}>Remember me</span>
                </label>
                <a href="#" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 500, transition: 'color 0.2s' }}>Forgot password?</a>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', padding: '1rem' }} disabled={loading}>
                {loading ? 'Authenticating...' : (
                  <>
                    Sign In <LogIn size={18} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyMFA} className="animate-in delay-100">
              <div className="input-group">
                <label>Verification Code</label>
                <div className="input-icon-wrapper">
                  <input 
                    type="text" 
                    placeholder="000000" 
                    maxLength={6}
                    style={{ textAlign: 'center', letterSpacing: '0.75rem', fontWeight: 700, fontSize: '1.25rem' }} 
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                  <ShieldCheck size={20} style={{ left: '1.5rem' }} />
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', padding: '1rem' }} disabled={loading}>
                {loading ? 'Verifying...' : 'Complete Login'}
              </button>
              <button type="button" className="btn" style={{ width: '100%', background: 'transparent', color: 'var(--text-muted)', marginTop: '0.5rem' }} onClick={() => setStep(1)}>
                Back to login
              </button>
            </form>
          )}

          <p className="animate-in delay-200" style={{ textAlign: 'center', marginTop: '2.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Don't have an account? <Link to="/signup" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Sign up for free</Link>
          </p>
        </div>
      </div>
      
      <div className="auth-banner">
        <div className="auth-banner-content animate-in delay-300">
          <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', display: 'inline-block', marginBottom: '2rem' }}>
            <Sparkles size={48} color="var(--primary)" />
          </div>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1rem', letterSpacing: '-0.025em', background: 'linear-gradient(to right, #fff, #a1a1aa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Next-Gen SMS Pro
          </h1>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-muted)', maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>
            Experience the future of seamless communication. Send, track, and manage SMS campaigns with unprecedented ease.
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default LoginPage;
