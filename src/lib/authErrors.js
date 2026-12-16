// Turns Supabase auth errors into clear messages for the user.
const MESSAGES = {
  invalid_credentials: 'Wrong email or password. Please try again.',
  email_not_confirmed:
    'Your email is not confirmed yet. Please click the link in the confirmation email we sent you.',
  user_already_exists: 'An account with this email already exists. Please log in instead.',
  email_exists: 'An account with this email already exists. Please log in instead.',
  weak_password: 'This password is too weak. Use at least 6 characters.',
  email_address_invalid: 'This email address is not valid.',
  validation_failed: 'Please check the email address and password.',
  signup_disabled: 'Sign-up is currently turned off.',
  over_email_send_rate_limit: 'Too many emails were sent. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a few minutes and try again.',
}

export function authErrorMessage(error) {
  if (!error) return ''
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code]
  if (error.status === 0 || error.name === 'AuthRetryableFetchError') {
    return 'Cannot reach the server. Check your internet connection and try again.'
  }
  return error.message || 'Something went wrong. Please try again.'
}
