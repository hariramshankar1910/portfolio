import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, X } from 'lucide-react';
import brandMark from '../assets/brandMark.svg';
import { useAnalytics } from '../context/AnalyticsContext';
import { ADMIN_EMAIL } from '../lib/supabaseClient';
import { PlatformGlyph } from './PlatformIcon';
import './AdminLoginModal.css';

export default function AdminLoginModal() {
  const {
    isLoginModalOpen,
    closeLoginModal,
    signInWithAdminPassword,
    signInWithGitHub,
    oauthCallbackError,
  } = useAnalytics();

  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const passwordInputRef = useRef(null);

  useEffect(() => {
    if (!isLoginModalOpen) return undefined;
    setErrorMessage('');
    setPassword('');
    const focusTimer = window.setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(focusTimer);
  }, [isLoginModalOpen]);

  useEffect(() => {
    if (!isLoginModalOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        closeLoginModal();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [closeLoginModal, isLoginModalOpen, submitting]);

  if (!isLoginModalOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!password.trim()) {
      setErrorMessage('Please enter the administrator password.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      await signInWithAdminPassword({
        email: email.trim() || ADMIN_EMAIL,
        password,
      });
      setPassword('');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Invalid administrator credentials. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGitHubSignIn = async () => {
    setSubmitting(true);
    setErrorMessage('');
    try {
      await signInWithGitHub();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to initiate GitHub OAuth sign-in.'
      );
      setSubmitting(false);
    }
  };

  const displayedError = errorMessage || oauthCallbackError;

  return (
    <div
      className="adm-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          closeLoginModal();
        }
      }}
    >
      <div
        className="adm-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
      >
        <button
          type="button"
          className="adm-modal-close"
          onClick={closeLoginModal}
          disabled={submitting}
          aria-label="Close admin login"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="adm-modal-head">
          <div className="adm-modal-brand">
            <img src={brandMark} alt="HRS" width="44" height="34" />
          </div>
          <div>
            <span className="adm-lock-pill">
              <Lock size={13} aria-hidden="true" />
              Admin Access
            </span>
            <h2 id="admin-login-title">Unlock Portfolio Analytics</h2>
          </div>
        </div>

        <p className="adm-modal-sub">
          Sign in with your Supabase administrator account to view private traffic insights and
          visitor analytics.
        </p>

        <form onSubmit={handleSubmit} className="adm-modal-form" noValidate>
          <div className="adm-modal-account-bar">
            <span>
              Admin: <strong>{email}</strong>
            </span>
            <button
              type="button"
              className="adm-modal-link-btn"
              onClick={() => setShowEmailInput((prev) => !prev)}
            >
              {showEmailInput ? 'Hide email' : 'Change email'}
            </button>
          </div>

          {showEmailInput ? (
            <label className="adm-modal-field">
              <span>Administrator Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder="admin@example.com"
                disabled={submitting}
              />
            </label>
          ) : null}

          <label className="adm-modal-field">
            <span>Password</span>
            <div className="adm-modal-pw-wrap">
              <input
                ref={passwordInputRef}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                autoComplete="current-password"
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="adm-modal-pw-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                disabled={submitting}
              >
                {showPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          {displayedError ? (
            <div className="adm-alert adm-modal-error" role="alert">
              {displayedError}
            </div>
          ) : null}

          <button
            type="submit"
            className="adm-btn-primary adm-modal-submit"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={16} className="adm-spin" aria-hidden="true" />
                Unlocking…
              </>
            ) : (
              <>
                <Lock size={16} aria-hidden="true" />
                Unlock Dashboard
              </>
            )}
          </button>
        </form>

        <div className="adm-modal-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="adm-btn-secondary adm-modal-oauth"
          onClick={handleGitHubSignIn}
          disabled={submitting}
        >
          <PlatformGlyph platform="GitHub" />
          Sign in with GitHub
        </button>
      </div>
    </div>
  );
}
