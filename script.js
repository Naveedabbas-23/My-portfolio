// ==================== DOM Elements ====================
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');
const navLinks = document.querySelectorAll('.nav-link');
const contactForm = document.getElementById('contactForm');

// ==================== Mobile Menu Toggle ====================
menuToggle?.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    
    // Animate hamburger menu
    const spans = menuToggle.querySelectorAll('span');
    spans.forEach((span, index) => {

        if (navMenu.classList.contains('active')) {
            if (index === 0) {
                span.style.transform = 'rotate(45deg) translateY(15px)';
            } else if (index === 1) {
                span.style.opacity = '0';
            } else if (index === 2) {
                span.style.transform = 'rotate(-45deg) translateY(-15px)';
            }
        } else {
            span.style.transform = 'none';
            span.style.opacity = '1';
        }
    });
});

// Close mobile menu when a link is clicked
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        
        // Reset hamburger menu
        const spans = menuToggle.querySelectorAll('span');
        spans.forEach(span => {
            span.style.transform = 'none';
            span.style.opacity = '1';
        });
    });
});

// ==================== Smooth Scroll Navigation ====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        
        // Skip if href is just '#'
        if (href === '#') return;
        
        e.preventDefault();
        const target = document.querySelector(href);
        
        if (target) {
            const offsetTop = target.offsetTop - 70;
            window.scrollTo({
                top: offsetTop,
                behavior: 'smooth'
            });
        }
    });
});

// ==================== Active Navigation Link ====================
function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const scrollY = window.pageYOffset;

    sections.forEach(section => {
        const sectionHeight = section.offsetHeight;
        const sectionTop = section.offsetTop - 100;
        const sectionId = section.getAttribute('id');
        const navLink = document.querySelector(`.nav-link[href="#${sectionId}"]`);


        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
            navLink?.classList.add('active');
        } else {
            navLink?.classList.remove('active');
        }
    });
}

window.addEventListener('scroll', updateActiveNavLink);
window.addEventListener('load', updateActiveNavLink);

// ==================== Scroll Animations ====================
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fade-in');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

// Observe elements for animation
document.querySelectorAll('.project-card, .skill-card, .stat-card, .about-text p').forEach(el => {
    observer.observe(el);
});

// ==================== Contact Form Handling ====================
const contactMessage = document.getElementById('contactMessage');

// ==================== Backend Contact Form Submission ====================
function showContactMessage(message, type) {

    if (!contactMessage) return;
    contactMessage.style.display = 'block';
    contactMessage.textContent = message;
    contactMessage.style.color = type === 'success' ? '#10b981' : (type === 'error' ? '#ef4444' : '#3b82f6');
    
    setTimeout(() => {
        if (!contactMessage) return;
        contactMessage.style.display = 'none';
        contactMessage.textContent = '';
    }, 3000);
}

// EmailJS config (use EmailJS dashboard IDs)
const EMAILJS_PUBLIC_KEY = 'Npr5PI7X7t9uoHowL';
const EMAILJS_SERVICE_ID = 'service_rueoype';
const EMAILJS_TEMPLATE_ID = 'template_rnhitvg';

async function trySendViaEmailJS(data) {
    // EmailJS SDK must be loaded on the page.
    if (!window.emailjs || !EMAILJS_PUBLIC_KEY) {
        throw new Error('EmailJS SDK not loaded.');
    }

    // Initialize (safe to call multiple times; quick and idempotent)
    window.emailjs.init(EMAILJS_PUBLIC_KEY);

    // Template variables MUST match your EmailJS template fields
    const templateParams = {
        name: data.name,
        email: data.email,
        message: data.message
    };

    const result = await window.emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams
    );

    return result;
}

contactForm?.addEventListener('submit', async (e) => {

    e.preventDefault();

    const button = contactForm.querySelector('button');
    const originalText = button.textContent;

    // Extract form values by name (stable mapping)
    const nameEl = contactForm.querySelector('input[name="name"]');
    const emailEl = contactForm.querySelector('input[name="email"]');
    const messageEl = contactForm.querySelector('textarea[name="message"]');

    const data = {
        name: (nameEl?.value || '').trim(),
        email: (emailEl?.value || '').trim(),
        message: (messageEl?.value || '').trim()
    };


    // Frontend validation (prevents fake success + reduces bad requests)
    if (!data.name || data.name.length < 2 || data.name.length > 80) {
        showContactMessage('Please enter your name (2-80 characters).', 'error');
        showNotification('Please enter your name (2-80 characters).', 'error');
        return;
    }

    if (!data.email || !isValidEmail(data.email) || data.email.length > 120) {

        showContactMessage('Please enter a valid email address.', 'error');
        showNotification('Please enter a valid email address.', 'error');
        return;
    }

    if (!data.message || data.message.length < 5 || data.message.length > 2000) {
        showContactMessage('Message must be 5-2000 characters.', 'error');
        showNotification('Message must be 5-2000 characters.', 'error');
        return;
    }

    // Update button state
    button.disabled = true;
    button.textContent = 'Sending...';
    button.style.opacity = '0.7';

    try {
        // Prefer EmailJS; fallback to backend /send-message
        if (window.emailjs) {
            await trySendViaEmailJS(data);

            showContactMessage('Message sent successfully! I\'ll get back to you soon.', 'success');
            showNotification('Message sent successfully! I\'ll get back to you soon.', 'success');
            contactForm.reset();
            return;
        }

        const endpoints = ['/api/send-message', '/send-message'];
    let response;
    let result = {};

    for (const endpoint of endpoints) {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        }).catch(() => null);

        if (!response) continue;

        if (response.status === 404 || response.status === 405) {
            continue;
        }

        result = await response.json().catch(() => ({}));

        if (!response.ok) {
            const msg = result?.error || 'Message send failed. Please try again.';
            throw new Error(msg);
        }

        break;
    }

    if (!response || !response.ok) {
        throw new Error(result?.error || 'Message send failed. Please try again.');
    }

        showContactMessage('Message sent successfully! I\'ll get back to you soon.', 'success');
        showNotification('Message sent successfully! I\'ll get back to you soon.', 'success');
        contactForm.reset();

    } catch (error) {
        console.error('[Contact Form] Send error:', error);
        const msg = error?.message || 'Message send failed. Please try again.';
        showContactMessage(msg, 'error');
        showNotification(msg, 'error');
    } finally {
        button.disabled = false;
        button.textContent = originalText;
        button.style.opacity = '1';
    }
});




// ==================== Notification System ====================
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    // Styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        border-radius: 8px;
        font-weight: 500;
        z-index: 9999;
        opacity: 0;
        transform: translateX(20px);
        transition: opacity 0.25s ease-out, transform 0.25s ease-out;
        max-width: 400px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    `;

    if (type === 'success') {
        notification.style.backgroundColor = '#10b981';
        notification.style.color = 'white';
    } else if (type === 'error') {
        notification.style.backgroundColor = '#ef4444';
        notification.style.color = 'white';
    } else {
        notification.style.backgroundColor = '#3b82f6';
        notification.style.color = 'white';
    }

    document.body.appendChild(notification);

    requestAnimationFrame(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    });

    // Remove after 4 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(20px)';
        setTimeout(() => notification.remove(), 250);
    }, 4000);
}

// ==================== Email Validation ====================
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ==================== Scroll Progress Indicator ====================
const scrollProgress = document.createElement('div');
scrollProgress.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, #00d4ff, #0099ff);
    z-index: 999;
    transition: width 0.1s ease-out;
`;
document.body.appendChild(scrollProgress);

window.addEventListener('scroll', () => {
    const scrollPercentage = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
    scrollProgress.style.width = scrollPercentage + '%';
});

// ==================== Parallax Effect for Hero ====================
const heroSection = document.querySelector('.hero');
const avatar = document.querySelector('.avatar');

window.addEventListener('scroll', () => {
    if (heroSection) {
        const scrollPosition = window.scrollY;
        const heroHeight = heroSection.offsetHeight;
        
        if (scrollPosition < heroHeight) {
            const parallaxOffset = scrollPosition * 0.5;
            if (avatar) {
                avatar.style.transform = `translateY(${parallaxOffset}px)`;
            }
        }
    }
});

// ==================== Counter Animation ====================
function animateCounter(element, target, duration = 2000) {
    let count = 0;
    const increment = target / (duration / 16);
    
    const animate = () => {
        count += increment;
        if (count < target) {
            element.textContent = Math.floor(count) + '+';
            requestAnimationFrame(animate);
        } else {
            element.textContent = target + '+';
        }
    };
    
    animate();
}

// Trigger counters when they come into view
const statNumbers = document.querySelectorAll('.stat-num');
let countersStarted = false;

const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting && !countersStarted) {
            countersStarted = true;
            statNumbers.forEach(number => {
                const target = parseInt(number.textContent);
                animateCounter(number, target);
            });
            statsObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.5 });

document.querySelector('.about-stats')?.parentElement && 
    statsObserver.observe(document.querySelector('.about-stats'));

// ==================== Keyboard Navigation ====================
document.addEventListener('keydown', (e) => {
    // Close mobile menu on Escape
    if (e.key === 'Escape' && navMenu.classList.contains('active')) {
        navMenu.classList.remove('active');
    }
});

// ==================== Add Hover Effects to Interactive Elements ====================
document.addEventListener('DOMContentLoaded', () => {
    // Add ripple effect to buttons
    document.querySelectorAll('.btn, .project-link').forEach(element => {
        element.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.5);
                left: ${x}px;
                top: ${y}px;
                pointer-events: none;
                animation: ripple-animation 0.6s ease-out;
            `;
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
});

// ==================== Add ripple animation to stylesheet ====================
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple-animation {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .nav-link.active {
        color: #00d4ff;
    }
`;
document.head.appendChild(style);

// ==================== Page Load Animation ====================
window.addEventListener('load', () => {
    document.body.style.opacity = '1';
});

// ==================== Prevent Context Menu on Special Elements ====================
document.querySelectorAll('.avatar, .project-image').forEach(element => {
    element.addEventListener('contextmenu', (e) => {
        // Allow context menu but could be customized
    });
});

// ==================== Local Storage for Form Data ====================
const formInputs = contactForm?.querySelectorAll('input, textarea') || [];
const formStorageKey = 'portfolioContactForm';

// Load saved form data
function loadFormData() {
    const savedData = localStorage.getItem(formStorageKey);
    if (savedData) {
        const data = JSON.parse(savedData);
        formInputs[0].value = data.name || '';
        formInputs[1].value = data.email || '';
        formInputs[2].value = data.message || '';
    }
}

// Save form data
formInputs.forEach(input => {
    input.addEventListener('change', () => {
        const data = {
            name: formInputs[0].value,
            email: formInputs[1].value,
            message: formInputs[2].value
        };
        localStorage.setItem(formStorageKey, JSON.stringify(data));
    });
});

// Load saved data on page load
loadFormData();

// Clear saved data on successful submission
contactForm.addEventListener('submit', () => {
    setTimeout(() => {
        localStorage.removeItem(formStorageKey);
    }, 1000);
});

// ==================== Debug/Console Logging ====================
console.log('%cWelcome to Naveed Abbas Portfolio', 'color: #00d4ff; font-size: 20px; font-weight: bold;');
console.log('%cFull Stack Web Developer | Next.js | TypeScript | Tailwind CSS', 'color: #0099ff; font-size: 14px;');
console.log('%cBuilt with modern web technologies and best practices', 'color: #667eea; font-size: 12px;');

// ==================== Defensive Guards ====================
// Prevent crashes if script is loaded on a page that doesn't contain expected elements.
(function () {
    if (!contactForm) return;
})();

