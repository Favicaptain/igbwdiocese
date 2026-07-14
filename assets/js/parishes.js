import { db } from './firebase-config.js';
import { collection, query, orderBy, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const listElem = document.getElementById('parish-list');

// Escape user-supplied text before it's inserted via innerHTML, to prevent
// stored-XSS if a Firestore document ever contains HTML/script content.
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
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
    return clean.length > len
        ? clean.slice(0, len).trim() + '…'
        : clean;
}

function showMessage(message, isError = false) {
    const color = isError
        ? 'var(--error)'
        : 'var(--text-secondary)';

    listElem.innerHTML = `
        <div style="text-align:center;padding:2rem;color:${color};">
            ${message}
        </div>
    `;
}

function createCard(item) {

    const card = document.createElement('div');
    card.className = 'parish-card card';

    const href = `parish.html?id=${encodeURIComponent(item.id)}`;

    const image = item.imageUrl || item.imageBase64 || '';
    const name = escapeHTML(item.name) || 'Unnamed Parish';

    card.innerHTML = `

        <a href="${href}">

            ${
                image
                    ? `<img src="${image}" alt="${name}">`
                    : ''
            }

            <div class="parish-card-body">

                <h2 class="serif">
                    ${name}
                </h2>

                <p>
                    ${snippet(
                        item.history ||
                        item.description ||
                        item.ministries ||
                        ''
                    )}
                </p>

                <div style="margin-top:1rem;font-size:.9rem;color:var(--text-secondary);">

                    ${
                        item.founded
                            ? `<div><strong>Founded:</strong> ${escapeHTML(item.founded)}</div>`
                            : ''
                    }

                    ${
                        item.priests
                            ? `<div><strong>Priests:</strong> ${escapeHTML(item.priests)}</div>`
                            : ''
                    }

                    ${
                        item.location
                            ? `<div><strong>Location:</strong> ${escapeHTML(item.location)}</div>`
                            : ''
                    }

                </div>

            </div>

        </a>

    `;

    return card;
}

function renderParishes(parishes) {

    listElem.innerHTML = '';

    if (!parishes || parishes.length === 0) {

        showMessage(
            'No parishes found. Add parishes through the Admin Dashboard.'
        );

        return;
    }

    parishes.forEach(parish => {
        listElem.appendChild(createCard(parish));
    });
}

function loadFromFirestore() {

    if (!db) {
        showMessage('Unable to connect. Please check your internet connection and try again.', true);
        return;
    }

    try {

        const q = query(
            collection(db, 'parishes'),
            orderBy('createdAt', 'desc')
        );

        onSnapshot(
            q,

            snapshot => {

                const parishes = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                renderParishes(parishes);

            },

            error => {
                console.error(error);
                showMessage('Unable to load parishes right now. Please check your connection and try again.', true);
            }

        );

    } catch (error) {
        console.error(error);
        showMessage('Unable to load parishes right now. Please check your connection and try again.', true);
    }
}

window.addEventListener('DOMContentLoaded', loadFromFirestore);
