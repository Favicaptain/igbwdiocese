// assets/js/parishes.js
import { db } from './firebase-config.js';
import { collection, query, orderBy, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const listElem = document.getElementById('parish-list');

// ----- Helpers -----
function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function snippet(text, len = 140) {
    if (!text) return '';
    const clean = escapeHTML(text);
    return clean.length > len ? clean.slice(0, len).trim() + '…' : clean;
}

function showMessage(message, isError = false) {
    const color = isError ? 'var(--error)' : 'var(--text-secondary)';
    listElem.innerHTML = `<div style="text-align:center;padding:2rem;color:${color};">${message}</div>`;
}

// ----- Static data (loaded from window) -----
const staticParishes = (window.parishData || []).map(p => ({
    ...p,
    id: p.slug,          // use slug as id for link/detail page
    _source: 'static'
}));

// Keep track of slugs we already have from static data
const staticSlugs = new Set(staticParishes.map(p => p.slug));

// ----- Firestore parishes (additional ones) -----
let firestoreParishes = [];

// ----- Card rendering -----
function createCard(item) {
    const card = document.createElement('div');
    card.className = 'parish-card card';

    const href = `parish.html?id=${encodeURIComponent(item.slug)}`; // use slug
    const image = item.image_url || item.imageUrl || item.imageBase64 || '';
    const name = escapeHTML(item.name) || 'Unnamed Parish';

    card.innerHTML = `
        <a href="${href}">
            ${image ? `<img src="${image}" alt="${name}">` : ''}
            <div class="parish-card-body">
                <h2 class="serif">${name}</h2>
                <p>${snippet(item.history || item.description || item.ministries || '')}</p>
                <div style="margin-top:1rem;font-size:.9rem;color:var(--text-secondary);">
                    ${item.founded ? `<div><strong>Founded:</strong> ${escapeHTML(item.founded)}</div>` : ''}
                    ${item.priests ? `<div><strong>Priests:</strong> ${escapeHTML(item.priests)}</div>` : ''}
                    ${item.location ? `<div><strong>Location:</strong> ${escapeHTML(item.location)}</div>` : ''}
                </div>
            </div>
        </a>
    `;
    return card;
}

function renderList(parishes) {
    listElem.innerHTML = '';
    if (!parishes || parishes.length === 0) {
        showMessage('No parishes found.');
        return;
    }
    // Sort by deanery then name (consistent)
    parishes.sort((a, b) => (a.deanery || '').localeCompare(b.deanery || '') || a.name.localeCompare(b.name));
    parishes.forEach(p => listElem.appendChild(createCard(p)));
}

// ----- Main loading -----
function startApp() {
    // 1. Show static parishes immediately
    renderList([...staticParishes]);

    // 2. If no Firestore, we're done
    if (!db) {
        console.warn('Firebase not available, showing only static parishes.');
        return;
    }

    // 3. Listen to Firestore for any extra parishes
    try {
        const q = query(collection(db, 'parishes'), orderBy('createdAt', 'desc'));
        onSnapshot(q, snapshot => {
            // Convert Firestore docs to parish objects
            const freshFirestore = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    ...data,
                    id: doc.id,
                    slug: data.slug || '',   // ensure slug exists
                    _source: 'firestore'
                };
            }).filter(p => p.slug && !staticSlugs.has(p.slug)); // only new ones

            firestoreParishes = freshFirestore;

            // Merge: static first, then Firestore extras
            const combined = [...staticParishes, ...firestoreParishes];
            renderList(combined);
        }, error => {
            console.error('Firestore listener error:', error);
            // Keep showing static parishes
        });
    } catch (error) {
        console.error('Error setting up Firestore listener:', error);
        // Keep showing static parishes
    }
}

// Wait for DOM
window.addEventListener('DOMContentLoaded', startApp);