import type { AuthError } from '@supabase/supabase-js';

// Plain-language messages for Supabase Auth error codes members are likely to hit.
const messages: Record<string, string> = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_confirmed: 'Please verify your email address first. Use the link we emailed you when you signed up.',
  over_email_send_rate_limit: 'We have sent several emails to this address recently. Please wait a few minutes, check your inbox and spam folder, then try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a minute and try again.',
  user_already_exists: 'An account with this email already exists. Log in instead, or reset your password.',
  email_exists: 'An account with this email already exists. Log in instead.',
  weak_password: 'Please choose a stronger password: at least 8 characters.',
  email_address_invalid: 'Please enter a valid email address.',
  signup_disabled: 'New sign-ups are closed at the moment. Please ask staff at the front desk.'
};

export function authErrorMessage(error: AuthError): string {
  if (error.code && messages[error.code]) return messages[error.code];
  if (error.status === 429) return messages.over_request_rate_limit;
  return error.message || 'Something went wrong. Please try again.';
}
