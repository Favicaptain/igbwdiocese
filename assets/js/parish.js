import { db } from './firebase-config.js';
import {
    doc,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

const params = new URLSearchParams(window.location.search);
const parishId = params.get('id');

const nameElem = document.getElementById('parish-name');
const imageElem = document.getElementById('parish-image');
const locationElem = document.getElementById('parish-location');
const foundedElem = document.getElementById('parish-founded');
const priestsElem = document.getElementById('parish-priests');
const historyElem = document.getElementById('parish-history');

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

    try {

        const ref = doc(db, 'parishes', parishId);

        const snap = await getDoc(ref);

        if (!snap.exists()) {
            showError('This parish does not exist.');
            return;
        }

        const parish = snap.data();

        // Page title + SEO metadata, specific to this parish
        const parishName = parish.name || 'Parish';
        const seoTitle = `${parishName} | Diocese of Igbomina West`;
        const seoDescription = parish.history || parish.description ||
            `${parishName} — a parish of the Diocese of Igbomina West.`;
        const pageUrl = `https://example.com/parish.html?id=${encodeURIComponent(parishId)}`;

        document.title = seoTitle;
        document.getElementById('meta-description')?.setAttribute('content', seoDescription.slice(0, 300));
        document.getElementById('canonical-link')?.setAttribute('href', pageUrl);
        document.getElementById('og-title')?.setAttribute('content', seoTitle);
        document.getElementById('og-description')?.setAttribute('content', seoDescription.slice(0, 300));
        document.getElementById('og-url')?.setAttribute('content', pageUrl);

        // Parish name
        nameElem.textContent = parishName;

        // Image
        const image = parish.imageUrl || parish.imageBase64 || '';

        if (image) {
            imageElem.src = image;
            imageElem.alt = parish.name || 'Parish Image';
            imageElem.style.display = 'block';
        } else {
            imageElem.style.display = 'none';
        }

        // Location
        if (parish.location) {
            locationElem.innerHTML =
                `<strong>Location:</strong> ${escapeHTML(parish.location)}`;
        } else {
            locationElem.style.display = 'none';
        }

        // Founded
        if (parish.founded) {
            foundedElem.innerHTML =
                `<strong>Founded:</strong> ${escapeHTML(parish.founded)}`;
        } else {
            foundedElem.style.display = 'none';
        }

        // Priests
        if (parish.priests) {
            priestsElem.innerHTML =
                `<strong>Priests:</strong> ${escapeHTML(parish.priests)}`;
        } else {
            priestsElem.style.display = 'none';
        }

        // History / Description
        historyElem.innerHTML = `
            <h2>History</h2>
            <p>${escapeHTML(parish.history || parish.description || 'No history available.')}</p>
        `;

    } catch (error) {

        console.error(error);

        showError(
            'An error occurred while loading this parish.'
        );

    }
}