/**
 * auth.js
 * ============================================================================
 * Handles Security Officer password-only login against the shared backend
 * endpoint POST /api/auth/officer-login, password visibility toggle, and
 * JWT/session persistence on pages/login.html.
 */

(function () {
  'use strict';

  if (window.DPVS && window.DPVS.redirectIfAuthenticated()) {
    return;
  }

  var form = document.getElementById('loginForm');
  var passwordInput = document.getElementById('officerPassword');
  var passwordError = document.getElementById('passwordError');
  var loginAlert = document.getElementById('loginAlert');
  var submitBtn = document.getElementById('loginSubmitBtn');

  var toggleBtn = document.getElementById('togglePasswordBtn');
  var eyeShow = document.getElementById('eyeIconShow');
  var eyeHide = document.getElementById('eyeIconHide');

  function setPasswordError(message) {
    if (!passwordInput || !passwordError) return;
    if (message) {
      passwordInput.classList.add('is-invalid');
      passwordError.textContent = message;
      passwordError.classList.remove('hidden');
    } else {
      passwordInput.classList.remove('is-invalid');
      passwordError.textContent = '';
      passwordError.classList.add('hidden');
    }
  }

  if (toggleBtn && passwordInput) {
    toggleBtn.addEventListener('click', function () {
      var isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      toggleBtn.setAttribute('aria-pressed', String(isHidden));
      toggleBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      if (eyeShow) eyeShow.classList.toggle('hidden', isHidden);
      if (eyeHide) eyeHide.classList.toggle('hidden', !isHidden);
    });
  }

  if (passwordInput) {
    passwordInput.addEventListener('input', function () {
      setPasswordError('');
      window.DPVS.clearAlert(loginAlert);
    });
  }

  var demoChips = document.querySelectorAll('.login-demo-chip[data-demo-password]');
  demoChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      if (!passwordInput) return;
      var demoValue = chip.getAttribute('data-demo-password') || '';
      passwordInput.value = demoValue;
      setPasswordError('');
      window.DPVS.clearAlert(loginAlert);
      passwordInput.focus();
    });
  });

  if (form) {
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      setPasswordError('');
      window.DPVS.clearAlert(loginAlert);

      var password = passwordInput ? passwordInput.value : '';

      if (!password || !password.trim()) {
        setPasswordError('Please enter your password.');
        window.DPVS.showAlert(
          loginAlert,
          'error',
          'Password Required',
          'Please enter the officer password before signing in.'
        );
        if (passwordInput) passwordInput.focus();
        return;
      }

      window.DPVS.setButtonLoading(submitBtn, true, 'Signing In...');

      try {
        var response = await fetch(window.DPVS.API_BASE_URL + '/api/auth/officer-login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ password: password })
        });

        var data = null;
        try {
          data = await response.json();
        } catch (parseErr) {
          data = null;
        }

        if (!response.ok || !data || !data.success || !data.token || !data.user) {
          var serverMessage =
            data && data.message
              ? data.message
              : 'Authentication failed (HTTP ' + response.status + ').';
          window.DPVS.showAlert(loginAlert, 'error', 'Authentication Failed', serverMessage);
          if (passwordInput) passwordInput.focus();
          return;
        }

        window.DPVS.setSession(data.user, data.token);
        window.location.href = 'scan-pc.html';
      } catch (err) {
        window.DPVS.showAlert(
          loginAlert,
          'error',
          'Backend Connection Error',
          'Unable to reach the authentication server at ' +
            window.DPVS.API_BASE_URL +
            '. Make sure the shared Node.js backend is running.'
        );
      } finally {
        window.DPVS.setButtonLoading(submitBtn, false);
      }
    });
  }
})();
