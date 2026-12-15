import { auth, db, doc, setDoc, serverTimestamp, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile } from './firebase-config.js';

const mode = document.body.dataset.authMode;
const form = document.getElementById('auth-page-form');
const emailInput = document.getElementById('auth-page-email');
const passwordInput = document.getElementById('auth-page-password');
const confirmInput = document.getElementById('auth-page-confirm');
const submitButton = document.getElementById('auth-page-submit');
const message = document.getElementById('auth-page-message');
const resetButton = document.getElementById('auth-page-reset');
let registrationInProgress = false;

const messages = {
  'auth/email-already-in-use': 'This email is already registered. Please log in.',
  'auth/invalid-credential': 'The email or password is incorrect.',
  'auth/invalid-email': 'The email format is invalid.',
  'auth/weak-password': 'The password must be at least 6 characters.',
  'auth/network-request-failed': 'Network connection failed. Please try again.'
};

function showMessage(text, success = false) {
  message.textContent = text;
  message.classList.toggle('success', success);
}

function errorMessage(error) {
  return messages[error.code] || 'The request failed. Check your details and try again.';
}

onAuthStateChanged(auth, user => {
  if (user && !registrationInProgress) {
    window.location.replace('dashboard.html');
    return;
  }
  document.body.classList.remove('auth-pending');
});

if (mode === 'register') {
  passwordInput.autocomplete = 'new-password';
} else {
  resetButton.hidden = false;
}

document.querySelectorAll('.password-toggle').forEach(toggle => toggle.addEventListener('click', () => {
  const input = document.getElementById(toggle.dataset.target);
  const visible = input.type === 'text';
  input.type = visible ? 'password' : 'text';
  toggle.textContent = visible ? 'Show' : 'Hide';
}));

resetButton.addEventListener('click', async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showMessage('Enter your email first.');
    emailInput.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage('A password reset link has been sent to your email.', true);
  } catch (error) {
    showMessage(errorMessage(error));
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  submitButton.disabled = true;
  showMessage(mode === 'register' ? 'Creating account...' : 'Checking account...', true);
  try {
    if (mode === 'register') {
      if (passwordInput.value !== confirmInput.value) {
        showMessage('Password confirmation does not match.');
        submitButton.disabled = false;
        return;
      }
      registrationInProgress = true;
      const credential = await createUserWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
      const displayName = 'Student';
      await updateProfile(credential.user, { displayName });
      const profile = { username: displayName, displayName, email: credential.user.email, avatar: 'logo.png', xp: 0, coins: 0, streak: 0, level: 1, progress: 0, stats: [{ label: 'Games played', value: 0 }, { label: 'Challenges completed', value: 0 }, { label: 'XP earned', value: 0 }], lastQuestDate: '', lastActivityDate: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
      await setDoc(doc(db, 'users', credential.user.uid), profile);
      localStorage.setItem(`baeudaProfile:${credential.user.uid}`, JSON.stringify({ ...profile, createdAt: null, updatedAt: null }));
    } else {
      await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    }
    localStorage.setItem('baeudaActiveProfileKey', `baeudaProfile:${auth.currentUser.uid}`);
    showMessage('Success. Opening dashboard...', true);
    window.location.replace('dashboard.html');
  } catch (error) {
    showMessage(errorMessage(error));
    submitButton.disabled = false;
  }
});
