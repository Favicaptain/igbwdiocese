/**
 * Partials Script - Handles shared Header and Footer
 */

const createHeader = () => {
    const headerContent = `
    <nav class="navbar">
        <div class="container nav-wrapper">
            <a href="index.html" class="logo serif">
                <img src="logo.png" alt="Diocese of Igbomina West Logo" class="logo-img">
                Diocese of Igbomina West
            </a>
            <button class="mobile-toggle" aria-label="Toggle navigation">
                <span></span>
                <span></span>
                <span></span>
            </button>
            <ul class="nav-links">
                <li><a href="index.html" data-page="index.html">Home</a></li>
                <li><a href="about.html" data-page="about.html">About</a></li>
                <li><a href="parishes.html" data-page="parishes.html">Parishes</a></li>
                <li><a href="news.html" data-page="news.html">News</a></li>
                <li><a href="events.html" data-page="events.html">Events</a></li>
                <li><a href="sermons.html" data-page="sermons.html">Sermons</a></li>
                <li><a href="gallery.html" data-page="gallery.html">Gallery</a></li>
                <li class="dropdown">
                    <a href="#" class="dropdown-toggle" aria-haspopup="true" aria-expanded="false">Resources</a>
                    <ul class="dropdown-menu">
                        <li><a href="history.html" data-page="history.html">Our History</a></li>
                        <li><a href="leadership.html" data-page="leadership.html">Leadership</a></li>
                        <li><a href="clergy.html" data-page="clergy.html">Clergy Directory</a></li>
                        <li><a href="archdeaconries.html" data-page="archdeaconries.html">Archdeaconries</a></li>
                        <li><a href="ministries.html" data-page="ministries.html">Ministries</a></li>
                        <li><a href="institutions.html" data-page="institutions.html">Institutions</a></li>
                        <li><a href="knowledge.html" data-page="knowledge.html">Knowledge Base</a></li>
                        <li><a href="documents.html" data-page="documents.html">Documents</a></li>
                        <li><a href="downloads.html" data-page="downloads.html">Downloads</a></li>
                    </ul>
                </li>
                <li><a href="contact.html" data-page="contact.html">Contact</a></li>
            </ul>
        </div>
    </nav>
    `;

    const headerElem = document.getElementById('header-placeholder');
    if (headerElem) {
        headerElem.innerHTML = headerContent;
        highlightActiveLink();
        setupMobileMenu();
    }
};

const createFooter = () => {
    const footerContent = `
    <footer class="footer">
        <div class="container">
            <div class="grid footer-grid">
                <div class="footer-info">
                    <h3 class="serif">Diocese of Igbomina West</h3>
                    <p>Building a community of faith, hope, and love.</p>
                </div>
                <div class="footer-links">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><a href="index.html">Home</a></li>
                        <li><a href="about.html">About Us</a></li>
                        <li><a href="parishes.html">Parishes</a></li>
                        <li><a href="contact.html">Contact</a></li>
                    </ul>
                </div>
                <div class="footer-contact">
                    <h4>Contact Us</h4>
                    <p>Bishop's Court, PO Box 32, Oke Osin, Iludun-Oro, Kwara State, Nigeria</p>
                    <p>Email: fvrfth@gmail.com</p>
                    <p>Phone: +234 (0)803 553 2956</p>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; ${new Date().getFullYear()} Diocese of Igbomina West. All Rights Reserved.</p>
            </div>
        </div>
    </footer>
    `;

    const footerElem = document.getElementById('footer-placeholder');
    if (footerElem) {
        footerElem.innerHTML = footerContent;
    }
};

const highlightActiveLink = () => {
    const currentPage = window.location.pathname.split("/").pop() || 'index.html';
    const links = document.querySelectorAll('.nav-links a');
    links.forEach(link => {
        const targetPage = link.getAttribute('data-page') || link.getAttribute('href')?.split('/').pop();
        if (targetPage === currentPage) {
            link.classList.add('active');
            const parentDropdown = link.closest('.dropdown');
            if (parentDropdown) {
                parentDropdown.querySelector('.dropdown-toggle')?.classList.add('active');
            }
        }
    });
};

const setupMobileMenu = () => {
    const toggle = document.querySelector('.mobile-toggle');
    const nav = document.querySelector('.nav-links');
    const dropdownToggles = document.querySelectorAll('.dropdown-toggle');
    
    if (toggle && nav) {
        toggle.addEventListener('click', () => {
            nav.classList.toggle('nav-active');
            toggle.classList.toggle('toggle-active');
        });
    }

    dropdownToggles.forEach(toggle => {
        toggle.addEventListener('click', event => {
            if (window.innerWidth <= 768) {
                event.preventDefault();
                const dropdown = toggle.parentElement;
                dropdown.classList.toggle('open');
            }
        });
    });
};

// Add necessary CSS for the navbar to style.css or keep it here
const injectNavbarStyles = () => {
    const style = document.createElement('style');
    style.textContent = `
        .navbar {
            background: var(--white);
            box-shadow: var(--shadow);
            padding: 1rem 0;
            position: sticky;
            top: 0;
            z-index: 1000;
        }
        .nav-wrapper {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 1rem;
        }
        .logo {
            font-size: 1.5rem;
            color: var(--primary-color);
            display: flex;
            align-items: center;
            gap: 0.5rem;
            text-decoration: none;
        }
        .logo-img {
            height: 40px;
            width: auto;
            vertical-align: middle;
        }
        .nav-links {
            display: flex;
            gap: 1.5rem;
            align-items: center;
        }
        .nav-links li {
            position: relative;
        }
        .nav-links a {
            font-weight: 500;
            color: var(--text-secondary);
            padding: 0.5rem 0;
            border-bottom: 2px solid transparent;
            display: inline-flex;
            align-items: center;
            gap: 0.25rem;
        }
        .nav-links a:hover, .nav-links a.active {
            color: var(--primary-color);
            border-bottom: 2px solid var(--secondary-color);
        }
        .dropdown-toggle::after {
            content: "▾";
            font-size: 0.75rem;
            margin-left: 0.25rem;
            transition: transform 0.3s ease;
        }
        .dropdown:hover > .dropdown-toggle::after {
            transform: rotate(-180deg);
        }
        .dropdown-menu {
            position: absolute;
            top: 100%;
            left: 0;
            min-width: 220px;
            background: var(--white);
            border-radius: var(--border-radius);
            box-shadow: var(--shadow);
            padding: 0.75rem 0;
            opacity: 0;
            visibility: hidden;
            transform: translateY(10px);
            transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s;
            z-index: 100;
        }
        .dropdown:hover > .dropdown-menu,
        .dropdown.open > .dropdown-menu {
            opacity: 1;
            visibility: visible;
            transform: translateY(0);
        }
        .dropdown-menu li {
            padding: 0;
        }
        .dropdown-menu a {
            display: block;
            padding: 0.75rem 1rem;
            color: var(--text-secondary);
            border-bottom: 1px solid rgba(0,0,0,0.05);
        }
        .dropdown-menu a:last-child {
            border-bottom: none;
        }
        .dropdown-menu a:hover {
            color: var(--primary-color);
            background: var(--accent-color);
        }
        .mobile-toggle {
            display: none;
            flex-direction: column;
            gap: 5px;
            background: none;
            border: none;
            cursor: pointer;
        }
        .mobile-toggle span {
            width: 25px;
            height: 3px;
            background: var(--primary-color);
            transition: var(--transition);
        }
        .footer {
            background: var(--primary-color);
            color: var(--white);
            padding: var(--spacing-lg) 0 var(--spacing-sm);
            margin-top: var(--spacing-lg);
        }
        .footer h3, .footer h4 { color: var(--secondary-color); margin-bottom: 1rem; }
        .footer-grid { margin-bottom: var(--spacing-md); }
        .footer-bottom { 
            text-align: center; 
            padding-top: var(--spacing-md); 
            border-top: 1px solid rgba(255,255,255,0.1);
            font-size: 0.9rem;
            color: var(--accent-color);
        }
        
        @media (max-width: 1024px) {
            .nav-links {
                flex-wrap: wrap;
                justify-content: flex-end;
            }
        }

        @media (max-width: 768px) {
            .mobile-toggle { display: flex; }
            .nav-links {
                position: absolute;
                top: 100%;
                left: 0;
                width: 100%;
                background: var(--white);
                flex-direction: column;
                padding: 1.5rem 1rem;
                gap: 1rem;
                text-align: left;
                transform: translateY(-150%);
                transition: transform 0.3s ease-in-out;
                box-shadow: var(--shadow);
            }
            .nav-links.nav-active { transform: translateY(0); }
            .dropdown-menu {
                position: static;
                opacity: 1;
                visibility: visible;
                transform: none;
                padding-left: 0.5rem;
                display: none;
            }
            .dropdown.open > .dropdown-menu {
                display: block;
            }
            .dropdown-toggle::after { transform: rotate(90deg); }
        }
    `;
    document.head.appendChild(style);
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    injectNavbarStyles();
    createHeader();
    createFooter();
});