import { db, auth, app } from './firebase-config.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    setDoc,
    onSnapshot,
    query,
    where,
    orderBy,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage, ref as storageRef, uploadString, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const storage = (typeof app !== 'undefined') ? getStorage(app) : null;

// Every content section a Content Admin can be scoped to. Keep this in sync
// with VALID_SECTIONS in netlify/functions/manage-admin.js (no longer used)
// and the collection names checked in firestore.rules.
const VALID_SECTIONS = [
    'news', 'events', 'sermons', 'gallery', 'parishes',
    'clergy', 'leadership', 'archdeaconries', 'ministries',
    'institutions', 'knowledge', 'documents', 'downloads',
];

// State
let currentTab = 'news';
let unsubscribe = null;
let canManageAdmins = false;
let currentUserEmail = '';
// null = full access (Super Admin); otherwise the array of sections this
// Content Admin is scoped to.
let myPermissions = null;

// DOM Elements
const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const adminForm = document.getElementById('admin-form');
const itemsList = document.getElementById('items-list');
const tabButtons = document.querySelectorAll('.tab-btn');
const formFields = document.getElementById('form-fields');
const editorTitle = document.getElementById('editor-title');
const editorArea = document.getElementById('editor-area');
const listArea = document.getElementById('list-area');
const adminsArea = document.getElementById('admins-area');
const adminsTabBtn = document.getElementById('admins-tab-btn');

// 1. Auth Logic
onAuthStateChanged(auth, async (user) => {
    if (user) {
        loginSection.style.display = 'none';
        dashboardSection.style.display = 'block';
        currentUserEmail = user.email || '';

        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        // For new users, create a visitor profile with no access.
        if (!userSnap.exists()) {
            await setDoc(userRef, {
                name: user.displayName || "",
                email: user.email || "",
                role: "visitor",
                active: true,
                permissions: {
                    dashboard: false,
                    news: false,
                    events: false,
                    sermons: false,
                    gallery: false,
                    parishes: false,
                    clergy: false,
                    leadership: false,
                    archdeaconries: false,
                    ministries: false,
                    institutions: false,
                    knowledge: false,
                    documents: false,
                    downloads: false,
                    users: false,
                    admins: false,
                    settings: false
                },
                createdAt: serverTimestamp(),
                lastLogin: serverTimestamp()
            });
        } else {
            // Existing user – just update last login, never overwrite role/permissions.
            await updateDoc(userRef, { lastLogin: serverTimestamp() });
        }

        // Read final user data.
        const userData = (await getDoc(userRef)).data();
        if (!userData) {
            await signOut(auth);
            alert("User profile not found.");
            return;
        }
        if (userData.active === false) {
            await signOut(auth);
            alert("Your account has been disabled.");
            return;
        }

        canManageAdmins = userData.role === "super_admin";
        if (canManageAdmins) {
            myPermissions = null; // Full access
        } else {
            const perms = userData.permissions || {};
            myPermissions = Object.keys(perms).filter(key => perms[key] === true);
        }

        adminsTabBtn.style.display = canManageAdmins ? 'inline-block' : 'none';
        applyTabVisibility();

        const oldMsg = document.getElementById('no-permissions-msg');
        if (oldMsg) oldMsg.remove();

        if (!canManageAdmins && myPermissions.length === 0) {
            editorArea.style.display = 'none';
            listArea.style.display = 'none';
            adminsArea.style.display = 'none';
            itemsList.innerHTML = '';
            const msg = document.createElement('div');
            msg.id = 'no-permissions-msg';
            msg.className = 'card card-body';
            msg.innerHTML = `
                <h2 class="serif">No sections granted yet</h2>
                <p>Your account is logged in, but hasn't been granted access to any content
                section. Ask your Super Admin to grant you access from the Admins tab, or –
                if you just were granted access – try logging out and back in, since
                permission changes only take effect on your next login.</p>
            `;
            editorArea.insertAdjacentElement('afterend', msg);
            return;
        }

        const firstTab = getFirstVisibleTab();
        switchTab(firstTab);
    } else {
        loginSection.style.display = 'block';
        dashboardSection.style.display = 'none';
    }
});

function applyTabVisibility() {
    tabButtons.forEach(btn => {
        const tab = btn.dataset.tab;
        if (!tab || tab === 'admins') return;
        const visible = myPermissions === null || myPermissions.includes(tab);
        btn.style.display = visible ? 'inline-block' : 'none';
    });
}

function getFirstVisibleTab() {
    for (const btn of tabButtons) {
        const tab = btn.dataset.tab;
        if (tab && tab !== 'admins' && btn.style.display !== 'none') return tab;
    }
    return 'news';
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    const errorMsg = document.getElementById('login-error');
    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
        errorMsg.textContent = "Login Failed: " + err.message;
        errorMsg.style.display = 'block';
    }
});

document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));

// 2. Tab Management
tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        switchTab(btn.dataset.tab);
    });
});

function switchTab(tab) {
    currentTab = tab;

    if (tab === 'admins') {
        editorArea.style.display = 'none';
        listArea.style.display = 'none';
        adminsArea.style.display = 'block';
        if (unsubscribe) unsubscribe();
        loadAdminsList();
        return;
    }
    editorArea.style.display = 'block';
    listArea.style.display = 'block';
    adminsArea.style.display = 'none';

    editorTitle.textContent = `Add ${tab.charAt(0).toUpperCase() + tab.slice(1)}`;
    adminForm.reset();
    document.getElementById('item-id').value = '';
    processedBase64 = null;
    renderFields();
    listenToCollection();
    const exportBtn = document.getElementById('export-parishes-btn');
    if (exportBtn) exportBtn.style.display = (tab === 'parishes') ? 'inline-block' : 'none';
}

// ---------- Admin management (direct Firestore, no Netlify) ----------

function sectionLabel(section) {
    return section.charAt(0).toUpperCase() + section.slice(1);
}

function renderSectionCheckboxes(container, checkedSections = []) {
    container.innerHTML = VALID_SECTIONS.map(section => `
        <label style="font-weight:normal;display:flex;align-items:center;gap:0.4rem;">
            <input type="checkbox" value="${section}" ${checkedSections.includes(section) ? 'checked' : ''}>
            ${sectionLabel(section)}
        </label>
    `).join('');
}

function getCheckedSections(container) {
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
}

const invitePermsGrid = document.getElementById('invite-permissions-grid');
renderSectionCheckboxes(invitePermsGrid, []);
document.getElementById('invite-perms-all').addEventListener('click', () => renderSectionCheckboxes(invitePermsGrid, VALID_SECTIONS));
document.getElementById('invite-perms-none').addEventListener('click', () => renderSectionCheckboxes(invitePermsGrid, []));

async function loadAdminsList() {
    const listEl = document.getElementById('admins-list');
    listEl.innerHTML = '<p class="empty-state">Loading admins…</p>';
    try {
        // Only show content_admins and super_admins.
        const q = query(
            collection(db, "users"),
            where("role", "in", ["content_admin", "super_admin"])
        );
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            listEl.innerHTML = '<p class="empty-state">No admins found.</p>';
            return;
        }

        listEl.innerHTML = '';
        snapshot.forEach(docSnap => {
            const a = docSnap.data();
            const aId = docSnap.id;
            const isSelf = a.email === currentUserEmail;
            const sectionsTag = a.role === "super_admin"
                ? 'Full access (Super Admin)'
                : (a.permissions && Object.keys(a.permissions).length
                    ? Object.keys(a.permissions).filter(k => a.permissions[k]).map(sectionLabel).join(', ')
                    : 'No sections granted yet');

            const div = document.createElement('div');
            div.className = 'admin-item';
            div.style.flexDirection = 'column';
            div.style.alignItems = 'stretch';
            div.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span>${escapeHTML(a.email)}${isSelf ? ' (you)' : ''}<br><small style="color:var(--text-secondary);">${escapeHTML(sectionsTag)}</small></span>
                    <div>
                        ${a.role !== "super_admin" ? `<button class="btn btn-outline" data-action="edit-perms" data-uid="${escapeHTML(aId)}" data-email="${escapeHTML(a.email)}" style="padding:0.4rem 0.8rem;">Edit Sections</button>` : ''}
                        <button class="btn-delete" data-action="remove-admin" data-uid="${escapeHTML(aId)}" data-email="${escapeHTML(a.email)}" ${isSelf ? 'disabled title="You cannot remove your own access"' : ''}>Remove</button>
                    </div>
                </div>
                <div class="perm-editor" data-uid="${escapeHTML(aId)}" style="display:none;margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--border-color, #ddd);"></div>
            `;
            listEl.appendChild(div);

            if (a.role === "content_admin") {
                const editorDiv = div.querySelector('.perm-editor');
                const currentPerms = a.permissions ? Object.keys(a.permissions).filter(k => a.permissions[k]) : [];
                editorDiv.innerHTML = `
                    <div class="perm-checkboxes" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:0.4rem;"></div>
                    <div style="margin-top:0.75rem;">
                        <button type="button" class="btn btn-primary" data-action="save-perms" data-uid="${escapeHTML(aId)}" style="padding:0.4rem 0.8rem;">Save</button>
                        <button type="button" class="btn btn-outline" data-action="cancel-perms" style="padding:0.4rem 0.8rem;">Cancel</button>
                    </div>
                `;
                renderSectionCheckboxes(editorDiv.querySelector('.perm-checkboxes'), currentPerms);
            }
        });
    } catch (err) {
        listEl.innerHTML = `<p class="empty-state">Unable to load admins: ${escapeHTML(err.message)}</p>`;
    }
}

document.getElementById('admins-list').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const uid = btn.dataset.uid;
    const email = btn.dataset.email;

    if (action === 'remove-admin') {
        if (!confirm(`Remove admin access for ${email}?`)) return;
        btn.disabled = true;
        try {
            // Downgrade to visitor and remove all content permissions.
            await updateDoc(doc(db, "users", uid), {
                role: "visitor",
                permissions: {
                    dashboard: false, news: false, events: false, sermons: false, gallery: false,
                    parishes: false, clergy: false, leadership: false, archdeaconries: false,
                    ministries: false, institutions: false, knowledge: false, documents: false,
                    downloads: false, users: false, admins: false, settings: false
                }
            });
            await loadAdminsList();
        } catch (err) {
            alert('Failed to remove admin: ' + err.message);
            btn.disabled = false;
        }
        return;
    }

    if (action === 'edit-perms') {
        const editorDiv = document.querySelector(`.perm-editor[data-uid="${CSS.escape(uid)}"]`);
        if (editorDiv) editorDiv.style.display = editorDiv.style.display === 'none' ? 'block' : 'none';
        return;
    }

    if (action === 'cancel-perms') {
        const editorDiv = btn.closest('.perm-editor');
        if (editorDiv) editorDiv.style.display = 'none';
        return;
    }

    if (action === 'save-perms') {
        const editorDiv = document.querySelector(`.perm-editor[data-uid="${CSS.escape(uid)}"]`);
        const checked = getCheckedSections(editorDiv.querySelector('.perm-checkboxes'));
        btn.disabled = true;
        try {
            // Build a clean permissions map.
            const perms = {};
            VALID_SECTIONS.forEach(s => { perms[s] = checked.includes(s); });
            await updateDoc(doc(db, "users", uid), { permissions: perms });
            await loadAdminsList();
        } catch (err) {
            alert('Failed to update sections: ' + err.message);
            btn.disabled = false;
        }
    }
});

// Invite form: promote an existing user (must have signed in at least once).
document.getElementById('invite-admin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('invite-email').value.trim();
    const permissions = getCheckedSections(invitePermsGrid);
    const resultBox = document.getElementById('invite-result');

    if (permissions.length === 0) {
        resultBox.style.display = 'block';
        resultBox.textContent = 'Check at least one section for this admin to manage.';
        return;
    }

    resultBox.style.display = 'block';
    resultBox.textContent = 'Working…';
    try {
        // Look for the user by email.
        const q = query(collection(db, "users"), where("email", "==", email));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            resultBox.innerHTML = `<p>No user with email <strong>${escapeHTML(email)}</strong> found. 
            They need to sign in to the admin dashboard at least once before they can be promoted. 
            You can send them this login page: <a href="/reg.html">Admin Login</a>.</p>`;
            return;
        }

        const userDoc = snapshot.docs[0];
        const perms = {};
        VALID_SECTIONS.forEach(s => { perms[s] = permissions.includes(s); });
        await updateDoc(doc(db, "users", userDoc.id), {
            role: "content_admin",
            permissions: perms
        });

        resultBox.innerHTML = `<p><strong>${escapeHTML(email)}</strong> has been promoted to Content Admin with access to: 
        ${escapeHTML(permissions.map(sectionLabel).join(', '))}.</p>`;
        document.getElementById('invite-admin-form').reset();
        renderSectionCheckboxes(invitePermsGrid, []);
        loadAdminsList();
    } catch (err) {
        resultBox.textContent = 'Failed: ' + err.message;
    }
});

// ---------- (rest of the file unchanged) ----------
// ... (dynamic form fields, image pipeline, CRUD operations, export)

// 3. Dynamic Form Fields
function renderFields() {
    let html = '';
    if (currentTab === 'news') {
        html = `
            <div><label>Title</label><input type="text" id="title" required></div>
            <div><label>Summary</label><textarea id="summary" required></textarea></div>
            <div><label>Date</label><input type="date" id="date" required></div>
            <div><label>Image</label><input type="file" id="image-file" accept="image/*"><img id="image-preview"></div>
        `;
    } else if (currentTab === 'events') {
        html = `
            <div><label>Event Title</label><input type="text" id="title" required></div>
            <div><label>Date</label><input type="date" id="date" required></div>
            <div><label>Time</label><input type="text" id="time" placeholder="e.g. 10:00 AM" required></div>
            <div><label>Location</label><input type="text" id="location" required></div>
            <div><label>Description</label><textarea id="description" required></textarea></div>
        `;
    } else if (currentTab === 'sermons') {
        html = `
            <div><label>Title</label><input type="text" id="title" required></div>
            <div><label>Preacher</label><input type="text" id="preacher" required></div>
            <div><label>Date</label><input type="date" id="date" required></div>
            <div><label>Video/Audio Link (URL)</label><input type="url" id="linkUrl" required></div>
        `;
    } else if (currentTab === 'gallery') {
        html = `
            <div><label>Caption</label><input type="text" id="caption"></div>
            <div><label>Date</label><input type="date" id="date" required></div>
            <div><label>Image</label><input type="file" id="image-file" accept="image/*" required><img id="image-preview"></div>
        `;
    } else if (currentTab === 'parishes') {
        html = `
            <div><label>Parish Name</label><input type="text" id="parishName" required></div>
            <div><label>Short identifier (e.g. st-peters-anglican)</label><input type="text" id="parishSlug" required></div>
            <div><label>History</label><textarea id="history"></textarea></div>
            <div><label>Founded</label><input type="text" id="founded"></div>
            <div><label>Priests</label><input type="text" id="priests" placeholder="Comma-separated"></div>
            <div><label>Service Times</label><textarea id="serviceTimes"></textarea></div>
            <div><label>Ministries</label><input type="text" id="ministries" placeholder="Comma-separated"></div>
            <div><label>Location</label><input type="text" id="location"></div>
            <div><label>Patron Saint</label><input type="text" id="patron"></div>
            <div><label>Phone</label><input type="text" id="phone"></div>
            <div><label>Email</label><input type="email" id="email"></div>
        `;
    } else if (currentTab === 'clergy') {
        html = `
            <div><label>Name</label><input type="text" id="name" required placeholder="e.g. Rev. Canon [Name]"></div>
            <div><label>Ordained Year</label><input type="text" id="ordainedYear" placeholder="e.g. 2010"></div>
            <div><label>Current Parish</label><input type="text" id="currentParish"></div>
            <div><label>Previous Postings</label><input type="text" id="previousPostings" placeholder="Comma-separated"></div>
            <div><label>Bio</label><textarea id="bio"></textarea></div>
            <div><label>Photo (with consent to publish)</label><input type="file" id="image-file" accept="image/*"><img id="image-preview"></div>
        `;
    } else if (currentTab === 'leadership') {
        html = `
            <div><label>Category</label>
                <select id="role" required>
                    <option value="Diocesan Officer">Diocesan Officer</option>
                    <option value="Archdeacon">Archdeacon</option>
                </select>
            </div>
            <div><label>Name</label><input type="text" id="name" required></div>
            <div><label>Title / Role</label><input type="text" id="title" placeholder="e.g. Diocesan Secretary"></div>
            <div><label>Bio</label><textarea id="bio"></textarea></div>
            <div><label>Photo</label><input type="file" id="image-file" accept="image/*"><img id="image-preview"></div>
        `;
        // Note: the current and founding Bishop are hardcoded directly on
        // leadership.html (with their full biographies), not managed here -
        // this tab is only for Diocesan Officers and Archdeacons, to avoid
        // a duplicate or conflicting "Bishop" entry appearing on the page.
    } else if (currentTab === 'archdeaconries') {
        html = `
            <div><label>Archdeaconry Name</label><input type="text" id="name" required placeholder="e.g. North Archdeaconry"></div>
            <div><label>Archdeacon</label><input type="text" id="archdeacon"></div>
            <div><label>Description</label><textarea id="description"></textarea></div>
            <div><label>Parishes Covered</label><input type="text" id="parishesCovered" placeholder="Comma-separated"></div>
        `;
    } else if (currentTab === 'ministries') {
        html = `
            <div><label>Ministry Name</label><input type="text" id="name" required placeholder="e.g. Mothers' Union"></div>
            <div><label>Leader / Coordinator</label><input type="text" id="leader"></div>
            <div><label>Description</label><textarea id="description" required></textarea></div>
        `;
    } else if (currentTab === 'institutions') {
        html = `
            <div><label>Name</label><input type="text" id="name" required></div>
            <div><label>Category</label>
                <select id="category">
                    <option value="School">School</option>
                    <option value="Hospital">Hospital</option>
                    <option value="Guest House">Guest House</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            <div><label>Description</label><textarea id="description"></textarea></div>
            <div><label>Location</label><input type="text" id="location"></div>
            <div><label>Contact (phone/email)</label><input type="text" id="contactInfo"></div>
        `;
    } else if (currentTab === 'knowledge') {
        html = `
            <div><label>Question</label><input type="text" id="question" required placeholder="e.g. What is Anglicanism?"></div>
            <div><label>Answer</label><textarea id="answer" required></textarea></div>
        `;
    } else if (currentTab === 'documents') {
        html = `
            <div><label>Title</label><input type="text" id="title" required placeholder="e.g. Diocesan Constitution"></div>
            <div><label>Description</label><textarea id="description"></textarea></div>
            <div><label>Category</label><input type="text" id="category" placeholder="e.g. Constitution, Synod Report"></div>
            <div><label>File Link (URL)</label><input type="url" id="fileUrl" required placeholder="Link to a hosted PDF, e.g. Google Drive share link"></div>
        `;
    } else if (currentTab === 'downloads') {
        html = `
            <div><label>Title</label><input type="text" id="title" required></div>
            <div><label>Description</label><textarea id="description"></textarea></div>
            <div><label>Category</label>
                <select id="category">
                    <option value="Logos">Logos</option>
                    <option value="Forms">Forms</option>
                    <option value="Media">Media</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            <div><label>File Link (URL)</label><input type="url" id="fileUrl" required placeholder="Link to a hosted file, e.g. Google Drive share link"></div>
        `;
    }
    formFields.innerHTML = html;
    
    // Setup preview for image files
    const fileInput = document.getElementById('image-file');
    if (fileInput) {
        fileInput.addEventListener('change', handleImageSelect);
    }
}

// 4. Image Pipeline
let processedBase64 = null;

async function handleImageSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const MAX_SIZE = 1200;

            if (width > height) {
                if (width > MAX_SIZE) {
                    height *= MAX_SIZE / width;
                    width = MAX_SIZE;
                }
            } else {
                if (height > MAX_SIZE) {
                    width *= MAX_SIZE / height;
                    height = MAX_SIZE;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            
            processedBase64 = canvas.toDataURL('image/jpeg', 0.75);
            
            const preview = document.getElementById('image-preview');
            preview.src = processedBase64;
            preview.style.display = 'block';
            
            const sizeKB = Math.round((processedBase64.length * 3/4) / 1024);
            console.log(`Image processed: ~${sizeKB} KB`);
            
            if (processedBase64.length > 1000000) {
                alert("Image is too large even after compression. Please use a smaller file.");
                processedBase64 = null;
                e.target.value = '';
            }
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

// 5. CRUD Operations
adminForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    const id = document.getElementById('item-id').value;
    const data = {
        updatedAt: serverTimestamp()
    };

    // Gather common fields
    if (document.getElementById('title')) data.title = document.getElementById('title').value;
    if (document.getElementById('date')) data.date = document.getElementById('date').value;
    if (document.getElementById('summary')) data.summary = document.getElementById('summary').value;
    if (document.getElementById('description')) data.description = document.getElementById('description').value;
    if (document.getElementById('time')) data.time = document.getElementById('time').value;
    if (document.getElementById('location')) data.location = document.getElementById('location').value;
    if (document.getElementById('preacher')) data.preacher = document.getElementById('preacher').value;
    if (document.getElementById('linkUrl')) data.linkUrl = document.getElementById('linkUrl').value;
    if (document.getElementById('caption')) data.caption = document.getElementById('caption').value;
    if (document.getElementById('name')) data.name = document.getElementById('name').value;
    if (document.getElementById('bio')) data.bio = document.getElementById('bio').value;
    if (document.getElementById('category')) data.category = document.getElementById('category').value;
    if (document.getElementById('fileUrl')) data.fileUrl = document.getElementById('fileUrl').value;
    // Clergy
    if (currentTab === 'clergy') {
        data.ordainedYear = document.getElementById('ordainedYear')?.value || '';
        data.currentParish = document.getElementById('currentParish')?.value || '';
        data.previousPostings = document.getElementById('previousPostings')?.value || '';
    }
    // Leadership
    if (currentTab === 'leadership') {
        data.role = document.getElementById('role')?.value || '';
        data.title = document.getElementById('title')?.value || '';
    }
    // Archdeaconries
    if (currentTab === 'archdeaconries') {
        data.archdeacon = document.getElementById('archdeacon')?.value || '';
        data.parishesCovered = document.getElementById('parishesCovered')?.value || '';
    }
    // Ministries
    if (currentTab === 'ministries') {
        data.leader = document.getElementById('leader')?.value || '';
    }
    // Institutions
    if (currentTab === 'institutions') {
        data.contactInfo = document.getElementById('contactInfo')?.value || '';
    }
    // Knowledge base
    if (currentTab === 'knowledge') {
        data.question = document.getElementById('question')?.value || '';
        data.answer = document.getElementById('answer')?.value || '';
    }
    
    if (processedBase64) {
        // If Firebase Storage is available, upload and store a public URL
        if (storage) {
            try {
                const slugVal = data.slug || document.getElementById('parishSlug')?.value || (data.name || currentTab).toLowerCase().replace(/[^a-z0-9]+/g, '-') || `${currentTab}-${Date.now()}`;
                const filename = `${slugVal}-${Date.now()}.jpg`;
                const sRef = storageRef(storage, `${currentTab}/${filename}`);
                await uploadString(sRef, processedBase64, 'data_url');
                const url = await getDownloadURL(sRef);
                data.imageUrl = url;
            } catch (err) {
                console.warn('Firebase Storage upload failed, falling back to embedded image', err);
                data.imageBase64 = processedBase64;
            }
        } else {
            data.imageBase64 = processedBase64;
        }
    }

    // Parishes: collect detailed fields
    if (currentTab === 'parishes') {
        data.name = document.getElementById('parishName')?.value || '';
        data.slug = document.getElementById('parishSlug')?.value || (`parish-${Date.now()}`);
        data.history = document.getElementById('history')?.value || '';
        data.founded = document.getElementById('founded')?.value || '';
        data.priests = document.getElementById('priests')?.value || '';
        data.serviceTimes = document.getElementById('serviceTimes')?.value || '';
        data.ministries = document.getElementById('ministries')?.value || '';
        data.location = document.getElementById('location')?.value || '';
        data.patron = document.getElementById('patron')?.value || '';
        data.phone = document.getElementById('phone')?.value || '';
        data.email = document.getElementById('email')?.value || '';
    }

    try {
        if (!db) {
            throw new Error('Not connected to the database. Check your internet connection and reload the page before saving.');
        }
        if (id) {
            await updateDoc(doc(db, currentTab, id), data);
        } else {
            data.createdAt = serverTimestamp();
            await addDoc(collection(db, currentTab), data);
        }
        adminForm.reset();
        document.getElementById('item-id').value = '';
        processedBase64 = null;
        if (document.getElementById('image-preview')) document.getElementById('image-preview').style.display = 'none';
        alert("Item saved successfully!");
    } catch (err) {
        console.error(err);
        alert("Error saving: " + err.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Item';
    }
});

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

function listenToCollection() {
    if (unsubscribe) unsubscribe();

    if (!db) {
        itemsList.innerHTML = '<p class="empty-state">Not connected to the database. Check your internet connection and reload the page.</p>';
        return;
    }

    const q = query(collection(db, currentTab), orderBy('createdAt', 'desc'));
    unsubscribe = onSnapshot(q, (snapshot) => {
        itemsList.innerHTML = '';
        if (snapshot.empty) {
            itemsList.innerHTML = '<p class="empty-state">No items yet.</p>';
            return;
        }
        snapshot.forEach(docSnap => {
            const item = docSnap.data();
            const div = document.createElement('div');
            div.className = 'admin-item';
            const displayTitle = escapeHTML(item.title || item.name || item.caption || item.question || 'Untitled');
            const displayDate = escapeHTML(item.date || 'No Date');
            div.innerHTML = `
                <span>${displayTitle} (${displayDate})</span>
                <div>
                    <button class="tab-btn" onclick='window.editItemWithData(${JSON.stringify(JSON.stringify(item))}, "${docSnap.id}")'>Edit</button>
                    <button class="btn-delete" onclick="window.deleteItem('${docSnap.id}')">Delete</button>
                </div>
            `;
            itemsList.appendChild(div);
        });
    }, (error) => {
        console.error(error);
        itemsList.innerHTML = '<p class="empty-state">Unable to load items. Check your connection and reload.</p>';
    });
}

window.deleteItem = async (id) => {
    if (confirm("Are you sure you want to delete this?")) {
        try {
            await deleteDoc(doc(db, currentTab, id));
        } catch (err) {
            alert("Error deleting: " + err.message);
        }
    }
};

window.editItemWithData = (dataJson, id) => {
    const item = JSON.parse(dataJson);
    document.getElementById('item-id').value = id || '';
    // Populate fields depending on tab
    if (currentTab === 'parishes') {
        document.getElementById('parishName').value = item.name || '';
        document.getElementById('parishSlug').value = item.slug || '';
        document.getElementById('history').value = item.history || '';
        document.getElementById('founded').value = item.founded || '';
        document.getElementById('priests').value = item.priests || '';
        document.getElementById('serviceTimes').value = item.serviceTimes || '';
        document.getElementById('ministries').value = item.ministries || '';
        document.getElementById('location').value = item.location || '';
        document.getElementById('patron').value = item.patron || '';
        document.getElementById('phone').value = item.phone || '';
        document.getElementById('email').value = item.email || '';
        editorTitle.textContent = 'Edit Parish';
    } else {
        // Generic: populate any field currently in the form whose id matches a
        // property on the stored item. Works for every tab automatically,
        // since each tab's field ids match the Firestore field names.
        formFields.querySelectorAll('input, textarea, select').forEach(el => {
            if (el.type === 'file') return; // can't repopulate a file input
            if (Object.prototype.hasOwnProperty.call(item, el.id)) {
                el.value = item[el.id] || '';
            }
        });
        editorTitle.textContent = `Edit ${currentTab.charAt(0).toUpperCase() + currentTab.slice(1)}`;
    }
    // Show existing image as a preview if present (clergy/leadership/news/gallery)
    const existingImage = item.imageUrl || item.imageBase64;
    const preview = document.getElementById('image-preview');
    if (existingImage && preview) {
        preview.src = existingImage;
        preview.style.display = 'block';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

document.getElementById('cancel-btn').addEventListener('click', () => {
    adminForm.reset();
    document.getElementById('item-id').value = '';
    processedBase64 = null;
    if (document.getElementById('image-preview')) document.getElementById('image-preview').style.display = 'none';
    editorTitle.textContent = `Add ${currentTab.charAt(0).toUpperCase() + currentTab.slice(1)}`;
});

// Export all parishes as JSON for server-side publishing
const exportBtn = document.getElementById('export-parishes-btn');
if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
        exportBtn.disabled = true;
        exportBtn.textContent = 'Preparing export...';
        try {
            if (!db) {
                throw new Error('Not connected to the database. Check your internet connection and reload the page.');
            }

            const arr = [];
            const { getDocs, collection } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
            const snaps = await getDocs(collection(db, 'parishes'));
            snaps.forEach(d => arr.push({ id: d.id, ...d.data() }));

            if (!arr.length) {
                throw new Error('No parish data available to export. Add a parish in Admin first.');
            }

            const blob = new Blob([JSON.stringify(arr, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'parishes_export.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            alert('Export ready: parishes_export.json');
        } catch (err) {
            console.error(err);
            alert('Export failed: ' + err.message);
        } finally {
            exportBtn.disabled = false;
            exportBtn.textContent = 'Export All Parishes (JSON)';
        }
    });
}
