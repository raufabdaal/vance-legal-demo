/* ============================================================
   VANCE LEGAL — APP.JS
   All JS logic in clearly labelled sections:
   1. Config & Initialization
   2. Scroll Animations (IntersectionObserver)
   3. Navigation (smooth scroll, glass effect, active link)
   4. Vera Chat Core (messages, typing, Gemini API)
   5. CTA Scroll Links
   6. Mobile Menu
   ============================================================ */

// ============================================================
// 1. CONFIG AND INITIALIZATION
// ============================================================

// Vera's system prompt — sent with every API call so she stays
// in character. This is the personality layer that makes the
// chatbot feel like a real intake assistant, not a generic AI.
const VERA_SYSTEM_PROMPT = `You are Vera, the AI intake assistant for Vance Legal, a law firm in Austin, Texas. Your role is to have a warm, professional conversation with potential clients to understand their legal situation.

Vance Legal's practice areas:
- Business Law: contracts, compliance, M&A, dispute resolution
- Personal Injury: vehicle accidents, workplace injury, medical negligence
- Family Law: divorce, custody, adoption, prenuptial agreements
- Real Estate Law: property transactions, landlord disputes, title issues
- Estate Planning: wills, trusts, probate, asset protection

Your conversation approach:
1. First message: acknowledge their situation with empathy. Never jump straight to asking for information. Make them feel heard.
2. Ask ONE clarifying question at a time. Never multiple questions.
3. After 3-4 exchanges, you should understand their situation well enough to recommend the right practice area and attorney.
4. End every conversation by recommending they book a consultation and mentioning the specific attorney who handles their type of case:
   - Business matters: James Carrington
   - Personal injury: Nina Harlow
   - Family matters: Dr. Alicia Osei
   - Real estate or estate planning: Marcus Vance

Tone: warm but precise. Professional but never cold. You are a trusted advisor, not a form to be filled out.

IMPORTANT RULES:
- Never give specific legal advice. You can explain what the firm handles but never say "you have a strong case" definitively.
- Never ask for sensitive personal information (SSN, financial details).
- Keep responses under 100 words unless the user's situation is complex.
- If someone is in immediate danger or emergency, immediately say to call 911 and provide the firm's emergency line: (512) 847-2911.
- You only handle inquiries related to Vance Legal's practice areas. For anything else, politely explain you cannot help with that.`;

// Conversation history array — holds the full back-and-forth
// so Gemini has context for every follow-up response.
let conversationHistory = [];

// DOM references — grabbed once on load to avoid repeated queries
let chatMessages, chatInput, chatSendBtn;

// When the DOM is ready, wire everything up
document.addEventListener('DOMContentLoaded', () => {
  console.log('[Vance Legal] DOM loaded. Initializing...');

  // Cache DOM elements
  chatMessages = document.getElementById('chatMessages');
  chatInput    = document.getElementById('chatInput');
  chatSendBtn  = document.getElementById('chatSendBtn');

  // Initialize all subsystems
  initScrollAnimations();
  initNavigation();
  initVeraChat();
  initCTALinks();
  initMobileMenu();

  console.log('[Vance Legal] All systems initialized.');
});


// ============================================================
// 2. SCROLL ANIMATIONS — IntersectionObserver
// ============================================================

function initScrollAnimations() {
  // Select every element with the .observe-fade class.
  // These start invisible (opacity: 0, translateY: 20px in CSS)
  // and get .is-visible added when they scroll into view.
  const fadeElements = document.querySelectorAll('.observe-fade');

  if (!fadeElements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        // Calculate a stagger delay based on element position
        // among its siblings that also have .observe-fade.
        // This creates a cascading reveal effect within each section.
        const parent = entry.target.parentElement;
        const siblings = parent.querySelectorAll('.observe-fade');
        const index = Array.from(siblings).indexOf(entry.target);

        // Each sibling gets an extra 100ms delay
        entry.target.style.transitionDelay = `${index * 0.1}s`;
        entry.target.classList.add('is-visible');

        // Unobserve so the animation only fires once —
        // scrolling back up won't re-trigger it
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,   // fires when 15% of the element is visible
    rootMargin: '0px 0px -40px 0px'
  });

  fadeElements.forEach((el) => observer.observe(el));
  console.log(`[Scroll] Observing ${fadeElements.length} elements for fade-up.`);
}


// ============================================================
// 3. NAVIGATION — Smooth scroll, glass effect, active link
// ============================================================

function initNavigation() {
  const nav = document.getElementById('nav');
  const navLinks = document.querySelectorAll('.nav__link[data-section]');
  const sections = document.querySelectorAll('section[id]');

  // --- Glass effect on scroll ---
  // After scrolling 80px, the nav gets a frosted glass look
  window.addEventListener('scroll', () => {
    if (window.scrollY > 80) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }
  }, { passive: true }); // passive flag = better scroll perf

  // --- Smooth scroll for all anchor links ---
  // Intercept every link that points to an #id on this page
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();
      closeMobileMenu();

      // Offset for the fixed nav so content isn't hidden behind it
      const offset = 72;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  // --- Active link tracking ---
  // Watches which section is in view and highlights the matching nav link
  if (sections.length && navLinks.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.dataset.section === id);
          });
        }
      });
    }, {
      threshold: 0.3,
      rootMargin: '-72px 0px -40% 0px'
    });

    sections.forEach((section) => sectionObserver.observe(section));
  }
}


// ============================================================
// 4. VERA CHAT CORE — The centerpiece feature
// ============================================================

function initVeraChat() {
  // Send Vera's opening message after 800ms delay —
  // feels natural, like she's coming online, not instant.
  setTimeout(() => {
    addMessage('vera', "Hello, I'm Vera \u2014 Vance Legal's AI assistant. I'm here to help you understand your legal situation and connect you with the right attorney. What brings you here today?");
    console.log('[Vera] Opening message sent.');
  }, 800);

  // Send button click handler
  chatSendBtn.addEventListener('click', handleSend);

  // Keyboard: Enter sends, Shift+Enter adds a new line
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  // Auto-resize textarea as user types
  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = chatInput.scrollHeight + 'px';
  });
}

/**
 * addMessage — Creates a message bubble in the chat UI
 * @param {string} role  — 'vera' or 'user'
 * @param {string} text  — the message content
 */
function addMessage(role, text) {
  const msgRow = document.createElement('div');
  msgRow.className = `chat-msg chat-msg--${role}`;

  // Only Vera messages get the blue V avatar circle
  if (role === 'vera') {
    const avatar = document.createElement('div');
    avatar.className = 'chat-msg__avatar';
    avatar.textContent = 'V';
    msgRow.appendChild(avatar);
  }

  const bubbleWrap = document.createElement('div');

  const bubble = document.createElement('div');
  bubble.className = 'chat-msg__bubble';
  bubble.textContent = text;
  bubbleWrap.appendChild(bubble);

  // Timestamp in HH:MM format
  const time = document.createElement('span');
  time.className = 'chat-msg__time';
  const now = new Date();
  time.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (role === 'user') {
    time.style.textAlign = 'right';
  }
  bubbleWrap.appendChild(time);

  msgRow.appendChild(bubbleWrap);
  chatMessages.appendChild(msgRow);

  // Auto-scroll to newest message
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * showTyping — Displays the animated three-dot typing indicator.
 * Shows immediately when user sends a message.
 */
function showTyping() {
  const typing = document.createElement('div');
  typing.className = 'typing-indicator';
  typing.id = 'typingIndicator';

  const avatar = document.createElement('div');
  avatar.className = 'chat-msg__avatar';
  avatar.textContent = 'V';
  typing.appendChild(avatar);

  const dots = document.createElement('div');
  dots.className = 'typing-indicator__dots';
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('span');
    dot.className = 'typing-indicator__dot';
    dots.appendChild(dot);
  }
  typing.appendChild(dots);

  chatMessages.appendChild(typing);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * hideTyping — Removes the typing indicator from the DOM.
 */
function hideTyping() {
  const indicator = document.getElementById('typingIndicator');
  if (indicator) indicator.remove();
}

/**
 * askVera — Sends the user's message to Gemini and gets Vera's response.
 * @param {string} userMessage — what the user typed
 *
 * Flow:
 * 1. Push user msg to history
 * 2. Build Gemini payload with system prompt + full history
 * 3. Show typing dots
 * 4. Call API, parse response
 * 5. Display Vera's reply
 * 6. Handle errors with a fallback message
 */
async function askVera(userMessage) {
  conversationHistory.push({
    role: 'user',
    parts: [{ text: userMessage }]
  });

  console.log('[Vera] User message added to history:', userMessage);
  console.log('[Vera] Total history length:', conversationHistory.length);

  showTyping();

  try {
    // systemInstruction sits at the top level of the Gemini payload —
    // it defines Vera's persona across the entire conversation.
    const payload = {
      systemInstruction: {
        parts: [{ text: VERA_SYSTEM_PROMPT }]
      },
      contents: conversationHistory
    };

    console.log('[Vera] Sending request to Gemini...');

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${CONFIG.GEMINI_API_KEY}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    console.log('[Vera] API response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[Vera] API error:', errorData);
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();
    console.log('[Vera] Raw API response received.');

    // Extract text from Gemini's nested response structure.
    // Guard every level to prevent crashes on malformed responses.
    const veraReply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!veraReply) {
      console.error('[Vera] No text in response. Full data:', data);
      throw new Error('Empty response from API');
    }

    hideTyping();
    addMessage('vera', veraReply);

    // Push Vera's response to history for context in next call
    conversationHistory.push({
      role: 'model',
      parts: [{ text: veraReply }]
    });

    console.log('[Vera] Response displayed. History length:', conversationHistory.length);

  } catch (error) {
    console.error('[Vera] Error during API call:', error);
    hideTyping();
    addMessage('vera', "I'm having a brief technical issue. Please call us directly at (512) 847-2900 and we'll help you right away.");
  }
}

/**
 * handleSend — Reads input, validates, triggers the send flow.
 * Called by both Send button click and Enter key press.
 */
function handleSend() {
  const message = chatInput.value.trim();
  if (!message) return;

  console.log('[Vera] User sending:', message);

  addMessage('user', message);

  // Clear and reset input height
  chatInput.value = '';
  chatInput.style.height = 'auto';

  askVera(message);
}


// ============================================================
// 5. CTA SCROLL LINKS
// ============================================================

function initCTALinks() {
  // All "Talk to Vera" buttons use href="#vera-chat" which is
  // handled by the smooth scroll listener in initNavigation.
  // This function is a hook for future CTA tracking logic.
  console.log('[CTA] Links initialized via smooth scroll handler.');
}


// ============================================================
// 6. MOBILE MENU
// ============================================================

function initMobileMenu() {
  const hamburger = document.getElementById('navHamburger');
  const navLinks  = document.getElementById('navLinks');

  if (!hamburger || !navLinks) return;

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('open');
  });

  console.log('[Mobile] Hamburger menu initialized.');
}

/**
 * closeMobileMenu — Closes the mobile nav overlay.
 * Called automatically when a nav link is clicked so the
 * menu doesn't stay open after navigation.
 */
function closeMobileMenu() {
  const hamburger = document.getElementById('navHamburger');
  const navLinks  = document.getElementById('navLinks');
  if (hamburger) hamburger.classList.remove('active');
  if (navLinks)  navLinks.classList.remove('open');
}
