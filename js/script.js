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

/**
 * Local Storage Mock Database Initialization
 */
const initDB = () => {
    const users = localStorage.getItem('users');
    if (!users) {
        localStorage.setItem('users', JSON.stringify([
            { email: 'user@example.com', phone: '08123456789', password: 'password123', name: 'John Doe' }
        ]));
    }
};

initDB();

// Global State
let currentContact = '';
let currentExpectedOtp = '';

// DOM Elements
const loginCard = document.getElementById('login-card');
const otpCard = document.getElementById('otp-card');

const loginForm = document.getElementById('login-form');
const otpForm = document.getElementById('otp-form');

const loginError = document.getElementById('login-error');
const otpError = document.getElementById('otp-error');

const showCard = (cardToShow) => {
    loginCard.classList.add('hidden');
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

// Login Logic
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginError.textContent = '';
    
    const contactInput = document.getElementById('email').value.trim();
    const passwordInput = document.getElementById('password').value;
    
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => 
        (u.email === contactInput || u.phone === contactInput) && 
        u.password === passwordInput
    );
    
    if (user) {
        currentContact = contactInput;
        currentExpectedOtp = generateOTP();
        
        const btn = loginForm.querySelector('.btn');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<span>Verifying...</span>';
        btn.style.pointerEvents = 'none';
        
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.pointerEvents = 'auto';
            
            console.log(`[OTP Service] OTP Sent to ${currentContact} for LOGIN: ${currentExpectedOtp}`);
            alert(`[OTP Service Simulation - LOGIN]\nYour OTP code is: ${currentExpectedOtp}`);
            
            showCard(otpCard);
        }, 800);
        
    } else {
        showError(loginError, 'Invalid Email/Phone or Password');
    }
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
            const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." + btoa(currentContact) + ".mockSignature";
            localStorage.setItem('accessToken', token);
            
            // Redirect to Dashboard
            window.location.href = 'smart-budget.html';
        } else {
            showError(otpError, 'OTP Verification Failed. Invalid code.');
        }
    }, 800);
});

document.getElementById('back-btn').addEventListener('click', () => {
    currentExpectedOtp = '';
    otpError.textContent = '';
    document.getElementById('otp').value = '';
    showCard(loginCard);
});

if (localStorage.getItem('accessToken')) {
    window.location.href = 'smart-budget.html';
}
