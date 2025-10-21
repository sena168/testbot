// Chatbot functionality
class ChatbotTester {
    constructor() {
        this.botName = '';
        this.apiKey = '';
        this.apiEndpoint = '';
        this.messages = [];
        this.isConfigured = false;

        this.initializeElements();
        this.bindEvents();
        this.loadConfiguration();
    }

    initializeElements() {
        this.botNameInput = document.getElementById('botName');
        this.apiKeyInput = document.getElementById('apiKey');
        this.apiEndpointInput = document.getElementById('apiEndpoint');
        this.chatTitle = document.getElementById('chatTitle');
        this.chatMessages = document.getElementById('chatMessages');
        this.userInput = document.getElementById('userInput');
        this.sendButton = document.getElementById('sendButton');
    }

    bindEvents() {
        // Configuration inputs
        this.botNameInput.addEventListener('input', () => this.updateConfiguration());
        this.apiKeyInput.addEventListener('input', () => this.updateConfiguration());
        this.apiEndpointInput.addEventListener('input', () => this.updateConfiguration());

        // Chat functionality
        this.sendButton.addEventListener('click', () => this.sendMessage());
        this.userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });

        // Enable/disable inputs based on configuration
        this.apiKeyInput.addEventListener('input', () => this.toggleChatInputs());
    }

    loadConfiguration() {
        // Load from localStorage if available
        const savedBotName = localStorage.getItem('chatbot_botName');
        const savedApiEndpoint = localStorage.getItem('chatbot_apiEndpoint');

        if (savedBotName) this.botNameInput.value = savedBotName;
        if (savedApiEndpoint) this.apiEndpointInput.value = savedApiEndpoint;

        this.updateConfiguration();
    }

    updateConfiguration() {
        this.botName = this.botNameInput.value.trim();
        this.apiKey = this.apiKeyInput.value.trim();
        this.apiEndpoint = this.apiEndpointInput.value.trim();

        this.isConfigured = this.botName && this.apiKey && this.apiEndpoint;

        // Update chat title
        this.chatTitle.textContent = `Chat with ${this.botName || 'Bot'}`;

        // Save to localStorage
        localStorage.setItem('chatbot_botName', this.botName);
        localStorage.setItem('chatbot_apiEndpoint', this.apiEndpoint);

        this.toggleChatInputs();
    }

    toggleChatInputs() {
        const hasApiKey = this.apiKey.length > 0;
        this.userInput.disabled = !hasApiKey;
        this.sendButton.disabled = !hasApiKey;

        if (hasApiKey) {
            this.userInput.placeholder = "Type your message...";
        } else {
            this.userInput.placeholder = "Enter API key to start chatting";
        }
    }

    async sendMessage() {
        const message = this.userInput.value.trim();
        if (!message || !this.isConfigured) return;

        // Add user message to chat
        this.addMessage('user', message);
        this.userInput.value = '';

        // Show typing indicator
        this.showTypingIndicator();

        try {
            // Make API call
            const response = await this.callChatbotAPI(message);

            // Remove typing indicator
            this.hideTypingIndicator();

            // Add bot response to chat
            this.addMessage('bot', response);

        } catch (error) {
            // Remove typing indicator
            this.hideTypingIndicator();

            // Show error message
            this.addMessage('system', `Error: ${error.message}`);
        }
    }

    async callChatbotAPI(message) {
        const requestBody = {
            message: message,
            botName: this.botName,
            // Add any other required fields based on your API
        };

        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`,
                // Add other headers as needed
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`API call failed: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        // Adjust this based on your API response format
        return data.response || data.message || data.result || 'Response received but format not recognized';
    }

    addMessage(sender, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        messageDiv.textContent = content;

        this.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
    }

    showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot typing';
        typingDiv.textContent = 'Bot is typing...';
        typingDiv.id = 'typing-indicator';

        this.chatMessages.appendChild(typingDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    scrollToBottom() {
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }
}

// Initialize the chatbot when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChatbotTester();
});