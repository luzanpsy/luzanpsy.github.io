const content = window.siteContent;

const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function setTextAndLinks() {
  qsa("[data-text]").forEach((node) => {
    node.textContent = content.person[node.dataset.text] || "";
  });

  qsa("[data-link]").forEach((node) => {
    const href = content.links[node.dataset.link];
    if (!href) return;
    node.href = href;
    if (href.startsWith("#")) {
      node.removeAttribute("target");
      node.removeAttribute("rel");
    }
  });
}

function renderNavigation() {
  const nav = qs("[data-nav]");
  nav.innerHTML = content.navigation
    .map(([id, label]) => `<a href="#${id}" data-section-link="${id}">${label}</a>`)
    .join("") + `<a href="articles/">Статьи</a>`;
}

function renderManifest() {
  qs("[data-manifest-title]").textContent = content.manifest.title;
  qs("[data-manifest-text]").innerHTML = content.manifest.paragraphs.map((text) => `<p>${text}</p>`).join("");
}

function renderQuiz() {
  const quiz = qs("[data-quiz]");
  if (!quiz || !content.quiz?.questions?.length) return;

  const answers = new Array(content.quiz.questions.length).fill(null);
  let current = 0;

  const getResultText = () => {
    if (answers.includes(-2)) return content.quiz.resultCare;
    const score = answers.reduce((sum, value) => sum + (Number.isFinite(value) ? value : 0), 0);
    return score >= 5 ? content.quiz.resultStrong : content.quiz.resultSoft;
  };

  const renderStep = () => {
    const question = content.quiz.questions[current];
    const isLast = current === content.quiz.questions.length - 1;
    quiz.innerHTML = `
      <div class="quiz-progress" aria-label="Вопрос ${current + 1} из ${content.quiz.questions.length}">
        <span style="width: ${((current + 1) / content.quiz.questions.length) * 100}%"></span>
      </div>
      <p class="quiz-count">Вопрос ${current + 1} / ${content.quiz.questions.length}</p>
      <h3>${question.text}</h3>
      <div class="quiz-options">
        ${question.answers
          .map(
            ([label, value]) => `
              <button class="quiz-option ${answers[current] === value ? "is-selected" : ""}" type="button" data-value="${value}">
                ${label}
              </button>`
          )
          .join("")}
      </div>`;

    qsa("[data-value]", quiz).forEach((button) => {
      button.addEventListener("click", () => {
        answers[current] = Number(button.dataset.value);
        button.classList.add("is-selected");
        window.setTimeout(() => {
          if (isLast) {
            renderResult();
            return;
          }
          current += 1;
          renderStep();
        }, 180);
      });
    });
  };

  const renderResult = () => {
    quiz.innerHTML = `
      <div class="quiz-result">
        <p class="eyebrow">Результат</p>
        <h3>${getResultText()}</h3>
        <p>Если откликается, заполните форму записи. На первой встрече можно спокойно проверить, насколько вам подходит мой темп, стиль и способ быть в контакте. А гайд можно забрать прямо сейчас.</p>
        <div class="quiz-actions">
          <a class="button button-dark" href="${content.links.booking}">Заполнить форму для записи</a>
          <a class="button button-light" href="${content.links.migrationGuide}" target="_blank" rel="noopener">Забрать бесплатный гайд</a>
          <button class="button button-light" type="button" data-quiz-restart>Пройти еще раз</button>
        </div>
      </div>`;

    qs("[data-quiz-restart]", quiz).addEventListener("click", () => {
      answers.fill(null);
      current = 0;
      renderStep();
    });
  };

  renderStep();
}

function statIcon(type) {
  const icons = {
    clients:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/><path d="M2 21a6 6 0 0 1 12 0"/><path d="M17 10a3 3 0 1 0 0-6"/><path d="M17 14a5 5 0 0 1 5 5"/></svg>',
    sessions:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 4v-4.5A2.5 2.5 0 0 1 2 13.1V5.5Z"/><path d="M7 8h10"/><path d="M7 12h6"/></svg>',
    therapy:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-4.8-8-11.2A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8 3.8C20 16.2 12 21 12 21Z"/><path d="M12 6v15"/></svg>',
    study:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z"/><path d="M8 7h8"/></svg>'
  };
  return icons[type] || icons.sessions;
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function daysSince(dateString) {
  const start = parseLocalDate(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.floor((today - start) / 86400000));
}

function monthsSince(dateString) {
  const start = parseLocalDate(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let months = (today.getFullYear() - start.getFullYear()) * 12 + today.getMonth() - start.getMonth();
  if (today.getDate() < start.getDate()) months -= 1;
  return Math.max(0, months);
}

function getStatValue(item) {
  if (Number.isFinite(item.value)) return item.value;
  if (!item.value || typeof item.value !== "object") return null;

  if (Number.isFinite(item.value.base) && item.value.baseDate && item.value.incrementEveryMonths) {
    const periods = Math.floor(monthsSince(item.value.baseDate) / item.value.incrementEveryMonths);
    return item.value.base + periods * (item.value.incrementBy || 1);
  }

  if (item.value.startDate && item.value.incrementEveryDays) {
    return Math.floor(daysSince(item.value.startDate) / item.value.incrementEveryDays);
  }

  if (Number.isFinite(item.value.base) && item.value.baseDate && item.value.incrementEveryDays) {
    return item.value.base + Math.floor(daysSince(item.value.baseDate) / item.value.incrementEveryDays);
  }

  return null;
}

function renderStats() {
  const statsSection = qs("#stats");
  const realStats = content.stats
    .map((item) => ({ ...item, computedValue: getStatValue(item) }))
    .filter((item) => Number.isFinite(item.computedValue));

  if (!realStats.length) {
    statsSection.hidden = true;
    return;
  }

  statsSection.hidden = false;
  qs("[data-stats]").innerHTML = realStats
    .map(
      (item) => `
        <article class="stat-card reveal">
          <span class="stat-icon">${statIcon(item.icon)}</span>
          <strong class="stat-value" data-count="${item.computedValue}" data-suffix="${item.suffix || ""}">${item.computedValue}${item.suffix || ""}</strong>
          <span class="stat-label">${item.label}</span>
          <p>${item.note}</p>
        </article>`
    )
    .join("");
}

function renderCards() {
  qs("[data-work-intro]").textContent = content.workIntro;
  qs("[data-work]").innerHTML = content.workWith
    .map(
      ([title, text, image]) => `
        <article class="work-card reveal" tabindex="0" role="button" aria-expanded="false">
          <img class="work-card-image" src="${image}" alt="" loading="lazy" decoding="async">
          <div class="work-card-overlay">
            <h3>${title}</h3>
            <p>${text}</p>
          </div>
        </article>`
    )
    .join("");

  qs("[data-not-for-me]").innerHTML = content.notForMe.map((item) => `<li>${item}</li>`).join("");

  qs("[data-values]").innerHTML = content.values
    .map(
      ([title, text]) => `
        <article class="value-card reveal">
          <h3>${title}</h3>
          <p>${text}</p>
        </article>`
    )
    .join("");

  qs("[data-approach]").innerHTML = content.approachCards
    .map(
      ([title, text]) => `
        <article class="approach-card reveal">
          <h3>${title}</h3>
          <p>${text}</p>
        </article>`
    )
    .join("");

  qs("[data-prices]").innerHTML = content.prices
    .map(
      ([title, duration, price, note]) => `
        <article class="price-card reveal">
          <span>${duration}</span>
          <h3>${title}</h3>
          <p>${note}</p>
          <strong>${price}</strong>
          <a class="text-link" href="${content.links.booking}">Записаться</a>
        </article>`
    )
    .join("");

  qs("[data-confidentiality]").innerHTML = content.confidentiality
    .map((text, index) => {
      if (index === 1) {
        return `
          <a class="quiet-card quiet-card-link reveal" href="${content.links.instagram}" target="_blank" rel="noopener" aria-label="Открыть Instagram Сергея Лузана">
            <p>${text}</p>
          </a>`;
      }

      if (index === 2) {
        return `
          <a class="quiet-card quiet-card-link reveal" href="${content.links.telegramChannel}" target="_blank" rel="noopener" aria-label="Открыть Telegram-канал Сергея Лузана">
            <p>${text}</p>
          </a>`;
      }

      return `<article class="quiet-card reveal"><p>${text}</p></article>`;
    })
    .join("");
}

function renderFeaturedQuote() {
  qs("[data-featured-quote]").textContent = `«${content.featuredQuote.text}»`;
  qs("[data-featured-note]").textContent = content.featuredQuote.note;
}

function renderAbout() {
  qs("[data-about-lead]").textContent = content.about.lead;
  qs("[data-about-paragraphs]").innerHTML = content.about.paragraphs.map((text) => `<p>${text}</p>`).join("");
  qs("[data-about-facts]").innerHTML = content.about.facts.map((item) => `<span>${item}</span>`).join("");
  qs("[data-about-education]").innerHTML = content.about.education
    .map(
      ([title, text]) => `
        <article>
          <strong>${title}</strong>
          <p>${text}</p>
        </article>`
    )
    .join("");
}

function renderProcess() {
  qs("[data-process]").innerHTML = content.process
    .map(
      ([num, title, text]) => `
        <article class="timeline-item reveal">
          <span class="timeline-num">${num}</span>
          <h3>${title}</h3>
          <p>${text}</p>
        </article>`
    )
    .join("");

  qs("[data-meeting-facts]").innerHTML = content.meetingFacts
    .map(
      ([title, text]) => `
        <article>
          <span>${title}</span>
          <strong>${text}</strong>
        </article>`
    )
    .join("");
}

function renderQuotes() {
  qs("[data-quotes]").innerHTML = content.quotes
    .map(
      ({ text, source }) => `
        <article class="quote-card reveal">
          <blockquote>«${text}»</blockquote>
          <p>${source}</p>
        </article>`
    )
    .join("");
}

function renderFaq() {
  qs("[data-faq]").innerHTML = content.faq
    .map(
      ([question, answer], index) => `
        <article class="faq-item ${index === 0 ? "is-open" : ""}">
          <button class="faq-question" type="button" aria-expanded="${index === 0}">
            <span>${question}</span>
            <span aria-hidden="true">+</span>
          </button>
          <div class="faq-answer">
            <p>${answer}</p>
          </div>
        </article>`
    )
    .join("");

  qsa(".faq-question").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      const isOpen = item.classList.toggle("is-open");
      button.setAttribute("aria-expanded", String(isOpen));
    });
  });
}

function renderContact() {
  qs("[data-contact-title]").textContent = content.contact.title;
  qs("[data-contact-text]").textContent = content.contact.text;
}

function bindScrollEffects() {
  const header = qs("[data-header]");
  const ambientQuotes = qs("[data-ambient-quotes]");
  const scrollPortrait = qs("[data-scroll-portrait]");
  const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 16);
    if (ambientQuotes) {
      ambientQuotes.style.setProperty("--ambient-shift", `${Math.round(window.scrollY * -0.38)}px`);
    }
    if (scrollPortrait) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollRatio = window.scrollY / maxScroll;
      const portraitProgress = Math.min(1, Math.max(0, (scrollRatio - 0.28) / 0.58));
      scrollPortrait.style.setProperty("--portrait-progress", portraitProgress.toFixed(3));
    }
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -36px" }
  );
  qsa(".reveal").forEach((node) => revealObserver.observe(node));

  const navLinks = qsa("[data-section-link]");
  const trackedSections = navLinks
    .map((link) => qs(`#${link.dataset.sectionLink}`))
    .filter(Boolean);
  const updateActiveSection = () => {
    const marker = window.scrollY + 140;
    let current = trackedSections[0];
    trackedSections.forEach((section) => {
      if (section.offsetTop <= marker) current = section;
    });
    navLinks.forEach((link) => link.classList.toggle("is-active", link.dataset.sectionLink === current?.id));
  };
  updateActiveSection();
  window.addEventListener("scroll", updateActiveSection, { passive: true });
  window.addEventListener("hashchange", updateActiveSection);
}

function bindMenu() {
  const button = qs("[data-menu-toggle]");
  const nav = qs("[data-nav]");
  button.addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("menu-open");
    button.setAttribute("aria-expanded", String(isOpen));
  });

  nav.addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    document.body.classList.remove("menu-open");
    button.setAttribute("aria-expanded", "false");
  });
}

function bindWorkCards() {
  qsa(".work-card").forEach((card) => {
    card.addEventListener("click", () => {
      const isOpen = card.classList.toggle("is-open");
      card.setAttribute("aria-expanded", String(isOpen));
      qsa(".work-card").forEach((otherCard) => {
        if (otherCard === card) return;
        otherCard.classList.remove("is-open");
        otherCard.setAttribute("aria-expanded", "false");
      });
    });

    card.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      card.click();
    });
  });
}

function bindBookingForm() {
  const form = qs("[data-booking-form]");
  if (!form) return;

  const status = qs("[data-form-status]");
  const config = window.bookingFormConfig || {};
  const protectedMode = Boolean(config.endpoint && config.turnstileSiteKey);
  const openedAt = Date.now();
  let turnstileWidgetId = null;

  if (protectedMode) {
    const container = qs("[data-turnstile-container]", form);
    container.hidden = false;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", () => {
      turnstileWidgetId = window.turnstile.render(container, {
        sitekey: config.turnstileSiteKey,
        theme: "auto",
        size: "flexible"
      });
    });
    document.head.appendChild(script);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = qs('button[type="submit"]', form);
    const formData = new FormData(form);
    const elapsedMs = Date.now() - openedAt;

    if (formData.get("website")) return;
    if (elapsedMs < 4000) {
      if (status) status.textContent = "Пожалуйста, проверьте заполненные поля и попробуйте ещё раз.";
      return;
    }

    let lastSentAt = 0;
    try {
      lastSentAt = Number(window.localStorage.getItem("luzan-booking-last-sent") || 0);
    } catch (error) {
      // The form remains usable when storage is unavailable.
    }
    if (Date.now() - lastSentAt < 60000) {
      if (status) status.textContent = "Заявка уже отправлена. Повторите попытку через минуту.";
      return;
    }

    if (status) status.textContent = "Отправляю заявку...";
    if (submitButton) submitButton.disabled = true;

    if (!protectedMode) {
      form.submit();
      try {
        window.localStorage.setItem("luzan-booking-last-sent", String(Date.now()));
      } catch (error) {
        // The form remains usable when storage is unavailable.
      }
      window.setTimeout(() => {
        if (status) status.textContent = "Заявка отправлена. Я свяжусь с вами в указанном контакте.";
        form.reset();
        if (submitButton) submitButton.disabled = false;
      }, 1200);
      return;
    }

    const turnstileToken = window.turnstile && turnstileWidgetId !== null
      ? window.turnstile.getResponse(turnstileWidgetId)
      : "";
    if (!turnstileToken) {
      if (status) status.textContent = "Подтвердите проверку безопасности.";
      if (submitButton) submitButton.disabled = false;
      return;
    }

    const payload = {
      name: formData.get("entry.1645673894"),
      age: formData.get("entry.1599635020"),
      request: formData.get("entry.1367293673"),
      contact: formData.get("entry.113982707"),
      website: formData.get("website"),
      elapsedMs,
      turnstileToken
    };

    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error("Booking request rejected");
      try {
        window.localStorage.setItem("luzan-booking-last-sent", String(Date.now()));
      } catch (error) {
        // The form remains usable when storage is unavailable.
      }
      if (status) status.textContent = "Заявка отправлена. Я свяжусь с вами в указанном контакте.";
      form.reset();
    } catch (error) {
      if (status) status.textContent = "Не удалось отправить заявку. Попробуйте ещё раз или напишите мне в Telegram.";
    } finally {
      if (window.turnstile && turnstileWidgetId !== null) window.turnstile.reset(turnstileWidgetId);
      if (submitButton) submitButton.disabled = false;
    }
  });
}

function bindCookieNotice() {
  const notice = qs("[data-cookie-notice]");
  if (!notice) return;

  const storageKey = "luzan-cookie-choice";
  let choice = null;
  try {
    choice = window.localStorage.getItem(storageKey);
  } catch {
    // The notice remains usable when storage is unavailable.
  }

  if (!choice) {
    window.setTimeout(() => {
      notice.hidden = false;
      notice.removeAttribute("hidden");
      notice.classList.add("is-visible");
    }, 2000);
  }

  qsa("[data-cookie-choice]", notice).forEach((button) => {
    button.addEventListener("click", () => {
      try {
        window.localStorage.setItem(storageKey, button.dataset.cookieChoice);
      } catch {
        // Dismiss for this visit even when storage is unavailable.
      }
      notice.classList.remove("is-visible");
      window.setTimeout(() => {
        notice.hidden = true;
      }, 520);
    });
  });
}

setTextAndLinks();
renderNavigation();
renderManifest();
renderQuiz();
renderStats();
renderCards();
renderFeaturedQuote();
renderAbout();
renderProcess();
renderQuotes();
renderFaq();
renderContact();
bindScrollEffects();
bindMenu();
bindWorkCards();
bindBookingForm();
bindCookieNotice();
