import React, { useState } from 'react';
import { Lock, LogIn, ShieldCheck, User, MessageSquare } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { getFrappeError } from '../utils/error';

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
        body: JSON.stringify({ usr: creds.username, pwd: creds.password }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.message?.mfa_required || data.message?.message === 'MFA required') {
          setStep(2);
        } else {
          toast.success('Signed in successfully');
          navigate('/dashboard');
        }
      } else {
        setError(getFrappeError(data, 'Invalid credentials'));
      }
    } catch {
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
        body: JSON.stringify({ usr: creds.username, otp }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Signed in successfully');
        navigate('/dashboard');
      } else {
        setError(getFrappeError(data, 'Invalid OTP'));
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="auth-layout" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo"><MessageSquare size={22} /></div>
            <h2>{step === 1 ? 'Sign in to your account' : 'Verify your identity'}</h2>
            <p>{step === 1 ? 'Enter your credentials to access the SMS platform' : 'Enter the verification code sent to your email'}</p>
          </div>

          {error && <div className="alert-error">{error}</div>}

          {step === 1 ? (
            <form onSubmit={handleLogin}>
              <div className="input-group">
                <label>Username or Email</label>
                <div className="input-icon-wrapper">
                  <input type="text" placeholder="name@company.com" value={creds.username} onChange={(e) => setCreds({ ...creds, username: e.target.value })} required />
                  <User size={16} />
                </div>
              </div>
              <div className="input-group">
                <label>Password</label>
                <div className="input-icon-wrapper">
                  <input type="password" placeholder="Enter your password" value={creds.password} onChange={(e) => setCreds({ ...creds, password: e.target.value })} required />
                  <Lock size={16} />
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem' }} disabled={loading} type="submit">
                {loading ? 'Signing in...' : <>Sign In <LogIn size={16} /></>}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyMFA}>
              <div className="input-group">
                <label>Verification Code</label>
                <div className="input-icon-wrapper">
                  <input type="text" placeholder="000000" maxLength={6} style={{ textAlign: 'center', letterSpacing: '0.5rem', fontWeight: 600 }} value={otp} onChange={(e) => setOtp(e.target.value)} required />
                  <ShieldCheck size={16} />
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading} type="submit">
                {loading ? 'Verifying...' : 'Complete Sign In'}
              </button>
              <button type="button" className="btn btn-ghost" style={{ width: '100%', marginTop: '0.5rem' }} onClick={() => setStep(1)}>
                Back to sign in
              </button>
            </form>
          )}

          <p className="auth-footer">
            Don&apos;t have an account? <Link to="/signup">Create an account</Link>
          </p>
        </div>
      </div>

      <div className="auth-banner">
        <div className="auth-banner-content">
          <h1>Enterprise SMS Management</h1>
          <p>Send, schedule, and track bulk SMS campaigns with a reliable platform built for business communication.</p>
        </div>
      </div>
    </motion.div>
  );
};

export default LoginPage;
