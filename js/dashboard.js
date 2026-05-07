document.addEventListener("DOMContentLoaded", () => {
    // 1. Check Authentication
    const token = localStorage.getItem('accessToken');
    if (!token) {
        window.location.href = 'index.html'; // Redirect to login if not authenticated
        return;
    }

    // Decode mock token to get user info (contact)
    const tokenParts = token.split('.');
    if (tokenParts.length < 2) {
        window.location.href = 'index.html';
        return;
    }
    const currentContact = atob(tokenParts[1]);

    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.email === currentContact || u.phone === currentContact);

    if (user) {
        document.getElementById('user-greeting').textContent = `Welcome, ${user.name}`;
    }

    // 2. Wallet API Logic (Mock)
    const fetchWalletData = async (contact) => {
        return new Promise((resolve) => {
            setTimeout(() => {
                // Check DB (LocalStorage) for wallet data
                let wallets = JSON.parse(localStorage.getItem('wallets')) || {};
                
                if (!wallets[contact]) {
                    // Generate initial mock data if not exists
                    wallets[contact] = {
                        balance: 5240.50,
                        transactions: [
                            { id: 1, type: 'in', title: 'Top Up', date: 'Oct 24, 2026', amount: 1500.00 },
                            { id: 2, type: 'out', title: 'Transfer to Alice', date: 'Oct 22, 2026', amount: 250.00 },
                            { id: 3, type: 'out', title: 'Spotify Premium', date: 'Oct 20, 2026', amount: 9.99 },
                            { id: 4, type: 'in', title: 'Salary', date: 'Oct 15, 2026', amount: 4000.00 }
                        ]
                    };
                    localStorage.setItem('wallets', JSON.stringify(wallets));
                }
                resolve(wallets[contact]);
            }, 1000); // Simulate network delay
        });
    };

    // 3. Render Dashboard
    const renderDashboard = async () => {
        try {
            const walletData = await fetchWalletData(currentContact);
            
            // Update Balance
            document.getElementById('wallet-balance').textContent = `$${walletData.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            // Update Transactions
            const txList = document.getElementById('transactions-list');
            txList.innerHTML = ''; // Clear loading

            if (walletData.transactions.length === 0) {
                txList.innerHTML = '<p style="text-align:center; color:#94a3b8;">No recent transactions.</p>';
                return;
            }

            walletData.transactions.forEach(tx => {
                const isOut = tx.type === 'out';
                const sign = isOut ? '-' : '+';
                const iconPath = isOut 
                    ? '<polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path>' // Arrow Up Right
                    : '<polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path>'; // Arrow Down Left

                const html = `
                    <div class="transaction-item">
                        <div class="tx-info">
                            <div class="tx-icon ${tx.type}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                    ${iconPath}
                                </svg>
                            </div>
                            <div class="tx-details">
                                <h4>${tx.title}</h4>
                                <p>${tx.date}</p>
                            </div>
                        </div>
                        <div class="tx-amount ${tx.type}">
                            ${sign}$${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                    </div>
                `;
                txList.insertAdjacentHTML('beforeend', html);
            });

        } catch (error) {
            console.error("Error fetching wallet data", error);
        }
    };

    renderDashboard();

    // 4. Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('accessToken');
        window.location.href = 'index.html';
    });
});
