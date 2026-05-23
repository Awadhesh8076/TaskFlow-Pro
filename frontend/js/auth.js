/**
 * Auth client-side logic for TaskFlow Pro
 */
document.addEventListener('DOMContentLoaded', () => {
  // Check if user is already logged in
  if (API.getToken() && API.getUser()) {
    window.location.href = 'dashboard.html';
    return;
  }

  // DOM Elements
  const alertBox = document.getElementById('alertBox');
  const alertText = document.getElementById('alertText');
  const rememberMeCheckbox = document.getElementById('rememberMe');
  const loginEmailInput = document.getElementById('loginEmail');

  // Form wrappers
  const loginSection = document.getElementById('loginSection');
  const signupSection = document.getElementById('signupSection');
  const forgotSection = document.getElementById('forgotSection');
  const resetSection = document.getElementById('resetSection');
  const verifySection = document.getElementById('verifySection');

  // Navigation Links
  const toSignup = document.getElementById('toSignup');
  const toLogin = document.getElementById('toLogin');
  const toForgotPassword = document.getElementById('toForgotPassword');
  const forgotBackToLogin = document.getElementById('forgotBackToLogin');
  const resetBackToLogin = document.getElementById('resetBackToLogin');
  const verifyBackToLogin = document.getElementById('verifyBackToLogin');

  // Forms
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const forgotForm = document.getElementById('forgotForm');
  const resetForm = document.getElementById('resetForm');
  const verifyBtn = document.getElementById('verifyBtn');
  const verifyTokenInput = document.getElementById('verifyToken');

  // Load saved email if remember me was active
  const savedEmail = localStorage.getItem('tf_remember_email');
  if (savedEmail && loginEmailInput) {
    loginEmailInput.value = savedEmail;
    rememberMeCheckbox.checked = true;
  }

  // Check URL parameters for feedback
  const urlParams = new URLSearchParams(window.location.search);
  const errorParam = urlParams.get('error');
  const tokenParam = urlParams.get('token');
  const flowParam = urlParams.get('flow');

  if (errorParam === 'session_expired') {
    showAlert('Your session has expired. Please sign in again.', 'error');
  }

  if (flowParam === 'verify' && tokenParam) {
    showSection(verifySection);
    verifyTokenInput.value = tokenParam;
    showAlert('Email verification token captured. Click Verify Account to confirm.', 'info');
  } else if (flowParam === 'reset' && tokenParam) {
    showSection(resetSection);
    document.getElementById('resetToken').value = tokenParam;
    showAlert('Password reset token captured. Set your new password.', 'info');
  }

  // Visual Transitions
  function showSection(sectionToShow) {
    const sections = [loginSection, signupSection, forgotSection, resetSection, verifySection];
    sections.forEach(sec => {
      sec.style.display = 'none';
    });
    sectionToShow.style.display = 'block';
    hideAlert();
  }

  // Setup navigation click handlers
  toSignup.addEventListener('click', (e) => {
    e.preventDefault();
    showSection(signupSection);
  });

  toLogin.addEventListener('click', (e) => {
    e.preventDefault();
    showSection(loginSection);
  });

  toForgotPassword.addEventListener('click', (e) => {
    e.preventDefault();
    showSection(forgotSection);
  });

  forgotBackToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    showSection(loginSection);
  });

  resetBackToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    showSection(loginSection);
  });

  verifyBackToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    showSection(loginSection);
  });

  // Alert system
  function showAlert(message, type = 'error') {
    alertBox.className = `alert alert-${type}`;
    alertText.innerText = message;
    alertBox.style.display = 'flex';
  }

  function hideAlert() {
    alertBox.style.display = 'none';
  }

  // --- Login Form Submit ---
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const email = loginEmailInput.value.trim();
    const password = document.getElementById('loginPassword').value;
    const loginBtn = document.getElementById('loginBtn');

    if (!email || !password) {
      showAlert('Please enter both email and password.');
      return;
    }

    try {
      loginBtn.disabled = true;
      loginBtn.innerHTML = 'Signing In... <i data-lucide="loader" class="animate-spin"></i>';
      lucide.createIcons();

      // Perform login
      const response = await API.login(email, password);

      // Remember me handling
      if (rememberMeCheckbox.checked) {
        localStorage.setItem('tf_remember_email', email);
      } else {
        localStorage.removeItem('tf_remember_email');
      }

      showAlert('Signed in successfully! Redirecting...', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);

    } catch (err) {
      // Check if user needs email verification
      if (err.message.toLowerCase().includes('verify') || err.message.toLowerCase().includes('verification')) {
        showAlert(`${err.message}. Showing verification panel.`, 'warning');
        setTimeout(() => {
          showSection(verifySection);
        }, 1500);
      } else {
        showAlert(err.message || 'Incorrect email or password.');
      }
      loginBtn.disabled = false;
      loginBtn.innerHTML = 'Sign In <i data-lucide="arrow-right"></i>';
      lucide.createIcons();
    }
  });

  // --- Signup Form Submit ---
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const signupBtn = document.getElementById('signupBtn');

    if (!name || !email || !password) {
      showAlert('All fields are required.');
      return;
    }

    if (password.length < 6) {
      showAlert('Password must be at least 6 characters long.');
      return;
    }

    try {
      signupBtn.disabled = true;
      signupBtn.innerHTML = 'Creating Account... <i data-lucide="loader" class="animate-spin"></i>';
      lucide.createIcons();

      const res = await API.register(name, email, password);

      showAlert('Registration successful! Check console logs / email for verification code.', 'success');
      
      setTimeout(() => {
        showSection(verifySection);
        if (res.token) {
          verifyTokenInput.value = res.token;
        }
      }, 2500);

    } catch (err) {
      showAlert(err.message || 'Failed to create account.');
      signupBtn.disabled = false;
      signupBtn.innerHTML = 'Get Started <i data-lucide="check"></i>';
      lucide.createIcons();
    }
  });

  // --- Forgot Password Form Submit ---
  forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const email = document.getElementById('forgotEmail').value.trim();
    const forgotBtn = document.getElementById('forgotBtn');

    if (!email) {
      showAlert('Please enter your email address.');
      return;
    }

    try {
      forgotBtn.disabled = true;
      forgotBtn.innerHTML = 'Sending... <i data-lucide="loader" class="animate-spin"></i>';
      lucide.createIcons();

      const res = await API.forgotPassword(email);

      showAlert('Verification code sent! Inspect terminal / email console logs.', 'success');
      
      setTimeout(() => {
        showSection(resetSection);
        if (res.token) {
          document.getElementById('resetToken').value = res.token;
        }
      }, 2500);

    } catch (err) {
      showAlert(err.message || 'Failed to process request.');
      forgotBtn.disabled = false;
      forgotBtn.innerHTML = 'Send Reset Code <i data-lucide="send"></i>';
      lucide.createIcons();
    }
  });

  // --- Reset Password Form Submit ---
  resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const token = document.getElementById('resetToken').value.trim();
    const password = document.getElementById('resetPassword').value;
    const resetBtn = document.getElementById('resetBtn');

    if (!token || !password) {
      showAlert('Token and password are required.');
      return;
    }

    if (password.length < 6) {
      showAlert('Password must be at least 6 characters.');
      return;
    }

    try {
      resetBtn.disabled = true;
      resetBtn.innerHTML = 'Updating... <i data-lucide="loader" class="animate-spin"></i>';
      lucide.createIcons();

      await API.resetPassword(token, password);

      showAlert('Password updated successfully! You can sign in now.', 'success');
      
      setTimeout(() => {
        showSection(loginSection);
      }, 2000);

    } catch (err) {
      showAlert(err.message || 'Failed to reset password.');
      resetBtn.disabled = false;
      resetBtn.innerHTML = 'Update Password <i data-lucide="shield-check"></i>';
      lucide.createIcons();
    }
  });

  // --- Email Verification Submit ---
  verifyBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    hideAlert();

    const token = verifyTokenInput.value.trim();

    if (!token) {
      showAlert('Please enter the verification token.');
      return;
    }

    try {
      verifyBtn.disabled = true;
      verifyBtn.innerHTML = 'Verifying... <i data-lucide="loader" class="animate-spin"></i>';
      lucide.createIcons();

      await API.verifyEmail(token);

      showAlert('Email verified successfully! You can sign in now.', 'success');
      
      setTimeout(() => {
        showSection(loginSection);
      }, 2000);

    } catch (err) {
      showAlert(err.message || 'Invalid or expired verification token.');
      verifyBtn.disabled = false;
      verifyBtn.innerHTML = 'Verify Account <i data-lucide="check-circle"></i>';
      lucide.createIcons();
    }
  });
});
