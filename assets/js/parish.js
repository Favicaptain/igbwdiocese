// assets/js/parish.js
import { db } from './firebase-config.js';
import { doc, getDoc, collection, query, where, getDocs, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const params = new URLSearchParams(window.location.search);
const parishId = params.get('id');   // can be Firestore doc ID OR a slug

const nameElem = document.getElementById('parish-name');
const imageElem = document.getElementById('parish-image');
const locationElem = document.getElementById('parish-location');
const foundedElem = document.getElementById('parish-founded');
const priestsElem = document.getElementById('parish-priests');
const historyElem = document.getElementById('parish-history');

function escapeHTML(str) {
    if (str == null) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function showError(message) {
    document.querySelector('main').innerHTML = `
        <div class="container" style="padding:3rem 0;text-align:center;">
            <h2>Parish Not Found</h2>
            <p>${message}</p>
            <p><a href="parishes.html" class="btn">← Back to Parishes</a></p>
        </div>
    `;
}

if (!parishId) {
    showError('No parish was selected.');
} else {
    loadParish();
}

async function loadParish() {
    let parish = null;

    // 1. Try Firestore by document ID first
    try {
        const docRef = doc(db, 'parishes', parishId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            parish = { id: docSnap.id, ...docSnap.data() };
        }
    } catch (err) {
        console.warn('Firestore doc fetch error, will try slug:', err);
    }

    // 2. If not found, try Firestore by slug field
    if (!parish) {
        try {
            const q = query(collection(db, 'parishes'), where('slug', '==', parishId), limit(1));
            const snap = await getDocs(q);
            if (!snap.empty) {
                parish = { id: snap.docs[0].id, ...snap.docs[0].data() };
            }
        } catch (err) {
            console.warn('Firestore slug lookup error:', err);
        }
    }

    // 3. Fallback to hardcoded data (search by slug)
    if (!parish && window.parishData) {
        parish = window.parishData.find(p => p.slug === parishId) || null;
    }

    if (!parish) {
        showError('This parish does not exist.');
        return;
    }

    // Populate the page (same as before)
    const parishName = parish.name || 'Parish';
    const seoTitle = `${parishName} | Diocese of Igbomina West`;
    const seoDescription = parish.history || parish.description || `${parishName} — a parish of the Diocese.`;
    const pageUrl = `https://example.com/parish.html?id=${encodeURIComponent(parishId)}`;

    document.title = seoTitle;
    document.getElementById('meta-description')?.setAttribute('content', seoDescription.slice(0, 300));
    document.getElementById('canonical-link')?.setAttribute('href', pageUrl);
    document.getElementById('og-title')?.setAttribute('content', seoTitle);
    document.getElementById('og-description')?.setAttribute('content', seoDescription.slice(0, 300));
    document.getElementById('og-url')?.setAttribute('content', pageUrl);

    nameElem.textContent = parishName;

    const image = parish.image_url || parish.imageUrl || parish.imageBase64 || '';
    if (image) {
        imageElem.src = image;
        imageElem.alt = parishName;
        imageElem.style.display = 'block';
    } else {
        imageElem.style.display = 'none';
    }

    if (parish.location) {
        locationElem.innerHTML = `<strong>Location:</strong> ${escapeHTML(parish.location)}`;
        locationElem.style.display = '';
    } else {
        locationElem.style.display = 'none';
    }

    if (parish.founded) {
        foundedElem.innerHTML = `<strong>Founded:</strong> ${escapeHTML(parish.founded)}`;
        foundedElem.style.display = '';
    } else {
        foundedElem.style.display = 'none';
    }

    if (parish.priests) {
        priestsElem.innerHTML = `<strong>Priests:</strong> ${escapeHTML(parish.priests)}`;
        priestsElem.style.display = '';
    } else {
        priestsElem.style.display = 'none';
    }

    historyElem.innerHTML = `
        <h2>History</h2>
        <p>${escapeHTML(parish.history || parish.description || 'No history available.')}</p>
    `;

    // ---- NEW LINE: Remove loading skeleton once content is ready ----
    document.querySelector('.parish-container')?.classList.add('loaded');
}