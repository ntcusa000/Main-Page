/**
 * Router System for SPA
 * Handles hash-based navigation (#home, #all-news, etc.)
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initial routing on load
    handleRoute();

    // Listen for hash changes
    window.addEventListener('hashchange', handleRoute);

    // Setup navigation link active states
    setupNavLinks();

    // Mobile menu toggle
    const mobileBtn = document.querySelector('.mobile-menu-btn');
    if (mobileBtn) {
        mobileBtn.addEventListener('click', () => {
            document.querySelector('.nav-links').classList.toggle('active');
        });
    }
});

function handleRoute() {
    let hash = window.location.hash || '#home';
    
    // Parse hash to handle parameters like #news-detail?title=...
    const hashParts = hash.split('?');
    const baseHash = hashParts[0];

    // Hide all sections
    const sections = document.querySelectorAll('.page-section');
    sections.forEach(sec => sec.classList.remove('active'));

    // Show target section
    const targetSection = document.getElementById(`page-${baseHash.substring(1)}`);
    if (targetSection) {
        targetSection.classList.add('active');
        window.scrollTo(0, 0); // Reset scroll position
    } else {
        // Fallback to home if hash is invalid
        document.getElementById('page-home').classList.add('active');
        history.replaceState(null, null, '#home');
    }

    updateNavActiveState(baseHash);

    // Trigger specific rendering logic based on the route
    triggerRouteLogic(baseHash, hashParts[1]);
}

function updateNavActiveState(currentHash) {
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.classList.remove('active');
        // Match hash. If home, match empty or #home
        if (link.getAttribute('href') === currentHash || (currentHash === '#home' && link.getAttribute('href') === '#')) {
            link.classList.add('active');
            
            // Check if it's a dropdown item, then highlight the parent dropdown toggle
            const dropdown = link.closest('.dropdown');
            if (dropdown) {
                dropdown.querySelector('a').classList.add('active');
            }
        }
    });

    // Special case for dropdown top-level item if a child is active
    const dropdownToggle = document.querySelector('.dropdown > a');
    if (dropdownToggle && ['#documents', '#poster', '#venue', '#equipment'].includes(currentHash)) {
        dropdownToggle.classList.add('active');
    } else if (dropdownToggle) {
        dropdownToggle.classList.remove('active');
    }
}

function setupNavLinks() {
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            // Allow default behavior for actual hash links or '#' (dropdown toggle)
            if (href.startsWith('#') && href !== '#') {
                // Let the hashchange event handle it natively
                
                // Close dropdown if clicking a link inside it
                const parentDropdown = link.closest('.dropdown-menu');
                if (parentDropdown) {
                    parentDropdown.style.visibility = '';
                    parentDropdown.style.opacity = '';
                    parentDropdown.style.transform = '';
                }

                // Close mobile menu on normal link click
                const navLinksContainer = document.querySelector('.nav-links');
                if (navLinksContainer) navLinksContainer.classList.remove('active');
            } else if (href === '#') {
                e.preventDefault(); // Just a dropdown toggle, do nothing
                
                const dropdownMenu = link.nextElementSibling;
                if (dropdownMenu && dropdownMenu.classList.contains('dropdown-menu')) {
                    const isVisible = dropdownMenu.style.visibility === 'visible' || dropdownMenu.classList.contains('active');
                    
                    if (window.innerWidth <= 768) {
                        // Mobile specific logic
                        dropdownMenu.classList.toggle('active');
                        // Make sure inline styles don't conflict
                        dropdownMenu.style.visibility = '';
                        dropdownMenu.style.opacity = '';
                        dropdownMenu.style.transform = '';
                    } else {
                        // Desktop specific logic
                        dropdownMenu.style.visibility = isVisible ? '' : 'visible';
                        dropdownMenu.style.opacity = isVisible ? '' : '1';
                        dropdownMenu.style.transform = isVisible ? '' : 'translateY(0)';
                    }
                }
            }
        });
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.dropdown') && !e.target.closest('.mobile-menu-btn')) {
            document.querySelectorAll('.dropdown-menu').forEach(menu => {
                menu.style.visibility = '';
                menu.style.opacity = '';
                menu.style.transform = '';
                menu.classList.remove('active');
            });
            
            // Optionally close mobile menu on outside click
            /*
            const navLinksContainer = document.querySelector('.nav-links');
            if (navLinksContainer && navLinksContainer.classList.contains('active') && window.innerWidth <= 768) {
                navLinksContainer.classList.remove('active');
            }
            */
        }
    });
}

function triggerRouteLogic(route, paramsStr) {
    // If you need to trigger functions defined in other scripts when a route loads
    if (route === '#home') {
        if (typeof renderIndexNews === 'function') renderIndexNews();
    } else if (route === '#all-news') {
        if (typeof renderAllNews === 'function') renderAllNews();
    } else if (route === '#news-detail') {
        if (typeof renderNewsDetail === 'function') {
            // Pass the raw query string part of the hash to news.js
            renderNewsDetail(paramsStr);
        }
    } else if (route === '#documents') {
        if (typeof renderDriveFolder === 'function') renderDriveFolder();
    } else if (route === '#equipment') {
        if (typeof checkAndRenderEquipment === 'function') checkAndRenderEquipment();
    }
}
