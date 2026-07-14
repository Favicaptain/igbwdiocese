import { db } from './firebase-config.js';
import { collection, getDocs, query, orderBy, limit, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/**
 * Generic Fetch & Render Function
 * @param {string} colName - Collection name
 * @param {string} containerId - Element ID to inject HTML
 * @param {function} renderFn - Function that returns HTML string for one item
 * @param {object} options - query options (limit, order)
 */
const fetchData = (colName, containerId, renderFn, options = {}) => {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Show Loading
    container.innerHTML = '<div class="loading-spinner"></div>';

    let q = collection(db, colName);
    
    // Default sorting by date descending
    const orderField = options.orderBy || 'date';
    const direction = options.direction || 'desc';
    
    if (options.limit) {
        q = query(q, orderBy(orderField, direction), limit(options.limit));
    } else {
        q = query(q, orderBy(orderField, direction));
    }

    // Use onSnapshot for real-time updates
    onSnapshot(q, (snapshot) => {
        if (snapshot.empty) {
            container.innerHTML = `<p class="empty-state">No ${colName} items found at this time.</p>`;
            return;
        }

        let html = '';
        snapshot.forEach(doc => {
            html += renderFn({ id: doc.id, ...doc.data() });
        });
        container.innerHTML = html;
    }, (error) => {
        console.error(`Error fetching ${colName}:`, error);
        container.innerHTML = `
            <div class="error-state">
                <p>Unable to load ${colName}. Please check your connection.</p>
                <button class="btn btn-outline" onclick="location.reload()">Retry</button>
            </div>
        `;
    });
};

// Escape user-supplied text before it's inserted via innerHTML, to prevent
// stored-XSS if a Firestore document ever contains HTML/script content.
const escapeHTML = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

// Render Functions
const newsRenderer = (item) => `
    <article class="card news-card">
        ${item.imageBase64 ? `<img src="${item.imageBase64}" alt="${escapeHTML(item.title)}" class="news-img">` : ''}
        <div class="card-body">
            <span class="date-tag">${new Date(item.date).toLocaleDateString()}</span>
            <h3 class="serif">${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.summary)}</p>
        </div>
    </article>
`;

const eventRenderer = (item) => `
    <div class="card event-card">
        <div class="card-body">
            <div style="display: flex; gap: 1rem; align-items: center;">
                <div class="date-badge">
                    <span class="day">${new Date(item.date).getDate()}</span>
                    <span class="month">${new Date(item.date).toLocaleString('default', { month: 'short' })}</span>
                </div>
                <div>
                    <h3 class="serif">${escapeHTML(item.title)}</h3>
                    <p><strong>${escapeHTML(item.time)}</strong> | ${escapeHTML(item.location)}</p>
                </div>
            </div>
            <p style="margin-top: 1rem;">${escapeHTML(item.description)}</p>
        </div>
    </div>
`;

const sermonRenderer = (item) => `
    <div class="card sermon-card">
        <div class="card-body">
            <h3 class="serif">${escapeHTML(item.title)}</h3>
            <p><em>${escapeHTML(item.preacher)}</em> &bull; ${new Date(item.date).toLocaleDateString()}</p>
            <a href="${escapeHTML(item.linkUrl)}" target="_blank" class="btn btn-outline" style="margin-top: 1rem; padding: 0.5rem 1rem;">Watch/Listen</a>
        </div>
    </div>
`;

const galleryRenderer = (item) => `
    <div class="gallery-item">
        <img src="${item.imageBase64}" alt="${escapeHTML(item.caption) || 'Gallery Image'}" loading="lazy">
        ${item.caption ? `<div class="caption">${escapeHTML(item.caption)}</div>` : ''}
    </div>
`;

const clergyRenderer = (item) => {
    const image = item.imageUrl || item.imageBase64 || '';
    return `
    <div class="card card-body clergy-card">
        ${image
            ? `<img src="${image}" alt="${escapeHTML(item.name)}">`
            : `<div class="clergy-placeholder-img" role="img" aria-label="No photo available">No photo available</div>`}
        <h2 class="serif">${escapeHTML(item.name)}</h2>
        <p>
            ${item.ordainedYear ? `Ordained: ${escapeHTML(item.ordainedYear)}<br>` : ''}
            ${item.currentParish ? `Current Parish: ${escapeHTML(item.currentParish)}<br>` : ''}
            ${item.previousPostings ? `Previous Postings: ${escapeHTML(item.previousPostings)}` : ''}
        </p>
        ${item.bio ? `<p>${escapeHTML(item.bio)}</p>` : ''}
    </div>
`;};

const leadershipRenderer = (item) => {
    const image = item.imageUrl || item.imageBase64 || '';
    return `
    <div class="card card-body">
        ${image ? `<img src="${image}" alt="${escapeHTML(item.name)}" style="width:100%;border-radius:var(--border-radius);margin-bottom:0.5rem;">` : ''}
        <span class="date-tag">${escapeHTML(item.role)}</span>
        <h2 class="serif">${escapeHTML(item.name)}</h2>
        ${item.title ? `<p><em>${escapeHTML(item.title)}</em></p>` : ''}
        ${item.bio ? `<p>${escapeHTML(item.bio)}</p>` : ''}
    </div>
`;};

const archdeaconryRenderer = (item) => `
    <div class="card card-body">
        <h2 class="serif">${escapeHTML(item.name)}</h2>
        ${item.archdeacon ? `<p><strong>Archdeacon:</strong> ${escapeHTML(item.archdeacon)}</p>` : ''}
        ${item.description ? `<p>${escapeHTML(item.description)}</p>` : ''}
        ${item.parishesCovered ? `<p><strong>Parishes:</strong> ${escapeHTML(item.parishesCovered)}</p>` : ''}
    </div>
`;

const ministryRenderer = (item) => `
    <div class="card card-body">
        <h2 class="serif">${escapeHTML(item.name)}</h2>
        ${item.leader ? `<p><strong>Leader:</strong> ${escapeHTML(item.leader)}</p>` : ''}
        <p>${escapeHTML(item.description)}</p>
    </div>
`;

const institutionRenderer = (item) => `
    <div class="card card-body">
        ${item.category ? `<span class="date-tag">${escapeHTML(item.category)}</span>` : ''}
        <h2 class="serif">${escapeHTML(item.name)}</h2>
        ${item.description ? `<p>${escapeHTML(item.description)}</p>` : ''}
        ${item.location ? `<p><strong>Location:</strong> ${escapeHTML(item.location)}</p>` : ''}
        ${item.contactInfo ? `<p><strong>Contact:</strong> ${escapeHTML(item.contactInfo)}</p>` : ''}
    </div>
`;

const knowledgeRenderer = (item) => `
    <details class="card card-body faq-item">
        <summary class="serif" style="cursor:pointer;font-weight:600;">${escapeHTML(item.question)}</summary>
        <p style="margin-top:0.75rem;">${escapeHTML(item.answer)}</p>
    </details>
`;

const documentRenderer = (item) => `
    <div class="card card-body">
        ${item.category ? `<span class="date-tag">${escapeHTML(item.category)}</span>` : ''}
        <h2 class="serif">${escapeHTML(item.title)}</h2>
        ${item.description ? `<p>${escapeHTML(item.description)}</p>` : ''}
        <a href="${escapeHTML(item.fileUrl)}" target="_blank" rel="noopener" class="btn btn-outline" style="margin-top: 1rem; padding: 0.5rem 1rem;">View Document</a>
    </div>
`;

const downloadRenderer = (item) => `
    <div class="card card-body">
        ${item.category ? `<span class="date-tag">${escapeHTML(item.category)}</span>` : ''}
        <h2 class="serif">${escapeHTML(item.title)}</h2>
        ${item.description ? `<p>${escapeHTML(item.description)}</p>` : ''}
        <a href="${escapeHTML(item.fileUrl)}" target="_blank" rel="noopener" class="btn btn-outline" style="margin-top: 1rem; padding: 0.5rem 1rem;">Download</a>
    </div>
`;

// Export Specific Page Loaders
export const loadLatestNews = () => fetchData('news', 'latest-news-container', newsRenderer, { limit: 3 });
export const loadAllNews = () => fetchData('news', 'news-grid', newsRenderer);
export const loadAllEvents = () => fetchData('events', 'events-grid', eventRenderer, { orderBy: 'date', direction: 'asc' });
export const loadAllSermons = () => fetchData('sermons', 'sermons-grid', sermonRenderer);
export const loadAllClergy = () => fetchData('clergy', 'clergy-grid', clergyRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadLeadership = () => fetchData('leadership', 'leadership-grid', leadershipRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadAllArchdeaconries = () => fetchData('archdeaconries', 'archdeaconries-grid', archdeaconryRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadAllMinistries = () => fetchData('ministries', 'ministries-grid', ministryRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadAllInstitutions = () => fetchData('institutions', 'institutions-grid', institutionRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadKnowledgeBase = () => fetchData('knowledge', 'knowledge-grid', knowledgeRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadAllDocuments = () => fetchData('documents', 'documents-grid', documentRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadAllDownloads = () => fetchData('downloads', 'downloads-grid', downloadRenderer, { orderBy: 'createdAt', direction: 'desc' });
export const loadAllGallery = () => fetchData('gallery', 'gallery-grid', galleryRenderer);

// Global styles for these components
const injectDataStyles = () => {
    const style = document.createElement('style');
    style.textContent = `
        .date-tag { font-size: 0.8rem; color: var(--secondary-color); font-weight: 600; text-transform: uppercase; }
        .news-img { width: 100%; height: 200px; object-fit: cover; }
        .date-badge { 
            background: var(--primary-color); 
            color: var(--white); 
            padding: 0.5rem; 
            border-radius: var(--border-radius); 
            text-align: center;
            min-width: 60px;
        }
        .date-badge .day { display: block; font-size: 1.5rem; font-weight: 700; line-height: 1; }
        .date-badge .month { font-size: 0.8rem; text-transform: uppercase; }
        .gallery-item { position: relative; overflow: hidden; border-radius: var(--border-radius); }
        .gallery-item img { transition: var(--transition); width: 100%; height: 250px; object-fit: cover; }
        .gallery-item:hover img { transform: scale(1.05); }
        .gallery-item .caption {
            position: absolute; bottom: 0; left: 0; right: 0;
            background: rgba(0,0,0,0.7); color: white; padding: 0.5rem;
            font-size: 0.9rem; transform: translateY(100%); transition: var(--transition);
        }
        .gallery-item:hover .caption { transform: translateY(0); }
        .empty-state, .error-state { text-align: center; grid-column: 1 / -1; padding: var(--spacing-md); color: var(--text-secondary); }
    `;
    document.head.appendChild(style);
};
injectDataStyles();
