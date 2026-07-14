import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Loader2, Mail, Lock, User, Phone, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [phoneError, setPhoneError] = useState('');
  const [isValidPhone, setIsValidPhone] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const { register } = useAuth();
  const navigate = useNavigate();

  const validatePhone = (value) => {
    if (!value) {
      setPhoneError('Phone number is required.');
      setIsValidPhone(false);
      return false;
    }
    if (!/^\d+$/.test(value)) {
      setPhoneError('Only numeric digits are allowed.');
      setIsValidPhone(false);
      return false;
    }
    if (value.length !== 10) {
      setPhoneError('Phone number must contain exactly 10 digits.');
      setIsValidPhone(false);
      return false;
    }
    if (!/^[6-9]/.test(value)) {
      setPhoneError('Phone number must start with 6, 7, 8, or 9.');
      setIsValidPhone(false);
      return false;
    }
    setPhoneError('');
    setIsValidPhone(true);
    return true;
  };

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData({ ...formData, [id]: value });
    
    if (id === 'phone') {
      validatePhone(value);
    }
  };

  const isFormValid = () => {
    return (
      formData.full_name.trim() !== '' &&
      formData.email.trim() !== '' &&
      isValidPhone &&
      formData.password.length >= 8
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid()) return;

    setLoading(true);
    
    try {
      await register(formData);
      toast.success('Account created successfully!');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || error.response?.data?.detail || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="glass-card w-full max-w-md animate-slide-up p-8">
        <div className="mb-8 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-primary-500" />
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white">Create an account</h2>
          <p className="mt-2 text-sm text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary-400 hover:text-primary-300">
              Sign in
            </Link>
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="input-label" htmlFor="full_name">Full Name</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <User className="h-5 w-5 text-slate-500" />
              </div>
              <input
                id="full_name"
                type="text"
                required
                className="input pl-10"
                placeholder="John Doe"
                value={formData.full_name}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label className="input-label" htmlFor="email">Email address</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-5 w-5 text-slate-500" />
              </div>
              <input
                id="email"
                type="email"
                required
                className="input pl-10"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label className="input-label" htmlFor="phone">Phone Number</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                {isValidPhone ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : (
                  <Phone className="h-5 w-5 text-slate-500" />
                )}
              </div>
              <input
                id="phone"
                type="tel"
                required
                className={`input pl-10 ${phoneError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''} ${isValidPhone ? 'border-green-500 focus:border-green-500 focus:ring-green-500' : ''}`}
                placeholder="9876543210"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
            {phoneError && (
              <p className="mt-1 text-sm text-red-500">{phoneError}</p>
            )}
          </div>

          <div>
            <label className="input-label" htmlFor="password">Password</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-slate-500" />
              </div>
              <input
                id="password"
                type="password"
                required
                className="input pl-10"
                placeholder="••••••••"
                minLength={8}
                value={formData.password}
                onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !isFormValid()}
            className="btn btn-primary w-full mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
