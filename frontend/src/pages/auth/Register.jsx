import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/auth.api';
import { isValidEmail, isValidPassword } from '../../utils/validators';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const ROLE_DASHBOARD_MAP = {
  learner: '/learner/dashboard',
  mentor: '/mentor/dashboard',
  admin: '/admin/dashboard',
};

const extractRegistrationError = (err) => {
  const data = err.response?.data;

  if (data) {
    const details = Array.isArray(data.errors)
      ? data.errors
          .map((item) => (typeof item === 'string' ? item : item?.msg || ''))
          .filter(Boolean)
      : [];

    if (details.length > 0) {
      return {
        summary: data.message && data.message !== 'Validation failed' ? data.message : 'Please fix the following validation errors:',
        details,
      };
    }

    if (data.message) {
      return { summary: data.message, details: [] };
    }
  }

  if (!err.response) {
    return {
      summary: 'Unable to reach the server. Please verify the backend is running and try again.',
      details: [],
    };
  }

  return {
    summary: `Registration failed (HTTP ${err.response.status}). Please check your details and try again.`,
    details: [],
  };
};

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'learner',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const fieldName = e.target.name || e.target.id;
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [fieldName]: value }));

    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => ({ ...prev, [fieldName]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    const trimmedFirst = formData.firstName.trim();
    const trimmedLast = formData.lastName.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedFirst) {
      errors.firstName = 'First name is required';
    } else if (trimmedFirst.length > 50) {
      errors.firstName = 'First name cannot exceed 50 characters';
    }

    if (!trimmedLast) {
      errors.lastName = 'Last name is required';
    } else if (trimmedLast.length > 50) {
      errors.lastName = 'Last name cannot exceed 50 characters';
    }

    if (!trimmedEmail) {
      errors.email = 'Email is required';
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (!isValidPassword(formData.password)) {
      errors.password = 'Password must be at least 6 characters';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorDetails([]);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role || 'learner',
      };

      const res = await authApi.register(payload);

      if (res?.success && res?.data?.token && res?.data?.user) {
        login(res.data.token, res.data.user);
        const targetRoute = ROLE_DASHBOARD_MAP[res.data.user.role] || '/learner/dashboard';
        navigate(targetRoute, { replace: true });
      } else {
        setError(res?.message || 'Registration response was incomplete. Please try signing in.');
      }
    } catch (err) {
      const parsed = extractRegistrationError(err);
      setError(parsed.summary);
      setErrorDetails(parsed.details);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200/80 shadow-lg space-y-6">
        <div className="text-center">
          <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-rose-400 flex items-center justify-center text-white font-black text-2xl mx-auto shadow-md">
            W
          </span>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900 tracking-tight">
            Create Your Account
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Join a powerful community of women shaping the future of tech.
          </p>
        </div>

        {(error || errorDetails.length > 0) && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold space-y-1"
          >
            {error && <p>{error}</p>}
            {errorDetails.length > 0 && (
              <ul className="list-disc list-inside space-y-0.5 font-medium">
                {errorDetails.map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              id="firstName"
              name="firstName"
              label="First Name"
              autoComplete="given-name"
              required
              value={formData.firstName}
              onChange={handleChange}
              error={fieldErrors.firstName}
              placeholder="Ada"
            />
            <Input
              id="lastName"
              name="lastName"
              label="Last Name"
              autoComplete="family-name"
              required
              value={formData.lastName}
              onChange={handleChange}
              error={fieldErrors.lastName}
              placeholder="Lovelace"
            />
          </div>

          <Input
            id="email"
            name="email"
            label="Email Address"
            type="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={handleChange}
            error={fieldErrors.email}
            placeholder="ada@example.com"
          />

          <Input
            id="password"
            name="password"
            label="Password (min 6 chars)"
            type="password"
            autoComplete="new-password"
            required
            value={formData.password}
            onChange={handleChange}
            error={fieldErrors.password}
            placeholder="••••••••"
          />

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              I am joining primarily to:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center cursor-pointer transition ${
                  formData.role === 'learner'
                    ? 'border-brand-500 bg-brand-50/50 text-brand-700 font-bold'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="learner"
                  checked={formData.role === 'learner'}
                  onChange={handleChange}
                  className="sr-only"
                />
                <span className="text-xl mb-1">👩‍💻</span>
                <span className="text-xs">Find Mentors (Learner)</span>
              </label>

              <label
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center cursor-pointer transition ${
                  formData.role === 'mentor'
                    ? 'border-brand-500 bg-brand-50/50 text-brand-700 font-bold'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="mentor"
                  checked={formData.role === 'mentor'}
                  onChange={handleChange}
                  className="sr-only"
                />
                <span className="text-xl mb-1">🌟</span>
                <span className="text-xs">Give Mentorship (Mentor)</span>
              </label>
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full mt-2" loading={loading}>
            Create Account
          </Button>
        </form>

        {formData.role === 'mentor' && (
          <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 text-xs text-brand-800 text-center">
            Want to submit your full mentor application (photo, bio, skills, LinkedIn & availability) now?{' '}
            <Link to="/become-a-mentor" className="font-bold underline">
              Use Mentor Application Form →
            </Link>
          </div>
        )}

        <p className="text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-600 hover:text-brand-700">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
