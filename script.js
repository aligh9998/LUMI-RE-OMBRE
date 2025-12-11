import { GoogleGenAI } from "@google/genai";

// --- Constants & Data ---
const PRODUCTS = [
  {
    id: '1',
    name: 'Obsidian Night',
    brand: 'Lumière',
    price: 185,
    category: ['Men', 'Best Sellers'],
    image: 'https://picsum.photos/id/103/600/600',
    description: 'A deep, mysterious fragrance with notes of oud and leather.',
    notes: ['Oud', 'Leather', 'Bergamot'],
    rating: 4.8
  },
  {
    id: '2',
    name: 'Golden Hour',
    brand: 'Lumière',
    price: 160,
    category: ['Women', 'Best Sellers'],
    image: 'https://picsum.photos/id/360/600/600',
    description: 'Captures the warmth of sunset with amber and vanilla.',
    notes: ['Amber', 'Vanilla', 'Rose'],
    rating: 4.9
  },
  {
    id: '3',
    name: 'Velvet Santal',
    brand: 'Ombre',
    price: 145,
    category: ['Unisex'],
    image: 'https://picsum.photos/id/250/600/600',
    description: 'Creamy sandalwood balanced with fresh cardamom.',
    notes: ['Sandalwood', 'Cardamom', 'Fig'],
    rating: 4.7
  },
  {
    id: '4',
    name: 'Azure Mist',
    brand: 'Ombre',
    price: 120,
    originalPrice: 150,
    category: ['Men', 'Special Offers'],
    image: 'https://picsum.photos/id/16/600/600',
    description: 'Fresh aquatic notes meet crisp citrus.',
    notes: ['Sea Salt', 'Lime', 'Driftwood'],
    rating: 4.5
  },
  {
    id: '5',
    name: 'Rose Éternelle',
    brand: 'Lumière',
    price: 195,
    category: ['Women'],
    image: 'https://picsum.photos/id/152/600/600',
    description: 'A timeless bouquet of Bulgarian roses.',
    notes: ['Rose', 'Peony', 'White Musk'],
    rating: 4.8
  },
  {
    id: '6',
    name: 'Smoked Vanilla',
    brand: 'Ombre',
    price: 110,
    originalPrice: 140,
    category: ['Unisex', 'Special Offers'],
    image: 'https://picsum.photos/id/319/600/600',
    description: 'Sweet vanilla with a smoky, tobacco twist.',
    notes: ['Tobacco', 'Vanilla Bean', 'Cinnamon'],
    rating: 4.6
  },
  {
    id: '7',
    name: 'Cedar & Spice',
    brand: 'Lumière',
    price: 170,
    category: ['Men'],
    image: 'https://picsum.photos/id/191/600/600',
    description: 'Woody richness with a kick of black pepper.',
    notes: ['Cedarwood', 'Black Pepper', 'Vetiver'],
    rating: 4.7
  },
  {
    id: '8',
    name: 'Jasmine Breeze',
    brand: 'Ombre',
    price: 155,
    category: ['Women'],
    image: 'https://picsum.photos/id/106/600/600',
    description: 'Light and airy jasmine flowers in bloom.',
    notes: ['Jasmine', 'Pear', 'Green Tea'],
    rating: 4.9
  }
];

const SYSTEM_INSTRUCTION = `
You are the "Lumière & Ombre Fragrance Sommelier", an expert in luxury perfumes.
Your goal is to recommend perfumes from our specific catalog based on the user's mood, preferences, or occasion.

Here is our Catalog:
${JSON.stringify(PRODUCTS.map(p => ({ name: p.name, notes: p.notes, description: p.description, price: p.price, category: p.category })))}

Rules:
1. Only recommend products from the catalog provided above.
2. If the user asks for something we don't have, politely suggest the closest match from our catalog.
3. Be sophisticated, elegant, and concise in your language. Use sensory details.
4. Keep responses under 80 words.
5. If the user just says "hello" or greets you, welcome them to Lumière & Ombre and ask what they are looking for today.
`;

// --- State ---
const state = {
    cart: [],
    messages: [{ role: 'model', text: 'Welcome. I am your Fragrance Sommelier. How may I assist you today?' }]
};

// --- App Object for Global Access ---
const app = {
    // Navigation
    navigate: (page) => {
        // Hide all pages
        document.querySelectorAll('.page-section').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('text-gold-600', 'font-bold'));
        
        // Show target
        const target = document.getElementById(`page-${page}`);
        if(target) target.classList.remove('hidden');

        // Update Nav Link Style
        const link = document.querySelector(`.nav-link[data-target="${page}"]`);
        if(link) link.classList.add('text-gold-600', 'font-bold');

        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    // Cart Logic
    addToCart: (productId) => {
        const product = PRODUCTS.find(p => p.id === productId);
        if(!product) return;

        const existing = state.cart.find(item => item.id === productId);
        if(existing) {
            existing.quantity++;
        } else {
            state.cart.push({ ...product, quantity: 1 });
        }
        app.updateCartUI();
        
        // Open cart
        document.getElementById('cart-backdrop').classList.add('open');
        document.getElementById('cart-drawer').classList.add('open');
    },

    updateQuantity: (id, delta) => {
        const item = state.cart.find(p => p.id === id);
        if(item) {
            item.quantity += delta;
            if(item.quantity <= 0) {
                app.removeFromCart(id);
            } else {
                app.updateCartUI();
            }
        }
    },

    removeFromCart: (id) => {
        state.cart = state.cart.filter(item => item.id !== id);
        app.updateCartUI();
    },

    toggleCart: () => {
        const drawer = document.getElementById('cart-drawer');
        const backdrop = document.getElementById('cart-backdrop');
        drawer.classList.toggle('open');
        backdrop.classList.toggle('open');
    },

    updateCartUI: () => {
        const container = document.getElementById('cart-items');
        const countBadge = document.getElementById('cart-count');
        const totalEl = document.getElementById('cart-total');
        const emptyState = document.getElementById('cart-empty');
        const footer = document.getElementById('cart-footer');

        container.innerHTML = '';
        
        let total = 0;
        let count = 0;

        state.cart.forEach(item => {
            total += item.price * item.quantity;
            count += item.quantity;
            
            const div = document.createElement('div');
            div.className = 'flex gap-4 border-b border-stone-50 pb-4 last:border-0';
            div.innerHTML = `
                <div class="w-16 h-16 bg-stone-50 flex-shrink-0">
                  <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover">
                </div>
                <div class="flex-1 flex flex-col justify-between">
                  <div>
                    <h3 class="font-display text-stone-900 text-sm">${item.name}</h3>
                    <p class="text-[10px] text-stone-500 uppercase tracking-wide">${item.brand}</p>
                  </div>
                  <div class="flex items-center justify-between mt-2">
                    <div class="flex items-center border border-stone-200">
                      <button onclick="app.updateQuantity('${item.id}', -1)" class="px-2 hover:bg-stone-50">-</button>
                      <span class="px-2 text-xs font-sans w-6 text-center">${item.quantity}</span>
                      <button onclick="app.updateQuantity('${item.id}', 1)" class="px-2 hover:bg-stone-50">+</button>
                    </div>
                    <span class="font-sans font-bold text-sm text-stone-900">$${item.price * item.quantity}</span>
                  </div>
                </div>
                <button onclick="app.removeFromCart('${item.id}')" class="text-stone-300 hover:text-red-400 self-start">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                </button>
            `;
            container.appendChild(div);
        });

        countBadge.innerText = count;
        countBadge.classList.toggle('hidden', count === 0);
        
        totalEl.innerText = '$' + total;
        
        if (state.cart.length === 0) {
            emptyState.classList.remove('hidden');
            footer.classList.add('hidden');
        } else {
            emptyState.classList.add('hidden');
            footer.classList.remove('hidden');
        }
    },

    // AI Chat Logic
    toggleChat: () => {
        const win = document.getElementById('ai-window');
        const btn = document.getElementById('ai-toggle');
        win.classList.toggle('open');
        btn.classList.toggle('hidden');
        if(win.classList.contains('open')) {
            app.renderMessages();
        }
    },

    renderMessages: () => {
        const container = document.getElementById('chat-messages');
        container.innerHTML = '';
        state.messages.forEach(msg => {
            const div = document.createElement('div');
            div.className = `flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`;
            div.innerHTML = `
                <div class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-stone-200 text-stone-600' : 'bg-gold-100 text-gold-600'}">
                    ${msg.role === 'user' 
                        ? '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' 
                        : '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>'}
                </div>
                <div class="p-3 rounded-lg max-w-[80%] text-sm leading-relaxed ${msg.role === 'user' ? 'bg-stone-800 text-white rounded-tr-none' : 'bg-white text-stone-800 border border-stone-100 shadow-sm rounded-tl-none'}">
                    ${msg.text}
                </div>
            `;
            container.appendChild(div);
        });
        container.scrollTop = container.scrollHeight;
    },

    sendMessage: async () => {
        const input = document.getElementById('chat-input');
        const text = input.value.trim();
        if(!text) return;

        state.messages.push({ role: 'user', text });
        input.value = '';
        app.renderMessages();

        // Loading state
        const container = document.getElementById('chat-messages');
        const loader = document.createElement('div');
        loader.id = 'chat-loader';
        loader.className = 'flex gap-3';
        loader.innerHTML = `
           <div class="w-8 h-8 rounded-full bg-gold-100 text-gold-600 flex items-center justify-center flex-shrink-0"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg></div>
           <div class="bg-white p-3 rounded-lg rounded-tl-none border border-stone-100 shadow-sm"><div class="flex gap-1"><span class="w-1.5 h-1.5 bg-gold-400 rounded-full animate-bounce"></span><span class="w-1.5 h-1.5 bg-gold-400 rounded-full animate-bounce" style="animation-delay: 100ms"></span><span class="w-1.5 h-1.5 bg-gold-400 rounded-full animate-bounce" style="animation-delay: 200ms"></span></div></div>
        `;
        container.appendChild(loader);
        container.scrollTop = container.scrollHeight;

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: text,
                config: {
                    systemInstruction: SYSTEM_INSTRUCTION,
                    temperature: 0.7,
                }
            });
            const reply = response.text;
            state.messages.push({ role: 'model', text: reply });
        } catch (e) {
            console.error(e);
            state.messages.push({ role: 'model', text: "I'm having trouble connecting to my senses right now. Please try again." });
        } finally {
            document.getElementById('chat-loader').remove();
            app.renderMessages();
        }
    }
};

// --- Initialization ---

function createProductCard(product) {
    const isSpecialOffer = product.category.includes('Special Offers');
    const stars = Array(5).fill(0).map((_, i) => 
        `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="${i < Math.floor(product.rating) ? '#DCC055' : 'none'}" stroke="${i < Math.floor(product.rating) ? '#DCC055' : '#e5e7eb'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
    ).join('');

    return `
    <div class="group relative bg-white border border-stone-100 overflow-hidden hover:shadow-xl transition-shadow duration-300 flex flex-col h-full animate-fade-in-up">
      <div class="relative aspect-square overflow-hidden bg-stone-50">
        <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover object-center transform transition-transform duration-700 group-hover:scale-110" loading="lazy">
        ${isSpecialOffer ? '<div class="absolute top-4 left-4 bg-gold-500 text-white text-xs font-bold px-3 py-1 uppercase tracking-widest">Sale</div>' : ''}
        <div class="absolute inset-x-0 bottom-0 p-4 bg-white/90 translate-y-full group-hover:translate-y-0 transition-transform duration-300 flex justify-center">
            <button onclick="app.addToCart('${product.id}')" class="w-full bg-stone-900 text-white py-3 px-4 uppercase text-xs tracking-widest hover:bg-gold-600 transition-colors flex items-center justify-center gap-2">
                Add to Cart
            </button>
        </div>
      </div>
      <div class="p-6 flex flex-col flex-grow text-center">
        <h3 class="text-stone-500 text-xs font-bold uppercase tracking-widest mb-1">${product.brand}</h3>
        <h2 class="font-display text-xl text-stone-900 mb-2">${product.name}</h2>
        <div class="flex justify-center mb-3 gap-1">${stars}</div>
        <p class="text-stone-600 text-sm font-light leading-relaxed mb-4 line-clamp-2">${product.description}</p>
        <div class="mt-auto flex items-center justify-center gap-3">
            ${product.originalPrice ? `<span class="text-stone-400 line-through text-sm font-sans">$${product.originalPrice}</span>` : ''}
            <span class="font-sans font-bold text-lg ${isSpecialOffer ? 'text-red-800' : 'text-stone-900'}">$${product.price}</span>
        </div>
      </div>
    </div>
    `;
}

function renderSection(containerId, filterFn, title) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const items = PRODUCTS.filter(filterFn);
    if(items.length === 0) return;

    if(title) {
        container.innerHTML = `<h2 class="font-display text-3xl md:text-4xl text-stone-900 mb-12 text-center">${title}</h2>`;
        const grid = document.createElement('div');
        grid.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8";
        grid.innerHTML = items.map(createProductCard).join('');
        container.appendChild(grid);
    } else {
        // Just the grid (for main pages where title is in header)
        container.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8";
        container.innerHTML = items.map(createProductCard).join('');
    }
}

// Initial Render
renderSection('home-bestsellers', p => p.category.includes('Best Sellers'), "Best Sellers");
renderSection('home-men-container', p => p.category.includes('Men'), "Men's Collection");
renderSection('home-women', p => p.category.includes('Women'), "Women's Collection");
renderSection('home-offers-container', p => p.category.includes('Special Offers'), "Special Offers");

renderSection('men-grid', p => p.category.includes('Men'));
renderSection('women-grid', p => p.category.includes('Women'));
renderSection('unisex-grid', p => p.category.includes('Unisex'));
renderSection('bestsellers-grid', p => p.category.includes('Best Sellers'));
renderSection('offers-grid', p => p.category.includes('Special Offers'));

// Expose app to window for inline onclick handlers
window.app = app;
app.renderMessages();
