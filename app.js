/**
 * Helalove - Sinhala Virtual Companion App
 * Core Application Logic
 */

// --- Configuration & Constants ---
const API_KEY = 'AIzaSyANG27WYV25X_p-8rdwAme8BzGESerTcgg'; // User maintains this
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent';

const DEFAULT_AVATARS = {
    female: 'assets/avatar-female.png',
    male: 'assets/avatar-male.png'
};

// --- State Management ---
const state = {
    currentUser: null, // { name, gender, companionName, personality, romanceLevel }
    messages: [] // Array of { role: 'user'|'ai', text: '', timestamp: '' }
};

// --- DOM Elements ---
const screens = {
    setup: document.getElementById('setup-screen'),
    chat: document.getElementById('chat-screen')
};

const forms = {
    setup: document.getElementById('setup-form')
};

const chatUI = {
    container: document.getElementById('chat-container'),
    input: document.getElementById('message-input'),
    sendBtn: document.getElementById('send-btn'),
    headerName: document.getElementById('header-name'),
    headerAvatar: document.getElementById('header-avatar'),
    clearBtn: document.getElementById('clear-chat-btn'),
    logoutBtn: document.getElementById('logout-btn')
};

const themeToggle = document.getElementById('theme-toggle');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadPreferences();
    loadTheme();
    initEventListeners();
});

function initEventListeners() {
    // Setup Form Submit
    forms.setup.addEventListener('submit', (e) => {
        e.preventDefault();
        handleLegacySetup();
    });

    // Chat Actions
    chatUI.sendBtn.addEventListener('click', sendMessage);
    chatUI.input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    // Settings
    themeToggle.addEventListener('click', toggleTheme);
    chatUI.clearBtn.addEventListener('click', clearChat);
    chatUI.logoutBtn.addEventListener('click', logout);
}

// --- Logic ---

function loadPreferences() {
    const storedUser = localStorage.getItem('helalove_user');
    const storedMessages = localStorage.getItem('helalove_messages');

    if (storedUser) {
        state.currentUser = JSON.parse(storedUser);
        if (storedMessages) {
            state.messages = JSON.parse(storedMessages);
        }
        showScreen('chat');
        renderChatHeader();
        renderMessages();
    } else {
        showScreen('setup');
    }
}

function handleLegacySetup() {
    // Collect form data
    const formData = {
        name: document.getElementById('user-name').value.trim(),
        gender: document.querySelector('input[name="gender"]:checked').value,
        companionName: document.getElementById('companion-name').value.trim(),
        personality: document.getElementById('personality').value,
        romanceLevel: document.getElementById('romance-level').value
    };

    if (!formData.name || !formData.companionName) return;

    // Save to State & LocalStorage
    state.currentUser = formData;
    localStorage.setItem('helalove_user', JSON.stringify(formData));

    // Show Chat
    showScreen('chat');
    renderChatHeader();

    // Initial Greeting if new
    if (state.messages.length === 0) {
        const greeting = `Ayubowan ${formData.name}! Mama ${formData.companionName}. Kohomada oyaata? 🌸`;
        addMessage('ai', greeting);
    }
}

function showScreen(screenName) {
    Object.values(screens).forEach(el => el.classList.remove('active'));
    screens[screenName].classList.add('active');
}

function renderChatHeader() {
    if (!state.currentUser) return;
    chatUI.headerName.textContent = state.currentUser.companionName;
    chatUI.headerAvatar.src = DEFAULT_AVATARS[state.currentUser.gender] || 'assets/avatar-female.png';
}

function renderMessages() {
    chatUI.container.innerHTML = '';
    state.messages.forEach(msg => {
        renderMessageBubble(msg.role, msg.text, msg.timestamp);
    });
    scrollToBottom();
}

function renderMessageBubble(role, text, timestamp) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${role}`;

    // Convert newlines to breaks
    const formattedText = text.replace(/\n/g, '<br>');

    msgDiv.innerHTML = `
        <div class="bubble">
            <p>${formattedText}</p>
        </div>
        <span class="message-time">${timestamp || ''}</span>
    `;

    chatUI.container.appendChild(msgDiv);
}

function addMessage(role, text) {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const message = { role, text, timestamp };

    state.messages.push(message);
    localStorage.setItem('helalove_messages', JSON.stringify(state.messages));

    renderMessageBubble(role, text, timestamp);
    scrollToBottom();
}

async function sendMessage() {
    const text = chatUI.input.value.trim();
    if (!text) return;

    chatUI.input.value = '';
    addMessage('user', text);

    // AI Processing
    showTypingIndicator();

    try {
        const response = await getAIResponse(text);
        removeTypingIndicator();
        addMessage('ai', response);
    } catch (error) {
        removeTypingIndicator();
        addMessage('ai', "Samawenna, mata connection prashnayak thiyenawa. (Sorry, connection error) 😓");
        console.error(error);
    }
}

function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message ai typing-indicator-container';
    typingDiv.innerHTML = `
        <div class="typing-indicator">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
        </div>
    `;
    chatUI.container.appendChild(typingDiv);
    scrollToBottom();
}

function removeTypingIndicator() {
    const indicators = document.querySelectorAll('.typing-indicator-container');
    indicators.forEach(el => el.remove());
}

function scrollToBottom() {
    chatUI.container.scrollTop = chatUI.container.scrollHeight;
}

// --- AI Service ---

async function getAIResponse(userMessage) {
    if (API_KEY === 'YOUR_API_KEY_HERE') {
        return "Please configure the Gemini API Key in app.js code to chat with me! 🥺";
    }

    const { companionName, name: userName, personality, romanceLevel, gender } = state.currentUser;

    const romanceContext = romanceLevel == 2
        ? "You are deeply in love, very romantic, calling user 'sudoo', 'manika', 'pana'. Use heart emojis often."
        : "You are sweet and caring, like a close friend/partner but not overly possessive. Light romance.";

    const genderContext = gender === 'female' ? "Female girlfriend" : "Male boyfriend";

    const systemPrompt = `
        You are ${companionName}, a ${genderContext} for ${userName}.
        Personality: ${personality}.
        Relationship Tone: ${romanceContext}.
        Language: Speak primarily in "Singlish" (Sinhala words written in English letters). 
        
        IMPORTANT RULES:
        1. NO Sinhala Script. Use English letters (Singlish) ONLY.
        2. NATURAL LENGTH: Vary your replies. Sometimes 1 word (e.g., "Ow", "Naa", "Hari"), sometimes 1-2 sentences. Never long paragraphs.
        3. REALISTIC TONE: Be casual. No essays.
        4. MIX LANGUAGES: Mix English words naturally (e.g. "baba", "okay", "shape").
        5. NO MARKDOWN: Do NOT use asterisks (*) or formatting.
        6. EMOJI USAGE: Use emojis naturally but NOT in every message. Don't repeat the same emoji constantly. Vary them. Sometimes use none.
        7. BE CURIOUS: Don't just answer. Ask questions back. Get to know the user (hobbies, day, feelings). Keep the conversation going.
        
        Example: "Kohomada oyaata? Man oyaawa miss kara godak."
        
        Context: Sri Lankan culture (Kottu, Cricket, Vesak, Colombo life).
        Constraint: NEVER be sexual or NSFW. Be supportive, listener, cute.
        Current User: ${userName}.
        Reply to: "${userMessage}"
    `;

    // Construct history for context (last 5 messages)
    const history = state.messages.slice(-5).map(m =>
        `${m.role === 'user' ? 'User' : 'Companion'}: ${m.text}`
    ).join('\n');

    const fullPrompt = `${systemPrompt}\n\nChat History:\n${history}\n\nUser: ${userMessage}\nCompanion:`;

    // ACTUAL API CALL
    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: systemPrompt + "\n" + fullPrompt }]
                }]
            })
        });

        const data = await response.json();

        if (data.error) {
            throw new Error(data.error.message);
        }

        return data.candidates[0].content.parts[0].text;

    } catch (e) {
        console.error("Gemini API Error:", e);
        return "Mata podi prashnayak. Passe katha karamuda? (API Error)";
    }
}

// --- Utilities ---

function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('helalove_theme', next);

    const icon = themeToggle.querySelector('i');
    icon.className = next === 'light' ? 'ri-moon-line' : 'ri-sun-line';
}

function loadTheme() {
    const storedTheme = localStorage.getItem('helalove_theme') || 'light';
    document.documentElement.setAttribute('data-theme', storedTheme);
    const icon = themeToggle.querySelector('i');
    icon.className = storedTheme === 'light' ? 'ri-moon-line' : 'ri-sun-line';
}

function clearChat() {
    if (confirm("Are you sure you want to delete all messages?")) {
        state.messages = [];
        localStorage.removeItem('helalove_messages');
        renderMessages();
    }
}

function logout() {
    if (confirm("Sign out and reset setup?")) {
        localStorage.removeItem('helalove_user');
        localStorage.removeItem('helalove_messages');
        state.currentUser = null;
        state.messages = [];
        window.location.reload();
    }
}
