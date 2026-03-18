document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const userIdInput = document.getElementById('user-id');
    const passwordInput = document.getElementById('password');
    const loginError = document.getElementById('login-error');

    // If user is already logged in, redirect them to the app
    if (sessionStorage.getItem('isLoggedIn') === 'true') {
        window.location.href = '/hub';
    }

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const userId = userIdInput.value;
        const password = passwordInput.value;

        // Simple hardcoded authentication
        if (userId === 'Kaif@1020' && password === 'ABD') {
            sessionStorage.setItem('isLoggedIn', 'true');
            window.location.href = '/hub'; // Redirect to the /hub route
        } else {
            loginError.classList.remove('hidden');
        }
    });
});
