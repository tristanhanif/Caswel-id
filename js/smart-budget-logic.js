/**
 * Smart Budget Logic Business Layer
 * Implements the APIs defined in the sequence diagram using LocalStorage as DB.
 */

class StorageService {
    static get(key, defaultValue = null) {
        const data = localStorage.getItem(`caswel_${key}`);
        return data ? JSON.parse(data) : defaultValue;
    }

    static save(key, data) {
        localStorage.setItem(`caswel_${key}`, JSON.stringify(data));
    }
}

const DB = {
    getFinancialSummary: () => {
        const summary = StorageService.get('financial_summary', {
            totalIncome: 0,
            totalExpense: 0,
            cards: []
        });
        // Dynamically calculate total balance from cards
        summary.totalBalance = summary.cards.reduce((sum, card) => sum + parseFloat(card.balance), 0);
        return summary;
    },
    saveCard: (card) => {
        const summary = DB.getFinancialSummary();
        summary.cards.push({ ...card, id: Date.now(), balance: parseFloat(card.balance) });
        StorageService.save('financial_summary', summary);
        return true;
    },
    updateCard: (id, cardData) => {
        const summary = DB.getFinancialSummary();
        const index = summary.cards.findIndex(c => c.id === id);
        if (index !== -1) {
            summary.cards[index] = { ...summary.cards[index], ...cardData, balance: parseFloat(cardData.balance) };
            StorageService.save('financial_summary', summary);
            return true;
        }
        return false;
    },
    deleteCard: (id) => {
        const summary = DB.getFinancialSummary();
        summary.cards = summary.cards.filter(c => c.id !== id);
        StorageService.save('financial_summary', summary);
        return true;
    },
    getBudgetUsage: () => {
        return StorageService.get('budget_usage', []);
    },
    saveBudgetUsage: (usage) => {
        StorageService.save('budget_usage', usage);
    },
    getTransactionHistory: () => {
        return StorageService.get('transactions', []);
    },
    saveTransaction: (transaction) => {
        const transactions = DB.getTransactionHistory();
        transactions.unshift({ ...transaction, id: Date.now(), timestamp: new Date().toISOString() });
        StorageService.save('transactions', transactions);
    },
    getMerchantPattern: (merchant) => {
        // Simulated merchant data
        const patterns = {
            'Starbucks': 'Food & Beverage',
            'Amazon': 'Shopping',
            'Netflix': 'Entertainment',
            'Shell': 'Transport'
        };
        return patterns[merchant] || 'Miscellaneous';
    },
    getEmotionalSpendingData: () => {
        return StorageService.get('emotional_spending', {
            patterns: [],
            warnings: 0
        });
    },
    getSavingGoals: () => {
        return StorageService.get('saving_goals', []);
    },
    saveSavingGoal: (goal) => {
        const goals = DB.getSavingGoals();
        goals.push({ ...goal, id: Date.now(), progress: 0 });
        StorageService.save('saving_goals', goals);
    },
    getChallenges: () => {
        return StorageService.get('challenges', []);
    },
    saveChallenge: (challenge) => {
        const challenges = DB.getChallenges();
        challenges.push({ ...challenge, id: Date.now(), status: 'Active' });
        StorageService.save('challenges', challenges);
    },
    save: (key, data) => {
        StorageService.save(key, data);
    }
};

const AIService = {
    analyzeTransaction: async (transaction) => {
        const category = DB.getMerchantPattern(transaction.merchant);
        return { category, aiConfidence: 0.98 };
    },
    analyzeSpending: async (history) => {
        return {
            recommendation: "You've spent 20% more on coffee this month. Consider brewing at home to save $50.",
            insight: "Spending peak detected on weekends."
        };
    },
    calculateFinancialScore: async (data) => {
        // Simple logic for health score
        const score = Math.floor(Math.random() * 20) + 75; // Mock score between 75-95
        return score;
    }
};

const AnalyticsAPI = {
    generateAnalytics: async () => {
        const summary = DB.getFinancialSummary();
        return {
            insight: "Your financial health is stable.",
            topCategory: "Food",
            monthlyBurnRate: summary.totalExpense / 30
        };
    },
    getSpendingHabit: async () => {
        const data = DB.getEmotionalSpendingData();
        return data;
    },
    getTimelineData: async () => {
        return DB.getTransactionHistory();
    }
};

const BudgetAPI = {
    getFinancialDashboard: async () => {
        const summary = DB.getFinancialSummary();
        const analytics = await AnalyticsAPI.generateAnalytics();
        return { summary, analytics };
    },
    createCard: async (card) => {
        return DB.saveCard(card);
    },
    updateCard: async (id, data) => {
        return DB.updateCard(id, data);
    },
    removeCard: async (id) => {
        return DB.deleteCard(id);
    },
    getBudgetProgress: async () => {
        return DB.getBudgetUsage();
    },
    updateBudgetLimit: async (category, limit) => {
        const budgets = DB.getBudgetUsage();
        const index = budgets.findIndex(b => b.category === category);
        if (index !== -1) {
            budgets[index].limit = parseFloat(limit);
        } else {
            budgets.push({ category, limit: parseFloat(limit), spent: 0 });
        }
        DB.save('budget_usage', budgets);
        return true;
    },
    checkBudgetLimit: async (amount, category) => {
        const budgets = DB.getBudgetUsage();
        const budget = budgets.find(b => b.category === category);
        if (budget && budget.spent + amount > budget.limit) {
            return { allowed: false, message: "Budget limit exceeded for " + category };
        }
        return { allowed: true };
    },
    monitorBudgetThreshold: async () => {
        const budgets = DB.getBudgetUsage();
        const warnings = budgets.filter(b => b.spent / b.limit > 0.9);
        if (warnings.length > 0) {
            NotificationAPI.triggerWarning("One or more budgets are almost empty!");
        }
    }
};

const WalletAPI = {
    deductBalance: async (amount) => {
        const summary = DB.getFinancialSummary();
        summary.totalBalance -= amount;
        summary.totalExpense += amount;
        StorageService.save('financial_summary', summary);
        return true;
    },
    moveBalanceToSaving: async (amount) => {
        const summary = DB.getFinancialSummary();
        summary.totalBalance -= amount;
        StorageService.save('financial_summary', summary);
        return true;
    }
};

const NotificationAPI = {
    triggerWarning: (message) => {
        console.log("NOTIFICATION:", message);
        // UI should listen to this or call this
        if (window.showNotification) window.showNotification(message, 'warning');
    }
};

const PaymentAPI = {
    makeTransaction: async (transaction) => {
        const { category } = await AIService.analyzeTransaction(transaction);
        const budgetCheck = await BudgetAPI.checkBudgetLimit(transaction.amount, category);
        
        if (budgetCheck.allowed) {
            await WalletAPI.deductBalance(transaction.amount);
            DB.saveTransaction({ ...transaction, category });
            return { success: true, category };
        } else {
            NotificationAPI.triggerWarning(budgetCheck.message);
            return { success: false, message: budgetCheck.message };
        }
    }
};

const EmotionAI = {
    analyzeEmotionalPattern: async () => {
        const habits = await AnalyticsAPI.getSpendingHabit();
        return {
            insight: "You tend to spend more when stressed (late night orders).",
            warning: "Watch out for impulse buys tonight!"
        };
    }
};

const SavingAPI = {
    createGoal: async (goal) => {
        DB.saveSavingGoal(goal);
        return true;
    },
    triggerAutoSaving: async (amount) => {
        await WalletAPI.moveBalanceToSaving(amount);
        NotificationAPI.triggerWarning(`Auto-saved $${amount} to your goals!`);
        return true;
    }
};

const ChallengeAPI = {
    registerChallenge: async (challenge) => {
        DB.saveChallenge(challenge);
        return true;
    }
};

const PetSystem = {
    updatePetMood: async () => {
        const summary = DB.getFinancialSummary();
        let status = "Happy";
        if (summary.totalExpense > summary.totalIncome) status = "Sad";
        if (summary.totalBalance < 100) status = "Hungry";
        return { status, mood: status };
    }
};

const TemplateAPI = {
    loadTemplate: async (type) => {
        const templates = {
            '50/30/20': [
                { category: 'Needs', limit: 1000 },
                { category: 'Wants', limit: 600 },
                { category: 'Savings', limit: 400 }
            ]
        };
        return templates[type] || [];
    }
};

const HealthAPI = {
    getFinancialScore: async () => {
        const summary = DB.getFinancialSummary();
        const score = await AIService.calculateFinancialScore(summary);
        return score;
    }
};

// Export to window for global access in this simple architecture
window.SmartBudgetLogic = {
    BudgetAPI,
    WalletAPI,
    PaymentAPI,
    SavingAPI,
    AnalyticsAPI,
    AIService,
    EmotionAI,
    ChallengeAPI,
    TemplateAPI,
    HealthAPI,
    PetSystem,
    NotificationAPI,
    DB,
    StorageService
};
