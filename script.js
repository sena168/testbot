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

        // Test buttons
        this.testDeepSeek1Btn = document.getElementById('testDeepSeek1');
        this.testDeepSeek2Btn = document.getElementById('testDeepSeek2');
        this.testGeminiBtn = document.getElementById('testGemini');
        this.testConnectionBtn = document.getElementById('testConnection');
        this.clearChatBtn = document.getElementById('clearChat');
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

        // Test buttons
        if (this.testDeepSeek1Btn) {
            this.testDeepSeek1Btn.addEventListener('click', () => this.testDeepSeekKey1());
        }
        if (this.testDeepSeek2Btn) {
            this.testDeepSeek2Btn.addEventListener('click', () => this.testDeepSeekKey2());
        }
        if (this.testGeminiBtn) {
            this.testGeminiBtn.addEventListener('click', () => this.testGeminiKey());
        }
        if (this.testConnectionBtn) {
            this.testConnectionBtn.addEventListener('click', () => this.testAPIConnection());
        }
        if (this.clearChatBtn) {
            this.clearChatBtn.addEventListener('click', () => this.clearChat());
        }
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
        // Detect API type based on endpoint
        const isDeepSeekAPI = this.apiEndpoint.includes('deepseek.com');
        const isGeminiAPI = this.apiEndpoint.includes('generativelanguage.googleapis.com');
        const isConnectivityTest = this.apiEndpoint.includes('httpbin.org');

        let requestBody;
        let headers = {
            'Content-Type': 'application/json',
        };

        if (isConnectivityTest) {
            // Simple connectivity test - no auth needed
            requestBody = {};
            headers = {};
        } else if (isDeepSeekAPI) {
            // DeepSeek API uses OpenAI-compatible format
            requestBody = {
                model: "deepseek-chat",
                messages: [
                    {
                        role: "user",
                        content: message
                    }
                ],
                max_tokens: 1000,
                temperature: 0.7
            };
            headers['Authorization'] = `Bearer ${this.apiKey}`;
        } else if (isGeminiAPI) {
            // Gemini API format - try different model
            requestBody = {
                contents: [
                    {
                        parts: [
                            {
                                text: message
                            }
                        ]
                    }
                ]
            };
            headers['x-goog-api-key'] = this.apiKey;
        } else {
            // Generic format for other APIs
            requestBody = {
                message: message,
                botName: this.botName,
            };
            headers['Authorization'] = `Bearer ${this.apiKey}`;
        }

        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('API Error Response:', errorText);
            throw new Error(`API call failed: ${response.status} ${response.statusText} - ${errorText}`);
        }

        const data = await response.json();

        // Handle different response formats
        if (isConnectivityTest) {
            // Simple connectivity test response
            return `✅ Connectivity test successful! Response: ${JSON.stringify(data).substring(0, 100)}...`;
        } else if (isDeepSeekAPI && data.choices && data.choices[0]) {
            // DeepSeek API response format
            return data.choices[0].message.content;
        } else if (isGeminiAPI && data.candidates && data.candidates[0]) {
            // Gemini API response format
            return data.candidates[0].content.parts[0].text;
        } else {
            // Generic API response format
            return data.response || data.message || data.result || data.content ||
                   (data.choices && data.choices[0]?.message?.content) ||
                   (data.candidates && data.candidates[0]?.content?.parts[0]?.text) ||
                   'Response received but format not recognized';
        }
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

    testDeepSeekKey1() {
        // Fill in DeepSeek API Key 1 from external-notes.md
        this.botNameInput.value = 'DeepSeek Chat v3.1';
        this.apiKeyInput.value = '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';
        this.apiEndpointInput.value = 'https://api.deepseek.com/v1/chat/completions';
        this.updateConfiguration();

        // Add a test message
        setTimeout(() => {
            this.addMessage('system', '🔧 Testing DeepSeek API Key 1...');
            this.userInput.value = 'Hello! Please respond with a simple test message.';
            this.sendMessage();
        }, 500);
    }

    testDeepSeekKey2() {
        // Fill in DeepSeek API Key 2 from external-notes.md
        this.botNameInput.value = 'DeepSeek R1 T2';
        this.apiKeyInput.value = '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';
        this.apiEndpointInput.value = 'https://api.deepseek.com/v1/chat/completions';
        this.updateConfiguration();

        // Add a test message
        setTimeout(() => {
            this.addMessage('system', '🔧 Testing DeepSeek API Key 2...');
            this.userInput.value = 'Hello! Please respond with a simple test message.';
            this.sendMessage();
        }, 500);
    }

    testGeminiKey() {
        // Fill in Gemini API Key from external-notes.md
        this.botNameInput.value = 'Google Gemini Pro';
        this.apiKeyInput.value = 'AIzaSyBahnzQ2B1PcOUy8HyQgAeYf7nQS4JEUsY';
        this.apiEndpointInput.value = 'https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent';
        this.updateConfiguration();

        // Add a test message
        setTimeout(() => {
            this.addMessage('system', '🔧 Testing Gemini API Key...');
            this.userInput.value = 'Hello! Please respond with a simple test message.';
            this.sendMessage();
        }, 500);
    }

    testAPIConnection() {
        // Simple API connectivity test
        this.botNameInput.value = 'API Test';
        this.apiKeyInput.value = 'test-key';
        this.apiEndpointInput.value = 'https://httpbin.org/json';
        this.updateConfiguration();

        setTimeout(() => {
            this.addMessage('system', '🔧 Testing basic connectivity...');
            this.userInput.value = 'This is just a connectivity test.';
            this.sendMessage();
        }, 500);
    }

    clearChat() {
        // Clear all messages
        this.chatMessages.innerHTML = '';
        this.addMessage('system', '💬 Chat cleared. Ready for testing!');
    }
}

// Initialize the chatbot when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChatbotTester();
});