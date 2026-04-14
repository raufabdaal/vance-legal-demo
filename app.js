const isConfigDefined = typeof CONFIG !== 'undefined';
console.log('CONFIG check:', isConfigDefined ? 'PRESENT' : 'MISSING (Check Vercel Env Vars)');

/* ============================================================
   VANCE LEGAL — APP.JS
   All JS logic in clearly labelled sections:
   1. Config & Initialization
   2. Interactive Elements (Canvas, Counters)
   3. Scroll Animations (IntersectionObserver)
   4. Navigation (smooth scroll, glass effect, active link)
   5. Vera Chat Core (messages, typing, OpenRouter API, waterfall)
   6. CTA Scroll Links
   7. Mobile Menu
   ============================================================ */





document.addEventListener('DOMContentLoaded', () => {
  console.log('[Vance Legal] DOM loaded. Initializing...');



  initScrollAnimations();
  initNavigation();
  initHeroCanvas();
  initCounterAnimations();

  initCTALinks();
  initMobileMenu();

  console.log('[Vance Legal] All systems initialized.');
});

// ============================================================
// 2. INTERACTIVE ELEMENTS
// ============================================================

function initHeroCanvas() {
  const canvas = document.getElementById('heroDotsCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  let width, height;
  let dots = [];
  
  const spacing = 28; 
  const baseRadius = 2.5;
  const hoverRadius = 7;
  const interactionRadius = 160;
  
  let mouse = { x: -1000, y: -1000 };

  function resize() {
    width = canvas.parentElement.offsetWidth;
    height = canvas.parentElement.offsetHeight;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    initDots();
  }

  function initDots() {
    dots = [];
    const cols = Math.ceil(width / spacing) + 2;
    const rows = Math.ceil(height / spacing) + 2;
    
    for (let i = -1; i < cols; i++) {
      for (let j = -1; j < rows; j++) {
        dots.push({
          x: i * spacing,
          y: j * spacing,
          baseX: i * spacing,
          baseY: j * spacing,
          radius: baseRadius,
          opacity: 0.18
        });
      }
    }
  }

  window.addEventListener('resize', resize);
  
  const heroSection = document.getElementById('hero');
  heroSection.addEventListener('mousemove', (e) => {
    const rect = heroSection.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  heroSection.addEventListener('mouseleave', () => {
    mouse.x = -1000;
    mouse.y = -1000;
  });

  function draw() {
    ctx.clearRect(0, 0, width, height);
    
    // Parallax logic
    const centerX = width / 2;
    const centerY = height / 2;
    const parallaxX = mouse.x > -100 ? (mouse.x - centerX) * 0.02 : 0;
    const parallaxY = mouse.y > -100 ? (mouse.y - centerY) * 0.02 : 0;

    dots.forEach(dot => {
      const dx = dot.baseX + parallaxX - mouse.x;
      const dy = dot.baseY + parallaxY - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let targetRadius = baseRadius;
      let targetOpacity = 0.18;
      let targetX = dot.baseX + parallaxX;
      let targetY = dot.baseY + parallaxY;
      
      // Hover effect swelling
      if (dist < interactionRadius) {
        const influence = 1 - (dist / interactionRadius);
        const ease = Math.sin(influence * Math.PI / 2);
        
        targetRadius = baseRadius + (hoverRadius - baseRadius) * ease;
        targetOpacity = 0.18 + (0.9 - 0.18) * ease;
        
        // Shift position toward the cursor just slightly
        targetX -= (dx * 0.15 * ease);
        targetY -= (dy * 0.15 * ease);
      }

      dot.radius += (targetRadius - dot.radius) * 0.15;
      dot.opacity += (targetOpacity - dot.opacity) * 0.15;
      dot.x += (targetX - dot.x) * 0.15;
      dot.y += (targetY - dot.y) * 0.15;

      ctx.beginPath();
      ctx.arc(dot.x, dot.y, Math.max(0, dot.radius), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(28, 78, 216, ${dot.opacity})`;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  resize();
  draw();
}

function initCounterAnimations() {
  const statsSection = document.getElementById('resultsStats');
  if (!statsSection) return;

  let countersAnimated = false;

  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !countersAnimated) {
      countersAnimated = true;
      const counters = document.querySelectorAll('.counter');
      const arrows = document.querySelectorAll('.stat-arrow');
      
      // Fade in the arrows
      arrows.forEach(arrow => arrow.style.opacity = '1');

      counters.forEach(counter => {
        const target = +counter.getAttribute('data-target');
        const duration = 2000; 
        const startTime = performance.now();

        function updateCount(currentTime) {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          
          // Easing function: easeOutExpo
          const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          
          const currentCount = Math.floor(target * easeOut);
          
          counter.innerText = currentCount.toLocaleString();

          if (progress < 1) {
            requestAnimationFrame(updateCount);
          } else {
            counter.innerText = target.toLocaleString();
            // Add pulse class to trigger CSS animation
            const parentNumber = counter.closest('.results-stat__number');
            if (parentNumber) parentNumber.classList.add('pulse-on-finish');
          }
        }
        requestAnimationFrame(updateCount);
      });
    }
  }, { threshold: 0.5 });

  observer.observe(statsSection);
}

// ============================================================
// 3. SCROLL ANIMATIONS — IntersectionObserver
// ============================================================

function initScrollAnimations() {
  const fadeElements = document.querySelectorAll('.observe-fade');
  if (!fadeElements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const parent = entry.target.parentElement;
        const siblings = parent.querySelectorAll('.observe-fade');
        const index = Array.from(siblings).indexOf(entry.target);

        entry.target.style.transitionDelay = `${index * 0.1}s`;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -40px 0px'
  });

  fadeElements.forEach((el) => observer.observe(el));
}

// ============================================================
// 4. NAVIGATION — Smooth scroll, glass effect, active link
// ============================================================

function initNavigation() {
  const nav = document.getElementById('nav');
  const navLinks = document.querySelectorAll('.nav__link[data-section]');
  const sections = document.querySelectorAll('section[id]');
  const scrollIndicator = document.getElementById('heroScrollIndicator');

  window.addEventListener('scroll', () => {
    // Glass effect
    if (window.scrollY > 80) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }
    
    // Scroll indicator fade
    if (scrollIndicator) {
      if (window.scrollY > 200) {
        scrollIndicator.style.opacity = '0';
        scrollIndicator.style.pointerEvents = 'none';
      } else {
        scrollIndicator.style.opacity = '1';
        scrollIndicator.style.pointerEvents = 'auto';
      }
    }
  }, { passive: true });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();
      closeMobileMenu();

      const offset = 72;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  if (sections.length && navLinks.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.dataset.section === id);
          });
        }
      });
    }, {
      threshold: 0.4,
      rootMargin: '-20% 0px -40% 0px'
    });

    sections.forEach((section) => sectionObserver.observe(section));
  }
}

// ============================================================
// 5. VERA CHAT CORE — OpenRouter API, waterfall, UI updates
// ============================================================



// ============================================================
// 6. CTA SCROLL LINKS
// ============================================================

function initCTALinks() {}

// ============================================================
// 7. MOBILE MENU
// ============================================================

function initMobileMenu() {
  const hamburger = document.getElementById('navHamburger');
  const navLinks  = document.getElementById('navLinks');
  if (!hamburger || !navLinks) return;

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('open');
  });
}

function closeMobileMenu() {
  const hamburger = document.getElementById('navHamburger');
  const navLinks  = document.getElementById('navLinks');
  if (hamburger) hamburger.classList.remove('active');
  if (navLinks)  navLinks.classList.remove('open');
}
