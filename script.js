class DeliveryTracker {
    constructor() {
        this.entries = [];
        this.fileName = 'delivery-data.json';
        this.init();
    }

    init() {
        this.loadData();
        this.bindEvents();
        this.setDefaultDate();
        this.renderEntries();
        this.updateComparison();
    }

    bindEvents() {
        document.getElementById('entryViewBtn').addEventListener('click', () => this.showView('entry'));
        document.getElementById('compareViewBtn').addEventListener('click', () => this.showView('compare'));
        document.getElementById('deliveryForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    showView(viewName) {
        document.getElementById('entryView').classList.toggle('hidden', viewName !== 'entry');
        document.getElementById('compareView').classList.toggle('hidden', viewName !== 'compare');
        
        document.getElementById('entryViewBtn').classList.toggle('active', viewName === 'entry');
        document.getElementById('compareViewBtn').classList.toggle('active', viewName === 'compare');

        if (viewName === 'compare') {
            this.updateComparison();
        }
    }

    handleFormSubmit(e) {
        e.preventDefault();
        
        const dateValue = document.getElementById('date').value;
        const serviceValue = document.getElementById('service').value;
        const basePayValue = parseFloat(document.getElementById('basePay').value);
        const tipsValue = parseFloat(document.getElementById('tips').value);
        
        const entry = {
            id: Date.now().toString(),
            date: dateValue,
            service: serviceValue,
            basePay: basePayValue,
            tips: tipsValue,
            total: basePayValue + tipsValue
        };

        this.entries.unshift(entry);
        this.saveData();
        this.renderEntries();
        e.target.reset();
        this.setDefaultDate();
        
        this.showSuccessMessage('Entry saved successfully!');
    }

    renderEntries() {
        const entriesList = document.getElementById('entriesList');
        
        if (this.entries.length === 0) {
            entriesList.innerHTML = '<p style="text-align: center; color: #999;">No entries yet. Add your first delivery!</p>';
            return;
        }

        entriesList.innerHTML = this.entries.slice(0, 10).map(entry => `
            <div class="entry-item ${entry.service}">
                <div class="entry-details">
                    <div class="entry-service ${entry.service}">
                        ${entry.service === 'ubereats' ? 'Uber Eats' : 'DoorDash'}
                    </div>
                    <div class="entry-date">${this.formatDate(entry.date)}</div>
                    <div class="entry-breakdown">
                        Base: $${entry.basePay.toFixed(2)} | Tips: $${entry.tips.toFixed(2)}
                    </div>
                </div>
                <div class="entry-earnings">
                    $${entry.total.toFixed(2)}
                </div>
            </div>
        `).join('');
    }

    updateComparison() {
        const uberStats = this.calculateStats('ubereats');
        const doorStats = this.calculateStats('doordash');

        document.getElementById('uberEarnings').textContent = `$${uberStats.totalEarnings.toFixed(2)}`;
        document.getElementById('uberBasePay').textContent = `$${uberStats.totalBasePay.toFixed(2)}`;
        document.getElementById('uberTips').textContent = `$${uberStats.totalTips.toFixed(2)}`;
        document.getElementById('uberCount').textContent = uberStats.count;
        document.getElementById('uberAvg').textContent = `$${uberStats.avgPerDelivery.toFixed(2)}`;

        document.getElementById('doorEarnings').textContent = `$${doorStats.totalEarnings.toFixed(2)}`;
        document.getElementById('doorBasePay').textContent = `$${doorStats.totalBasePay.toFixed(2)}`;
        document.getElementById('doorTips').textContent = `$${doorStats.totalTips.toFixed(2)}`;
        document.getElementById('doorCount').textContent = doorStats.count;
        document.getElementById('doorAvg').textContent = `$${doorStats.avgPerDelivery.toFixed(2)}`;
    }

    calculateStats(service) {
        const serviceEntries = this.entries.filter(entry => entry.service === service);
        
        const stats = {
            count: serviceEntries.length,
            totalEarnings: 0,
            totalBasePay: 0,
            totalTips: 0,
            avgPerDelivery: 0
        };

        if (serviceEntries.length === 0) return stats;

        stats.totalEarnings = serviceEntries.reduce((sum, entry) => sum + entry.total, 0);
        stats.totalBasePay = serviceEntries.reduce((sum, entry) => sum + entry.basePay, 0);
        stats.totalTips = serviceEntries.reduce((sum, entry) => sum + entry.tips, 0);
        stats.avgPerDelivery = stats.totalEarnings / stats.count;

        return stats;
    }

    formatDate(dateString) {
        const date = new Date(dateString + 'T00:00:00');
        return date.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    showSuccessMessage(message) {
        const existingMessage = document.querySelector('.success-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = 'success-message';
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4caf50;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 1000;
            font-weight: 500;
            animation: slideIn 0.3s ease-out;
        `;
        messageDiv.textContent = message;

        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);

        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }

    saveData() {
        const dataStr = JSON.stringify(this.entries, null, 2);
        
        localStorage.setItem('deliveryData', dataStr);
        
        if (this.entries.length > 0) {
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = this.fileName;
            
            document.body.appendChild(link);
            link.click();
            
            setTimeout(() => {
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
            }, 100);
        }
    }

    loadData() {
        const savedData = localStorage.getItem('deliveryData');
        if (savedData) {
            try {
                this.entries = JSON.parse(savedData);
            } catch (error) {
                console.error('Error loading data:', error);
                this.entries = [];
            }
        }

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.style.display = 'none';
        fileInput.addEventListener('change', (e) => this.handleFileLoad(e));
        document.body.appendChild(fileInput);

        const loadButton = document.createElement('button');
        loadButton.textContent = 'Load Data';
        loadButton.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 10px 20px;
            background: #667eea;
            color: white;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        `;
        loadButton.addEventListener('click', () => fileInput.click());
        document.body.appendChild(loadButton);
    }

    handleFileLoad(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                if (Array.isArray(data)) {
                    this.entries = data;
                    localStorage.setItem('deliveryData', JSON.stringify(data));
                    this.renderEntries();
                    this.updateComparison();
                    this.showSuccessMessage('Data loaded successfully!');
                } else {
                    throw new Error('Invalid data format');
                }
            } catch (error) {
                alert('Error loading file: Invalid JSON format');
            }
        };
        reader.readAsText(file);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new DeliveryTracker();
});