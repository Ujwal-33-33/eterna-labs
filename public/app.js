// Configuration
const API_BASE_URL = 'http://localhost:3000';
const WS_BASE_URL = 'ws://localhost:3000';

// State
let currentWebSocket = null;
let orderHistory = [];

// DOM Elements
const orderForm = document.getElementById('orderForm');
const submitBtn = document.getElementById('submitBtn');
const statusCard = document.getElementById('statusCard');
const currentOrderId = document.getElementById('currentOrderId');
const orderHistoryEl = document.getElementById('orderHistory');
const clearHistoryBtn = document.getElementById('clearHistory');
const toastContainer = document.getElementById('toastContainer');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadOrderHistory();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    orderForm.addEventListener('submit', handleOrderSubmit);
    clearHistoryBtn.addEventListener('click', handleClearHistory);

    // API Docs link
    document.getElementById('apiDocs').addEventListener('click', (e) => {
        e.preventDefault();
        showToast('info', 'API Documentation', 'Check README.md for API details');
    });
}

// Order Submission
async function handleOrderSubmit(e) {
    e.preventDefault();

    const formData = {
        tokenIn: document.getElementById('tokenIn').value,
        tokenOut: document.getElementById('tokenOut').value,
        amount: parseFloat(document.getElementById('amount').value),
        side: document.getElementById('side').value
    };

    // Validation
    if (formData.tokenIn === formData.tokenOut) {
        showToast('error', 'Invalid Pair', 'Token In and Token Out must be different');
        return;
    }

    if (formData.amount <= 0) {
        showToast('error', 'Invalid Amount', 'Amount must be greater than 0');
        return;
    }

    // Show loading state
    submitBtn.classList.add('loading');

    try {
        const response = await fetch(`${API_BASE_URL}/api/orders/execute`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            throw new Error('Failed to submit order');
        }

        const data = await response.json();

        showToast('success', 'Order Submitted', `Order ID: ${data.orderId.substring(0, 8)}...`);

        // Add to history
        addToHistory({
            orderId: data.orderId,
            ...formData,
            status: 'PENDING',
            timestamp: new Date().toISOString()
        });

        // Show status card and connect WebSocket
        showStatusCard(data.orderId);
        connectWebSocket(data.orderId);

        // Reset form
        orderForm.reset();

    } catch (error) {
        console.error('Error submitting order:', error);
        showToast('error', 'Submission Failed', error.message);
    } finally {
        submitBtn.classList.remove('loading');
    }
}

// WebSocket Connection
function connectWebSocket(orderId) {
    // Close existing connection if any
    if (currentWebSocket) {
        currentWebSocket.close();
    }

    const wsUrl = `${WS_BASE_URL}/api/orders/ws?orderId=${orderId}`;
    currentWebSocket = new WebSocket(wsUrl);

    currentWebSocket.onopen = () => {
        console.log('WebSocket connected for order:', orderId);
        updateTimelineStep('PENDING', true);
    };

    currentWebSocket.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            console.log('WebSocket message:', data);
            handleStatusUpdate(data);
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
        }
    };

    currentWebSocket.onerror = (error) => {
        console.error('WebSocket error:', error);
        showToast('error', 'Connection Error', 'WebSocket connection failed');
    };

    currentWebSocket.onclose = () => {
        console.log('WebSocket disconnected');
    };
}

// Handle Status Updates
function handleStatusUpdate(data) {
    const { orderId, status } = data;

    // Update timeline
    updateTimelineStep(status, true);

    // Handle specific statuses
    switch (status) {
        case 'ROUTING':
            updateTimelineStep('ROUTING', true);
            break;

        case 'ROUTING_COMPLETE':
            updateTimelineStep('ROUTING_COMPLETE', true);
            if (data.quote) {
                showQuoteDetails(data.quote);
            }
            break;

        case 'BUILDING':
            updateTimelineStep('BUILDING', true);
            break;

        case 'SUBMITTED':
            updateTimelineStep('SUBMITTED', true);
            break;

        case 'CONFIRMED':
            updateTimelineStep('CONFIRMED', true);
            showExecutionDetails(data);
            updateHistoryStatus(orderId, 'CONFIRMED');
            showToast('success', 'Order Confirmed', 'Transaction confirmed on-chain');
            break;

        case 'FAILED':
            showError(data.error || 'Order execution failed');
            updateHistoryStatus(orderId, 'FAILED');
            showToast('error', 'Order Failed', data.error || 'Unknown error');
            break;
    }
}

// UI Updates
function showStatusCard(orderId) {
    currentOrderId.textContent = orderId;
    statusCard.style.display = 'block';

    // Reset timeline
    const steps = document.querySelectorAll('.timeline-step');
    steps.forEach(step => {
        step.classList.remove('active', 'completed');
        const time = step.querySelector('.timeline-time');
        if (time) time.textContent = '';
    });

    // Hide details
    document.getElementById('quoteDetails').style.display = 'none';
    document.getElementById('executionDetails').style.display = 'none';
    document.getElementById('errorDisplay').style.display = 'none';

    // Scroll to status card
    statusCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function updateTimelineStep(status, active = false) {
    const step = document.querySelector(`.timeline-step[data-status="${status}"]`);
    if (!step) return;

    // Mark previous steps as completed
    const allSteps = Array.from(document.querySelectorAll('.timeline-step'));
    const currentIndex = allSteps.indexOf(step);

    allSteps.forEach((s, index) => {
        if (index < currentIndex) {
            s.classList.add('completed');
            s.classList.remove('active');
        } else if (index === currentIndex && active) {
            s.classList.add('active');
            s.classList.remove('completed');

            // Update timestamp
            const timeEl = s.querySelector('.timeline-time');
            if (timeEl) {
                timeEl.textContent = new Date().toLocaleTimeString();
            }
        } else {
            s.classList.remove('active', 'completed');
        }
    });
}

function showQuoteDetails(quote) {
    const quoteDetails = document.getElementById('quoteDetails');
    document.getElementById('quoteDex').textContent = quote.dex || 'N/A';
    document.getElementById('quotePrice').textContent = quote.price ? `$${quote.price.toFixed(2)}` : 'N/A';
    document.getElementById('quoteFee').textContent = quote.fee ? `${(quote.fee * 100).toFixed(2)}%` : 'N/A';

    quoteDetails.style.display = 'block';
}

function showExecutionDetails(data) {
    const executionDetails = document.getElementById('executionDetails');
    document.getElementById('txHash').textContent = data.txHash || 'N/A';
    document.getElementById('executedPrice').textContent = data.executedPrice ? `$${data.executedPrice.toFixed(2)}` : 'N/A';

    executionDetails.style.display = 'block';
}

function showError(message) {
    const errorDisplay = document.getElementById('errorDisplay');
    document.getElementById('errorMessage').textContent = message;
    errorDisplay.style.display = 'flex';
}

// Order History
function loadOrderHistory() {
    try {
        const saved = localStorage.getItem('orderHistory');
        orderHistory = saved ? JSON.parse(saved) : [];
        renderOrderHistory();
    } catch (error) {
        console.error('Error loading order history:', error);
        orderHistory = [];
    }
}

function saveOrderHistory() {
    try {
        localStorage.setItem('orderHistory', JSON.stringify(orderHistory));
    } catch (error) {
        console.error('Error saving order history:', error);
    }
}

function addToHistory(order) {
    orderHistory.unshift(order);

    // Keep only last 10 orders
    if (orderHistory.length > 10) {
        orderHistory = orderHistory.slice(0, 10);
    }

    saveOrderHistory();
    renderOrderHistory();
}

function updateHistoryStatus(orderId, status) {
    const order = orderHistory.find(o => o.orderId === orderId);
    if (order) {
        order.status = status;
        saveOrderHistory();
        renderOrderHistory();
    }
}

function renderOrderHistory() {
    if (orderHistory.length === 0) {
        orderHistoryEl.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📋</div>
                <p>No orders yet</p>
                <span>Submit your first order to get started</span>
            </div>
        `;
        return;
    }

    orderHistoryEl.innerHTML = orderHistory.map(order => {
        const icon = order.side === 'BUY' ? '💰' : '💸';
        const statusClass = order.status.toLowerCase();
        const time = new Date(order.timestamp).toLocaleString();

        return `
            <div class="history-item">
                <div class="history-icon">${icon}</div>
                <div class="history-info">
                    <div class="history-pair">${order.tokenIn} → ${order.tokenOut}</div>
                    <div class="history-amount">${order.amount} ${order.tokenIn} • ${order.side}</div>
                </div>
                <div class="history-status ${statusClass}">${order.status}</div>
                <div class="history-time">${time}</div>
            </div>
        `;
    }).join('');
}

function handleClearHistory() {
    if (confirm('Are you sure you want to clear all order history?')) {
        orderHistory = [];
        saveOrderHistory();
        renderOrderHistory();
        showToast('success', 'History Cleared', 'All order history has been removed');
    }
}

// Toast Notifications
function showToast(type, title, message) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icon = type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ';

    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
    `;

    toastContainer.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100px)';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

// Utility Functions
function formatOrderId(orderId) {
    return orderId.substring(0, 8) + '...' + orderId.substring(orderId.length - 4);
}

function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString();
}

// Handle page visibility
document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentWebSocket) {
        // Keep connection alive in background
    } else if (!document.hidden && currentWebSocket) {
        // Reconnect if needed
    }
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (currentWebSocket) {
        currentWebSocket.close();
    }
});
