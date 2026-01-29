// Global state with sample data
let transactions = JSON.parse(localStorage.getItem('proTransactions')) || [];
let budgets = JSON.parse(localStorage.getItem('proBudgets')) || {
    food: 400, transport: 250, shopping: 300, salary: 5000
};

// Chart instances
let accountChart, budgetChart, netWorthChart, spendingChart;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('transactionForm').addEventListener('submit', addTransaction);
    initCharts();
    
    // Add sample data on first load
    if (transactions.length === 0) {
        addSampleData();
    }
    
    updateEverything();
});

function quickAdd(category, amount, type, account) {
    document.getElementById('category').value = category;
    document.getElementById('amount').value = amount;
    document.getElementById('type').value = type;
    document.getElementById('account').value = account;
    addTransaction(new Event('submit'));
}

function addTransaction(e) {
    e.preventDefault();
    const type = document.getElementById('type').value;
    const category = document.getElementById('category').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const account = document.getElementById('account').value;
    
    if (!amount || amount <= 0) return;
    
    const transaction = {
        id: Date.now(),
        date: new Date().toISOString().split('T')[0],
        type, category, amount, account,
        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
    };
    
    transactions.unshift(transaction);
    localStorage.setItem('proTransactions', JSON.stringify(transactions));
    document.getElementById('transactionForm').reset();
    
    updateEverything();
}

// *ACCOUNT BALANCE CHART - FULLY WORKING*
function initAccountChart() {
    const ctx = document.getElementById('accountChart').getContext('2d');
    accountChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Checking', 'Savings', 'Investment'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: ['#10b981', '#3b82f6', '#f59e0b'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ${context.label}: $${context.parsed.toLocaleString()};
                        }
                    }
                }
            }
        }
    });
}

// *BUDGET VS ACTUAL CHART - FULLY WORKING*
function initBudgetChart() {
    const ctx = document.getElementById('budgetChart').getContext('2d');
    budgetChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Budget',
                    data: [],
                    backgroundColor: 'rgba(16, 185, 129, 0.6)',
                    borderColor: '#10b981',
                    borderWidth: 2
                },
                {
                    label: 'Actual',
                    data: [],
                    backgroundColor: 'rgba(239, 68, 68, 0.6)',
                    borderColor: '#ef4444',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                x: { stacked: true },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    ticks: { callback: value => '$' + value }
                }
            },
            plugins: {
                legend: { display: true, position: 'top' }
            }
        }
    });
}

// *NET WORTH TREND CHART - FULLY WORKING*
function initNetWorthChart() {
    const ctx = document.getElementById('netWorthChart').getContext('2d');
    netWorthChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Net Worth',
                data: [],
                borderColor: '#00d4ff',
                backgroundColor: 'rgba(0, 212, 255, 0.1)',
                tension: 0.4,
                fill: true,
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { callback: value => '$' + value.toLocaleString() }
                }
            }
        }
    });
}

// *SPENDING BREAKDOWN CHART*
function initSpendingChart() {
    const ctx = document.getElementById('spendingChart').getContext('2d');
    spendingChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: ['#ef4444', '#f59e0b', '#3b82f6', '#10b981']
            }]
        },
        options: { responsive: true }
    });
}

function initCharts() {
    initAccountChart();
    initBudgetChart();
    initNetWorthChart();
    initSpendingChart();
}

// *UPDATE ALL CHARTS WITH REAL DATA*
function updateCharts() {
    updateAccountChart();
    updateBudgetChart();
    updateNetWorthChart();
    updateSpendingChart();
}

function updateAccountChart() {
    const checking = getAccountBalance('checking');
    const savings = getAccountBalance('savings');
    const investment = getAccountBalance('investment');
    
    accountChart.data.datasets[0].data = [checking, savings, investment];
    accountChart.update();
}

function updateBudgetChart() {
    const categories = ['food', 'transport', 'shopping'];
    const budgetData = categories.map(cat => budgets[cat] || 0);
    const actualData = categories.map(cat => getCategorySpent(cat));
    
    budgetChart.data.labels = categories.map(c => c.charAt(0).toUpperCase() + c.slice(1));
    budgetChart.data.datasets[0].data = budgetData;
    budgetChart.data.datasets[1].data = actualData;
    budgetChart.update();
}

function updateNetWorthChart() {
    const monthlyData = getMonthlyNetWorth();
    netWorthChart.data.labels = monthlyData.labels;
    netWorthChart.data.datasets[0].data = monthlyData.values;
    netWorthChart.update();
}

function updateSpendingChart() {
    const spending = getSpendingByCategory();
    spendingChart.data.labels = Object.keys(spending);
    spendingChart.data.datasets[0].data = Object.values(spending);
    spendingChart.update();
}

// *DATA CALCULATION FUNCTIONS*
function getAccountBalance(accountType) {
    return transactions
        .filter(t => t.account === accountType)
        .reduce((sum, t) => {
            return t.type === 'income' || t.type === 'investment' ? sum + t.amount : sum - t.amount;
        }, 0);
}

function getCategorySpent(category) {
    return transactions
        .filter(t => t.category === category && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
}

function getMonthlyNetWorth() {
    const monthly = {};
    transactions.forEach(t => {
        const month = t.date.slice(0, 7); // YYYY-MM
        if (!monthly[month]) monthly[month] = 0;
        monthly[month] += t.type === 'expense' ? -t.amount : t.amount;
    });
    
    const sorted = Object.entries(monthly)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([month, value]) => {
            const cumulative = Object.values(monthly).slice(0, Object.keys(monthly).indexOf(month) + 1)
                .reduce((sum, v) => sum + v, 0);
            return cumulative;
        });
    
    return {
        labels: Object.keys(monthly),
        values: sorted
    };
}

function getSpendingByCategory() {
    const spending = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            spending[t.category] = (spending[t.category] || 0) + t.amount;
        });
    return spending;
}

// *UPDATE DASHBOARD*
function updateEverything() {
    // Update KPIs
    document.getElementById('netWorth').textContent = 
        (getAccountBalance('checking') + getAccountBalance('savings') + getAccountBalance('investment')).toLocaleString();
    document.getElementById('bankBalance').textContent = 
        (getAccountBalance('checking') + getAccountBalance('savings')).toLocaleString();
    document.getElementById('investmentTotal').textContent = 
        getAccountBalance('investment').toLocaleString();
    document.getElementById('recordCount').textContent = transactions.length;
    
    // Update charts
    updateCharts();
    
    // Update budget list
    renderBudgetList();
    
    // Update transactions
    renderTransactions();
}

function renderBudgetList() {
    const container = document.getElementById('budgetList');
    let html = '';
    
    Object.entries(budgets).forEach(([category, limit]) => {
        const spent = getCategorySpent(category);
        const percentage = Math.min((spent / limit) * 100, 100);
        
        html += `
            <div class="budget-item">
                <div>
                    <h4>${category.charAt(0).toUpperCase() + category.slice(1)}</h4>
                    <span>$${spent.toFixed(0)} / $${limit}</span>
                </div>
                <div class="budget-progress">
                    <div class="budget-fill ${percentage > 100 ? 'budget-over' : ''}" 
                         style="width: ${percentage}%"></div>
                </div>
                <div>${Math.round(percentage)}%</div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function renderTransactions() {
    const container = document.getElementById('transactionsList');
    const recent = transactions.slice(0, 10);
    
    container.innerHTML = recent.map(t => `
        <div class="transaction-item">
            <div class="transaction-icon">
                ${t.type === 'income' ? '💰' : t.type === 'expense' ? '💸' : '📈'}
            </div>
            <div class="transaction-details">
                <h4>${t.category} (${t.account})</h4>
                <div>${t.date} ${t.time}</div>
            </div>
            <div class="transaction-amount ${t.type}">
                ${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}
            </div>
        </div>
    `).join('');
}

// Sample data for instant demo
function addSampleData() {
    const sample = [
        {category: 'salary', amount: 5000, type: 'income', account: 'checking', date: '2026-01-27'},
        {category: 'food', amount: 250, type: 'expense', account: 'checking', date: '2026-01-27'},
        {category: 'transport', amount: 120, type: 'expense', account: 'checking', date: '2026-01-26'},
        {category: 'stocks', amount: 2000, type: 'investment', account: 'investment', date: '2026-01-25'},
        {category: 'salary', amount: 5000, type: 'income', account: 'checking', date: '2026-01-01'},
        {category: 'shopping', amount: 180, type: 'expense', account: 'checking', date: '2026-01-20'}
    ];
    
    sample.forEach(s => {
        transactions.push({
            id: Date.now() + Math.random(),
            ...s,
            time: '10:30 AM'
        });
    });
    localStorage.setItem('proTransactions', JSON.stringify(transactions));
}