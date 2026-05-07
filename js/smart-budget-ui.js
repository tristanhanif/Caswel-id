/**
 * Smart Budget UI Controller
 * Bridges the Logic Business Layer and the DOM.
 */

document.addEventListener('DOMContentLoaded', async () => {
    const { BudgetAPI, HealthAPI, PetSystem, AnalyticsAPI, AIService, DB, EmotionAI } = window.SmartBudgetLogic;

    // --- State & Initialization ---
    async function init() {
        // Mock some data if empty
        const summary = DB.getFinancialSummary();
        if (summary.cards.length === 0) {
            await BudgetAPI.createCard({ name: 'Primary Wallet', balance: 5000, type: 'Savings' });
            DB.save('financial_summary', {
                totalBalance: 5000,
                totalIncome: 5000,
                totalExpense: 1200,
                cards: [{ id: 1, name: 'Main Card', balance: 3800 }]
            });
            
            // Add some mock transactions
            DB.saveTransaction({ merchant: 'Starbucks', amount: 15, category: 'Food & Beverage' });
            DB.saveTransaction({ merchant: 'Amazon', amount: 120, category: 'Shopping' });
            DB.saveTransaction({ merchant: 'Netflix', amount: 15, category: 'Entertainment' });

            // Add some mock budgets
            DB.save('budget_usage', [
                { category: 'Food & Beverage', spent: 450, limit: 600 },
                { category: 'Shopping', spent: 300, limit: 500 },
                { category: 'Entertainment', spent: 100, limit: 100 }
            ]);

            // Add some mock goals
            DB.saveSavingGoal({ name: 'New Laptop', amount: 1200, icon: '💻' });
            DB.saveSavingGoal({ name: 'Japan Trip', amount: 5000, icon: '🗾' });
        }

        setupEventListeners();
        try {
            await updateDashboard();
        } catch (e) {
            console.error("Dashboard update failed:", e);
        }
    }

    // --- Update UI ---
    async function updateDashboard() {
        const { summary, analytics } = await BudgetAPI.getFinancialDashboard();
        const timeline = await AnalyticsAPI.getTimelineData();
        const healthScore = await HealthAPI.getFinancialScore();
        const petStatus = await PetSystem.updatePetMood();
        const budgets = await BudgetAPI.getBudgetProgress();
        const aiInsight = await AIService.analyzeSpending(timeline);
        const goals = await DB.getSavingGoals();
        const emotionInsight = await EmotionAI.analyzeEmotionalPattern();

        // Update Cards
        const cardsContainer = document.getElementById('cards-container');
        const addCardBtn = document.getElementById('open-add-card-modal');
        // Remove existing cards except the Add button
        Array.from(cardsContainer.children).forEach(child => {
            if (child !== addCardBtn) child.remove();
        });

        summary.cards.forEach(card => {
            const cardEl = document.createElement('div');
            cardEl.className = 'glass-card stat-card';
            cardEl.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <h3>${card.name}</h3>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn-icon-small" onclick="window.editCard(${card.id})">✏️</button>
                        <button class="btn-icon-small" onclick="window.deleteCard(${card.id})">🗑️</button>
                    </div>
                </div>
                <div class="value">${formatCurrency(card.balance)}</div>
                <p style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">${card.type || 'Standard'}</p>
            `;
            cardsContainer.insertBefore(cardEl, addCardBtn);
        });

        // Add Summary Card if cards exist
        if (summary.cards.length > 0) {
            const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
            const totalBudgetSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
            const totalPercent = Math.min(totalBudgetLimit > 0 ? (totalBudgetSpent / totalBudgetLimit) * 100 : 0, 100);

            const totalEl = document.createElement('div');
            totalEl.className = 'glass-card stat-card';
            totalEl.style.background = 'linear-gradient(135deg, rgba(56, 189, 248, 0.1), rgba(16, 185, 129, 0.1))';
            totalEl.innerHTML = `
                <h3>Total Budget Usage</h3>
                <div class="value" id="balance-value">${formatCurrency(totalBudgetSpent)}</div>
                <p style="font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 8px;">of ${formatCurrency(totalBudgetLimit)} limit</p>
                <div class="progress-container">
                    <div class="progress-bar" style="width: ${totalPercent}%; background: ${totalPercent > 90 ? 'var(--accent-danger)' : 'var(--accent-secondary)'}"></div>
                </div>
            `;
            cardsContainer.insertBefore(totalEl, cardsContainer.firstChild);
        }

        // Update Stats
        document.getElementById('income-value').textContent = formatCurrency(summary.totalIncome);
        document.getElementById('expense-value').textContent = formatCurrency(summary.totalExpense);

        // Update Timeline
        const timelineList = document.getElementById('timeline-list');
        timelineList.innerHTML = timeline.map(item => `
            <div class="timeline-item">
                <div class="info">
                    <h4>${item.merchant}</h4>
                    <p>${item.category} • ${formatDate(item.timestamp)}</p>
                </div>
                <div class="amount expense">-${formatCurrency(item.amount)}</div>
            </div>
        `).join('') || '<p>No recent transactions</p>';

        // Update Budgets
        const budgetList = document.getElementById('budget-list');
        budgetList.innerHTML = budgets.map(b => {
            const percent = Math.min((b.spent / b.limit) * 100, 100);
            const color = percent > 90 ? 'var(--accent-danger)' : 'var(--accent-primary)';
            return `
                <div class="budget-item clickable-budget" data-category="${b.category}" style="cursor: pointer; transition: transform 0.2s;">
                    <div style="display: flex; justify-content: space-between; font-size: 0.875rem; margin-bottom: 4px;">
                        <span>${b.category}</span>
                        <span>${formatCurrency(b.spent)} / ${formatCurrency(b.limit)}</span>
                    </div>
                    <div class="progress-container">
                        <div class="progress-bar" style="width: ${percent}%; background: ${color}"></div>
                    </div>
                </div>
            `;
        }).join('') || '<p>No budgets set</p>';

        // Add event listeners for the "Open Budget Card" flow
        document.querySelectorAll('.clickable-budget').forEach(item => {
            item.addEventListener('click', async (e) => {
                const category = e.currentTarget.getAttribute('data-category');
                await handleOpenBudgetCard(category);
            });
        });

        // Update Health Score
        const scoreRing = document.getElementById('health-score-ring');
        const scoreValue = document.getElementById('health-score-value');
        const offset = 283 - (283 * healthScore) / 100;
        scoreRing.style.strokeDashoffset = offset;
        scoreValue.textContent = healthScore;

        // Update Pet
        const petAvatar = document.getElementById('pet-avatar');
        const petBadge = document.getElementById('pet-status');
        const petMsg = document.getElementById('pet-message');
        
        const petIcons = { 'Happy': '🐱', 'Sad': '😿', 'Hungry': '😾' };
        petAvatar.childNodes[0].textContent = petIcons[petStatus.status] || '🐱';
        petBadge.textContent = petStatus.status;
        petBadge.style.background = petStatus.status === 'Happy' ? 'var(--accent-secondary)' : 'var(--accent-danger)';

        // Update AI Insights
        document.getElementById('ai-insight-content').innerHTML = `
            <p style="margin-bottom: 8px;"><strong>Recommendation:</strong> ${aiInsight.recommendation}</p>
            <p style="color: var(--text-secondary); margin-bottom: 8px;"><strong>Insight:</strong> ${aiInsight.insight}</p>
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 8px 0;">
            <p style="color: var(--accent-warning); font-size: 0.8rem;"><strong>Emotion AI:</strong> ${emotionInsight.insight}</p>
        `;

        // Update Goals
        const goalsList = document.getElementById('goals-list');
        goalsList.innerHTML = goals.map(g => {
            const percent = Math.min((g.progress / g.amount) * 100, 100);
            return `
                <div class="goal-item" style="background: rgba(255,255,255,0.02); padding: 12px; border-radius: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-size: 0.9rem;">${g.icon || '🎯'} ${g.name}</span>
                        <span style="font-size: 0.8rem;">${formatCurrency(g.progress)} / ${formatCurrency(g.amount)}</span>
                    </div>
                    <div class="progress-container">
                        <div class="progress-bar" style="width: ${percent}%; background: var(--accent-secondary)"></div>
                    </div>
                </div>
            `;
        }).join('') || '<p>No goals yet</p>';
    }

    /**
     * Implements the sequence diagram flow:
     * User -> App: Open Budget Card
     * App -> BudgetAPI: Request Budget Tracking
     * BudgetAPI -> DB: Get Budget Usage
     * DB -->> BudgetAPI: Budget Data
     * BudgetAPI -->> App: Budget Progress
     * App -->> User: Display Progress Bar
     */
    async function handleOpenBudgetCard(category) {
        showNotification(`Opening Budget Details for ${category}...`, 'info');
        
        // Simulating the request flow
        console.log(`[App] Requesting tracking for: ${category}`);
        const budgets = await BudgetAPI.getBudgetProgress(); // App -> BudgetAPI -> DB
        const budget = budgets.find(b => b.category === category);
        
        if (budget) {
            const percent = Math.min((budget.spent / budget.limit) * 100, 100);
            showNotification(`${category} Usage: ${percent.toFixed(1)}%`, 'success');
            
            // In a real app, this might open a modal with a detailed progress bar.
            // For now, we flash the existing progress bar to show "Display Progress Bar" action.
            const item = document.querySelector(`.clickable-budget[data-category="${category}"]`);
            if (item) {
                item.style.transform = 'scale(1.02)';
                const bar = item.querySelector('.progress-bar');
                bar.style.filter = 'brightness(1.5)';
                setTimeout(() => {
                    item.style.transform = 'scale(1)';
                    bar.style.filter = 'none';
                }, 500);
            }
        }
    }

    // --- Helpers ---
    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }

    function formatDate(isoString) {
        return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    window.showNotification = (message, type) => {
        const container = document.getElementById('notification-container');
        const notification = document.createElement('div');
        notification.className = 'glass-card';
        notification.style.padding = '12px 20px';
        notification.style.borderLeft = `4px solid ${type === 'warning' ? 'var(--accent-warning)' : 'var(--accent-primary)'}`;
        notification.innerHTML = `<p style="font-size: 0.875rem;">${message}</p>`;
        
        container.appendChild(notification);
        setTimeout(() => notification.style.opacity = '0', 4000);
        setTimeout(() => notification.remove(), 4500);
    };

    // --- Event Listeners ---
    function setupEventListeners() {
        const addCardModal = document.getElementById('add-card-modal');
        const openAddCardBtn = document.getElementById('open-add-card-modal');
        const closeAddCardBtn = document.getElementById('close-add-card-modal');
        const addCardForm = document.getElementById('add-card-form');
        let editingCardId = null;

        // Move window handlers here to ensure they exist immediately
        window.editCard = (id) => {
            const summary = DB.getFinancialSummary();
            const card = summary.cards.find(c => c.id === id);
            if (card) {
                editingCardId = id;
                document.getElementById('new-card-name').value = card.name;
                document.getElementById('new-card-balance').value = card.balance;
                document.getElementById('new-card-type').value = card.type || 'Savings';
                
                document.querySelector('#add-card-modal h3').textContent = 'Edit Financial Card';
                document.querySelector('#add-card-form button[type="submit"]').textContent = 'Save Changes';
                addCardModal.classList.remove('hidden');
            }
        };

        window.deleteCard = async (id) => {
            if (confirm('Are you sure you want to delete this card?')) {
                await BudgetAPI.removeCard(id);
                showNotification('Card removed.', 'success');
                await updateDashboard();
            }
        };

        if (openAddCardBtn) {
            openAddCardBtn.addEventListener('click', () => {
                editingCardId = null;
                addCardForm.reset();
                const modalTitle = document.querySelector('#add-card-modal h3');
                const submitBtn = document.querySelector('#add-card-form button[type="submit"]');
                if (modalTitle) modalTitle.textContent = 'Add New Financial Card';
                if (submitBtn) submitBtn.textContent = 'Create Card';
                addCardModal.classList.remove('hidden');
            });
        }

        if (closeAddCardBtn) {
            closeAddCardBtn.addEventListener('click', () => {
                addCardModal.classList.add('hidden');
            });
        }

        const addTransBtn = document.getElementById('add-transaction-btn');
        if (addTransBtn) {
            addTransBtn.addEventListener('click', async () => {
                const { PaymentAPI } = window.SmartBudgetLogic;
                const merchants = ['Uber', 'Whole Foods', 'Steam', 'H&M'];
                const merchant = merchants[Math.floor(Math.random() * merchants.length)];
                const amount = Math.floor(Math.random() * 50) + 10;
                
                const result = await PaymentAPI.makeTransaction({ merchant, amount });
                if (result.success) {
                    showNotification(`Transaction successful: ${merchant}`, 'success');
                    await updateDashboard();
                }
            });
        }

        const editCardBtn = document.getElementById('edit-card-btn');
        if (editCardBtn) {
            editCardBtn.addEventListener('click', () => {
                showNotification('Opening Card Settings...', 'info');
            });
        }

        const deleteCardBtn = document.getElementById('delete-card-btn');
        if (deleteCardBtn) {
            deleteCardBtn.addEventListener('click', () => {
                showNotification('Card deletion restricted in demo.', 'warning');
            });
        }

        document.getElementById('add-goal-btn').addEventListener('click', async () => {
            const { SavingAPI } = window.SmartBudgetLogic;
            await SavingAPI.createGoal({ name: 'New Savings', amount: 1000, icon: '💰' });
            showNotification('New goal created!', 'success');
            await updateDashboard();
        });

        const manageBudgetBtn = document.getElementById('manage-budget-btn'); // Need to ensure ID matches in HTML
        const manageBudgetModal = document.getElementById('manage-budget-modal');
        const closeManageBtn = document.getElementById('close-manage-budget-modal');
        const manageForm = document.getElementById('manage-budget-form');

        // Note: I should add id="manage-budget-btn" to the Manage button in HTML if not already there
        if (manageBudgetBtn) {
            manageBudgetBtn.addEventListener('click', () => {
                manageBudgetModal.classList.remove('hidden');
            });
        }

        if (closeManageBtn) {
            closeManageBtn.addEventListener('click', () => {
                manageBudgetModal.classList.add('hidden');
            });
        }

        if (manageForm) {
            manageForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const category = document.getElementById('budget-category').value;
                const limit = document.getElementById('budget-limit').value;
                
                await BudgetAPI.updateBudgetLimit(category, limit);
                showNotification(`Budget for ${category} updated!`, 'success');
                manageBudgetModal.classList.add('hidden');
                await updateDashboard();
            });
        }

        document.getElementById('create-group-btn').addEventListener('click', () => {
            showNotification('Group budget feature coming soon!', 'info');
        });

        addCardForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('new-card-name').value;
            const balanceValue = document.getElementById('new-card-balance').value;
            const balance = parseFloat(balanceValue);
            const type = document.getElementById('new-card-type').value;

            if (isNaN(balance)) {
                showNotification('Please enter a valid balance.', 'warning');
                return;
            }

            if (editingCardId) {
                const success = await BudgetAPI.updateCard(editingCardId, { name, balance, type });
                if (success) {
                    showNotification(`Card "${name}" updated successfully!`, 'success');
                }
            } else {
                const success = await BudgetAPI.createCard({ name, balance, type });
                if (success) {
                    showNotification(`Card "${name}" created successfully!`, 'success');
                }
            }
            
            addCardModal.classList.add('hidden');
            addCardForm.reset();
            await updateDashboard();
        });
    }

    // Start
    init();
});
