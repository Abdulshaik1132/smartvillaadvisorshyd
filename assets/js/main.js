/* ==========================================================================
   Smart Villa Advisors Hyd — Interactive Enhancements
   Follows Modern Web Guidance patterns for Navbar, Tabs, Forms & Accessibility
   ========================================================================== */

(function () {
  "use strict";

  // Conditionally load Popover polyfill only when native support is missing
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
  }

  /* ------------------------------------------------------------------------
     1. Responsive Navbar (One semantic <nav> for drawer & wide inline bar)
     ------------------------------------------------------------------------ */
  function initNavbar() {
    const header = document.querySelector(".site-header");
    const menu = document.getElementById("site-menu");
    const closeBtn = document.getElementById("drawer-close");
    if (!header || !menu) return;

    const desktopMQ = window.matchMedia("(min-width: 1025px)");
    const dropdowns = Array.from(header.querySelectorAll(".nav-dropdown"));

    function closeAllDropdowns() {
      dropdowns.forEach((item) => {
        const trigger = item.querySelector(".dropdown-trigger");
        const list = item.querySelector(".dropdown-list");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
        if (list) list.hidden = true;
      });
    }

    dropdowns.forEach((item) => {
      const trigger = item.querySelector(".dropdown-trigger");
      const list = item.querySelector(".dropdown-list");
      if (!trigger || !list) return;

      list.hidden = true;

      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = trigger.getAttribute("aria-expanded") === "true";
        closeAllDropdowns();
        if (!isOpen) {
          trigger.setAttribute("aria-expanded", "true");
          list.hidden = false;
        }
      });

      item.addEventListener("pointerenter", (e) => {
        if (desktopMQ.matches && e.pointerType !== "touch") {
          closeAllDropdowns();
          trigger.setAttribute("aria-expanded", "true");
          list.hidden = false;
        }
      });

      item.addEventListener("pointerleave", (e) => {
        if (desktopMQ.matches && e.pointerType !== "touch") {
          trigger.setAttribute("aria-expanded", "false");
          list.hidden = true;
        }
      });

      item.addEventListener("focusout", (e) => {
        if (!item.contains(e.relatedTarget)) {
          trigger.setAttribute("aria-expanded", "false");
          list.hidden = true;
        }
      });

      item.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          trigger.setAttribute("aria-expanded", "false");
          list.hidden = true;
          trigger.focus();
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (!header.contains(e.target)) closeAllDropdowns();
    });

    function syncHeaderMode() {
      const wasOpen = !header.classList.contains("is-wide") && menu.matches(":popover-open");
      header.classList.add("is-measuring");
      closeAllDropdowns();

      if (desktopMQ.matches) {
        header.classList.add("is-wide");
        menu.removeAttribute("popover");
      } else {
        header.classList.remove("is-wide");
        menu.setAttribute("popover", "auto");
        if (wasOpen && typeof menu.showPopover === "function") {
          try {
            menu.showPopover();
          } catch (_) {}
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove("is-measuring");
      });
    }

    syncHeaderMode();
    desktopMQ.addEventListener("change", syncHeaderMode);

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        if (typeof menu.hidePopover === "function") {
          try {
            menu.hidePopover();
          } catch (_) {}
        }
      });
    }

    // Close mobile drawer when selecting an in-page link
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (!desktopMQ.matches && typeof menu.hidePopover === "function") {
          try {
            menu.hidePopover();
          } catch (_) {}
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Accessible Tabs (Roving tabindex, Arrow keys, hidden="until-found")
     ------------------------------------------------------------------------ */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach((tabsRoot) => {
      const tablist = tabsRoot.querySelector('[role="tablist"]');
      if (!tablist) return;
      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
      const panels = Array.from(tabsRoot.querySelectorAll('[role="tabpanel"]'));

      function selectTab(targetTab, moveFocus) {
        tabs.forEach((tab) => {
          const isSelected = tab === targetTab;
          tab.setAttribute("aria-selected", String(isSelected));
          tab.setAttribute("tabindex", isSelected ? "0" : "-1");
        });

        panels.forEach((panel) => {
          const matches = panel.getAttribute("aria-labelledby") === targetTab.id;
          if (matches) {
            panel.removeAttribute("hidden");
            if (!panel.querySelector("a, button, input, select, textarea")) {
              panel.setAttribute("tabindex", "0");
            }
          } else {
            panel.setAttribute("hidden", "until-found");
            panel.removeAttribute("tabindex");
          }
        });

        targetTab.scrollIntoView({ block: "nearest", inline: "nearest" });
        if (moveFocus) {
          targetTab.focus();
        }
      }

      tabs.forEach((tab, index) => {
        tab.setAttribute("tabindex", tab.getAttribute("aria-selected") === "true" ? "0" : "-1");

        tab.addEventListener("click", () => selectTab(tab, false));

        tab.addEventListener("keydown", (e) => {
          let nextIndex = null;
          if (e.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
          else if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
          else if (e.key === "Home") nextIndex = 0;
          else if (e.key === "End") nextIndex = tabs.length - 1;

          if (nextIndex !== null) {
            e.preventDefault();
            selectTab(tabs[nextIndex], true);
          }
        });
      });

      // Support browser find-in-page revealing hidden="until-found" panels
      panels.forEach((panel) => {
        panel.addEventListener("beforematch", () => {
          const ownerId = panel.getAttribute("aria-labelledby");
          const ownerTab = tabs.find((t) => t.id === ownerId);
          if (ownerTab) selectTab(ownerTab, false);
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Testimonials Carousel
     ------------------------------------------------------------------------ */
  function initTestimonials() {
    const stage = document.querySelector("[data-testimonial-carousel]");
    if (!stage) return;

    const slides = Array.from(stage.querySelectorAll("[data-slide]"));
    const dots = Array.from(stage.querySelectorAll("[data-slide-dot]"));
    if (!slides.length) return;

    let current = 0;

    function showSlide(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = i !== current;
      });
      dots.forEach((dot, i) => {
        dot.setAttribute("aria-pressed", String(i === current));
      });
    }

    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => showSlide(i));
    });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion && slides.length > 1) {
      let timer = window.setInterval(() => showSlide(current + 1), 6500);
      stage.addEventListener("mouseenter", () => window.clearInterval(timer));
      stage.addEventListener("focusin", () => window.clearInterval(timer));
      stage.addEventListener("mouseleave", () => {
        window.clearInterval(timer);
        timer = window.setInterval(() => showSlide(current + 1), 6500);
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Accessible Forms (Site Visit, Contact, Newsletter)
     ------------------------------------------------------------------------ */
  function initForms() {
    document.querySelectorAll("form[data-enhanced-form]").forEach((form) => {
      const statusEl = form.querySelector("[data-form-status]");
      const fields = Array.from(form.querySelectorAll("input, select, textarea"));

      fields.forEach((field) => {
        field.addEventListener("input", () => {
          field.setCustomValidity("");
          field.removeAttribute("aria-invalid");
        });

        field.addEventListener("blur", () => {
          if (field.value && !field.checkValidity()) {
            field.setAttribute("aria-invalid", "true");
          }
        });
      });

      form.addEventListener("submit", (e) => {
        e.preventDefault();

        const firstInvalid = fields.find((f) => !f.checkValidity());
        if (firstInvalid) {
          firstInvalid.setAttribute("aria-invalid", "true");
          firstInvalid.reportValidity();
          firstInvalid.focus();
          return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        const formType = form.getAttribute("data-enhanced-form");
        const data = new FormData(form);
        const name = (data.get("full_name") || "").toString().trim();

        if (submitBtn) submitBtn.disabled = true;

        let message = "Thank you. Your request has been received by our Hyderabad advisory desk.";
        if (formType === "site-visit") {
          const project = (data.get("villa_project") || "your selected villa").toString();
          const visitDate = (data.get("visit_date") || "").toString();
          const dateNote = visitDate ? ` for ${visitDate}` : "";
          message = `Private tour request confirmed${name ? ` for ${name}` : ""}: our senior advisor will coordinate your site visit to ${project}${dateNote} within 2 business hours.`;
        } else if (formType === "contact") {
          message = `Thank you${name ? `, ${name}` : ""}. A Smart Villa Advisors Hyd consultant from our Jubilee Hills office will call or email you shortly with curated RERA-verified options.`;
        } else if (formType === "newsletter") {
          const email = (data.get("newsletter_email") || "").toString().trim();
          message = `Subscribed ${email}. You will receive our monthly Hyderabad West Corridor Villa Valuation & RERA brief.`;
        }

        if (statusEl) {
          statusEl.textContent = message;
          statusEl.hidden = false;
        }

        form.reset();
        window.setTimeout(() => {
          if (submitBtn) submitBtn.disabled = false;
        }, 800);
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Dynamic Villa Details & Blog Post Hydration (Progressive Enhancement)
     ------------------------------------------------------------------------ */
  const VILLA_CATALOG = {
    "aurelia-sky-kokapet": {
      name: "The Aurelia Sky Villa",
      corridor: "Kokapet • Neopolis Corridor",
      price: "From ₹12.4 Cr",
      plotArea: "480 Sq. Yds",
      builtUp: "6,450 Sq. Ft",
      config: "4 BHK Triplex + Sky Deck",
      possession: "Q4 2027 (TS-RERA Verified)",
      rera: "P02400008412",
      image: "assets/images/villa-kokapet.jpg",
      summary:
        "Positioned two minutes from ORR Exit 1 in Kokapet, The Aurelia pairs cantilevered concrete overhangs with double-height travertine living spaces and an enclosed lap pool courtyard.",
      highlights: [
        "Private elevator shaft serving basement lounge, living pavilion, and sky terrace",
        "14-foot floor-to-ceiling low-E acoustic glazing tuned for western sun protection",
        "45,000 sq. ft. residents-only wellness club, indoor heated pool, and concierge desk",
        "100% power backup, EV fast-charging bay for 3 cars, and rainwater harvesting"
      ]
    },
    "serene-courtyard-jubilee": {
      name: "Banyan Courtyard Estate",
      corridor: "Jubilee Hills • Road No. 45 Enclave",
      price: "From ₹24.5 Cr",
      plotArea: "820 Sq. Yds",
      builtUp: "9,100 Sq. Ft",
      config: "5 BHK Bespoke Mansion",
      possession: "Ready to Move (OC Received)",
      rera: "GHMC / OC Verified",
      image: "assets/images/villa-jubilee.jpg",
      summary:
        "An ultra-low-density architectural residence tucked inside a quiet cul-de-sac off Road No. 45, centered around a black-basalt reflection water court and mature shade trees.",
      highlights: [
        "Independent freehold plot with clear 40-year title chain verified by our legal panel",
        "Imported Italian travertine flooring, bronze mullions, and bespoke teak joinery",
        "Separate staff quarters, private home theatre, and climate-controlled wine room",
        "8 minutes to KBR National Park and 18 minutes to HITEC City"
      ]
    },
    "solaris-pavilion-mokila": {
      name: "Solaris Pavilion Villa",
      corridor: "Mokila • Shankarpally Green Belt",
      price: "From ₹6.8 Cr",
      plotArea: "400 Sq. Yds",
      builtUp: "4,600 Sq. Ft",
      config: "4 BHK Resort Pavilion",
      possession: "Dec 2026 (Nearing Completion)",
      rera: "P02400007195",
      image: "assets/images/villa-mokila.jpg",
      summary:
        "Designed around indoor-outdoor Deccan living, Solaris offers deep shaded verandahs, cross-ventilated bedrooms, and a 55% open green cover ratio away from urban congestion.",
      highlights: [
        "Corner-plot availability with east and north Vaastu-compliant entrances",
        "Zero vehicular movement on internal pedestrian courtyard walkways",
        "15 minutes via ORR Exit 2 to Financial District and Neopolis SEZ",
        "High rental appeal for senior corporate leadership and expat families"
      ]
    },
    "veranda-meadows-tellapur": {
      name: "Veranda Meadows Villa",
      corridor: "Tellapur • Kollur Exit 2 Belt",
      price: "From ₹5.4 Cr",
      plotArea: "320 Sq. Yds",
      builtUp: "3,950 Sq. Ft",
      config: "4 BHK Contemporary Duplex",
      possession: "Mid 2027",
      rera: "P02400007904",
      image: "assets/images/villa-tellapur.jpg",
      summary:
        "Part of an 18-acre gated villa community near Tellapur's international school belt, delivering crisp white-stucco geometry, timber soffits, and private plunge pools.",
      highlights: [
        "Walkable to Gaudium, Birla Open Minds, and Samashti International campuses",
        "32-foot-wide internal avenues with underground utilities and solar street lighting",
        "Dedicated home-office suite on the ground floor for hybrid executives",
        "Strong capital appreciation corridor backed by Tellapur Technocity expansion"
      ]
    },
    "osman-ridge-gandipet": {
      name: "Osman Ridge Lake Villa",
      corridor: "Gandipet • Osman Sagar Views",
      price: "From ₹14.2 Cr",
      plotArea: "600 Sq. Yds",
      builtUp: "7,200 Sq. Ft",
      config: "5 BHK Lake-Facing Triplex",
      possession: "Ready for Interior Fit-Out",
      rera: "P02400006680",
      image: "assets/images/villa-gandipet.jpg",
      summary:
        "Elevated overlooking Osman Sagar’s protected bio-conservation zone, Osman Ridge captures uninterrupted lake breezes from cantilevered teak-decked terraces.",
      highlights: [
        "Protected lakefront views due to GO 111 green buffer preservation",
        "Temperature-controlled infinity plunge pool and rooftop sunset lounge",
        "12 minutes to Kokapet Neopolis and 25 minutes to Rajiv Gandhi International Airport",
        "Curated interior specification package available through partner architects"
      ]
    },
    "autumn-villa": {
      name: "Autumn Villa",
      corridor: "Thummalur, Maheshwaram • ORR Exit 14",
      price: "Starting Base ₹1.50 Cr* (All-in ₹1.80 Cr – ₹2.80 Cr)",
      plotArea: "267, 300 & 400 Sq. Yards",
      builtUp: "3,035 – 4,305 Sq. Ft",
      config: "3 & 4 BHK Duplex Villas (182 Units)",
      possession: "Future City Corridor • Launch Phase",
      rera: "Bank Loan Approved (SBI, BOI, LIC HFL)",
      image: "assets/images/villa-mokila.jpg",
      summary:
        "Set across 23 acres at Thummalur, Maheshwaram, Autumn brings together 182 exclusive 3 & 4 BHK duplex villas across 267, 300 & 400 Sq. Yards near ORR Exit 14 and the Future City corridor.",
      highlights: [
        "23-acre gated villa community with East & West facing plans (The Arbour, The Grove, The Canopy)",
        "30,000+ sq. ft. clubhouse featuring 28 indoor and outdoor amenities",
        "Swimming pool, party hall, badminton & basketball courts, meditation & yoga room, and work lounges",
        "Approved for home loans by SBI, Bank of India, and LIC HFL"
      ]
    },
    "anvay-avillas": {
      name: "Anvay Avillas (Anvaya Icon City)",
      corridor: "Kongara Kalan • ORR Exit 13",
      price: "From ₹1.80 Cr** (200 Sq. Yds)",
      plotArea: "200, 354 & 400 Sq. Yards",
      builtUp: "2,800 – 5,500 Sq. Ft",
      config: "3 & 4 BHK Luxury Villas (300+ Units)",
      possession: "Future City Corridor",
      rera: "P02400008311",
      image: "assets/images/villa-tellapur.jpg",
      summary:
        "Set across 30 acres at Kongara Kalan, Anvaya Icon City brings together spacious 3 & 4 BHK luxury villas across 200, 354 & 400 Sq. Yards with a 50,000 Sq. Ft. clubhouse near ORR Exit 13 and Foxconn.",
      highlights: [
        "30-acre gated villa community with 300+ exclusive 3 & 4 BHK residences",
        "50,000 sq. ft. grand clubhouse with swimming pool, gym, yoga zones, and guest rooms",
        "15 minutes to ORR Exit 13 and 5 minutes to Foxconn manufacturing hub",
        "TS-RERA approved project (P02400008311)"
      ]
    },
    "constella-villas": {
      name: "Constella Villas",
      corridor: "Near RGI Airport, Tukkuguda • ORR Exit 14",
      price: "From ₹4.88 Cr",
      plotArea: "220, 270, 300 & 342 Sq. Yards",
      builtUp: "3,400 – 5,200 Sq. Ft",
      config: "4 & 5 BHK G+2 Courtyard Villas (183 Units)",
      possession: "Zoning-Protected Gated Community",
      rera: "P02400005412",
      image: "assets/images/villa-jubilee.jpg",
      summary:
        "A 27-acre gated community offering ultra-luxury courtyard villas, just 1 minute away from Nehru ORR Exit 14. Designed for those who live remarkably.",
      highlights: [
        "183 ultra-luxury G+2 courtyard villas with 60%–70% open landscaped greens",
        "80% garden-facing villas spanning 15 themed gardens and private courtyards",
        "25,000+ sq. ft. designer clubhouse with gated security",
        "TS-RERA approved (P02400005412), 1 minute from Nehru ORR Exit 14"
      ]
    },
    "vertex-florenza": {
      name: "Vertex Florenza",
      corridor: "Tukkuguda • ORR Exit 14",
      price: "₹6.30 Cr onwards",
      plotArea: "355 & 468 Sq. Yards",
      builtUp: "5,353 – 6,873 Sq. Ft",
      config: "4 & 5 BHK Triplex Villas (105 Units)",
      possession: "Future City Corridor",
      rera: "P02400009023",
      image: "assets/images/villa-kokapet.jpg",
      summary:
        "A private world of expansive 4 & 5 BHK triplex villas across 16.5 acres, crafted for South Hyderabad living with East and West facing luxury plans.",
      highlights: [
        "16.5-acre luxury villa community with 105 exclusive 4 & 5 BHK triplex residences",
        "30,000+ sq. ft. clubhouse with pool, sports courts, yoga room, and work lounges",
        "3 minutes to ORR Exit 14 and 5 minutes to Rajiv Gandhi International Airport",
        "TS-RERA approved project (P02400009023)"
      ]
    },
    "vertex-viva-calista": {
      name: "Vertex Viva Calista",
      corridor: "Srisailam Highway, Tukkuguda • ORR Exit 14",
      price: "From ₹3.2 Cr*",
      plotArea: "226 & 280 Sq. Yards",
      builtUp: "3,690 – 4,445 Sq. Ft",
      config: "4 & 5 BHK Courtyard Villas (123 Units)",
      possession: "Calista North & South Phases",
      rera: "P02400010884 & P02400010887",
      image: "assets/images/amenities-pool.jpg",
      summary:
        "Smart luxury 4 & 5 BHK courtyard cluster villas in Tukkuguda, part of a 350+ acre integrated plotted development near ORR Exit 14.",
      highlights: [
        "10.67 acres across Calista North & South phases with 123 exclusive courtyard villas",
        "2 premium clubhouses and 30+ lifestyle amenities",
        "3 minutes to ORR Exit 14 and 5 minutes to RGIA Airport",
        "TS-RERA approved (P02400010884 & P02400010887)"
      ]
    },
    "riddhi-laxman-county": {
      name: "Riddhi Laxman County",
      corridor: "Tukkuguda, Mankhal • Maheshwaram",
      price: "₹4.75 Cr – ₹5 Cr",
      plotArea: "307 Sq. Yards",
      builtUp: "4,524 Sq. Ft",
      config: "4 BHK Triplex Villas (58 Units)",
      possession: "Ready-to-Move",
      rera: "HMDA & RERA Approved",
      image: "assets/images/about-architecture.jpg",
      summary:
        "Ready-to-move 4 BHK triplex villas nested within the ORR at Tukkuguda, Maheshwaram across 6.25 acres with East & West facing plans.",
      highlights: [
        "58 ready-to-move 4 BHK triplex villas inside the ORR",
        "Clubhouse spanning 4 floors with lifestyle and wellness facilities",
        "3 minutes to Srisailam Highway and 10 minutes to RGIA Airport",
        "HMDA & RERA approved gated community"
      ]
    },
    "kavuri-forest-nest": {
      name: "Kavuri Forest Nest",
      corridor: "Immaguda, Tukkuguda • Maheshwaram (Exit 14)",
      price: "On Request (Completed Resale Units)",
      plotArea: "50-Acre Completed Community",
      builtUp: "2,160 – 4,505 Sq. Ft (Super Built-Up)",
      config: "3, 3.5, 4 & 4.5 BHK Villas (~425 Units)",
      possession: "Completed (Resale Units)",
      rera: "Clear Title • Completed Community",
      image: "assets/images/hero-villa.jpg",
      summary:
        "Set across ~50 acres at Immaguda Village, Maheshwaram, Kavuri Forest Nest is a completed gated community by Kavuri Hills Developers featuring ~425 villas.",
      highlights: [
        "~50-acre completed gated community with ~425 Vaastu-compliant villas",
        "Grand clubhouse, pool, gymnasium, tennis & basketball courts, and jogging track",
        "Mini theatre, spa, salon, restaurant, and 24/7 gated security",
        "Clear title resale inventory near ORR Exit 14"
      ]
    }
  };

  const BLOG_POSTS = {
    "kokapet-vs-tellapur-2026": {
      category: "Corridor Guides",
      title: "Kokapet Neopolis vs. Tellapur: Where ₹6 Cr–₹14 Cr Villa Buyers Get Better Long-Term Value",
      author: "Arjun Reddy, Principal Advisor",
      date: "December 10, 2026",
      readTime: "6 min read",
      image: "assets/images/blog-hero.jpg",
      paragraphs: [
        "Buyers comparing West Hyderabad’s two fastest-moving villa belts often assume Kokapet and Tellapur serve the same goal. On the ground, their land economics, commute patterns, and resale liquidity behave very differently.",
        "Kokapet and the adjacent Neopolis auction parcels sit directly beside ORR Exit 1 and the Financial District. Land scarcity keeps entry tickets for 400+ square-yard gated villas above ₹11 Cr, which attracts CXOs, tech founders, and NRIs prioritizing immediate proximity to corporate campuses and 5-star hospitality.",
        "Tellapur and the Kollur Exit 2 corridor, by contrast, still offer larger master-planned villa communities (15 to 40 acres) in the ₹5 Cr to ₹8.5 Cr range. Because internal clubs, international schools, and radial road links have matured rapidly over the past 24 months, Tellapur delivers stronger square-footage-per-rupee and family-oriented green cover.",
        "Our advisory rule of thumb: choose Kokapet or Gandipet if your priority is trophy scarcity and under-10-minute Financial District access; choose Tellapur or Mokila if you want 350–450 square yards of land, quieter micro-climates, and balanced 5-year appreciation."
      ]
    },
    "ts-rera-villa-due-diligence": {
      category: "NRI & Legal",
      title: "The 7-Point TS-RERA & HMDA Checklist Before Paying a Booking Token in Hyderabad",
      author: "Meera Rao, Legal & Diligence Lead",
      date: "November 28, 2026",
      readTime: "5 min read",
      image: "assets/images/about-architecture.jpg",
      paragraphs: [
        "Even within well-known Hyderabad developments, villa buyers face risks around undivided land share, buffer-zone setbacks, and clubhouse handover timelines. Reviewing marketing brochures is never enough.",
        "First, confirm the exact TS-RERA registration number matches the phase you are buying—many multi-phase villa townships register Phase 1 and Phase 2 separately. Second, cross-check HMDA final layout approval and ensure the plot is not mortgaged under the statutory 10%–15% authority lock-in if possession is imminent.",
        "Third, verify Full Tank Level (FTL) and nala buffer maps via HMDA and Telangana irrigation records, especially in Gandipet, Mokila, and Tellapur micro-markets. Finally, review the Construction Agreement versus Sale Deed split so GST and registration stamp duty calculations match prevailing Telangana norms without last-minute surprises."
      ]
    },
    "nri-villa-buying-hyderabad": {
      category: "Market Trends",
      title: "How US & UAE NRIs Acquire Hyderabad Luxury Villas Remotely Without Legal Friction",
      author: "Vikramaditya Varma, NRI Desk",
      date: "November 14, 2026",
      readTime: "7 min read",
      image: "assets/images/amenities-pool.jpg",
      paragraphs: [
        "Roughly 38% of our ₹7 Cr+ villa consultations come from families in the Bay Area, Dallas, London, and Dubai looking for either a multi-generational home base or a resilient Indian real-estate asset.",
        "To execute smoothly without repeated flights, we structure acquisitions around an NRE/NRO banking trail for FEMA compliance, a specific Power of Attorney attested at the local Indian Consulate (never a blanket PoA), and third-party structural snagging audits prior to final handover.",
        "When managed end-to-end—from virtual drone-assisted site walkthroughs to Sub-Registrar Office execution—NRIs can close on an OC-ready or RERA-verified villa in 21 to 30 days with full repatriation clarity."
      ]
    }
  };

  function hydrateDetailViews() {
    const params = new URLSearchParams(window.location.search);

    const villaRoot = document.querySelector("[data-villa-detail]");
    if (villaRoot) {
      const slug = params.get("villa");
      const villa = VILLA_CATALOG[slug];
      if (villa) {
        const setText = (sel, val) => {
          villaRoot.querySelectorAll(sel).forEach((el) => {
            el.textContent = val;
          });
        };
        setText("[data-villa-name]", villa.name);
        setText("[data-villa-corridor]", villa.corridor);
        setText("[data-villa-price]", villa.price);
        setText("[data-villa-plot]", villa.plotArea);
        setText("[data-villa-built]", villa.builtUp);
        setText("[data-villa-config]", villa.config);
        setText("[data-villa-possession]", villa.possession);
        setText("[data-villa-rera]", villa.rera);
        setText("[data-villa-summary]", villa.summary);

        const img = villaRoot.querySelector("[data-villa-image]");
        if (img) {
          img.src = villa.image;
          img.alt = `${villa.name} in ${villa.corridor}`;
        }

        const list = villaRoot.querySelector("[data-villa-highlights]");
        if (list) {
          list.innerHTML = villa.highlights.map((item) => `<li>${item}</li>`).join("");
        }

        const selectEl = document.querySelector('select[name="villa_project"]');
        if (selectEl) {
          Array.from(selectEl.options).forEach((opt) => {
            if (opt.value === villa.name) opt.selected = true;
          });
        }
        document.title = `${villa.name} | Smart Villa Advisors Hyd`;
      }
    }

    const postRoot = document.querySelector("[data-blog-detail]");
    if (postRoot) {
      const slug = params.get("post");
      const post = BLOG_POSTS[slug];
      if (post) {
        const setText = (sel, val) => {
          const el = postRoot.querySelector(sel);
          if (el) el.textContent = val;
        };
        setText("[data-post-category]", post.category);
        setText("[data-post-title]", post.title);
        setText("[data-post-author]", post.author);
        setText("[data-post-date]", post.date);
        setText("[data-post-readtime]", post.readTime);

        const img = postRoot.querySelector("[data-post-image]");
        if (img) {
          img.src = post.image;
          img.alt = post.title;
        }

        const bodyEl = postRoot.querySelector("[data-post-body]");
        if (bodyEl) {
          bodyEl.innerHTML = post.paragraphs.map((p) => `<p>${p}</p>`).join("");
        }
        document.title = `${post.title} | Smart Villa Advisors Hyd`;
      }
    }
  }

  /* ------------------------------------------------------------------------
     3. Home Hero Villa Slideshow (Smooth Crossfade + Auto-Advance)
     ------------------------------------------------------------------------ */
  function initHeroCarousel() {
    const section = document.querySelector(".hero-carousel");
    const track = document.querySelector("[data-hero-track]");
    if (!section || !track) return;

    const slides = Array.from(track.querySelectorAll(".hero-slide"));
    const markers = Array.from(section.querySelectorAll("[data-hero-dot]"));
    const captionEl = section.querySelector("[data-hero-caption]");
    const statusEl = section.querySelector("[data-hero-status]");
    if (!slides.length) return;

    let activeIndex = 0;
    let autoTimer = 0;

    function goToSlide(idx, fromUser) {
      const targetIdx = (idx + slides.length) % slides.length;
      if (targetIdx === activeIndex && fromUser) return;

      activeIndex = targetIdx;
      slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === targetIdx);
      });

      markers.forEach((btn, i) => {
        if (i === targetIdx) btn.setAttribute("aria-current", "true");
        else btn.removeAttribute("aria-current");
      });

      const label = slides[targetIdx].getAttribute("data-caption") || "";
      if (captionEl) {
        const num = String(targetIdx + 1).padStart(2, "0");
        const total = String(slides.length).padStart(2, "0");
        captionEl.textContent = `${num} / ${total} — ${label}`;
      }

      if (fromUser && statusEl) {
        statusEl.textContent = `Slide ${targetIdx + 1} of ${slides.length}: ${label}`;
      }

      if (fromUser) {
        startAuto();
      }
    }

    markers.forEach((btn, idx) => {
      btn.addEventListener("click", () => goToSlide(idx, true));
    });

    function startAuto() {
      stopAuto();
      if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      autoTimer = window.setInterval(() => goToSlide(activeIndex + 1, false), 4200);
    }

    function stopAuto() {
      window.clearInterval(autoTimer);
    }

    const controlsGroup = section.querySelector(".hero-controls-group");
    if (controlsGroup) {
      controlsGroup.addEventListener("mouseenter", stopAuto);
      controlsGroup.addEventListener("focusin", stopAuto);
      controlsGroup.addEventListener("mouseleave", startAuto);
      controlsGroup.addEventListener("focusout", (e) => {
        if (!controlsGroup.contains(e.relatedTarget)) startAuto();
      });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAuto();
      else startAuto();
    });

    startAuto();
  }

  /* ------------------------------------------------------------------------
     4. Scroll-Triggered Stat Counters (Home & Villa Metrics)
     ------------------------------------------------------------------------ */
  function initStatCounters() {
    const containers = Array.from(document.querySelectorAll(".stats-row, .villa-metrics-band"));
    if (!containers.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    function animateCounter(el) {
      const target = parseFloat(el.getAttribute("data-count-target") || "0");
      const decimals = parseInt(el.getAttribute("data-count-decimals") || "0", 10);
      const suffix = el.getAttribute("data-count-suffix") || "";
      const format = el.getAttribute("data-count-format") || "";
      const duration = 1300;
      const startTime = performance.now();

      function formatValue(val) {
        if (format === "comma") {
          return `${Math.round(val).toLocaleString("en-US")}${suffix}`;
        }
        return `${val.toFixed(decimals)}${suffix}`;
      }

      function tick(now) {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatValue(target * eased);
        if (progress < 1) {
          window.requestAnimationFrame(tick);
        } else {
          el.textContent = formatValue(target);
        }
      }

      el.textContent = formatValue(0);
      window.requestAnimationFrame(tick);
    }

    containers.forEach((row) => {
      const counters = Array.from(row.querySelectorAll("[data-count-target]"));
      if (!counters.length) return;
      let started = false;
      const observer = new IntersectionObserver(
        (entries) => {
          if (started) return;
          if (entries.some((entry) => entry.isIntersecting)) {
            started = true;
            counters.forEach(animateCounter);
            observer.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      observer.observe(row);
    });
  }

  /* ------------------------------------------------------------------------
     5. Villa Page Rotating Architectural Showcase
     ------------------------------------------------------------------------ */
  function initShowcaseRotators() {
    document.querySelectorAll("[data-showcase-rotator]").forEach((root) => {
      const slides = Array.from(root.querySelectorAll(".showcase-slide"));
      const dots = Array.from(root.querySelectorAll("[data-showcase-dot]"));
      if (!slides.length) return;

      let active = 0;
      let timer = 0;

      function show(idx) {
        active = (idx + slides.length) % slides.length;
        slides.forEach((s, i) => s.classList.toggle("is-active", i === active));
        dots.forEach((d, i) => {
          if (i === active) d.setAttribute("aria-current", "true");
          else d.removeAttribute("aria-current");
        });
      }

      dots.forEach((dot, i) => {
        dot.addEventListener("click", () => {
          show(i);
          start();
        });
      });

      let touchStartX = 0;
      root.addEventListener("touchstart", (e) => {
        touchStartX = e.changedTouches[0].screenX;
      }, { passive: true });
      root.addEventListener("touchend", (e) => {
        const diff = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(diff) > 40) {
          show(diff < 0 ? active + 1 : active - 1);
          start();
        }
      }, { passive: true });

      function start() {
        window.clearInterval(timer);
        timer = window.setInterval(() => show(active + 1), 3600);
      }

      start();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initHeroCarousel();
    initStatCounters();
    initShowcaseRotators();
    initTabs();
    initTestimonials();
    initForms();
    hydrateDetailViews();
  });
})();
