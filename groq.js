// Groq client for static frontend implementation
import Groq from 'groq-sdk';

class GroqClient {
    constructor() {
        this.client = null;
        this.apiKey = null;
        this.initializeClient();
    }

    initializeClient() {
        // Try to get API key from various sources
        this.apiKey = this.getApiKey();
        
        if (this.apiKey && this.apiKey !== '%GROQ_API_KEY%') {
            try {
                this.client = new Groq({
                    apiKey: this.apiKey,
                    dangerouslyAllowBrowser: true // Required for browser usage
                });
                console.log('Groq client initialized successfully');
            } catch (error) {
                console.error('Failed to initialize Groq client:', error);
                this.client = null;
            }
        } else {
            console.warn('Groq API key not found. AI features will be disabled.');
        }
    }

    getApiKey() {
        // Use the API key from build-time environment variables
        const buildTimeApiKey = import.meta.env.VITE_GROQ_API_KEY;
        if (buildTimeApiKey && buildTimeApiKey !== 'undefined') {
            return buildTimeApiKey;
        }

        // Fallback: Try from localStorage (user provided)
        const storedApiKey = localStorage.getItem('groq_api_key');
        if (storedApiKey) {
            return storedApiKey;
        }

        // Fallback: Try URL parameter (for testing)
        const urlParams = new URLSearchParams(window.location.search);
        const urlApiKey = urlParams.get('groq_api_key');
        if (urlApiKey) {
            return urlApiKey;
        }

        return null;
    }

    setApiKey(apiKey) {
        this.apiKey = apiKey;
        localStorage.setItem('groq_api_key', apiKey);
        this.initializeClient();
    }

    isConfigured() {
        return this.client !== null && this.apiKey !== null;
    }

    async chat(messages, options = {}) {
        if (!this.isConfigured()) {
            throw new Error('Groq client is not configured. Please provide an API key.');
        }

        try {
            const completion = await this.client.chat.completions.create({
                model: options.model || "llama-3.1-8b-instant",
                messages: messages,
                max_tokens: options.max_tokens || 1000,
                temperature: options.temperature || 0.7,
                stream: false
            });

            if (completion.choices && completion.choices[0] && completion.choices[0].message) {
                return completion.choices[0].message.content;
            } else {
                throw new Error('Invalid response structure from Groq API');
            }
        } catch (error) {
            console.error('Groq API error:', error);
            
            // Handle specific error types
            if (error.message?.includes('API key')) {
                throw new Error('Invalid API key. Please check your Groq API key.');
            } else if (error.message?.includes('quota') || error.message?.includes('limit')) {
                throw new Error('Rate limit exceeded. Please try again later.');
            } else if (error.message?.includes('model')) {
                throw new Error('AI model is not available. Please try again later.');
            } else {
                throw new Error(`AI service error: ${error.message || 'Unknown error'}`);
            }
        }
    }

    promptForApiKey() {
        // API key is configured from secrets, no need to prompt user
        console.log('API key should be automatically configured from secrets.');
        return false;
    }
}

// Create and export a singleton instance
export const groqClient = new GroqClient();