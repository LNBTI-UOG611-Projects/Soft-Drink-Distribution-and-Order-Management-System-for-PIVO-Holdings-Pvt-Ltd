
import { useState } from 'react';
import { FaEnvelope } from 'react-icons/fa';

import pivoLogo from '../assets/pivo-logo.png';
import heroImage from '../assets/pivo-product-poster-preview.png';
import FormInput from '../components/auth/FormInput';
import PasswordInput from '../components/auth/PasswordInput';
import apiClient from '../services/apiClient';

import './Login.css';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('info');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errors, setErrors] = useState({
    email: '',
    password: '',
  });

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    setErrors((previousErrors) => ({
      ...previousErrors,
      email: '',
    }));
    setFeedback('');
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
    setErrors((previousErrors) => ({
      ...previousErrors,
      password: '',
    }));
    setFeedback('');
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    const newErrors = {
      email: '',
      password: '',
    };

    const trimmedEmail = email.trim();

    // Client-side validation
    if (!trimmedEmail) {
      newErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password.trim()) {
      newErrors.password = 'Password is required.';
    }

    setErrors(newErrors);
    setFeedback('');

    if (newErrors.email || newErrors.password) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 1: Initialize Sanctum CSRF protection
      await apiClient.get('/sanctum/csrf-cookie');

      // Step 2: Authenticate with Laravel
      const response = await apiClient.post('/login', {
        email: trimmedEmail,
        password,
        remember: rememberMe,
      });

      // Step 3: Handle successful login
      const authenticatedUser = response.data.user;

      setPassword('');
      setFeedbackType('success');
      setFeedback('Login successful!');

      // Pass user and roles to App.jsx
      if (onLogin) {
        onLogin(authenticatedUser);
      }

    } catch (error) {
      const status = error.response?.status;

      setFeedbackType('error');

      if (!error.response) {
        setFeedback(
          'Cannot connect to the server. Please check your connection.'
        );
      } else if (status === 401) {
        setFeedback(
          'Invalid email, password, or inactive account.'
        );
      } else if (status === 422) {
        const serverErrors = error.response.data?.errors || {};

        setErrors({
          email: serverErrors.email?.[0] || '',
          password: serverErrors.password?.[0] || '',
        });

        setFeedback(
          'Please check the information you entered.'
        );
      } else if (status === 419) {
        setFeedback(
          'Your session expired. Please try logging in again.'
        );
      } else {
        setFeedback(
          'Login failed. Please try again later.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pivo-auth">

      {/* Navigation header */}
      <header className="pivo-header">
        <div className="pivo-header-inner">

          <div className="pivo-brand">
            <img src={pivoLogo} alt="PIVO logo" />

            <div className="pivo-brand-text">
              <strong>PIVO</strong>
              <span>PIVO Holdings</span>
            </div>
          </div>

          <nav className="pivo-nav" aria-label="Main navigation">
            <span>Home</span>
            <span>Products</span>
            <span>Our Story</span>
            <span className="active">Sign In</span>
          </nav>

        </div>
      </header>

      {/* Main Login section */}
      <main className="pivo-login-main">
        <div className="pivo-login-layout">

          {/* Left side - Login form */}
          <section className="pivo-login-content">

            <p className="pivo-eyebrow">
              Welcome to PIVO Holdings
            </p>

            <h1>Welcome Back</h1>

            <p className="pivo-description">
              Sign in to your account to manage your orders
              and stay connected with PIVO.
            </p>

            <form
              className="pivo-login-form"
              onSubmit={handleLogin}
              noValidate
            >

              <FormInput
                id="login-email"
                label="Email Address"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={handleEmailChange}
                icon={FaEnvelope}
                autoComplete="username"
                required
                error={errors.email}
              />

              <PasswordInput
                id="login-password"
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChange={handlePasswordChange}
                autoComplete="current-password"
                required
                error={errors.password}
              />

              <div className="pivo-form-options">
                <label className="pivo-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                      setRememberMe(event.target.checked)
                    }
                  />
                  Remember Me
                </label>

                <button
                  type="button"
                  className="pivo-text-button"
                  onClick={() =>
                    setFeedback(
                      'Password recovery will be added later.'
                    )
                  }
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                className="pivo-login-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Signing In...' : 'Login'}
              </button>

              {feedback && (
                <p
                  className="pivo-feedback"
                  role={
                    feedbackType === 'error'
                      ? 'alert'
                      : 'status'
                  }
                >
                  {feedback}
                </p>
              )}

              <p className="pivo-register-text">
                Don't have an account?{' '}
                <button
                  type="button"
                  className="pivo-text-button"
                  onClick={() =>
                    setFeedback(
                      'Shop Owner Registration will be added later.'
                    )
                  }
                >
                  Register your shop
                </button>
              </p>

            </form>
          </section>

          {/* Right side - Product imagery */}
          <aside className="pivo-login-visual">
            <img
              src={heroImage}
              alt="PIVO fruit nectar products"
            />
          </aside>

        </div>
      </main>

    </div>
  );
}

export default Login;
