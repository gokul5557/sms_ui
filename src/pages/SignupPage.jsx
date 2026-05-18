import React, { useState } from 'react';
import { Mail, Lock, User, Building2, Phone, ShieldCheck, Sparkles, ArrowRight, Eye, EyeOff } from 'lucide-react';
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

const SignupPage = () => {
  const [step, setStep] = useState(1); 
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [details, setDetails] = useState({
    fullName: '',
    organization: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const [planType, setPlanType] = useState('Prepaid');
  const [selectedMfa, setSelectedMfa] = useState(['Email']);
  const [showPassword, setShowPassword] = useState(false);
  const [acceptPolicy, setAcceptPolicy] = useState(false);

  const handleToggleMfa = (type) => {
    if (selectedMfa.includes(type)) {
      if (selectedMfa.length > 1) {
        setSelectedMfa(prev => prev.filter(t => t !== type));
      } else {
        toast.error('At least one MFA verification method must remain selected.');
      }
    } else {
      setSelectedMfa(prev => [...prev, type]);
    }
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/method/sms.sms.signup.api.send_otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok) setStep(2);
      else setError(data.message || 'Failed to send OTP');
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/method/sms.sms.signup.api.verify_otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      });
      const data = await res.json();
      if (res.ok) setStep(3);
      else setError(data.message || 'Invalid OTP');
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSignup = async (e) => {
    e.preventDefault();
    if (!acceptPolicy) {
      setError('You must accept the Terms of Service and Privacy Policy.');
      return;
    }
    if (details.password !== details.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (details.phone.length !== 10) {
      setError('Phone number must contain exactly 10 digits after +91.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/method/sms.sms.signup.api.complete_signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password: details.password,
          full_name: details.fullName,
          organization: details.organization,
          phone_number: '+91' + details.phone,
          plan_type: planType,
          mfa_types: JSON.stringify(selectedMfa)
        })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Signup Complete! You can now log in.');
        navigate('/login');
      } else setError(getFrappeError(data, 'Signup failed'));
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
      <div className="auth-banner" style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(79,70,229,0.05))', borderLeft: 'none', borderRight: '1px solid var(--border)' }}>
        <div className="auth-banner-content animate-in delay-300">
          <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', display: 'inline-block', marginBottom: '2rem' }}>
            <Sparkles size={48} color="var(--primary)" />
          </div>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '1rem', letterSpacing: '-0.025em', background: 'linear-gradient(to right, #fff, #a1a1aa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Join SMS Pro
          </h1>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-muted)', maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>
            Set up your account in minutes. Gain access to powerful campaign tools and detailed analytics today.
          </p>
        </div>
      </div>

      <div className="auth-container">
        <div className="glass-card animate-in" style={{ padding: '3rem 2.5rem', width: '100%', maxWidth: step === 3 ? '520px' : '420px' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.025em' }}>
              {step === 1 ? 'Create an Account' : step === 2 ? 'Verify Email' : 'Finalize Details'}
            </h2>
            <p style={{ color: 'var(--text-muted)' }}>
              {step === 1 ? 'Enter your email to get started' : 
               step === 2 ? `Enter the 6-digit code sent to ${email}` : 
               'Tell us more about yourself to finish setup'}
            </p>
          </div>

          {error && (
            <div className="animate-in" style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ff5c5c', borderRadius: '0.75rem', marginBottom: '1.5rem', fontSize: '0.875rem', textAlign: 'center' }}>
              {error}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleSendOTP} className="animate-in delay-100">
              <div className="input-group">
                <label>Email Address</label>
                <div className="input-icon-wrapper">
                  <input 
                    type="email" 
                    placeholder="name@company.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <Mail size={18} />
                </div>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', padding: '1rem' }} disabled={loading}>
                {loading ? 'Sending...' : (
                  <>Continue <ArrowRight size={18} /></>
                )}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOTP} className="animate-in delay-100">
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
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
              <button type="button" className="btn" style={{ width: '100%', background: 'transparent', color: 'var(--text-muted)', marginTop: '0.5rem' }} onClick={() => setStep(1)}>
                Use a different email
              </button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleCompleteSignup} className="animate-in delay-100">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div className="input-group">
                  <label>Full Name</label>
                  <div className="input-icon-wrapper">
                    <input 
                      type="text" 
                      placeholder="John Doe" 
                      value={details.fullName}
                      onChange={(e) => setDetails({...details, fullName: e.target.value})}
                      required
                    />
                    <User size={18} />
                  </div>
                </div>
                <div className="input-group">
                  <label>Organization</label>
                  <div className="input-icon-wrapper">
                    <input 
                      type="text" 
                      placeholder="Acme Inc." 
                      value={details.organization}
                      onChange={(e) => setDetails({...details, organization: e.target.value})}
                      required
                    />
                    <Building2 size={18} />
                  </div>
                </div>
              </div>

                <div className="input-group">
                  <label>Phone Number</label>
                  <div style={{ display: 'flex', background: 'rgba(9, 9, 11, 0.5)', border: '1px solid var(--border)', borderRadius: '0.75rem', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '0 1rem', background: 'rgba(255,255,255,0.05)', borderRight: '1px solid var(--border)', color: 'var(--text-main)', fontWeight: 500 }}>
                      <span style={{ marginRight: '0.5rem', fontSize: '1.25rem' }}>🇮🇳</span> +91
                    </div>
                    <input 
                      type="tel" 
                      placeholder="82204 42111" 
                      required 
                      value={details.phone}
                      onChange={(e) => {
                        let val = e.target.value.replace(/[^\d]/g, '');
                        if (val.startsWith('91') && val.length > 10) val = val.substring(2);
                        setDetails({...details, phone: val});
                      }}
                      style={{ border: 'none', background: 'transparent', borderRadius: 0, padding: '0.875rem 1rem', flex: 1, color: 'white', fontSize: '1rem', outline: 'none' }}
                    />
                  </div>
                </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div className="input-group" style={{ margin: 0 }}>
                  <label>Plan Type *</label>
                  <select
                    value={planType}
                    onChange={(e) => setPlanType(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      background: 'rgba(9, 9, 11, 0.5)',
                      border: '1px solid var(--border)',
                      borderRadius: '0.75rem',
                      color: 'white',
                      fontSize: '0.95rem',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="Prepaid" style={{ background: '#18181b', color: 'white' }}>Prepaid</option>
                    <option value="Postpaid" style={{ background: '#18181b', color: 'white' }}>Postpaid</option>
                  </select>
                </div>
                <div className="input-group" style={{ margin: 0 }}>
                  <label>MFA Verification (Select both if needed) *</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleToggleMfa('Email')}
                      style={{
                        flex: 1,
                        padding: '0.75rem 0.5rem',
                        background: selectedMfa.includes('Email') ? 'var(--primary-light)' : 'rgba(255,255,255,0.02)',
                        border: '1px solid',
                        borderColor: selectedMfa.includes('Email') ? 'var(--primary)' : 'var(--border)',
                        borderRadius: '0.75rem',
                        color: selectedMfa.includes('Email') ? 'var(--primary)' : 'var(--text-main)',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.375rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedMfa.includes('Email')} 
                        readOnly 
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }} 
                      />
                      Email
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleMfa('TOTP')}
                      style={{
                        flex: 1,
                        padding: '0.75rem 0.5rem',
                        background: selectedMfa.includes('TOTP') ? 'var(--primary-light)' : 'rgba(255,255,255,0.02)',
                        border: '1px solid',
                        borderColor: selectedMfa.includes('TOTP') ? 'var(--primary)' : 'var(--border)',
                        borderRadius: '0.75rem',
                        color: selectedMfa.includes('TOTP') ? 'var(--primary)' : 'var(--text-main)',
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.375rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedMfa.includes('TOTP')} 
                        readOnly 
                        style={{ accentColor: 'var(--primary)', cursor: 'pointer' }} 
                      />
                      TOTP
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div className="input-group" style={{ width: '100%' }}>
                  <label>Password</label>
                  <div className="input-icon-wrapper" style={{ position: 'relative', width: '100%' }}>
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      placeholder="••••••••" 
                      value={details.password}
                      onChange={(e) => setDetails({...details, password: e.target.value})}
                      required
                      style={{ paddingRight: '2.75rem', width: '100%' }}
                    />
                    <Lock size={18} />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '1rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        outline: 'none',
                        zIndex: 10
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="input-group" style={{ width: '100%' }}>
                  <label>Confirm Password</label>
                  <div className="input-icon-wrapper" style={{ position: 'relative', width: '100%' }}>
                    <input 
                      type="password" 
                      placeholder="••••••••" 
                      value={details.confirmPassword}
                      onChange={(e) => setDetails({...details, confirmPassword: e.target.value})}
                      required
                      style={{ width: '100%' }}
                    />
                    <Lock size={18} />
                  </div>
                </div>
              </div>

              {/* Policy Checkbox Acceptance */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'flex-start', 
                gap: '0.75rem', 
                margin: '1.25rem 0 0.5rem 0', 
                textAlign: 'left',
                background: 'rgba(255,255,255,0.01)',
                border: '1px solid rgba(255,255,255,0.04)',
                padding: '0.875rem 1rem',
                borderRadius: '0.75rem'
              }}>
                <input 
                  type="checkbox" 
                  id="acceptPolicy"
                  required
                  checked={acceptPolicy}
                  onChange={(e) => setAcceptPolicy(e.target.checked)}
                  style={{ 
                    marginTop: '0.2rem',
                    accentColor: 'var(--primary)',
                    width: '16px',
                    height: '16px',
                    cursor: 'pointer'
                  }}
                />
                <label 
                  htmlFor="acceptPolicy" 
                  style={{ 
                    fontSize: '0.825rem', 
                    color: 'var(--text-muted)', 
                    cursor: 'pointer',
                    lineHeight: '1.4',
                    userSelect: 'none'
                  }}
                >
                  I read and agree to the <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Terms of Service</span> and <span style={{ color: 'var(--primary)', fontWeight: 600 }}>Privacy Policy</span>.
                </label>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', padding: '1rem' }} disabled={loading}>
                {loading ? 'Creating Account...' : 'Finish Setup'}
              </button>
            </form>
          )}

          <p className="animate-in delay-200" style={{ textAlign: 'center', marginTop: '2.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Log in</Link>
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default SignupPage;
