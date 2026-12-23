// Global UI state
const state = {
  lang: 'en', // 'en' or 'hi'
};

const langToggleBtn = document.getElementById('langToggle');

function applyLanguage(lang) {
  state.lang = lang;

  // Update every element that has data-en / data-hi attributes
  document.querySelectorAll('[data-en][data-hi]').forEach((el) => {
    el.textContent = el.getAttribute(`data-${lang}`);
  });

  // Highlight active language inside the toggle pill
  langToggleBtn.innerHTML =
    lang === 'en'
      ? '<span class="lang-active">EN</span> / <span>हिंदी</span>'
      : '<span>EN</span> / <span class="lang-active">हिंदी</span>';
}

langToggleBtn.addEventListener('click', () => {
  applyLanguage(state.lang === 'en' ? 'hi' : 'en');
});

// ================= HERO CAROUSEL ENGINE =================
const SLIDE_DURATION = 6000; // 6 seconds per slide
let currentSlide = 0;
let slideTimer = null;
let touchStartX = 0;

const heroEl = document.getElementById('hero');
const slidesContainer = document.getElementById('heroSlides');
const progressContainer = document.getElementById('heroProgress');
const counterEl = document.getElementById('slideCounter');

function initHero() {
  // 1. Render all 7 slides
  slidesContainer.innerHTML = HERO_SLIDES.map((slide, idx) => `
    <article class="hero-slide ${idx === 0 ? 'active' : ''}" data-index="${idx}">
      <div class="hero-bg" style="background-image: url('${slide.image}'), ${slide.fallback};"></div>
      <div class="hero-scrim"></div>
      <div class="container hero-content">
        <div class="hero-meta">
          <span class="hero-tag" data-en="${slide.tagEn}" data-hi="${slide.tagHi}">${slide.tagEn}</span>
          <span class="hero-location">📍 ${slide.location}</span>
        </div>
        <h1 class="hero-title" data-en="${slide.titleEn}" data-hi="${slide.titleHi}">${slide.titleEn}</h1>
        <p class="hero-desc" data-en="${slide.descEn}" data-hi="${slide.descHi}">${slide.descEn}</p>
      </div>
    </article>
  `).join('');

  // 2. Render 7 clickable progress segments
  progressContainer.innerHTML = HERO_SLIDES.map((_, idx) => `
    <button class="progress-track ${idx === 0 ? 'active' : ''}" data-slide="${idx}" aria-label="Go to slide ${idx + 1}">
      <span class="progress-fill"></span>
    </button>
  `).join('');

  // Progress bar click-to-jump
  progressContainer.querySelectorAll('.progress-track').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToSlide(Number(btn.dataset.slide));
      restartAutoPlay();
    });
  });

  // Prev / Next buttons
  document.getElementById('prevSlide').addEventListener('click', () => {
    goToSlide(currentSlide - 1);
    restartAutoPlay();
  });

  document.getElementById('nextSlide').addEventListener('click', () => {
    goToSlide(currentSlide + 1);
    restartAutoPlay();
  });

  // Pause auto-play on hover
  heroEl.addEventListener('mouseenter', () => {
    heroEl.classList.add('paused');
    clearInterval(slideTimer);
  });
  heroEl.addEventListener('mouseleave', () => {
    heroEl.classList.remove('paused');
    restartAutoPlay();
  });

  // Keyboard arrow navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { goToSlide(currentSlide + 1); restartAutoPlay(); }
    if (e.key === 'ArrowLeft')  { goToSlide(currentSlide - 1); restartAutoPlay(); }
  });

  // Mobile touch swipe
  heroEl.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
  heroEl.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].screenX;
    if (Math.abs(diff) > 45) {
      goToSlide(diff > 0 ? currentSlide + 1 : currentSlide - 1);
      restartAutoPlay();
    }
  });

  applyLanguage(state.lang);
  restartAutoPlay();
}

function goToSlide(index) {
  const total = HERO_SLIDES.length;
  currentSlide = (index + total) % total;

  // Toggle active slide
  slidesContainer.querySelectorAll('.hero-slide').forEach((slide, idx) => {
    slide.classList.toggle('active', idx === currentSlide);
  });

  // Update progress segments (done / active / upcoming)
  progressContainer.querySelectorAll('.progress-track').forEach((track, idx) => {
    track.classList.remove('active', 'done');
    // Force reflow so the 6s fill animation restarts cleanly
    void track.offsetWidth;
    if (idx < currentSlide) track.classList.add('done');
    if (idx === currentSlide) track.classList.add('active');
  });

  counterEl.textContent = `${String(currentSlide + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
}

function restartAutoPlay() {
  clearInterval(slideTimer);
  slideTimer = setInterval(() => goToSlide(currentSlide + 1), SLIDE_DURATION);
}

// Temporary hook for Search Bar (wired to the Host Grid in Step 3)
// ================= HOST FAMILIES GRID & FILTERING =================
const filterState = {
  region: 'all',
  vibe: 'all',
  minGuests: 2,
};

const hostsGrid = document.getElementById('hostsGrid');
const resultsCountEl = document.getElementById('resultsCount');
const resetFiltersBtn = document.getElementById('resetFilters');
const vibePills = document.querySelectorAll('#vibePills .pill-btn');

function renderHosts() {
  const matches = HOST_FAMILIES.filter((home) => {
    const okRegion = filterState.region === 'all' || home.region === filterState.region;
    const okVibe = filterState.vibe === 'all' || home.vibe === filterState.vibe;
    const okGuests = home.maxGuests >= filterState.minGuests;
    return okRegion && okVibe && okGuests;
  });

  // Update count & Reset button visibility
  const isFiltered = filterState.region !== 'all' || filterState.vibe !== 'all' || filterState.minGuests > 2;
  resetFiltersBtn.classList.toggle('hidden', !isFiltered);
  resultsCountEl.textContent =
    state.lang === 'en'
      ? `Showing ${matches.length} verified ${matches.length === 1 ? 'family' : 'families'}`
      : `${matches.length} सत्यापित परिवार दिखाए जा रहे हैं`;

  if (matches.length === 0) {
    hostsGrid.innerHTML = `
      <div class="empty-state">
        <h3>No village homes match those exact filters yet.</h3>
        <p>Try broadening the region or guest count to explore all 6 verified courtyards.</p>
        <button class="btn btn-primary btn-sm" id="emptyResetBtn">Show All Homes</button>
      </div>
    `;
    document.getElementById('emptyResetBtn').addEventListener('click', resetAllFilters);
    return;
  }

  hostsGrid.innerHTML = matches.map((home) => {
    const familyGets = Math.round(home.pricePerNight * 0.85);
    const tags = state.lang === 'hi' ? home.tagsHi : home.tagsEn;

    return `
      <article class="host-card">
        <div class="host-media" style="background: ${home.fallback};">
          <img src="${home.image}" alt="${home.familyEn}" loading="lazy" />
          <span class="host-badge">✓ Verified Home</span>
          <span class="host-split-pill">₹${familyGets.toLocaleString('en-IN')} → Family (85%)</span>
        </div>

        <div class="host-body">
          <p class="host-loc">📍 ${home.village}, ${home.state}</p>
          <h3 class="host-title" data-en="${home.familyEn}" data-hi="${home.familyHi}">${home.familyEn}</h3>
          <p class="host-byline">Hosted by <strong>${home.hostName}</strong> · Up to ${home.maxGuests} guests</p>
          <p class="host-story" data-en="${home.storyEn}" data-hi="${home.storyHi}">${home.storyEn}</p>

          <div class="host-tags">
            ${tags.map((t) => `<span class="host-tag">${t}</span>`).join('')}
          </div>

          <div class="host-footer">
            <div class="host-price">
              <span class="price-amount">₹${home.pricePerNight.toLocaleString('en-IN')}</span>
              <span class="price-unit" data-en="per night · all meals" data-hi="प्रति रात · भोजन सहित">per night · all meals</span>
            </div>
            <button class="btn btn-primary btn-sm view-home-btn" data-id="${home.id}" data-en="View & Book" data-hi="देखें व बुक करें">
              View & Book
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  // Temporary hook for Step 4 Booking Modal
  // Open Split Booking Modal (Step 4)
  hostsGrid.querySelectorAll('.view-home-btn').forEach((btn) => {
    btn.addEventListener('click', () => openBookingModal(btn.dataset.id));
  });

  applyLanguage(state.lang);
}

function syncVibePills() {
  vibePills.forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.vibe === filterState.vibe);
  });
}

function resetAllFilters() {
  filterState.region = 'all';
  filterState.vibe = 'all';
  filterState.minGuests = 2;
  document.getElementById('searchRegion').value = 'all';
  document.getElementById('searchVibe').value = 'all';
  document.getElementById('searchGuests').value = '2';
  syncVibePills();
  renderHosts();
}

// Wire Vibe Pills
vibePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    filterState.vibe = pill.dataset.vibe;
    document.getElementById('searchVibe').value = filterState.vibe;
    syncVibePills();
    renderHosts();
  });
});

// Wire Reset link
resetFiltersBtn.addEventListener('click', resetAllFilters);

// Wire Floating Search Dock from Step 2
document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  filterState.region = document.getElementById('searchRegion').value;
  filterState.vibe = document.getElementById('searchVibe').value;
  filterState.minGuests = Number(document.getElementById('searchGuests').value);
  syncVibePills();
  renderHosts();
  document.getElementById('hosts').scrollIntoView({ behavior: 'smooth' });
});

// Also re-render tags when switching EN / हिंदी
langToggleBtn.addEventListener('click', () => {
  renderHosts();
});

// Boot Step 3
renderHosts();

// Boot Step 2
initHero();

// ================= SPLIT BOOKING MODAL & 85/10/5 ENGINE =================
let activeHome = null;

const bookingModal = document.getElementById('bookingModal');
const closeBookingBtn = document.getElementById('closeBookingModal');
const bookingFormView = document.getElementById('bookingFormView');
const bookingSuccessView = document.getElementById('bookingSuccessView');
const bookingForm = document.getElementById('bookingForm');
const nightsSelect = document.getElementById('bookNights');
const guestsSelect = document.getElementById('bookGuests');
const checkinInput = document.getElementById('bookCheckin');

function openBookingModal(homeId) {
  activeHome = HOST_FAMILIES.find((h) => h.id === homeId);
  if (!activeHome) return;

  // Populate left column
  document.getElementById('modalImgWrap').style.background = activeHome.fallback;
  const imgEl = document.getElementById('modalImg');
  imgEl.src = activeHome.image;
  imgEl.alt = activeHome.familyEn;

  document.getElementById('modalLoc').textContent = `📍 ${activeHome.village}, ${activeHome.state}`;
  const titleEl = document.getElementById('modalTitle');
  titleEl.setAttribute('data-en', activeHome.familyEn);
  titleEl.setAttribute('data-hi', activeHome.familyHi);

  const storyEl = document.getElementById('modalStory');
  storyEl.setAttribute('data-en', activeHome.storyEn);
  storyEl.setAttribute('data-hi', activeHome.storyHi);

  document.getElementById('modalHost').textContent = `Hosted by ${activeHome.hostName} · ₹${activeHome.pricePerNight.toLocaleString('en-IN')}/night`;
  document.getElementById('modalNote').textContent = activeHome.verifiedNote;

  const tags = state.lang === 'hi' ? activeHome.tagsHi : activeHome.tagsEn;
  document.getElementById('modalTags').innerHTML = tags.map((t) => `<span class="host-tag">${t}</span>`).join('');

  // Populate guests dropdown up to this home's maxGuests
  guestsSelect.innerHTML = Array.from({ length: activeHome.maxGuests }, (_, i) => {
    const n = i + 1;
    return `<option value="${n}" ${n === 2 ? 'selected' : ''}>${n} ${n === 1 ? 'Guest' : 'Guests'}</option>`;
  }).join('');

  // Set default check-in to 3 days from today
  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 3);
  checkinInput.min = new Date().toISOString().split('T')[0];
  checkinInput.value = defaultDate.toISOString().split('T')[0];

  // Reset views & calculate initial split
  bookingFormView.classList.remove('hidden');
  bookingSuccessView.classList.add('hidden');
  updateMoneySplit();
  applyLanguage(state.lang);

  bookingModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeBookingModal() {
  bookingModal.classList.add('hidden');
  document.body.style.overflow = '';
}

function updateMoneySplit() {
  if (!activeHome) return;
  const nights = Number(nightsSelect.value);
  const guests = Number(guestsSelect.value);

  // Base rate covers up to 2 guests; each extra guest adds 35% for meals & bedding
  const guestMultiplier = guests <= 2 ? 1 : 1 + (guests - 2) * 0.35;
  const total = Math.round(activeHome.pricePerNight * nights * guestMultiplier);

  const familyAmt = Math.round(total * 0.85);
  const gaonAmt = Math.round(total * 0.10);
  const platformAmt = total - familyAmt - gaonAmt; // Ensures exact sum

  document.getElementById('splitTotal').textContent = `₹${total.toLocaleString('en-IN')}`;
  document.getElementById('splitFamilyAmt').textContent = `₹${familyAmt.toLocaleString('en-IN')}`;
  document.getElementById('splitGaonAmt').textContent = `₹${gaonAmt.toLocaleString('en-IN')}`;
  document.getElementById('splitPlatformAmt').textContent = `₹${platformAmt.toLocaleString('en-IN')}`;
}

// Live recalculation when Nights or Guests change
nightsSelect.addEventListener('change', updateMoneySplit);
guestsSelect.addEventListener('change', updateMoneySplit);

// Close handlers (X button, backdrop click, Escape key)
closeBookingBtn.addEventListener('click', closeBookingModal);
document.getElementById('doneSuccessBtn').addEventListener('click', closeBookingModal);
bookingModal.addEventListener('click', (e) => {
  if (e.target === bookingModal) closeBookingModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !bookingModal.classList.contains('hidden')) {
    closeBookingModal();
  }
});

// Submit stay request
bookingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const guestName = document.getElementById('bookName').value.trim();
  const nights = nightsSelect.value;
  const guests = guestsSelect.value;
  const checkin = checkinInput.value;
  const familyShare = document.getElementById('splitFamilyAmt').textContent;

  document.getElementById('successSummary').innerHTML = `
    Thank you, <strong>${guestName}</strong>! Your request for <strong>${nights} nights</strong> (${guests} guests, starting ${checkin}) at <strong>${activeHome.familyEn}</strong> directly puts <strong>${familyShare}</strong> into the hands of ${activeHome.hostName}.
  `;

  bookingFormView.classList.add('hidden');
  bookingSuccessView.classList.remove('hidden');
  bookingForm.reset();
});

// ================= A DAY IN THE AANGAN TIMELINE =================
let activeMomentId = DAY_TIMELINE[0].id;
const timelineTabsEl = document.getElementById('timelineTabs');
const timelineStageEl = document.getElementById('timelineStage');

function renderTimeline() {
  timelineTabsEl.innerHTML = DAY_TIMELINE.map((m) => `
    <button class="timeline-tab ${m.id === activeMomentId ? 'active' : ''}" data-moment="${m.id}" role="tab">
      <span class="tab-icon">${m.icon}</span>
      <span class="tab-text">
        <span class="tab-time">${m.time}</span>
        <span class="tab-label">${state.lang === 'hi' ? m.labelHi : m.labelEn}</span>
      </span>
    </button>
  `).join('');

  const current = DAY_TIMELINE.find((m) => m.id === activeMomentId) || DAY_TIMELINE[0];
  timelineStageEl.innerHTML = `
    <span class="stage-badge">${current.icon} ${current.time} · ${state.lang === 'hi' ? current.labelHi : current.labelEn}</span>
    <h3 class="stage-title">${state.lang === 'hi' ? current.titleHi : current.titleEn}</h3>
    <p class="stage-desc">${state.lang === 'hi' ? current.descHi : current.descEn}</p>
    <div class="stage-sensory">${state.lang === 'hi' ? current.sensoryHi : current.sensoryEn}</div>
  `;

  timelineTabsEl.querySelectorAll('.timeline-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMomentId = btn.dataset.moment;
      renderTimeline();
    });
  });
}

// ================= 85/15 DIGNITY PLEDGE CALCULATOR =================
const AVG_NIGHTLY_RATE = 2200; // Average verified village home rate
const calcNightsSlider = document.getElementById('calcNights');
const calcTripsSlider = document.getElementById('calcTrips');

function updateImpactCalculator() {
  const nights = Number(calcNightsSlider.value);
  const trips = Number(calcTripsSlider.value);

  const grossSpend = nights * trips * AVG_NIGHTLY_RATE;
  const aanganDirect = Math.round(grossSpend * 0.85);
  const resortLocal = Math.round(grossSpend * 0.15);

  document.getElementById('calcNightsVal').textContent =
    state.lang === 'hi' ? `${nights} रातें` : `${nights} ${nights === 1 ? 'Night' : 'Nights'}`;
  document.getElementById('calcTripsVal').textContent =
    state.lang === 'hi' ? `${trips} परिवार` : `${trips} ${trips === 1 ? 'Family' : 'Families'}`;

  document.getElementById('aanganFamilyTotal').textContent = `₹${aanganDirect.toLocaleString('en-IN')}`;
  document.getElementById('resortLocalTotal').textContent = `₹${resortLocal.toLocaleString('en-IN')}`;

  // Translate rupees into a concrete rural livelihood milestone
  let milestoneEn = "Covers a full month of organic farm inputs and household groceries.";
  let milestoneHi = "एक महीने के जैविक कृषि खर्च और घर के राशन के लिए पर्याप्त।";

  if (aanganDirect >= 15000 && aanganDirect < 40000) {
    milestoneEn = "Funds a child's annual school fees + a home solar inverter for uninterrupted power.";
    milestoneHi = "बच्चों की सालाना स्कूल फीस और घर के सोलर इन्वर्टर का खर्च पूरा करता है।";
  } else if (aanganDirect >= 40000) {
    milestoneEn = "Matches an entire season's net crop profit—turning hospitality into a steady second livelihood.";
    milestoneHi = "पूरी एक फसल के शुद्ध मुनाफे के बराबर—गाँव में स्थायी अतिरिक्त आय का स्रोत।";
  }

  document.getElementById('impactOutcome').textContent = state.lang === 'hi' ? milestoneHi : milestoneEn;
}

calcNightsSlider.addEventListener('input', updateImpactCalculator);
calcTripsSlider.addEventListener('input', updateImpactCalculator);

// Keep Step 5 synced when switching EN / हिंदी
langToggleBtn.addEventListener('click', () => {
  renderTimeline();
  updateImpactCalculator();
});

// Boot Step 5
renderTimeline();
updateImpactCalculator();

// ================= HOST ONBOARDING MODAL =================
const hostModal = document.getElementById('hostModal');
const openHostModalBtn = document.getElementById('openHostModal');
const footerHostBtn = document.getElementById('footerHostBtn');
const closeHostModalBtn = document.getElementById('closeHostModal');
const hostFormView = document.getElementById('hostFormView');
const hostSuccessView = document.getElementById('hostSuccessView');
const hostForm = document.getElementById('hostForm');

function openHostModal() {
  hostFormView.classList.remove('hidden');
  hostSuccessView.classList.add('hidden');
  applyLanguage(state.lang);
  hostModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeHostModal() {
  hostModal.classList.add('hidden');
  document.body.style.overflow = '';
}

openHostModalBtn.addEventListener('click', openHostModal);
footerHostBtn.addEventListener('click', openHostModal);
closeHostModalBtn.addEventListener('click', closeHostModal);
document.getElementById('doneHostSuccessBtn').addEventListener('click', closeHostModal);

hostModal.addEventListener('click', (e) => {
  if (e.target === hostModal) closeHostModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !hostModal.classList.contains('hidden')) {
    closeHostModal();
  }
});

hostForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('hostRegName').value.trim();
  const village = document.getElementById('hostRegVillage').value.trim();
  const stateName = document.getElementById('hostRegState').value.trim();

  document.getElementById('hostSuccessSummary').innerHTML =
    state.lang === 'hi'
      ? `धन्यवाद, <strong>${name}</strong>! <strong>${village}, ${stateName}</strong> के लिए हमारे गाँव मित्र 24 घंटे के भीतर आपसे संपर्क करेंगे।`
      : `Thank you, <strong>${name}</strong>! Our Gaon Mitr for <strong>${village}, ${stateName}</strong> will call you within 24 hours to schedule your free home visit.`;

  hostFormView.classList.add('hidden');
  hostSuccessView.classList.remove('hidden');
  hostForm.reset();
});