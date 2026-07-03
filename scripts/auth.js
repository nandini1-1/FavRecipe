const currentPage = document.body.id;

function getNavItems(user) {
  if (user) {
    return [
      { href: 'index.html', label: 'Explore' },
      { href: 'upload.html', label: 'Upload' },
      { href: 'dashboard.html#saved', label: 'Saved', className: 'nav-button' },
      { href: 'dashboard.html', label: 'Profile', className: 'profile-link' }
    ];
  }

  return [
    { href: 'index.html', label: 'Explore' },
    { href: 'login.html', label: 'Login' },
    { href: 'signup.html', label: 'Sign Up', className: 'nav-button' }
  ];
}

function renderNav(user) {
  const navLinks = document.getElementById('navLinks');
  if (!navLinks) return;
  navLinks.innerHTML = '';

  getNavItems(user).forEach((item) => {
    const link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.label;
    if (item.className) {
      link.className = item.className;
    }
    navLinks.appendChild(link);
  });
}

async function handleSignup(event) {
  event.preventDefault();
  const name = safeText(document.getElementById('signupName').value);
  const email = safeText(document.getElementById('signupEmail').value);
  const password = document.getElementById('signupPassword').value;

  if (!name || !email || !password) {
    showToast('Please complete all fields.', 'error');
    return;
  }

  try {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    await userCredential.user.updateProfile({ displayName: name });
    await usersCollection.doc(userCredential.user.uid).set({
      name,
      email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      savedCount: 0
    });
    await userCredential.user.sendEmailVerification();
    showToast('Account created. Check your email for verification.');
    setTimeout(() => window.location.href = 'login.html', 3000);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const email = safeText(document.getElementById('loginEmail').value);
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    showToast('Enter your email and password.', 'error');
    return;
  }

  try {
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    if (!userCredential.user.emailVerified) {
      await userCredential.user.sendEmailVerification();
      await auth.signOut();
      showToast('Verify your email first. Verification sent again.', 'error');
      return;
    }
    showToast('Welcome back! Redirecting...');
    window.location.href = 'dashboard.html';
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function handleForgot(event) {
  event.preventDefault();
  const email = safeText(document.getElementById('forgotEmail').value);
  if (!email) {
    showToast('Enter an email address.', 'error');
    return;
  }
  try {
    await auth.sendPasswordResetEmail(email);
    showToast('Check your inbox for the reset link.');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function guardProtectedRoute(user) {
  if (currentPage === 'page-dashboard' || currentPage === 'page-upload') {
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
  }
}

function initForms() {
  const signupForm = document.getElementById('signupForm');
  const loginForm = document.getElementById('loginForm');
  const forgotForm = document.getElementById('forgotForm');

  if (signupForm) signupForm.addEventListener('submit', handleSignup);
  if (loginForm) loginForm.addEventListener('submit', handleLogin);
  if (forgotForm) forgotForm.addEventListener('submit', handleForgot);
}

function setupLogout() {
  const logoutButton = document.getElementById('logoutButton');
  if (!logoutButton) return;
  logoutButton.addEventListener('click', async () => {
    await auth.signOut();
    showToast('Logged out successfully.');
    window.location.href = 'index.html';
  });
}

function displayUserProfile(user) {
  const userGreeting = document.getElementById('userGreeting');
  if (userGreeting) {
    userGreeting.textContent = `Hello, ${user.displayName || 'chef'}`;
  }
}

auth.onAuthStateChanged(async (user) => {
  renderNav(user);

  if (user) {
    displayUserProfile(user);
    guardProtectedRoute(user);
    if (currentPage === 'page-dashboard') {
      await window.loadDashboard(user);
    }
    if (currentPage === 'page-upload') {
      if (!user.emailVerified) {
        showToast('Verify your email before uploading recipes.', 'error');
      }
    }
    if (currentPage === 'page-login' || currentPage === 'page-signup' || currentPage === 'page-forgot') {
      if (user.emailVerified) {
        window.location.href = 'dashboard.html';
      }
    }
  } else {
    if (currentPage === 'page-dashboard' || currentPage === 'page-upload') {
      window.location.href = 'login.html';
    }
  }
});

document.addEventListener('DOMContentLoaded', () => {
  initForms();
  setupLogout();
});
