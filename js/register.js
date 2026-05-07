/**
 * Splash Screen Logic
 */
document.addEventListener("DOMContentLoaded", () => {
    const splashScreen = document.getElementById('splash-screen');
    setTimeout(() => {
        splashScreen.classList.add('fade-out');
        setTimeout(() => {
            splashScreen.style.display = 'none';
        }, 600);
    }, 2000);
});

// Global State
let currentContact = '';
let currentExpectedOtp = '';
let pendingRegisterData = null;

// DOM Elements
const registerCard = document.getElementById('register-card');
const otpCard = document.getElementById('otp-card');

const registerForm = document.getElementById('register-form');
const otpForm = document.getElementById('otp-form');

const registerError = document.getElementById('register-error');
const otpError = document.getElementById('otp-error');

const showCard = (cardToShow) => {
    registerCard.classList.add('hidden');
    otpCard.classList.add('hidden');
    cardToShow.classList.remove('hidden');
};

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

const showError = (element, message) => {
    element.style.animation = 'none';
    setTimeout(() => element.style.animation = '', 10);
    element.textContent = message;
};

// Register Logic
registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    registerError.textContent = '';

    const nameInput = document.getElementById('reg-name').value.trim();
    const contactInput = document.getElementById('reg-email').value.trim();
    const passwordInput = document.getElementById('reg-password').value;

    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userExists = users.some(u => u.email === contactInput || u.phone === contactInput);

    if (userExists) {
        showError(registerError, 'User already exists with this Email/Phone.');
        return;
    }

    pendingRegisterData = {
        name: nameInput,
        email: contactInput,
        phone: contactInput,
        password: passwordInput
    };
    
    currentContact = contactInput;
    currentExpectedOtp = generateOTP();

    const btn = registerForm.querySelector('.btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span>Processing...</span>';
    btn.style.pointerEvents = 'none';

    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.pointerEvents = 'auto';
        
        console.log(`[OTP Service] OTP Sent to ${currentContact} for REGISTER: ${currentExpectedOtp}`);
        alert(`[OTP Service Simulation - REGISTER]\nYour OTP code is: ${currentExpectedOtp}`);
        
        showCard(otpCard);
    }, 800);
});

// OTP Logic
otpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    otpError.textContent = '';
    
    const otpInput = document.getElementById('otp').value.trim();
    
    const btn = otpForm.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span>Verifying OTP...</span>';
    btn.style.pointerEvents = 'none';
    
    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.pointerEvents = 'auto';
        
        if (otpInput === currentExpectedOtp) {
            // Create New User
            const users = JSON.parse(localStorage.getItem('users')) || [];
            users.push(pendingRegisterData);
            localStorage.setItem('users', JSON.stringify(users));
            
            alert("Registration successful! You will be redirected to log in.");
            
            // Redirect to Login Page
            window.location.href = 'index.html';
        } else {
            showError(otpError, 'OTP Verification Failed. Invalid code.');
        }
    }, 800);
});

document.getElementById('back-btn').addEventListener('click', () => {
    currentExpectedOtp = '';
    otpError.textContent = '';
    document.getElementById('otp').value = '';
    showCard(registerCard);
});
