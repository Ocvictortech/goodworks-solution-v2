const STORAGE_KEY = 'goodworks_site_data_v1';
const LAPTOPS_PER_BATCH = 6;
let defaultData = null;
let siteData = null;
let activeCategory = 'All';
let visibleLaptopCount = LAPTOPS_PER_BATCH;
let activeStockFilter = 'all';

function isAdminPath() {
  return /(?:^|\/)admin\/?$/i.test(window.location.pathname) || window.location.hash === '#admin';
}

// Initialize site
async function initSite() {
  document.getElementById('year').textContent = new Date().getFullYear();
  setupNavigation();
  setupContactForm();
  setupLaptopStore();
  setupAdminModal();

  try {
    const res = await fetch('data.json', { cache: 'no-store' });
    defaultData = await res.json();
  } catch (err) {
    defaultData = getFallbackData();
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  siteData = saved ? deepMerge(structuredClone(defaultData), JSON.parse(saved)) : structuredClone(defaultData);

  if (!siteData.laptopStore) {
    siteData.laptopStore = {
      title: 'Goodworks Laptop Store',
      subtitle: 'Tested, reliable laptops for students, educators, professionals, and businesses — with Payment on Delivery.',
      pageLimit: LAPTOPS_PER_BATCH,
      items: []
    };
  }

  renderAll();

  if (isAdminPath()) {
    openAdminModal();
  } else if (window.location.hash === '#laptops') {
    openLaptopStore();
  }
}

function getFallbackData() {
  return {
    brandName: 'Goodworks Solutions and Consulting',
    tagline: 'Developing People. Transforming Education. Creating Solutions.',
    heroSubheadline: 'We turn real-world educational and operational challenges into practical digital tools, frameworks, and consulting solutions.',
    primaryCtaText: 'Contact Us for Digital Solutions & Consulting',
    secondaryCtaText: 'Explore Our Works',
    laptopCtaText: 'Buy a Laptop (Pay on Delivery)',
    valuePillars: [],
    aboutTitle: 'About Goodworks Solutions and Consulting',
    aboutParagraphs: [],
    missionStatement: 'To develop people, transform educational practice, and create innovative solutions that empower individuals and institutions to achieve meaningful and sustainable growth.',
    focusAreas: [],
    coreValues: [],
    contact: {
      headline: 'Need a Digital Solution or Consulting Partner?',
      subtext: 'Reach out to discuss custom web apps, digital tools, educational technology, or consulting tailored to your goals.',
      email: 'goodworksolutionsconsulting@gmail.com',
      whatsapp: '2347088920908',
      whatsappDisplay: '+234 708 892 0908'
    },
    projects: [],
    laptopStore: {
      title: 'Goodworks Laptop Store',
      subtitle: 'Tested, reliable laptops for students, educators, professionals, and businesses — with Payment on Delivery.',
      pageLimit: LAPTOPS_PER_BATCH,
      items: []
    },
    adminPin: '2026'
  };
}

function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (Array.isArray(source[key])) {
      target[key] = source[key];
    } else if (source[key] && typeof source[key] === 'object') {
      target[key] = deepMerge(target[key] || {}, source[key]);
    } else if (source[key] !== undefined) {
      target[key] = source[key];
    }
  }
  return target;
}

function saveLocalSiteData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
}

function renderAll() {
  document.title = siteData.brandName;
  document.getElementById('hero-headline').textContent = siteData.tagline;
  document.getElementById('hero-subheadline').textContent = siteData.heroSubheadline;
  document.getElementById('hero-primary-cta').textContent = siteData.primaryCtaText;
  document.getElementById('hero-secondary-cta').textContent = siteData.secondaryCtaText;
  document.getElementById('hero-laptop-cta').textContent = siteData.laptopCtaText || 'Buy a Laptop (Pay on Delivery)';

  // Value Pillars
  const pillarsGrid = document.getElementById('value-pillars-grid');
  pillarsGrid.innerHTML = (siteData.valuePillars || [])
    .map(
      (item) => `
      <article class="card">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
      </article>
    `
    )
    .join('');

  // About & Mission
  document.getElementById('about-title').textContent = siteData.aboutTitle;
  document.getElementById('about-paragraphs').innerHTML = (siteData.aboutParagraphs || [])
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');
  document.getElementById('mission-statement').textContent = siteData.missionStatement;

  // Works & Filters
  renderCategoryFilters();
  renderProjects();

  // Laptop Store
  renderLaptopStore();

  // Focus Areas
  const focusGrid = document.getElementById('focus-areas-grid');
  focusGrid.innerHTML = (siteData.focusAreas || [])
    .map(
      (area) => `
      <article class="card">
        <h3>${escapeHtml(area.title)}</h3>
        <p>${escapeHtml(area.description)}</p>
        ${area.valueNote ? `<p class="focus-value-line">${escapeHtml(area.valueNote)}</p>` : ''}
      </article>
    `
    )
    .join('');

  // Core Values
  const valuesGrid = document.getElementById('core-values-grid');
  valuesGrid.innerHTML = (siteData.coreValues || [])
    .map(
      (val) => `
      <article class="card">
        <h3>${escapeHtml(val.name)}</h3>
        <p>${escapeHtml(val.description)}</p>
      </article>
    `
    )
    .join('');

  // Contact & Footer
  const c = siteData.contact || {};
  document.getElementById('contact-headline').textContent = c.headline || '';
  document.getElementById('contact-subtext').textContent = c.subtext || '';
  document.getElementById('email-display').textContent = c.email || '';
  document.getElementById('email-link').href = `mailto:${c.email || ''}`;
  document.getElementById('whatsapp-display').textContent = c.whatsappDisplay || c.whatsapp || '';
  const cleanWa = (c.whatsapp || '').replace(/\D/g, '');
  document.getElementById('whatsapp-link').href = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Hello Goodworks Solutions and Consulting, I would like to discuss a digital solution or consulting.'
  )}`;

  document.getElementById('footer-brand').textContent = siteData.brandName;
  document.getElementById('footer-tagline').textContent = siteData.tagline;

  if (!document.getElementById('admin-workspace').hidden) {
    renderAdminProjectsList();
    renderAdminLaptopsList();
    refreshJsonPreview();
  }
}

function renderCategoryFilters() {
  const filterBar = document.getElementById('filter-bar');
  const categories = ['All', ...new Set((siteData.projects || []).map((p) => p.category).filter(Boolean))];
  if (!categories.includes(activeCategory)) activeCategory = 'All';

  filterBar.innerHTML = categories
    .map(
      (cat) => `
      <button type="button" class="filter-btn ${cat === activeCategory ? 'active' : ''}" data-category="${escapeAttr(cat)}">
        ${escapeHtml(cat)}
      </button>
    `
    )
    .join('');

  filterBar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category;
      renderCategoryFilters();
      renderProjects();
    });
  });
}

function renderProjects() {
  const grid = document.getElementById('projects-grid');
  const list =
    activeCategory === 'All'
      ? siteData.projects || []
      : (siteData.projects || []).filter((p) => p.category === activeCategory);

  if (!list.length) {
    grid.innerHTML = `<div class="card"><p>No items in this category yet. Add items anytime via the Admin Dashboard.</p></div>`;
    return;
  }

  grid.innerHTML = list
    .map((proj) => {
      const hasImg = proj.image && proj.image.trim().length > 0;
      const mediaHtml = hasImg
        ? `<img src="${escapeAttr(proj.image)}" alt="${escapeAttr(proj.title)}" class="project-thumb" />`
        : `<div class="project-thumb-placeholder">${escapeHtml(proj.category || 'GOODWORKS')}</div>`;

      const url = proj.ctaUrl || '#contact';
      const isExternal = /^https?:\/\//i.test(url);

      return `
        <article class="card">
          ${mediaHtml}
          <div class="project-cat">${escapeHtml(proj.category || 'Work')}</div>
          <h3>${escapeHtml(proj.title)}</h3>
          ${proj.valueBadge ? `<span class="value-pill">${escapeHtml(proj.valueBadge)}</span>` : ''}
          <p>${escapeHtml(proj.description)}</p>
          <div class="project-footer">
            <a href="${escapeAttr(url)}" class="btn btn-outline" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
              ${escapeHtml(proj.ctaLabel || 'Learn More')}
            </a>
          </div>
        </article>
      `;
    })
    .join('');
}

// Laptop Store Overlay Logic
function setupLaptopStore() {
  const openTriggers = [
    document.getElementById('nav-open-store-btn'),
    document.getElementById('hero-laptop-cta'),
    document.getElementById('about-open-store-btn')
  ];

  openTriggers.forEach((btn) => {
    if (btn) {
      btn.addEventListener('click', () => {
        const nav = document.getElementById('nav-links');
        const toggle = document.getElementById('menu-toggle');
        if (nav) nav.classList.remove('open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
        openLaptopStore();
      });
    }
  });

  document.getElementById('close-store-btn').addEventListener('click', closeLaptopStore);

  document.getElementById('load-more-laptops-btn').addEventListener('click', () => {
    visibleLaptopCount += LAPTOPS_PER_BATCH;
    renderLaptopStore();
  });

  document.querySelectorAll('#store-filter-bar .filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#store-filter-bar .filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeStockFilter = btn.dataset.stockFilter;
      visibleLaptopCount = LAPTOPS_PER_BATCH;
      renderLaptopStore();
    });
  });
}

function openLaptopStore() {
  visibleLaptopCount = LAPTOPS_PER_BATCH;
  renderLaptopStore();
  const overlay = document.getElementById('laptop-store-overlay');
  overlay.hidden = false;
  overlay.scrollTop = 0;
  document.body.style.overflow = 'hidden';
}

function closeLaptopStore() {
  document.getElementById('laptop-store-overlay').hidden = true;
  document.body.style.overflow = '';
  if (window.location.hash === '#laptops') {
    history.replaceState(null, '', window.location.pathname);
  }
}

function renderLaptopStore() {
  const store = siteData.laptopStore || { items: [] };
  document.getElementById('store-title').textContent = store.title || 'Goodworks Laptop Store';
  document.getElementById('store-subtitle').textContent =
    store.subtitle || 'Tested, reliable laptops for students, educators, professionals, and businesses — with Payment on Delivery.';

  const allItems = store.items || [];
  const filtered =
    activeStockFilter === 'in-stock'
      ? allItems.filter((item) => item.inStock !== false)
      : allItems;

  const displayed = filtered.slice(0, visibleLaptopCount);
  const grid = document.getElementById('laptops-grid');
  const countLabel = document.getElementById('store-count-label');
  const moreWrap = document.getElementById('store-more-wrap');

  countLabel.textContent = `Showing ${displayed.length} of ${filtered.length} laptop${filtered.length === 1 ? '' : 's'}`;

  if (!filtered.length) {
    grid.innerHTML = `<div class="card"><p>No laptops currently match this filter. Check back soon or contact us directly for specific laptop requests.</p></div>`;
    moreWrap.hidden = true;
    return;
  }

  const cleanWa = (siteData.contact?.whatsapp || '2347088920908').replace(/\D/g, '');

  grid.innerHTML = displayed
    .map((lap) => {
      const hasImg = lap.image && lap.image.trim().length > 0;
      const mediaHtml = hasImg
        ? `<img src="${escapeAttr(lap.image)}" alt="${escapeAttr(lap.name)}" class="project-thumb" />`
        : `<div class="project-thumb-placeholder">GOODWORKS VERIFIED LAPTOP</div>`;

      const inStock = lap.inStock !== false;
      const conditionHtml = lap.condition
        ? `<span class="badge-condition">${escapeHtml(lap.condition)}</span>`
        : '';
      const stockHtml = inStock
        ? `<span class="badge-stock in-stock">In Stock</span>`
        : `<span class="badge-stock sold-out">Sold Out</span>`;

      const waMsg = encodeURIComponent(
        `Hello Goodworks Solutions and Consulting, I want to order this laptop with Payment on Delivery:\n\n• Laptop: ${lap.name}\n• Price: ${lap.price}${lap.condition ? `\n• Condition: ${lap.condition}` : ''}\n\nPlease confirm availability and delivery details.`
      );
      const waUrl = `https://wa.me/${cleanWa}?text=${waMsg}`;

      return `
        <article class="card">
          ${mediaHtml}
          <div class="laptop-badges-row">
            ${conditionHtml}
            ${stockHtml}
          </div>
          <h3>${escapeHtml(lap.name)}</h3>
          <div class="laptop-price">${escapeHtml(lap.price)}</div>
          <p>${escapeHtml(lap.description)}</p>
          <div class="project-footer">
            ${
              inStock
                ? `<span class="pod-note">Payment on Delivery Available</span>
                   <a href="${escapeAttr(waUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary full-width">
                     Order on WhatsApp (Pay on Delivery)
                   </a>`
                : `<button type="button" class="btn btn-disabled full-width" disabled>Currently Sold Out</button>`
            }
          </div>
        </article>
      `;
    })
    .join('');

  moreWrap.hidden = displayed.length >= filtered.length;
}

// Mobile Menu
function setupNavigation() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('nav-links');

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Contact Form
function setupContactForm() {
  const form = document.getElementById('inquiry-form');
  const waBtn = document.getElementById('send-whatsapp-btn');
  const copyBtn = document.getElementById('copy-email-btn');
  const status = document.getElementById('form-status');

  copyBtn.addEventListener('click', async () => {
    const email = siteData.contact.email || '';
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = 'Copied';
      setTimeout(() => (copyBtn.textContent = 'Copy'), 1800);
    } catch {
      status.textContent = `Email: ${email}`;
    }
  });

  function buildMessage() {
    const name = document.getElementById('inq-name').value.trim();
    const org = document.getElementById('inq-org').value.trim();
    const need = document.getElementById('inq-need').value;
    const msg = document.getElementById('inq-message').value.trim();
    return {
      name,
      org,
      need,
      msg,
      body: `Name: ${name}\nOrganisation/Role: ${org || 'N/A'}\nArea: ${need}\n\nDetails:\n${msg}`
    };
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = buildMessage();
    if (!data.name || !data.msg) {
      status.textContent = 'Please enter your name and project details.';
      return;
    }
    const email = siteData.contact.email || 'goodworksolutionsconsulting@gmail.com';
    const subject = encodeURIComponent(`Goodworks Inquiry: ${data.need} — ${data.name}`);
    const body = encodeURIComponent(data.body);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    status.textContent = 'Opening your email app with your message ready to send.';
  });

  waBtn.addEventListener('click', () => {
    const data = buildMessage();
    if (!data.name || !data.msg) {
      status.textContent = 'Please enter your name and project details before sending via WhatsApp.';
      return;
    }
    const cleanWa = (siteData.contact.whatsapp || '2347088920908').replace(/\D/g, '');
    const text = encodeURIComponent(`Hello Goodworks Solutions and Consulting,\n\n${data.body}`);
    window.open(`https://wa.me/${cleanWa}?text=${text}`, '_blank', 'noopener,noreferrer');
    status.textContent = 'Opening WhatsApp with your inquiry.';
  });
}

// Image compression helper for mobile uploads
function compressImageFile(file, maxWidth = 800, quality = 0.78) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(event.target.result);
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Admin Dashboard
function setupAdminModal() {
  const modal = document.getElementById('admin-modal');
  const closeBtn = document.getElementById('close-admin-btn');
  const loginForm = document.getElementById('admin-login-form');
  const authError = document.getElementById('admin-auth-error');

  closeBtn.addEventListener('click', closeAdminModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeAdminModal();
  });

  window.addEventListener('hashchange', () => {
    if (isAdminPath()) openAdminModal();
  });

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = document.getElementById('admin-pin-input').value.trim();
    if (entered === (siteData.adminPin || '2026')) {
      authError.textContent = '';
      document.getElementById('admin-auth-view').hidden = true;
      document.getElementById('admin-workspace').hidden = false;
      populateDetailsForm();
      renderAdminProjectsList();
      renderAdminLaptopsList();
      refreshJsonPreview();
    } else {
      authError.textContent = 'Incorrect PIN. Please try again.';
    }
  });

  // Tabs
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.admin-tab-content').forEach((c) => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'tab-export') refreshJsonPreview();
    });
  });

  // Project Image Upload (compressed)
  document.getElementById('proj-image-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('proj-image-url').value = await compressImageFile(file);
  });

  // Laptop Image Upload (compressed)
  document.getElementById('lap-image-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('lap-image-url').value = await compressImageFile(file);
  });

  // Project Save / Edit
  const projForm = document.getElementById('project-editor-form');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  cancelEditBtn.addEventListener('click', resetProjectForm);

  projForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idField = document.getElementById('proj-id').value;
    const item = {
      id: idField || `proj-${Date.now()}`,
      title: document.getElementById('proj-title').value.trim(),
      category: document.getElementById('proj-category').value.trim(),
      valu