import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Check, X } from 'lucide-react';

/**
 * Calculates password strength score (0: empty, 1: weak, 2: medium, 3: strong)
 */
export const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-200 dark:bg-slate-700', text: '' };
  
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 10 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
  if (pwd.length >= 12 && /[^A-Za-z0-9]/.test(pwd)) score++;

  if (score === 1) {
    return { score: 1, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' };
  } else if (score === 2) {
    return { score: 2, label: 'Medium', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' };
  } else {
    return { score: 3, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' };
  }
};

export const PasswordInput = ({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  requireConfirm = true,
  disabled = false,
  showStrength = true,
  placeholder = 'Enter a secure password',
  confirmPlaceholder = 'Re-enter your password',
  label = 'Set Password',
  confirmLabel = 'Confirm Password'
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const strength = getPasswordStrength(password);
  const isMatch = password && confirmPassword && password === confirmPassword;
  const isMismatch = password && confirmPassword && password !== confirmPassword;

  return (
    <div className="space-y-4">
      {/* Primary Password Input */}
      <div className="space-y-1.5">
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
          {label} <span className="text-rose-500">*</span>
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Lock className="w-4 h-4" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={disabled}
            placeholder={placeholder}
            className="w-full pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 disabled:opacity-50"
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            disabled={disabled}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {/* Password Strength Indicator */}
        {showStrength && password.length > 0 && (
          <div className="pt-1.5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Password strength:</span>
              <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 h-1.5">
              <div
                className={`rounded-full transition-colors duration-300 ${
                  strength.score >= 1 ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
              <div
                className={`rounded-full transition-colors duration-300 ${
                  strength.score >= 2 ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
              <div
                className={`rounded-full transition-colors duration-300 ${
                  strength.score >= 3 ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                }`}
              />
            </div>
            {password.length < 6 && (
              <p className="text-xs text-rose-500 dark:text-rose-400">
                Password must be at least 6 characters long.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Confirm Password Input (if enabled) */}
      {requireConfirm && (
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
            {confirmLabel} <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={disabled}
              placeholder={confirmPlaceholder}
              className={`w-full pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-slate-900 border rounded-xl outline-none transition-all text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 disabled:opacity-50 ${
                isMismatch
                  ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500'
                  : isMatch
                  ? 'border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                  : 'border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500'
              }`}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              disabled={disabled}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Validation Feedback */}
          {isMismatch && (
            <p className="flex items-center gap-1 text-xs text-rose-500 dark:text-rose-400">
              <X className="w-3.5 h-3.5" /> Passwords do not match
            </p>
          )}
          {isMatch && (
            <p className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" /> Passwords match
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default PasswordInput;
