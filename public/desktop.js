/* ==========================================
   GYM OS — INTERACTIVE PRODUCT SHOWCASE
========================================== */

"use strict";


/* ==========================================
   SVG ICONS
========================================== */

const icons = {

    members: `
        <circle cx="9" cy="7" r="4"/>
        <path d="M2 21v-3a7 7 0 0 1 14 0v3"/>
        <path d="M17 4a4 4 0 0 1 0 8"/>
        <path d="M22 21v-3a6 6 0 0 0-4-6"/>
    `,

    wallet: `
        <rect x="3" y="5" width="18"
              height="15" rx="3"/>
        <path d="M21 11h-6a3 3 0 0 0 0 6h6"/>
        <path d="M16 14h.01"/>
    `,

    bell: `
        <path d="M18 8a6 6 0 0 0-12 0
                 c0 7-3 7-3 9h18
                 c0-2-3-2-3-9"/>
        <path d="M10 21h4"/>
    `,

    reports: `
        <path d="M3 3v18h18"/>
        <rect x="7" y="12" width="3"
              height="6" rx="1"/>
        <rect x="12" y="8" width="3"
              height="10" rx="1"/>
        <rect x="17" y="4" width="3"
              height="14" rx="1"/>
    `,

    team: `
        <circle cx="12" cy="6" r="3"/>
        <circle cx="4" cy="9" r="2"/>
        <circle cx="20" cy="9" r="2"/>
        <path d="M6 21v-4a6 6 0 0 1 12 0v4"/>
        <path d="M1 20v-3a4 4 0 0 1 4-4"/>
        <path d="M23 20v-3a4 4 0 0 0-4-4"/>
    `,

    security: `
        <path d="M12 2l9 4v6c0 5-9 10-9 10
                 S3 17 3 12V6z"/>
        <path d="m8 12 3 3 5-6"/>
    `,

    calendar: `
        <rect x="3" y="5" width="18"
              height="16" rx="3"/>
        <path d="M16 3v4M8 3v4M3 10h18"/>
    `,

    plus: `
        <path d="M12 5v14M5 12h14"/>
    `,

    check: `
        <circle cx="12" cy="12" r="9"/>
        <path d="m8 12 3 3 5-6"/>
    `,

    cash: `
        <rect x="2" y="5" width="20"
              height="14" rx="2"/>
        <circle cx="12" cy="12" r="3"/>
        <path d="M6 12h.01M18 12h.01"/>
    `,

    phone: `
        <rect x="6" y="2" width="12"
              height="20" rx="3"/>
        <path d="M11 18h2"/>
    `

};


function svgIcon(name) {

    return `
        <svg viewBox="0 0 24 24"
             aria-hidden="true">
            ${icons[name] || icons.check}
        </svg>
    `;

}


/* ==========================================
   MOBILE PREVIEW COMPONENTS
========================================== */

function appCard(label, value, icon) {

    return `

        <div class="app-card">

            <div class="app-card-icon">
                ${svgIcon(icon)}
            </div>

            <small>${label}</small>

            <strong>${value}</strong>

        </div>

    `;

}


function appRow(name, value) {

    return `

        <div class="app-list-row">

            <div>${name}</div>

            <span>${value}</span>

        </div>

    `;

}


/* ==========================================
   APP PREVIEW SCREENS
========================================== */

/*
   All values and member names below
   are fictional demonstration data.
*/

const screens = [

    /* HOME */

    {
        title: "Your gym at a glance.",

        description:
            "Manage your entire gym from one powerful mobile dashboard.",

        content: `

            <h3>Dashboard</h3>

            <p class="app-subtitle">
                Welcome to your gym workspace
            </p>

            <div class="app-grid">

                ${appCard(
                    "Total Members",
                    "120",
                    "members"
                )}

                ${appCard(
                    "Total Revenue",
                    "₹84k",
                    "wallet"
                )}

                ${appCard(
                    "Active Members",
                    "112",
                    "check"
                )}

                ${appCard(
                    "Join Gym",
                    "+",
                    "plus"
                )}

            </div>

            <div class="app-list">

                <h4>Renewal reminders</h4>

                ${appRow("Alex Morgan", "2 days")}

                ${appRow("Ryan Smith", "Tomorrow")}

            </div>

        `
    },


    /* MEMBERS */

    {
        title: "Manage every member.",

        description:
            "Add members, organise memberships and track expiry dates effortlessly.",

        content: `

            <h3>Members</h3>

            <div class="app-grid">

                ${appCard(
                    "Active Members",
                    "112",
                    "members"
                )}

                ${appCard(
                    "Inactive Members",
                    "8",
                    "calendar"
                )}

            </div>

            <div class="app-search">
                Search members...
            </div>

            <div class="app-list">

                <h4>All members</h4>

                ${appRow("Alex Morgan", "Active")}

                ${appRow("James Wilson", "Active")}

                ${appRow("Ryan Smith", "Active")}

                ${appRow("Sam Taylor", "Active")}

                ${appRow("Daniel Brown", "Active")}

            </div>

        `
    },


    /* PAYMENTS */

    {
        title: "Payments made simple.",

        description:
            "Keep cash, UPI and outstanding membership fees organised in one place.",

        content: `

            <h3>Payments</h3>

            ${appCard(
                "Money Received",
                "₹84,015",
                "wallet"
            )}

            <div class="app-grid"
                 style="margin-top:10px">

                ${appCard(
                    "Cash",
                    "₹11,706",
                    "cash"
                )}

                ${appCard(
                    "UPI",
                    "₹72,309",
                    "phone"
                )}

            </div>

            <div class="app-list">

                <h4>Recent payments</h4>

                ${appRow("Alex Morgan", "₹1,500")}

                ${appRow("Ryan Smith", "₹999")}

                ${appRow("Sam Taylor", "₹1,200")}

            </div>

        `
    },


    /* REPORTS */

    {
        title: "Understand your growth.",

        description:
            "Monitor earnings and access financial and membership reports from anywhere.",

        content: `

            <h3>Reports</h3>

            ${appCard(
                "Total Revenue",
                "₹84,015",
                "reports"
            )}

            <div class="app-chart">

                ${[35, 60, 45, 75, 62, 95]
                    .map(height => `
                        <i style="height:${height}%"></i>
                    `).join("")}

            </div>

            <div class="app-list">

                ${appRow("Member reports", "›")}

                ${appRow("Revenue reports", "›")}

                ${appRow("Payment reports", "›")}

            </div>

        `
    },


    /* NOTIFICATIONS */

    {
        title: "Never miss a renewal.",

        description:
            "Stay informed about upcoming membership renewals and expired memberships.",

        content: `

            <h3>Notifications</h3>

            <div class="app-grid">

                ${appCard(
                    "Expiring Soon",
                    "5",
                    "calendar"
                )}

                ${appCard(
                    "Expired",
                    "3",
                    "bell"
                )}

            </div>

            <div class="app-list">

                <h4>Membership alerts</h4>

                ${appRow("Alex Morgan", "Tomorrow")}

                ${appRow("James Wilson", "2 days")}

                ${appRow("Sam Taylor", "Expired")}

                ${appRow("Ryan Smith", "Expired")}

            </div>

        `
    }

];


/* ==========================================
   SCREEN SWITCHING
========================================== */

const appScreen =
    document.getElementById("appScreen");

const screenNumber =
    document.getElementById("screenNumber");

const screenTitle =
    document.getElementById("screenTitle");

const screenDescription =
    document.getElementById("screenDescription");

const screenProgress =
    document.getElementById("screenProgress");

const screenDots =
    document.getElementById("screenDots");

const pauseButton =
    document.getElementById("pausePreview");


const SCREEN_DURATION = 6000;

let currentScreen = 0;

let elapsedTime = 0;

let lastFrame = null;

let isPaused = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;


/* RENDER CURRENT SCREEN */

function renderScreen() {

    const screen = screens[currentScreen];

    appScreen.innerHTML = screen.content;

    appScreen.scrollTop = 0;

    screenNumber.textContent =
        String(currentScreen + 1).padStart(2, "0");

    screenTitle.textContent =
        screen.title;

    screenDescription.textContent =
        screen.description;


    /* RESTART TRANSITION */

    appScreen.classList.remove("screen-enter");

    void appScreen.offsetWidth;

    appScreen.classList.add("screen-enter");


    /* RESET PROGRESS */

    elapsedTime = 0;

    screenProgress.style.width = "0%";


    /* UPDATE DOTS */

    screenDots.innerHTML = screens.map((screen, index) => `

        <button
            class="screen-dot ${
                index === currentScreen ? "active" : ""
            }"
            data-screen="${index}"
            aria-label="Show screen ${index + 1}"
            aria-pressed="${index === currentScreen}">
        </button>

    `).join("");

}


/* CHANGE SCREEN */

function changeScreen(index) {

    currentScreen =
        (index + screens.length) % screens.length;

    renderScreen();

}


/* LEFT ARROW */

document.getElementById("previousScreen")
    .addEventListener("click", () => {

        changeScreen(currentScreen - 1);

    });


/* RIGHT ARROW */

document.getElementById("nextScreen")
    .addEventListener("click", () => {

        changeScreen(currentScreen + 1);

    });


/* DOT NAVIGATION */

screenDots.addEventListener("click", event => {

    const button =
        event.target.closest("[data-screen]");

    if (!button) return;

    changeScreen(Number(button.dataset.screen));

});


/* PAUSE AND PLAY */

function updatePauseButton() {

    pauseButton.textContent = isPaused
        ? "▷  Play preview"
        : "Ⅱ  Pause preview";

    pauseButton.setAttribute(
        "aria-label",
        isPaused ? "Play preview" : "Pause preview"
    );

}

pauseButton.addEventListener("click", () => {

    isPaused = !isPaused;

    updatePauseButton();

});


/* AUTOMATIC SCREEN SWITCHING */

function animatePreview(timestamp) {

    if (lastFrame === null) {

        lastFrame = timestamp;

    }

    const delta = Math.min(
        timestamp - lastFrame,
        100
    );

    lastFrame = timestamp;


    if (!isPaused && !document.hidden) {

        elapsedTime += delta;

        const percentage = Math.min(
            elapsedTime / SCREEN_DURATION * 100,
            100
        );

        screenProgress.style.width =
            percentage + "%";

        if (elapsedTime >= SCREEN_DURATION) {

            changeScreen(currentScreen + 1);

        }

    }

    requestAnimationFrame(animatePreview);

}


/* INITIALISE PREVIEW */

renderScreen();

updatePauseButton();

requestAnimationFrame(animatePreview);


/* ==========================================
   FEATURE SECTION
========================================== */

const features = [

    {
        icon: "members",

        title: "Member Management",

        description:
            "Add, update and organise member records. Track active and inactive memberships with ease."
    },

    {
        icon: "wallet",

        title: "Payment Tracking",

        description:
            "Manage cash and UPI payment records, membership fees and outstanding balances."
    },

    {
        icon: "bell",

        title: "Renewal Alerts",

        description:
            "Keep track of upcoming membership expiries and members requiring renewal."
    },

    {
        icon: "reports",

        title: "Financial Reports",

        description:
            "Monitor revenue, payment history and membership records through detailed reports."
    },

    {
        icon: "team",

        title: "Team Management",

        description:
            "Connect trainers to your gym workspace and manage their roles and permissions."
    },

    {
        icon: "security",

        title: "Account Security",

        description:
            "Manage account access, security preferences and connected devices."
    }

];


document.getElementById("featureGrid").innerHTML =
    features.map(feature => `

        <article class="feature-card">

            <div class="feature-icon">
                ${svgIcon(feature.icon)}
            </div>

            <h3>${feature.title}</h3>

          

        </article>

    `).join("");


/* ==========================================
   SCROLL REVEAL ANIMATIONS
========================================== */

if (
    "IntersectionObserver" in window &&
    !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches
) {

    const observer = new IntersectionObserver(

        entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    entry.target.classList.remove("pending");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.08
        }

    );

    document.querySelectorAll(".reveal")
        .forEach(section => {

            section.classList.add("pending");

            observer.observe(section);

        });

}


/* ==========================================
   ACTIVE NAVIGATION LINK
========================================== */

const navLinks =
    document.querySelectorAll(".nav-links a");

function updateNavigation() {

    let activeSection = "home";

    document.querySelectorAll("main section[id]")
        .forEach(section => {

            if (
                section.getBoundingClientRect().top <= 140
            ) {

                activeSection = section.id;

            }

        });

    navLinks.forEach(link => {

        link.classList.toggle(
            "active",
            link.getAttribute("href") ===
                "#" + activeSection
        );

    });

}

window.addEventListener(
    "scroll",
    updateNavigation,
    { passive: true }
);

updateNavigation();


/* ==========================================
   APP LINK AND QR CODE
========================================== */

/*
   Optional:
   Enter your live Render URL here
   to test the QR code on localhost.

   Otherwise leave empty.
*/

const PUBLIC_APP_URL = "https://tight-truth-8605.aryandhiman6395.workers.dev/?utm_source=chatgpt.com";


const appURL =
    PUBLIC_APP_URL.trim() ||
    new URL("/", window.location.origin).href;


const parsedURL = new URL(appURL);

const isLocal = [

    "localhost",

    "127.0.0.1",

    "[::1]"

].includes(parsedURL.hostname);


const qrContainer =
    document.getElementById("qrContainer");

const qrImage =
    document.getElementById("appQR");

const qrStatus =
    document.getElementById("qrStatus");

const copyLink =
    document.getElementById("copyLink");


if (isLocal) {

    qrContainer.hidden = true;

    qrStatus.textContent =
        "QR code will be available on the live website.";

} else {

    qrImage.addEventListener("error", () => {

        qrContainer.hidden = true;

        qrStatus.textContent =
            "QR unavailable. Please use Copy app link.";

    });

    qrImage.src =
        "https://api.qrserver.com/v1/create-qr-code/" +
        "?size=300x300&margin=10&data=" +
        encodeURIComponent(appURL);

}


/* COPY APP LINK */

copyLink.addEventListener("click", async () => {

    try {

        await navigator.clipboard.writeText(appURL);

        copyLink.textContent = "✓ Link copied";

        setTimeout(() => {

            copyLink.textContent = "Copy app link";

        }, 2000);

    } catch (error) {

        window.prompt(
            "Copy your GYM OS app link:",
            appURL
        );

    }

});


/* FOOTER YEAR */

document.getElementById("currentYear").textContent =
    "2027";