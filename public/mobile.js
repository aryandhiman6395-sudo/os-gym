
/* GYM OS — MOBILE APP V2 */

(function () {

    const mobileScreen =
        window.matchMedia("(max-width: 767px)");

    const icons = {
        gym: '<path d="M3 9v6M7 5v14M17 5v14M21 9v6M7 12h10"/>',
        home: '<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
        users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-4M16 3a4 4 0 0 1 0 8"/><circle cx="9" cy="7" r="4"/>',
        wallet: '<rect x="3" y="6" width="18" height="15" rx="3"/><path d="m4 6 13-4 2 4M21 11h-6v5h6"/>',
        chart: '<rect x="3" y="13" width="4" height="8" rx="1"/><rect x="10" y="3" width="4" height="18" rx="1"/><rect x="17" y="9" width="4" height="12" rx="1"/>',
        bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
        settings: '<circle cx="12" cy="12" r="4"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 2 4 3-1 1-3 3-1 2-3-2-2 1-3-2-3-3 1-2-3z"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 11h18"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
        coins: '<ellipse cx="9" cy="6" rx="6" ry="3"/><path d="M3 6v10c0 4 12 4 12 0V6M3 11c0 4 12 4 12 0M17 8c5 0 5-6 0-6M17 13c5 0 5-5 5-5M17 18c5 0 5-5 5-5"/>',
        addUser: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a6 6 0 0 1 12 0v3M19 9v8M15 13h8"/>',
        chevron: '<path d="m6 9 6 6 6-6"/>',
        rupee: '<path d="M5 4h14M5 9h14M8 4c10 0 10 10 0 10H5l12 8"/>'
    };

    function icon(name) {
        return `<svg class="gm-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">
            ${icons[name] || icons.home}
        </svg>`;
    }

    const navigation = [
    ["Overview", "home"],
    ["Members", "users"],
    ["Payments", "wallet"],
    ["Reports", "chart"]
];

    function createMobileShell() {

        const root = document.getElementById("workspace");

        if (!document.getElementById("gymMobileHeader")) {

            const header = document.createElement("div");
            header.id = "gymMobileHeader";
            root.prepend(header);

            const nav = document.createElement("nav");
            nav.id = "gymMobileNav";
            root.append(nav);
        }
    }

    function updateMobileShell() {

        createMobileShell();

      const alerts = 0;
        const name = typeof ownerProfile !== "undefined"
            ? ownerProfile.name || "Owner"
            : "Owner";

        const initials = name.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word[0] || "")
            .join("")
            .toUpperCase();

        document.getElementById("gymMobileHeader").innerHTML = `
            <div class="gm-logo gm-simple-logo"
    role="button"
    tabindex="0"
    aria-label="Go to Overview"
    onclick="go('Overview')"
    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();go('Overview')}">

    <svg viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round">

        <path d="M3 9v6M7 5v14M17 5v14M21 9v6M7 12h10"/>

    </svg>

</div>

           <div class="gm-brand">
    <strong id="gmOwnerFirstName"
        role="button"
        tabindex="0"
        aria-label="Go to Overview"
        onclick="go('Overview')"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();go('Overview')}">
    </strong>
</div>

            <button class="gm-header-button"
                aria-label="Notifications"
                onclick="go('Notifications')">
                ${icon("bell")}
                ${alerts ? '<i class="gm-dot"></i>' : ""}
            </button>

            <button class="gm-header-button gm-menu-button"
    aria-label="Open navigation menu"
    aria-expanded="false"
    onclick="toggleGymMobileMenu()">

    <svg viewBox="0 0 24 24"
        width="23"
        height="23"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round">

        <path d="M4 6h16M4 12h16M4 18h16"/>

    </svg>

</button>
        `;

        document.getElementById("gymMobileNav").innerHTML =
            navigation.map(([label, symbol]) => `
                <button
                    class="${page === label ? "active" : ""}"
                    onclick="go('${label}')"
                    ${page === label ? 'aria-current="page"' : ""}>
                    ${icon(symbol)}
                  <span>${label === "Overview" ? "Home" : label}</span>
                    ${label === "Notifications" && alerts
                        ? '<i class="gm-dot"></i>' : ""}
                </button>
            `).join("");
    }

    /* REPORTS */

    let chartPeriod = 6;
    let showAllActivity = false;

    function monthKey(offset, base = month()) {

        const d = new Date(base + "-01T12:00:00");

        d.setMonth(d.getMonth() + offset);

        return d.getFullYear() + "-" +
            String(d.getMonth() + 1).padStart(2, "0");
    }

    function monthLabel(key) {

        return new Date(key + "-01T12:00:00")
            .toLocaleDateString("en-GB", {
                month: "short",
                year: "numeric"
            });
    }

    function growth(current, previous) {

        if (!previous) {
            return {
                text: current ? "No previous baseline" : "No change",
                cls: ""
            };
        }

        const value = Math.round(
            (current - previous) / previous * 100
        );

        return {
            text: value > 0
                ? `↑ +${value}%`
                : value < 0
                    ? `↓ ${Math.abs(value)}%`
                    : "No change",
            cls: value > 0
                ? "gm-positive"
                : value < 0 ? "gm-negative" : ""
        };
    }

    function statCard(symbol, label, value, note, cls = "") {

        return `
            <div class="gm-card">
                <div class="gm-icon-box">
                    ${icon(symbol)}
                </div>
                <div class="gm-card-info">
                    <span>${label}</span>
                    <strong>${value}</strong>
                    <small class="${cls}">${note}</small>
                </div>
            </div>
        `;
    }

  /* SMART GYM ANALYTICS — DESIGN D */

let smartMetric = "revenue";
let smartChart = "bar";
let smartPeriod = 6;

function renderMobileReports() {

    const selected = reportMonth || month();

    const paid = db.payments.filter(paymentPaid);

    const revenueFor = key => paid
        .filter(p => String(p.date || "").startsWith(key))
        .reduce((s, p) => s + Number(p.amount || 0), 0);

    const revenue = revenueFor(selected);

    const pending = db.members.reduce((total, m) => {

        const p = currentPayment(m);

        return total + (
            p && !paymentPaid(p)
                ? Number(p.dueAmount || 0)
                : 0
        );

    }, 0);

    const total = db.members.length;

    const active = db.members.filter(
        m => status(m) === "Active"
    ).length;

    const expired = db.members.filter(
        m => status(m) === "Expired"
    ).length;

    const expiring = db.members.filter(
        m => status(m) === "Expiring"
    ).length;

    const frozen = db.members.filter(
        m => status(m) === "Frozen"
    ).length;

    const firstJoin = m => [
        m.start,
        ...db.payments
            .filter(p => p.memberId === m.id)
            .map(p => p.cycleStart)
    ].filter(Boolean).sort()[0] || "";

    const membersFor = key => db.members.filter(m => {

        const joined = firstJoin(m);

        return joined && joined.slice(0, 7) <= key;

    }).length;

    const months = Array.from(
        { length: smartPeriod },
        (_, i) => {

            const key = monthKey(
                i - smartPeriod + 1,
                selected
            );

            return {
                key,
                label: monthLabel(key).split(" ")[0],
                value: smartMetric === "revenue"
                    ? revenueFor(key)
                    : membersFor(key)
            };
        }
    );

    const highest = Math.max(
        1,
        ...months.map(m => m.value)
    );

    const step = smartMetric === "members"
        ? Math.max(1, Math.ceil(highest / 4))
        : Math.max(
            1,
            Math.ceil(highest / 4000) * 1000
        );

    const maximum = step * 4;

    const slot = 265 / months.length;

    const barWidth = Math.min(30, slot * 0.65);

    const points = months.map((m, i) => ({
        x: 43 + i * slot + slot / 2,
        y: 145 - (m.value / maximum) * 120,
        value: m.value
    }));

    const axis = Array.from({ length: 5 }, (_, i) => {

        const value = maximum - step * i;

        const label = value >= 1000
            ? Number((value / 1000).toFixed(1)) + "k"
            : value;

        const y = 25 + i * 30;

        return `
            <line class="sa-grid-line"
                x1="42" x2="310"
                y1="${y}" y2="${y}"/>

            <text class="sa-axis"
                x="0" y="${y + 4}">
                ${label}
            </text>
        `;
    }).join("");

    const bars = points.map((p, i) => `

        <rect
            class="sa-bar ${
                i === points.length - 1
                    ? "selected" : ""
            }"
            x="${p.x - barWidth / 2}"
            y="${p.y}"
            width="${barWidth}"
            height="${145 - p.y}"
            rx="5"
            style="--delay:${i * 45}ms">

            <title>
                ${monthLabel(months[i].key)}:
                ${smartMetric === "revenue"
                    ? money(p.value)
                    : p.value + " Members"}
            </title>

        </rect>

    `).join("");

    const line = `

        <polyline
            class="sa-chart-line"
            points="${points.map(
                p => `${p.x},${p.y}`
            ).join(" ")}"/>

        ${points.map(p => `
            <circle
                class="sa-chart-point"
                cx="${p.x}"
                cy="${p.y}"
                r="3.5"/>
        `).join("")}

    `;

    const labels = months.map((m, i) => {

        if (
            smartPeriod === 12 &&
            i % 2 === 0
        ) return "";

        return `
            <text
                class="sa-axis"
                x="${points[i].x}"
                y="165"
                text-anchor="middle">
                ${m.label}
            </text>
        `;

    }).join("");

    const membershipRows = [
        ["Active Members", active, "active"],
        ["Expiring Soon", expiring, "expiring"],
        ["Inactive Members", expired, "expired"],
        ["Frozen Members", frozen, "frozen"]
    ];

    document.getElementById("app").innerHTML = `

        <div class="gym-mobile-only sa-dashboard">

          <div class="sa-heading">

    <label class="sa-calendar">

        ${icon("calendar")}

        <span>${monthLabel(selected)}</span>

        <svg viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round">

            <path d="m6 9 6 6 6-6"/>

        </svg>

        <input type="month"
            id="saReportMonth"
            aria-label="Select report month"
            value="${esc(selected)}">

    </label>

</div>

          <!-- REVENUE CARD -->

<section class="sa-card sa-finance">

    <div class="sa-row">

       <span>Money Received</span>

        ${icon("wallet")}

    </div>

    <strong class="sa-revenue"
        data-sa-count="${revenue}"
        data-currency="true">

        ${money(revenue)}

    </strong>

    <!-- FLOATING SILVER COINS -->

    <div class="sw-coins">

        <svg viewBox="0 0 180 100"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true">

            <defs>

                <linearGradient
                    id="swSilverCoin"
                    x1="0%" y1="0%"
                    x2="100%" y2="100%">

                    <stop offset="0%"
                        stop-color="#ffffff"/>

                    <stop offset="45%"
                        stop-color="#d7d8df"/>

                    <stop offset="100%"
                        stop-color="#a0a2ae"/>

                </linearGradient>

            </defs>

            <!-- SHADOW -->

            <ellipse cx="96" cy="89"
                rx="69" ry="6"
                fill="#a7a8b0"
                opacity=".2"
                stroke="none"/>

            <!-- STACKED COINS -->

            ${[0, 1, 2].map(i => `

                <rect
                    x="96"
                    y="${64 - i * 13}"
                    width="68"
                    height="17"
                    rx="8"
                    fill="url(#swSilverCoin)"
                    stroke="#ffffff"/>

                <ellipse
                    cx="130"
                    cy="${65 - i * 13}"
                    rx="34"
                    ry="9"
                    fill="url(#swSilverCoin)"
                    stroke="#ffffff"/>

            `).join("")}

            <!-- FRONT RUPEE COIN -->

            <circle
                cx="65"
                cy="49"
                r="34"
                fill="url(#swSilverCoin)"
                stroke="#ffffff"
                stroke-width="2"/>

            <circle
                cx="65"
                cy="49"
                r="27"
                fill="none"
                stroke="#ffffff"
                stroke-width="1.5"
                opacity=".7"/>

            <text
                x="65"
                y="64"
                font-size="43"
                font-weight="700"
                text-anchor="middle"
                fill="#ffffff"
                stroke="none">₹</text>

        </svg>

    </div>

    <div class="sa-divider"></div>

    <div class="sa-row">

        <small>
            Revenue · ${monthLabel(selected)}
        </small>

    </div>

</section>

<!-- SEPARATE PENDING FEES CARD -->

<section class="sa-card sw-pending-card">

    <div class="sa-row">

        <div>

            <small>Pending Fees</small>

            <strong class="sa-amount"
                data-sa-count="${pending}"
                data-currency="true">

                ${money(pending)}

            </strong>

            <small>Current outstanding fees</small>

        </div>

        ${icon("clock")}

    </div>

</section>

            <!-- MEMBER CARDS -->

            <div class="sa-member-grid">

                <section class="sa-card">

                    <div class="sa-icon">
                        ${icon("users")}
                    </div>

                    <strong class="sa-number"
                        data-sa-count="${total}">
                        ${total}
                    </strong>

                    <small>Total Members</small>

                </section>

                <section class="sa-card">

                    <div class="sa-icon">
                        ${icon("clock")}
                    </div>

                    <strong class="sa-number"
                        data-sa-count="${expired}">
                        ${expired}
                    </strong>

                    <small>Expired Members</small>

                </section>

            </div>

            <!-- PERFORMANCE GRAPH -->

            <section class="sa-card sa-performance">

                <div class="sa-row">

                    <h2>Performance</h2>

                    <div class="sa-chart-switch">

                        <button type="button"
                            data-sa-chart="bar"
                            aria-label="Bar graph"
                            class="${smartChart === "bar"
                                ? "active" : ""}">

                            <svg viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2"
                                stroke-linecap="round">

                                <path d="M5 20V12M12 20V4M19 20V8"/>

                            </svg>

                        </button>

                        <button type="button"
                            data-sa-chart="line"
                            aria-label="Line graph"
                            class="${smartChart === "line"
                                ? "active" : ""}">

                            <svg viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2"
                                stroke-linecap="round"
                                stroke-linejoin="round">

                                <path d="m3 17 6-6 4 3 8-10"/>

                            </svg>

                        </button>

                    </div>

                </div>

                <div class="sa-tabs">

                    <button type="button"
                        data-sa-metric="revenue"
                        class="${smartMetric === "revenue"
                            ? "active" : ""}">
                        Revenue
                    </button>

                    <button type="button"
                        data-sa-metric="members"
                        class="${smartMetric === "members"
                            ? "active" : ""}">
                        Members
                    </button>

                </div>

                <div class="sa-graph-caption">

                    ${smartMetric === "revenue"
                        ? "Monthly revenue"
                        : "Currently registered members by joining date"}

                </div>

                <div class="sa-graph">

                    <svg viewBox="0 0 320 180"
                        role="img"
                        aria-label="Gym performance graph">

                        ${axis}

                        ${smartChart === "bar"
                            ? bars : line}

                        ${labels}

                    </svg>

                </div>

                <div class="sa-tabs sa-period">

                    ${[3, 6, 12].map(p => `

                        <button type="button"
                            data-sa-period="${p}"
                            class="${smartPeriod === p
                                ? "active" : ""}">

                            ${p === 12
                                ? "1 Year"
                                : p + " Months"}

                        </button>

                    `).join("")}

                </div>

            </section>

            <!-- MEMBERSHIP OVERVIEW -->

            <section class="sa-card sa-membership">

                <h2>Membership Overview</h2>

                <small>Current membership status</small>

                <div class="sa-membership-bar">

                    ${membershipRows.map(
                        ([label, count, tone]) => `

                            <span
                                class="sa-segment ${tone}"
                                style="width:${
                                    total
                                        ? count / total * 100
                                        : 0
                                }%">
                            </span>

                        `
                    ).join("")}

                </div>

                ${membershipRows.map(
                    ([label, count, tone]) => `

                        <div class="sa-membership-row">

                            <i class="sa-dot ${tone}"></i>

                            <span>${label}</span>

                            <strong>${count}</strong>

                        </div>

                    `
                ).join("")}

            </section>

        </div>

    `;

    /* DATE FILTER */

    document.getElementById("saReportMonth")
        .onchange = e => {

            reportMonth = e.target.value || month();

            renderMobileReports();

        };

    /* GRAPH METRIC SWITCH */

    document.querySelectorAll("[data-sa-metric]")
        .forEach(button => {

            button.onclick = () => {

                smartMetric = button.dataset.saMetric;

                renderMobileReports();

            };

        });

    /* GRAPH TYPE SWITCH */

    document.querySelectorAll("[data-sa-chart]")
        .forEach(button => {

            button.onclick = () => {

                smartChart = button.dataset.saChart;

                renderMobileReports();

            };

        });

    /* PERIOD SWITCH */

    document.querySelectorAll("[data-sa-period]")
        .forEach(button => {

            button.onclick = () => {

                smartPeriod = Number(
                    button.dataset.saPeriod
                );

                renderMobileReports();

            };

        });

    /* NUMBER COUNTING ANIMATION */

    if (!window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) {

        document.querySelectorAll("[data-sa-count]")
            .forEach(element => {

                const target = Number(
                    element.dataset.saCount
                );

                const currency =
                    element.dataset.currency === "true";

                const start = performance.now();

                function animate(now) {

                    if (!element.isConnected) return;

                    const progress = Math.min(
                        (now - start) / 650,
                        1
                    );

                    const eased =
                        1 - Math.pow(1 - progress, 3);

                    const value = progress === 1
                        ? target
                        : Math.round(target * eased);

                    element.textContent = currency
                        ? money(value)
                        : value;

                    if (progress < 1) {
                        requestAnimationFrame(animate);
                    }

                }

                requestAnimationFrame(animate);

            });

    }

}

  /* KEEP ORIGINAL DESKTOP RENDERER */

const originalRender = render;

render = function () {

    originalRender();

    if (!mobileScreen.matches) return;

    updateMobileShell();

};

    /* Re-render when switching screen sizes */

    mobileScreen.addEventListener("change", () => {

        if (!document.getElementById("workspace").hidden) {

            render();

        }
    });

    /* Scroll to top when navigating */

    const originalGo = go;

    go = function (nextPage) {

        originalGo(nextPage);

        if (mobileScreen.matches) {

            window.scrollTo(0, 0);

        }
    };

})();

/* GYM OS MOBILE V2 — ADDITIONAL PAGES */

(function () {

    const screen = window.matchMedia("(max-width: 767px)");

    const symbols = {
        settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3"/>',

bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
        users: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 4a4 4 0 0 1 0 8M22 21v-3a6 6 0 0 0-4-5"/>',
        check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
        expired: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
        wallet: '<rect x="3" y="6" width="18" height="15" rx="3"/><path d="m4 6 13-4 2 4M21 11h-6v5h6"/>',
        chart: '<path d="M4 20V12h4v8M10 20V4h4v16M16 20V9h4v11"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6M17 2v6M3 11h18"/>',
        search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
        filter: '<path d="M3 4h18l-7 8v7l-4 2v-9z"/>',
        arrow: '<path d="m9 5 7 7-7 7"/>',
        phone: '<path d="M5 3h4l2 5-3 2c2 4 3 5 7 7l2-3 5 2v4c-9 4-23-10-17-17z"/>',
        plus: '<path d="M12 4v16M4 12h16"/>'
    };

    function svg(name) {
        return `<svg class="gm-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">
            ${symbols[name] || symbols.users}
        </svg>`;
    }

    function initials(name) {
        return String(name || "Member")
            .trim().split(/\s+/).slice(0, 2)
            .map(n => n.charAt(0))
            .join("").toUpperCase();
    }

    function formattedDate(value) {

        if (!value) return "Not available";

        const d = new Date(value);

        return Number.isNaN(d.getTime())
            ? "Not available"
            : d.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    }

    function metric(symbol, title, value, note, tone) {

        return `
            <div class="gm-card gm-v2-card">

                <div class="gm-icon-box gm-tone-${tone}">
                    ${svg(symbol)}
                </div>

                <div class="gm-card-info">
                    <span>${title}</span>
                    <strong>${value}</strong>
                    <small>${note}</small>
                </div>

            </div>
        `;
    }

    function firstJoin(m) {

        return [
            m.start,
            ...db.payments
                .filter(p => p.memberId === m.id)
                .map(p => p.cycleStart)
        ].filter(Boolean).sort()[0] || "";
    }

    function previousMonth() {

        const d = new Date();

        d.setDate(1);
        d.setMonth(d.getMonth() - 1);

        return d.getFullYear() + "-" +
            String(d.getMonth() + 1).padStart(2, "0");
    }

    function growth(current, previous) {

        if (!previous) return "No previous baseline";

        const percent = Math.round(
            (current - previous) / previous * 100
        );

        return `<span class="${
            percent >= 0 ? "gm-positive" : "gm-negative"
        }">${
            percent >= 0 ? "↑ +" : "↓ "
        }${Math.abs(percent)}%</span>`;
    }

    /* =====================================
       OVERVIEW PAGE
       ===================================== */

function mobileOverview() {
   
    const total = db.members.length;

const active = db.members.filter(m =>
    ["Active", "Expiring"].includes(status(m))
).length;

const inactive = total - active;

const percentage = total
    ? Math.round((active / total) * 100)
    : 0;

    const expiring = db.members.filter(m =>
        status(m) === "Expiring"
    ).length;

    const expired = db.members.filter(m =>
        status(m) === "Expired"
    ).length;

    const firstName =
        ownerProfile?.firstName ||
        ownerProfile?.name?.trim().split(/\s+/)[0] ||
        "Owner";

    const actions = [
        ["Members", "users", "Manage memberships"],
       ["Manage Trainer", "users", "Manage your Trainer"],
        ["Reports", "chart", "Track performance"],
        ["Settings", "settings", "Manage your gym"]
    ];

    $("#app").innerHTML = `
        <div class="gym-mobile-only gx-home">

            <div class="gx-greeting">
              
                <h1>Hello, ${esc(firstName)}.</h1>
            </div>

            <section class="gx-overview">

                <div class="gx-overview-top">

                    <div>
                        <span>Membership overview</span>
                        <strong>${total}</strong>
                        <small>Total members</small>
                    </div>

                    <div class="gx-progress">
                        <svg viewBox="0 0 100 100">
                            <circle
                                cx="50" cy="50" r="40"
                                fill="none"
                                stroke="#41464e"
                                stroke-width="7"
                            />
                            <circle
                                cx="50" cy="50" r="40"
                                fill="none"
                                stroke="#b9d8ff"
                                stroke-width="7"
                                stroke-linecap="round"
                                pathLength="100"
                                stroke-dasharray="${percentage} 100"
                                transform="rotate(-90 50 50)"
                            />
                        </svg>
                        <b>${percentage}%</b>
                    </div>

                </div>

                <div class="gx-membership-stats">
                    <div>
                        <small>● Active</small>
                        <strong>${active}</strong>
                    </div>

                    <div>
                        <small>○ Inactive</small>
                        <strong>${inactive}</strong>
                    </div>
                </div>

            </section>

            <div class="gx-section-heading">
                <h2>Quick actions</h2>

               <button
    type="button"
    id="gmHomeAddMember"
    class="gym-floating-add"
    aria-label="Add new member"
    onclick="editMember()">

    <svg viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="2"
         stroke-linecap="round">

        <path d="M12 5v14M5 12h14"/>

    </svg>

</button>
            </div>

            <div class="gx-action-grid">

                ${actions.map(([name, symbol, description]) => `
                    <button type="button"
                        class="gx-action-card"
                      onclick="openGymHomePage('${name}')">

                        <div class="gx-action-icon">
                            ${svg(symbol)}
                        </div>

                        <strong>${name}</strong>
                        <small>${description}</small>

                    </button>
                `).join("")}
                 <button type="button"
    class="gx-action-card gx-home-share"
   onclick="openGymSharePopup()">

    <div class="gx-action-icon">
        ${svg("share")}
    </div>

    <strong>Share Dashboard</strong>

    <small>Invite your gym trainers</small>

</button>
            </div>

            <div class="gx-section-heading gx-alert-heading">
                <h2>Membership alerts</h2>
                <small>Today</small>
            </div>

            <button type="button"
                class="gx-alert-card"
                onclick="go('Notifications')">

                <div class="gx-alert-icon">
                   ${svg("bell")}
                </div>

                <div class="gx-alert-text">
                    <strong>Renewal reminders</strong>

                    <small>
                        ${expiring || expired
                            ? `${expiring} expiring · ${expired} expired`
                            : "No upcoming renewals"}
                    </small>
                </div>

                <span class="gx-arrow">›</span>

            </button>

        </div>
    `;

/* NAVIGATION */

document.querySelectorAll(
    ".wk-home [data-quick-page]"
).forEach(button => {

    button.onclick = () => {

        go(button.dataset.quickPage);

    };

});

    /* ANIMATED MEMBER COUNTER */

    const counter = document.getElementById("wkTotal");

    if (
        counter &&
        !window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {

        const start = performance.now();

        function animateCount(now) {

            if (!counter.isConnected) return;

            const progress = Math.min(
                (now - start) / 750,
                1
            );

            const eased =
                1 - Math.pow(1 - progress, 3);

            counter.textContent =
                Math.round(total * eased);

            if (progress < 1) {

                requestAnimationFrame(animateCount);

            }

        }

        requestAnimationFrame(animateCount);

    }

}
    /* =====================================
       MEMBERS PAGE
       ===================================== */

    function mobileMembers() {

    const filters = [
    "All", "Active", "Inactive"
];

if (!filters.includes(filter)) {
    filter = "All";
}

function memberState(m) {

    return ["Active", "Expiring"].includes(status(m))
        ? "Active"
        : "Inactive";

}

    // AUTOMATIC COUNTING

    const total = db.members.length;

const active = db.members.filter(m =>
    memberState(m) === "Active"
).length;

const inactive = db.members.filter(m =>
    memberState(m) === "Inactive"
).length;

    $("#app").innerHTML = `

        <div class="gym-mobile-only gm-v2-page gm-members-page">

            <div class="gm-page-heading">

                <div>
                    <h1 class="gm-title">Members</h1>
                    <p class="gm-subtitle">
                        Manage your gym members
                    </p>
                </div>


            </div>

            <!-- MEMBERS COUNTING -->

           <!-- MEMBERS COUNTING -->


            <!-- SEARCH -->

            <div class="gm-search-row">

                <div class="gm-search-box">

                    ${svg("search")}

                    <input id="gmMemberSearch"
                        placeholder="Search name, phone or ID"
                        value="${esc(query)}"
                        autocomplete="off">

                </div>

                <button class="gm-filter-button"
                    id="gmMemberFilter"
                    aria-label="Filter members">

                    ${svg("filter")}

                </button>

            </div>

            <!-- FILTERS -->

            <div class="gm-tabs">

                ${filters.map(f => {

                    const count = f === "All"
                        ? total
                        : db.members.filter(m =>
                            memberState(m) === f
                        ).length;

                    return `
                        <button data-member-filter="${f}"
                            class="${filter === f
                                ? "active" : ""}">
                            ${f} (${count})
                        </button>
                    `;

                }).join("")}

            </div>

           <div id="gmMemberList"
    class="gm-record-list">
</div>

<button type="button"
    id="gmMembersAdd"
    aria-label="Add new member"
    onclick="editMember()">

    ${svg("plus")}

</button>

        </div>
    `;

    function updateList() {

        const search = query.toLowerCase().trim();

        const records = db.members.filter(m =>

    `${m.name} ${m.phone} ${m.id}`
        .toLowerCase().includes(search)

    && (
        filter === "All" ||
        memberState(m) === filter
    )

).sort((a, b) =>
    String(a.name || "").trim().localeCompare(
        String(b.name || "").trim(),
        "en",
        { sensitivity: "base" }
    )
);

        $("#gmMemberList").innerHTML = records.length

            ? records.map(m => {

                const state = memberState(m);

                return `

                    <button class="gm-record-card"
                        data-member-id="${esc(m.id)}">

                        <div class="gm-avatar gm-tone-purple">

                            ${esc(initials(m.name))}

                        </div>

                        <div class="gm-record-info">

                            <strong>${esc(m.name)}</strong>

                            <small>
                                ${svg("phone")}
                                +91 ${esc(m.phone)}
                            </small>

                            <small>
                                ID: ${esc(
                                    m.id.slice(-8).toUpperCase()
                                )}
                            </small>

                        </div>

                        <div class="gm-record-right">

                            <span class="gm-status
                                gm-membership-badge
                                gm-membership-${state.toLowerCase()}">

                                ${state}

                            </span>

                        </div>

                        ${svg("arrow")}

                    </button>

                `;

            }).join("")

            : '<div class="gm-empty">No members found.</div>';

        $("#gmMemberList")
            .querySelectorAll("[data-member-id]")
            .forEach(button => {

                button.onclick = () => {

                    openMemberDetails(
                        button.dataset.memberId
                    );

                };

            });

    }

    // SEARCH FUNCTIONALITY

    $("#gmMemberSearch").oninput = event => {

        query = event.target.value;

        updateList();

    };

    // FILTER BUTTONS

    document.querySelectorAll("[data-member-filter]")
        .forEach(button => {

            button.onclick = () => {

                filter = button.dataset.memberFilter;

                query = "";

                mobileMembers();

            };

        });

    // FILTER ICON

    $("#gmMemberFilter").onclick = () => {

        const index = filters.indexOf(filter);

        filter = filters[
            (index + 1) % filters.length
        ];

        query = "";

        mobileMembers();

    };

    updateList();

}
    function detailIcon(name) {

    const paths = {
        phone: '<path d="M5 3h4l2 5-3 2c2 4 3 5 7 7l2-3 5 2v4c-9 4-23-10-17-17z"/>',

        calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6M17 2v6M3 11h18"/>',

        wallet: '<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M21 11h-6v5h6"/>',

        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',

        edit: '<path d="m4 16 12-12 4 4L8 20H4z"/>',

        renew: '<path d="M20 7a9 9 0 0 0-15 0L3 10m0-6v6h6M4 17a9 9 0 0 0 15 0l2-3m0 6v-6h-6"/>',

        freeze: '<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3"/>',

        delete: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',

        arrow: '<path d="m9 6 6 6-6 6"/>'
    };

    return `
        <svg class="md-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            ${paths[name] || paths.wallet}

        </svg>
    `;
}

function detailRow(icon, label, value) {

    return `
        <div class="md-row">
            ${detailIcon(icon)}
            <span>${label}</span>
            <strong>${esc(String(value))}</strong>
        </div>
    `;
}

function decorateDetailActions() {

    $("#fields")
        .querySelectorAll(".gm-detail-actions button")
        .forEach(button => {

            const label = button.textContent.trim();

            const symbol =
                button.dataset.action || "wallet";

            button.innerHTML = `
                <span class="md-action-icon">
                    ${detailIcon(symbol)}
                </span>

                <span class="md-action-label">
                    ${esc(label)}
                </span>

                ${detailIcon("arrow")}
            `;

        });
}
function openMemberDetails(memberId) {

    const m = member(memberId);
    if (!m) return;

    const dialog = $("#modal");
    const state = status(m);

    const remaining = Math.max(0, days(m));

    const duration = Math.round(
        (Date.parse(m.end) - Date.parse(m.start))
        / 86400000
    );

    const validDuration =
        Number.isFinite(duration) && duration > 0;

    const progress = validDuration
        ? Math.round(Math.min(100,
            remaining / duration * 100))
        : 0;

    dialog.classList.remove(
        "gm-premium-payment",
        "gm-popup-closing"
    );

    dialog.classList.add(
        "gm-premium-member",
        "gm-premium-details"
    );

    $("#modalTitle").textContent = "Member Details";

    $("#fields").innerHTML = `

        <div class="modern-details">

            <p class="modern-subtitle">
                Membership Information
            </p>

            <div class="modern-profile">

                <div class="modern-avatar">
                    ${esc(initials(m.name))}
                </div>

                <div class="modern-identity">

                    <h2>${esc(m.name)}</h2>

                    <small>
                        Member ID: #${esc(
                            String(m.id)
                            .slice(-8)
                            .toUpperCase()
                        )}
                    </small>

                </div>

                <span class="modern-status"
                    data-status="${esc(state)}">

                    ${esc(state)}

                </span>

            </div>

            <div class="modern-hero">

                <div class="modern-hero-top">

                    <div>

                        <small>Membership</small>

                        <h2>
                            ${validDuration
                                ? duration + " Days"
                                : "—"}
                        </h2>

                        <p>${remaining} Days Remaining</p>

                    </div>

                    <div class="modern-hero-icon">
                        ${detailIcon("calendar")}
                    </div>

                </div>

                <div class="modern-progress-row">

                    <div class="modern-progress">

                        <i style="width:${progress}%"></i>

                    </div>

                    <strong>${progress}%</strong>

                </div>

            </div>

            <div class="modern-metrics">

                <div class="modern-metric">

                    ${detailIcon("calendar")}

                    <small>Joined</small>

                    <strong>
                        ${esc(formattedDate(firstJoin(m)))}
                    </strong>

                </div>

                <div class="modern-metric">

                    ${detailIcon("calendar")}

                    <small>Expiry</small>

                    <strong>
                        ${esc(formattedDate(m.end))}
                    </strong>

                </div>

                <div class="modern-metric">

                    ${detailIcon("wallet")}

                    <small>Monthly Fee</small>

                    <strong>
                        ${money(m.fee || 0)}
                    </strong>

                </div>

            </div>

            <div class="modern-contact">

                ${detailIcon("phone")}

                <span>Phone</span>

                <strong>
                    ${esc(m.phone || "Not available")}
                </strong>

            </div>

            <h3 class="modern-heading">
                Member Actions
            </h3>

            <div class="modern-actions">

                <button type="button"
                    data-modern-action="edit">

                    ${detailIcon("edit")}

                    <strong>Edit Member</strong>

                </button>

                <button type="button"
                    class="modern-primary"
                    data-modern-action="renew">

                    ${detailIcon("renew")}

                    <strong>Renew Membership</strong>

                </button>

                <button type="button"
                    data-modern-action="freeze">

                    ${detailIcon("freeze")}

                    <strong>
                        ${m.frozen
                            ? "Unfreeze Member"
                            : "Freeze Member"}
                    </strong>

                </button>

                <button type="button"
                    class="modern-danger"
                    data-modern-action="delete">

                    ${detailIcon("delete")}

                    <strong>Delete Member</strong>

                </button>

            </div>

        </div>

    `;

    $("#form").onsubmit = event => {

        event.preventDefault();
        dialog.close();

    };

    const actions = {

        edit: () => editMember(m.id),

        renew: () => renewMembership(m.id),

        freeze: () => freeze(m.id),

        delete: () => openGymDeleteMember(m.id)

    };

    $("#fields")
        .querySelectorAll("[data-modern-action]")
        .forEach(button => {

            button.onclick = event => {

                event.preventDefault();
                event.stopPropagation();

                const action =
                    button.dataset.modernAction;

                dialog.classList.remove(
                    "gm-premium-member",
                    "gm-premium-details",
                    "gm-popup-closing"
                );

                if (dialog.open) {

                    HTMLDialogElement.prototype.close
                        .call(dialog);

                }

                actions[action]?.();

            };

        });

    if (!dialog.open) {
        dialog.showModal();
    }

    dialog.scrollTop = 0;

}
    /* =====================================
       PAYMENTS PAGE
       ===================================== */

    function mobilePayments() {

        if (
    document.documentElement.getAttribute("data-gym-theme")
    !== "black"
) {

    const pending = db.members
        .map(m => currentPayment(m))
        .filter(p => p && !paymentPaid(p));

    const outstanding = pending.reduce(
        (total, p) => total + Number(p.dueAmount || 0),
        0
    );

    $("#app").innerHTML = `
        <div class="op-payment-page">

            <section class="op-balance">
                <span>Outstanding Balance</span>

                <strong>${money(outstanding)}</strong>

                <small>
                    ${pending.length} pending
                    ${pending.length === 1 ? "payment" : "payments"}
                </small>
            </section>

            <h2 class="op-title">Collect Payments</h2>

            <div class="op-list">

                ${pending.length ? pending.map(p => {

                    const m = paymentMember(p);
                    const name = m?.name || "Member";

                    return `
                        <div class="op-row">

                            <div class="op-avatar">
                                ${esc(name.charAt(0).toUpperCase())}
                            </div>

                            <div class="op-info">

                                <strong>${esc(name)}</strong>

                                <small>
                                    ${p.type === "Renewal"
                                        ? "Renewal due"
                                        : "Pending"}
                                    · ${money(p.dueAmount)}
                                </small>

                            </div>

                            <button type="button"
                                class="op-collect"
                                data-op-payment="${esc(p.id)}">

                                Collect

                            </button>

                        </div>
                    `;

                }).join("") : `

                    <div class="op-empty">
                        <strong>All payments cleared</strong>
                        <small>No pending payments.</small>
                    </div>

                `}

            </div>

            <div id="opPaymentExtras" hidden></div>

        </div>
    `;

    document.querySelectorAll("[data-op-payment]")
        .forEach(button => {

            button.onclick = () => {
                openPaymentDetails(
                    button.dataset.opPayment
                );
            };

        });

    return;
}

        const visiblePayments = db.payments.filter(p =>
    paymentPaid(p) ||
    db.members.some(m => m.id === p.memberId)
);
        const paid = visiblePayments.filter(paymentPaid);

        const unpaid = visiblePayments.filter(p =>
    !paymentPaid(p)
);

        const totalDue = unpaid.reduce((s, p) =>
            s + Number(p.dueAmount || 0), 0
        );

        const paidMembers = new Set(
            paid.map(p => p.memberId)
        ).size;

        const dueMembers = new Set(
            unpaid.map(p => p.memberId)
        ).size;

        const monthly = sum(paid.filter(p =>
            p.date?.startsWith(month())
        ));

        const previous = sum(paid.filter(p =>
            p.date?.startsWith(previousMonth())
        ));

        /*
           Preserve existing renewal and payment
           setup sections from the original renderer.
        */

        const originalExtras = Array.from(
            document.querySelectorAll(
                "#app .renewal-panel"
            )
        );
const commandRecords = db.members
    .map(m => currentPayment(m))
    .filter(Boolean);

const commandPaid = commandRecords.filter(paymentPaid);

const commandDue = commandRecords.filter(p =>
    !paymentPaid(p)
);

const commandTotal = db.members.length;

const commandPercent = commandTotal
    ? Math.round(commandPaid.length / commandTotal * 100)
    : 0;

const commandBalance = commandDue.reduce(
    (total, p) => total + Number(p.dueAmount || 0), 0
);

const pdReceived = db.payments.filter(paymentPaid);

const pdTotalReceived = sum(pdReceived);

const pdMonthlyReceived = sum(
    pdReceived.filter(p =>
        String(p.date || "").startsWith(month())
    )
);

const pdActiveMembers = db.members.filter(m =>
    status(m) === "Active"
).length;

const pdPendingMembers = new Set(
    commandDue.map(p => p.memberId)
).size;

const pdPendingList = commandDue
    .slice()
    .sort((a, b) =>
        String(a.cycleStart || a.date || "")
        .localeCompare(
            String(b.cycleStart || b.date || "")
        )
    )
    .slice(0, 4);

const pdRecentList = pdReceived
    .slice()
    .reverse()
    .sort((a, b) =>
        String(b.paidAt || b.date || "")
        .localeCompare(
            String(a.paidAt || a.date || "")
        )
    )
    .slice(0, 4);

const pdMemberName = p =>
    member(p.memberId)?.name ||
    p.memberName ||
    "Member";

        $("#app").innerHTML = `

           <div class="gym-mobile-only gm-v2-page gx-payments-page">

                <h1 class="gm-title">Payments</h1>

                <p class="gm-subtitle">
                    Track membership payments and due amounts.
                </p>


 <!-- NEW PAYMENT DASHBOARD -->

<div class="pd-dashboard pc-workspace">

    <section class="pd-hero">

        <div class="pd-hero-top">
            <span>Total Received</span>
          <div class="pd-wallet-art" aria-hidden="true">
    <div class="pd-wallet-paper paper-one"></div>
    <div class="pd-wallet-paper paper-two"></div>

    <div class="pd-wallet-body">
        <div class="pd-wallet-lock">₹</div>
    </div>
</div>
        </div>

        <strong class="pd-total">
            ${money(pdTotalReceived)}
        </strong>

        <small>All-time confirmed payments</small>

        <div class="pd-hero-divider"></div>

        <div class="pd-hero-stats">

            <div>
                <span>Received This Month</span>
                <strong>
                    ${money(pdMonthlyReceived)}
                </strong>
            </div>

            <div>
                <span>Pending Fees</span>
                <strong>
                    ${money(commandBalance)}
                </strong>
            </div>

        </div>

    </section>

    <!-- MEMBER SUMMARY -->

    <div class="pd-member-summary">

        <div class="pd-member-box">

            <span class="pd-icon pd-green">
                ${svg("users")}
            </span>

            <div>
                <strong>${pdActiveMembers}</strong>
                <small>Active Members</small>
            </div>

        </div>

        <div class="pd-member-box">

            <span class="pd-icon pd-orange">
                ${svg("clock")}
            </span>

            <div>
                <strong>${pdPendingMembers}</strong>
                <small>Pending Members</small>
            </div>

        </div>

    </div>

    <!-- COLLECT PAYMENT -->

  <button type="button"
    class="pd-collect-main pd-floating-collect"
    data-pc-action="Unpaid"
    aria-label="Collect Payment">

    ${svg("wallet")}
    <span>Collect</span>

</button>

    <!-- THREE PAYMENT SHORTCUTS -->

    <div class="pd-shortcuts">

        <button type="button"
            data-pc-action="All">

            <span class="pd-icon pd-blue">
                ${svg("wallet")}
            </span>

            <strong>All Payments</strong>

        </button>

        <button type="button"
            data-pc-action="Paid">

            <span class="pd-icon pd-green">
                ${svg("check")}
            </span>

            <strong>Received</strong>

        </button>

        <button type="button"
            data-pc-action="Unpaid">

            <span class="pd-icon pd-orange">
                ${svg("clock")}
            </span>

            <strong>Pending Fees</strong>

        </button>

    </div>
<div class="pd-glass-tabs">

    <button type="button"
        class="pd-glass-tab active"
        data-glass-tab="pending"
        aria-pressed="true">

        Pending Fees (${pdPendingMembers})

    </button>

    <button type="button"
        class="pd-glass-tab"
        data-glass-tab="recent"
        aria-pressed="false">

        Recent Payments (${pdReceived.length})

    </button>

</div>
    <!-- PENDING FEES -->

    <section class="pd-list-card pd-glass-pending">

        <div class="pd-list-heading">

           <h2>
    ${svg("wallet")}
    Pending Fees
</h2>

            <span class="pd-count">
                ${pdPendingMembers}
            </span>

        </div>

        ${pdPendingList.length
            ? pdPendingList.map(p => `

            <div class="pd-list-row"
     data-gx-pay="${esc(p.id)}"
     style="cursor:pointer;">

                <span class="pd-avatar pd-orange">
                    ${esc(initials(pdMemberName(p)))}
                </span>

                <div class="pd-person">
                    <strong>
                        ${esc(pdMemberName(p))}
                    </strong>
                    <small>Payment pending</small>
                </div>

                <div class="pd-due-action">

                    <strong>
                        ${money(p.dueAmount)}
                    </strong>

                    <button type="button"
                        class="pd-collect-small"
                        data-gx-pay="${esc(p.id)}">

                        Collect

                    </button>

                </div>

            </div>

        `).join("")
            : `<div class="pd-empty">
                All fees are cleared.
               </div>`
        }

        <button type="button"
            class="pd-view-all"
            data-pc-action="Unpaid">

            View All Pending Fees →

        </button>

    </section>

    <!-- RECENT PAYMENTS -->

   <section class="pd-list-card pd-glass-recent"
    hidden>

        <div class="pd-list-heading">
            <h2>
    ${svg("wallet")}
    Recent Payments
</h2>
            
            <span class="gym-paid-count">
    ${pdActiveMembers}
</span>

        </div>

        ${pdRecentList.length
            ? pdRecentList.map(p => `

           <div class="pd-list-row"
     data-gx-pay="${esc(p.id)}"
     style="cursor:pointer;">

                <span class="pd-avatar pd-green">
                    ${esc(initials(pdMemberName(p)))}
                </span>

                <div class="pd-person">

                    <strong>
                        ${esc(pdMemberName(p))}
                    </strong>

                    <small>
                        ${esc(p.method || "Received")}
                        · ${esc(p.date || "")}
                    </small>

                </div>

                <div class="pd-received-amount">

                    <strong>
                        +${money(p.amount)}
                    </strong>

                    <small>✓ Received</small>

                </div>

            </div>

        `).join("")
            : `<div class="pd-empty">
                No payments received yet.
               </div>`
        }

        <button type="button"
            class="pd-view-all"
            data-pc-action="Paid">

            View All Recent Payments →

        </button>

    </section>

</div>

<!-- NEW PAYMENT DASHBOARD END -->
<section id="pcRecords" hidden>

    <div class="pc-record-header">

       <button type="button"
    id="pcBack"
    aria-label="Back to Payments">

    <svg
        viewBox="0 0 24 24"
        width="23"
        height="23"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true">

        <path d="M15 5l-7 7 7 7"/>

    </svg>

</button>
        <div>
            <h2 id="pcRecordsTitle">Payment Records</h2>
            <small>Manage membership payments</small>
        </div>

    </div>
                <div class="gm-tabs gm-payment-tabs">

                    ${[
                        ["All", "All Payments"],
                        ["Paid", "Paid"],
                        ["Unpaid", "Due"]
                    ].map(([value, label]) => `
                        <button
                            data-payment-filter="${value}"
                            class="${
                                paymentFilter === value
                                    ? "active" : ""
                            }">
                            ${label}
                        </button>
                    `).join("")}

                </div>

                <div class="gm-search-row">

                    <div class="gm-search-box">

                        ${svg("search")}

                        <input id="gmPaymentSearch"
                            placeholder="Search member name or phone..."
                            autocomplete="off">

                    </div>

                    <button class="gm-filter-button"
                        id="gmPaymentFilter"
                        aria-label="Filter payments">

                        ${svg("filter")}

                    </button>

                </div>

                <div id="gmPaymentList"
                    class="gm-record-list"></div>
</section>
                <div id="gmPaymentExtras"></div>

                <button class="gm-fab"
                    id="gmAddPayment"
                    aria-label="Collect payment">

                    ${svg("plus")}

                </button>

            </div>
        `;

        function updatePayments() {

            const search = $("#gmPaymentSearch")
                .value.toLowerCase().trim();

            const records = visiblePayments.filter(p => {

               const m = paymentMember(p);

                const matchesSearch =
                    `${m?.name || ""} ${m?.phone || ""}`
                        .toLowerCase().includes(search);

                const method = String(p.method || "")
    .trim().toLowerCase();

return matchesSearch && (
    paymentFilter === "All" ||

    (paymentFilter === "Paid" &&
        paymentPaid(p)) ||

    (paymentFilter === "Unpaid" &&
    commandDue.some(due => due.id === p.id)) ||

    (paymentFilter === "Cash" &&
        paymentPaid(p) &&
        method === "cash") ||

    (paymentFilter === "UPI" &&
        paymentPaid(p) &&
        method === "upi")
);

            }).slice().reverse();

            $("#gmPaymentList").innerHTML = records.length
                ? records.map((p, i) => {

                    const m = paymentMember(p);

                    const received = paymentPaid(p);

                    const tones = [
                        "purple", "green", "orange", "blue"
                    ];

                    return `

                        <button class="gm-record-card"
                            data-payment-id="${esc(p.id)}">

                            <div class="gm-avatar
                                gm-tone-${tones[i % 4]}">

                                ${esc(initials(m?.name))}

                            </div>

                            <div class="gm-record-info">

                                <strong>${
                                    esc(m?.name || "Member")
                                }</strong>

                                <small>${
                                    esc(m?.plan || "Monthly")
                                } Plan</small>

                                <small>
                                    ${svg("calendar")}
                                    ${formattedDate(
                                        p.cycleEnd || p.date
                                    )}
                                </small>

                            </div>

                            <div class="gm-record-right">

                                <strong class="gm-payment-amount">
                                    ${money(received
                                        ? p.amount
                                        : p.dueAmount)}
                                </strong>

                                <span class="gm-status
                                    gm-tone-${received
                                        ? "green" : "red"}">

                                    ${received
                                        ? "✓ Paid" : "◷ Due"}

                                </span>

                            </div>

                            ${svg("arrow")}

                        </button>
                    `;

                }).join("")
                : '<div class="gm-empty">No payments found.</div>';

            $("#gmPaymentList")
                .querySelectorAll("[data-payment-id]")
                .forEach(button => {

                    button.onclick = () =>
                        openPaymentDetails(
                            button.dataset.paymentId
                        );
                });
        }

        $("#gmPaymentSearch").oninput = updatePayments;

        function applyFilter(value) {

            paymentFilter = value;

            document.querySelectorAll(
                "[data-payment-filter]"
            ).forEach(button => {

                button.classList.toggle(
                    "active",
                    button.dataset.paymentFilter === value
                );
            });

            updatePayments();
        }

        document.querySelectorAll("[data-payment-filter]")
            .forEach(button => {

                button.onclick = () =>
                    openCommandRecords(button.dataset.paymentFilter);
            });

        $("#gmPaymentFilter").onclick = () => {

           const filters = [
    "All", "Paid", "Unpaid", "Cash", "UPI"
];

            openCommandRecords(filters[
    (filters.indexOf(paymentFilter) + 1)
    % filters.length
]);
        };

        function openCommandRecords(value) {

    const titles = {
        All: "All Payments",
        Paid: "Received Payments",
Unpaid: "Pending Fees",
        Cash: "Cash Records",
        UPI: "UPI Records"
    };

    document.querySelectorAll(
        ".pc-performance, .pc-balance, .pc-workspace, .gx-monthly, .gx-due"
    ).forEach(section => {
        section.hidden = true;
    });

    $("#pcRecords").hidden = false;

    $("#pcRecordsTitle").textContent =
        titles[value] || "Payment Records";

    $("#gmPaymentSearch").value = "";

    applyFilter(value);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.querySelectorAll("[data-pc-action]")
    .forEach(button => {

        button.onclick = () => {

            openCommandRecords(
                button.dataset.pcAction
            );

        };

    });

$("#pcBack").onclick = () => {

    $("#pcRecords").hidden = true;

    document.querySelectorAll(
        ".pc-performance, .pc-balance, .pc-workspace, .gx-monthly, .gx-due"
    ).forEach(section => {
        section.hidden = false;
    });

    $("#gmPaymentSearch").value = "";

    applyFilter("All");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};

$("#gmAddPayment").onclick = () => {

    openCommandRecords("Unpaid");

};

        originalExtras.forEach(element => {

            $("#gmPaymentExtras").append(element);
        });

        const unlinked = db.members.filter(m =>
            !currentPayment(m)
        );

        if (unlinked.length) {

            const section = document.createElement("section");

            section.className = "gm-insight-panel";

            section.innerHTML = `

                <h2>Payment Setup</h2>

                ${unlinked.map(m => `
                    <div class="gm-activity-row">

                        <div class="gm-activity-info">
                            <strong>${esc(m.name)}</strong>
                            <small>${esc(m.phone)}</small>
                        </div>

                        <button class="gm-black-button"
                            data-setup="${esc(m.id)}">
                            Set Up
                        </button>

                    </div>
                `).join("")}
            `;

            $("#gmPaymentExtras").append(section);

            section.querySelectorAll("[data-setup]")
                .forEach(button => {

                    button.onclick = () =>
                        setupMemberPayment(button.dataset.setup);
                });
        }

        document.querySelectorAll("[data-gx-pay]")
    .forEach(button => {

        button.onclick = () => {
            openPaymentDetails(button.dataset.gxPay);
        };

    });

        updatePayments();
    }

    function openPaymentDetails(paymentId) {

    const p = db.payments.find(
        x => x.id === paymentId
    );

    if (!p) return;

    const m = paymentMember(p);
    const received = paymentPaid(p);
    const dialog = $("#modal");

    const cycleStart = p.cycleStart || m?.start;
    const cycleEnd = p.cycleEnd || m?.end;

    const duration = Math.round(
        (Date.parse(cycleEnd) -
         Date.parse(cycleStart)) / 86400000
    );

    const cycleLabel =
        Number.isFinite(duration) && duration > 0
            ? duration + " Days"
            : "—";

    dialog.classList.remove(
        "gm-premium-member",
        "gm-popup-closing"
    );

    dialog.classList.add(
        "gm-premium-payment",
        "gm-premium-details"
    );

    $("#modalTitle").textContent = "Payment Details";

    $("#fields").innerHTML = `

        <div class="modern-details">

            <p class="modern-subtitle">
                Membership Payment
            </p>

            <div class="modern-profile">

                <div class="modern-avatar">

                    ${esc(initials(m?.name || "Member"))}

                </div>

                <div class="modern-identity">

                    <h2>
                        ${esc(m?.name || "Member")}
                    </h2>

                    <small>
                        Member ID: #${esc(
                            String(p.memberId)
                            .slice(-8)
                            .toUpperCase()
                        )}
                    </small>

                </div>

                <span class="modern-status"
                    data-status="${received ? "Paid" : "Due"}">

                    ${received ? "Paid" : "Payment Due"}

                </span>

            </div>

            <div class="modern-hero">

                <div class="modern-hero-top">

                    <div>

                        <small>

                            ${received
                                ? "Amount Received"
                                : "Amount Due"}

                        </small>

                        <h2>

                            ${money(received
                                ? p.amount
                                : p.dueAmount)}

                        </h2>

                        <p>

                            ${received
                                ? "Payment successfully recorded"
                                : "Membership fee pending"}

                        </p>

                    </div>

                    <div class="modern-hero-icon">

                        ${detailIcon("wallet")}

                    </div>

                </div>

            </div>

            <div class="modern-metrics">

                <div class="modern-metric">

                    ${detailIcon("calendar")}

                    <small>Cycle Start</small>

                    <strong>

                        ${esc(formattedDate(cycleStart))}

                    </strong>

                </div>

                <div class="modern-metric">

                    ${detailIcon("calendar")}

                    <small>Expiry</small>

                    <strong>

                        ${esc(formattedDate(cycleEnd))}

                    </strong>

                </div>

                <div class="modern-metric">

                    ${detailIcon("renew")}

                    <small>Cycle</small>

                    <strong>${cycleLabel}</strong>

                </div>

            </div>

            ${received ? `

                <div class="modern-receipt">

                    <div>

                        <small>Payment Method</small>

                        <strong>
                            ${esc(p.method || "—")}
                        </strong>

                    </div>

                    <div>

                        <small>Paid On</small>

                        <strong>
                            ${esc(formattedDate(
                                p.paidAt || p.date
                            ))}
                        </strong>

                    </div>

                </div>

            ` : `

                <h3 class="modern-heading">

                    Choose Payment Method

                </h3>

                <div class="modern-actions
                            modern-payment-actions">

                    <button type="button"
                        id="gmCashPay">

                        ${detailIcon("wallet")}

                        <strong>Cash Payment</strong>

                        <small>Mark as paid</small>

                    </button>

                    <button type="button"
                        class="modern-primary"
                        id="gmUPIPay">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round">

                            <rect x="3" y="3"
                                width="7" height="7" rx="1"/>

                            <rect x="14" y="3"
                                width="7" height="7" rx="1"/>

                            <rect x="3" y="14"
                                width="7" height="7" rx="1"/>

                            <path d="M14 14h3v3h4v4h-4
                                     M14 18v3
                                     M21 14v1"/>

                        </svg>

                        <strong>Pay via UPI</strong>

                        <small>Scan &amp; confirm</small>

                    </button>

                </div>

            `}

        </div>

    `;

    $("#form").onsubmit = event => {

        event.preventDefault();
        dialog.close();

    };

    function runPaymentAction(event, action) {

        event.preventDefault();
        event.stopPropagation();

        dialog.classList.remove(
            "gm-premium-payment",
            "gm-premium-details",
            "gm-popup-closing"
        );

        if (dialog.open) {

            HTMLDialogElement.prototype.close
                .call(dialog);

        }

        action();

    }

    if (!received) {

        $("#gmCashPay").onclick = event => {

            runPaymentAction(event, () => {

               openCashReceipt(p.id);

            });

        };

        $("#gmUPIPay").onclick = event => {

            runPaymentAction(event, () => {

                openUPIPayment(p.id);

            });

        };

    }

    if (!dialog.open) {
        dialog.showModal();
    }

    dialog.scrollTop = 0;

}
    /* MOBILE PAGE CONTROLLER */

    const previousRender = render;

    render = function () {

        previousRender();

        if (!screen.matches) return;

        if (page === "Overview") mobileOverview();

        if (page === "Members") mobileMembers();

        if (page === "Payments") mobilePayments();
    };

})();

/* =========================================
   GYM OS — MOBILE NOTIFICATIONS & SETTINGS
   ========================================= */

(function () {

    const screen = window.matchMedia(
        "(max-width: 767px)"
    );

    const icons = {

        bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',

        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',

        expired: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',

        check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',

        user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3"/>',

        qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h4v4h-7v-4"/>',

        database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/>',

        shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>',

        arrow: '<path d="m9 5 7 7-7 7"/>',

        logout: '<path d="M10 3H4v18h6M10 12h11m-5-5 5 5-5 5"/>',

        phone: '<path d="M5 3h4l2 5-3 2c2 4 3 5 7 7l2-3 5 2v4c-9 4-23-10-17-17z"/>',

        message: '<path d="M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.9-5A9 9 0 1 1 21 11z"/>',

        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 11h18"/>'

    };

    function svg(name) {

        return `<svg class="gm-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            ${icons[name] || icons.bell}

        </svg>`;
    }

    function formatDate(value) {

        const d = new Date(value);

        return Number.isNaN(d.getTime())
            ? "Not available"
            : d.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    }

    /* =====================================
       NOTIFICATIONS PAGE
       ===================================== */

    let notificationFilter = "All";

    function notificationCard(
        symbol, title, value, description, tone
    ) {

        return `
            <div class="gm-card gm-v2-card">

                <div class="gm-icon-box gm-tone-${tone}">
                    ${svg(symbol)}
                </div>

                <div class="gm-card-info">
                    <span>${title}</span>
                    <strong>${value}</strong>
                    <small>${description}</small>
                </div>

            </div>
        `;
    }

 
function mobileNotifications() {
   function notificationIcon(name) {

    return svg(name).replace(
        'class="gm-icon"',
        `class="gon-clean-icon"
        style="
            background: transparent !important;
            background-image: none !important;
            box-shadow: none !important;
            border: none !important;
        "`
    );

}

    const app = $("#app");
    const session = captureSettingsSession();

    app.innerHTML = `
        <div class="gym-mobile-only gm-v2-page gon-page">

            <h1 class="gm-title">Notifications</h1>

            <div id="gonList" class="gon-list"></div>

            <p id="gonMessage" role="status"></p>

        </div>
    `;

    const list = document.getElementById("gonList");
    const message = document.getElementById("gonMessage");

    const valid = () =>
        list.isConnected &&
        page === "Notifications" &&
        isSettingsSessionValid(session);

    let trainerRequests = [];

    function timestamp(value) {

        if (!value) return 0;

        if (typeof value === "number") {
    return value;
}

        if (typeof value.toMillis === "function") {
            return value.toMillis();
        }

        if (value.seconds) {
            return value.seconds * 1000;
        }

        return Date.parse(value) || 0;
    }

    function drawNotifications() {

        if (!valid()) return;

        const memberAlerts = db.members
            .filter(m =>
                ["Expiring", "Expired"].includes(status(m))
            )
            .map(m => {

                const expired = status(m) === "Expired";
                const remaining = days(m);

                return {
                    type: "member",
                    id: m.id,
                    name: m.name,
                    symbol: expired ? "expired" : "clock",
                    description: expired
                        ? remaining === 0
                            ? "Membership expired today"
                            : "Membership expired " +
                              Math.abs(remaining) + " day(s) ago"
                        : remaining === 1
                            ? "Membership expires tomorrow"
                            : "Membership expires in " +
                              remaining + " days",

                    time: timestamp(m.end) -
                        (expired ? 0 : 2 * 86400000)
                };
            });

        const trainerAlerts = trainerRequests
            .filter(r => r.status === "pending")
            .map(r => ({
                type: "trainer",
                id: r.id,
                name: r.name || "Trainer",
                description: "Requested trainer access",
                symbol: "users",
                time: timestamp(r.createdAt || r.requestedAt),
                record: r
            }));

        const records = [
    ...trainerAlerts,
    ...memberAlerts
].filter(item => {

    const age = Date.now() - item.time;

    return item.time > 0 &&
        age >= 0 &&
        age < 14 * 86400000;

}).sort((a, b) => b.time - a.time);

        list.innerHTML = records.length
            ? records.map((item, index) => `

                <article class="gon-row">

                    <div class="gon-icon">
                        ${notificationIcon(item.symbol)}
                    </div>

                    <div class="gon-info">

                        <strong>${esc(item.name)}</strong>

                        <small>
                            ${esc(item.description)}
                        </small>

                    </div>

                    <button type="button"
                        class="gon-view"
                        data-gon-index="${index}">
                        View
                    </button>

                </article>

            `).join("")
            : `
                <div class="gon-empty">
                    ${notificationIcon("bell")}
                    <strong>No notifications</strong>
                    <small>You're all caught up.</small>
                </div>
            `;

        list.querySelectorAll("[data-gon-index]")
            .forEach(button => {

                button.onclick = () => {

                    const item =
                        records[Number(button.dataset.gonIndex)];

                    if (!item || !valid()) return;

                    if (item.type === "trainer") {

                        openRequest(item.record);

                    } else {

                        openMemberDetails(item.id);

                    }
                };
            });
    }

    async function loadRequests() {

        try {

            const result = await secureRequest(
                "/api/team/share-dashboard",
                "GET"
            );

            if (!valid()) return;

            if (!result.success ||
                !Array.isArray(result.requests)) {

                throw new Error(
                    "Unable to load trainer requests."
                );
            }

            trainerRequests = result.requests;

            message.textContent = "";

            drawNotifications();

        } catch (error) {

            if (!valid()) return;

            message.textContent =
                "Unable to refresh trainer requests.";

        }
    }

    function openRequest(record) {

        if (!valid()) return;

        if (document.getElementById("gonRequestDialog")) {
            return;
        }

        const dialog = document.createElement("dialog");

        dialog.id = "gonRequestDialog";
        dialog.setAttribute(
            "aria-labelledby",
            "gonRequestTitle"
        );

        dialog.innerHTML = `

            <div class="gon-popup-head">

                <h2 id="gonRequestTitle">
                    Trainer Request
                </h2>

                <button type="button"
                    id="gonClose"
                    aria-label="Close">
                    &times;
                </button>

            </div>

            <div class="gon-popup-avatar">
                ${notificationIcon("user")}
            </div>

            <h3>${esc(record.name || "Trainer")}</h3>

            <p>${esc(record.email || "")}</p>

            <div class="gon-popup-status">
                Pending approval
            </div>

            <div class="gon-popup-actions">

                <button type="button"
                    data-gon-action="reject">
                    Reject
                </button>

                <button type="button"
                    data-gon-action="approve">
                    Approve
                </button>

            </div>

            <small id="gonRequestMessage"
                role="status"></small>
        `;

        document.body.appendChild(dialog);

        let busy = false;

        dialog.addEventListener("close", () => {
            dialog.remove();
        });

        dialog.querySelector("#gonClose").onclick = () => {
            if (!busy) dialog.close();
        };

        dialog.addEventListener("cancel", event => {
            if (busy) event.preventDefault();
        });

        dialog.querySelectorAll("[data-gon-action]")
            .forEach(button => {

                button.onclick = async () => {

                    if (busy || !valid()) return;

                    const action = button.dataset.gonAction;

                    const confirmed = confirm(
                        action === "approve"
                            ? "Approve this trainer?"
                            : "Reject this trainer request?"
                    );

                    if (!confirmed || !valid()) return;

                    busy = true;

                    dialog.querySelectorAll("button")
                        .forEach(b => b.disabled = true);

                    try {

                        const result = await secureRequest(

                            "/api/team/requests/" +
                            encodeURIComponent(record.id),

                            "PATCH",

                            { action }

                        );

                        if (!result.success) {
                            throw new Error(
                                "Unable to update request."
                            );
                        }

                        if (dialog.open) dialog.close();

                        if (!valid()) return;

                        trainerRequests = trainerRequests
                            .filter(r => r.id !== record.id);

                        drawNotifications();

                        await loadRequests();

                    } catch (error) {

                        if (dialog.isConnected) {

                            dialog.querySelector(
                                "#gonRequestMessage"
                            ).textContent =
                                error.message ||
                                "Please try again.";

                        }

                    } finally {

                        busy = false;

                        dialog.querySelectorAll("button")
                            .forEach(b => b.disabled = false);

                    }
                };
            });

        dialog.showModal();
    }

    drawNotifications();

    loadRequests();

}

    /* =====================================
       SETTINGS PAGE
       Preserve original secure controls
       ===================================== */

    function mobileSettings() {

        const app = $("#app");

        /*
           Collect existing panels without cloning.
           This preserves their secure event handlers.
        */

        const profilePanel = app
            .querySelector("#profileForm")
            ?.closest(".panel");

        const paymentPanel = app
            .querySelector("#qrFile")
            ?.closest(".panel");

        const backupPanel = app
            .querySelector("#restore")
            ?.closest(".panel");

        const accountPanel = app
            .querySelector("#signout")
            ?.closest(".panel");

        if (
            !profilePanel ||
            !paymentPanel ||
            !backupPanel ||
            !accountPanel
        ) {

            console.warn(
                "Mobile Settings: original controls not found."
            );

            return;
        }

        const panels = [
            profilePanel,
            paymentPanel,
            backupPanel,
            accountPanel
        ];

        const name = ownerProfile.name || "Owner";

        const gym = ownerProfile.gymName || "Gym Owner";

        const initials = name.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

        const verified = Boolean(
            firebaseAuth?.currentUser?.emailVerified
        );

        /*
           Detach original panels before
           replacing the page layout.
        */

        panels.forEach(panel => panel.remove());

        app.innerHTML = `

            <div class="gym-mobile-only gm-v2-page
                gm-settings-page">

                <h1 class="gm-title">
                    Settings
                </h1>

                <p class="gm-subtitle">
                    Manage your gym and account.
                </p>

                <div class="gm-owner-card">

                    <div class="gm-owner-avatar">
                        ${esc(initials)}
                    </div>

                    <div class="gm-owner-details">

                        <h2>${esc(name)}</h2>

                        <p>${esc(gym)}</p>

                        <small>
                            ${esc(ownerAccountEmail || "")}
                        </small>

                        ${verified ? `

                            <span class="gm-verified">
                                ${svg("shield")}
                                Verified account
                            </span>

                        ` : ""}

                    </div>

                </div>

                <div class="gm-settings-label">
                    Preferences
                </div>

                <div id="gmSettingsOptions"></div>

                <div class="gm-settings-footer">

                    <div class="gm-settings-footer-logo">
                        ${svg("shield")}
                    </div>

                    <strong>GYM OS</strong>

                    <p>Gym Management System</p>

                    <small>
                        Your gym. Your workspace.
                    </small>

                </div>

            </div>
        `;

        const settings = [

            {
                title: "Owner Profile",
                description: "Personal and gym details",
                icon: "user",
                panel: profilePanel
            },

            {
                title: "Payment Settings",
                description: "Manage your UPI QR code",
                icon: "qr",
                panel: paymentPanel
            },

            {
                title: "Download Reports",
description: "Export your gym records to Excel",
                icon: "database",
                panel: backupPanel
            },

        ];

        settings.forEach(item => {

            const details =
                document.createElement("details");

            details.className = "gm-setting-item";

            const summary =
                document.createElement("summary");

            summary.innerHTML = `

                <div class="gm-setting-icon">
                    ${svg(item.icon)}
                </div>

                <div class="gm-setting-text">

                    <strong>${item.title}</strong>

                    <small>${item.description}</small>

                </div>

                <span class="gm-setting-arrow">
                    ${svg("arrow")}
                </span>

            `;

            const content =
                document.createElement("div");

            content.className = "gm-setting-content";

            /*
               Keep the actual original form,
               upload inputs and buttons.
            */

            item.panel.classList.add(
                "gm-preserved-panel"
            );

            content.append(item.panel);

            details.append(summary, content);

            $("#gmSettingsOptions").append(details);
        });

        /*
           Restore remains disabled until
           account ownership validation is ready.
        */

        const restore = $("#restore");

        if (restore) {

            restore.disabled = true;

            const note = document.createElement("p");

            note.className = "gm-restore-note";

            note.textContent =
                "Backup restore is temporarily unavailable.";

            restore.after(note);
        }

        /* Separate sign-out button */

        const signout = $("#signout");

        if (signout) {

            const signoutRow =
                document.createElement("div");

            signoutRow.className = "gm-signout-row";

            signout.innerHTML = `
                ${svg("logout")}
                Sign Out
            `;

            signoutRow.append(signout);

            $(".gm-settings-footer")
    .before(signoutRow);

/* INSTALL GYM OS APP CARD */

signoutRow.insertAdjacentHTML(
    "beforebegin",
    gymInstallCard()
);

            accountPanel.append(
                document.createTextNode(
                    "Use Sign Out below to end your session."
                )
            );
        }
    }

    /* =====================================
       CONNECT MOBILE PAGES
       ===================================== */

    const previousRender = render;

    render = function () {

        previousRender();

        if (!screen.matches) return;

        if (page === "Notifications") {

            mobileNotifications();

        }

        if (page === "Settings") {

            mobileSettings();

        }

    };

})();

/* =========================================
   GYM OS — LIVE MOBILE THEME SWITCHER
   ========================================= */

(function () {

    const mobileScreen = window.matchMedia(
        "(max-width: 767px)"
    );

    const themes = [
    {
        id: "default",
        name: "Blue App",
        description: "Clean and minimal appearance"
    },
    {
        id: "black",
        name: "Black Mode",
        description: "Premium dark appearance"
    }
];

    function storageKey() {

        const uid = typeof firebaseAuth !== "undefined"
            ? firebaseAuth?.currentUser?.uid
            : null;

        return uid
            ? "gymos_mobile_theme_" + uid
            : "gymos_mobile_theme";
    }
   function getTheme() {

    try {

        const saved = localStorage.getItem(
            storageKey()
        );

        return saved === "black"
            ? "black"
            : "default";

    } catch {

        return "default";

    }

}

    function applyTheme(theme) {

    if (!themes.some(t => t.id === theme)) {
        theme = "default";
    }

    document.documentElement.dataset.gymTheme =
        theme;

}

    function selectTheme(theme) {

        applyTheme(theme);

        try {

            localStorage.setItem(
                storageKey(),
                theme
            );

        } catch (error) {

            console.warn(
                "Theme preference could not be saved.",
                error
            );
        }

        document.querySelectorAll("[data-theme-choice]")
            .forEach(button => {

                const active =
                    button.dataset.themeChoice === theme;

                button.classList.toggle(
                    "selected",
                    active
                );

                button.setAttribute(
                    "aria-pressed",
                    String(active)
                );
            });
    }

    function addThemeSettings() {

        const container = document.getElementById(
            "gmSettingsOptions"
        );

        if (!container) return;

        if (document.getElementById("gmThemeSettings")) {
            return;
        }

        const details = document.createElement("details");

        details.id = "gmThemeSettings";

        details.className = "gm-setting-item";

        details.innerHTML = `

            <summary>

                <div class="gm-setting-icon">

                    <svg class="gm-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <circle cx="12" cy="12" r="9"/>
                        <path d="M12 3v18"/>
                        <path d="M12 3a9 9 0 0 1 0 18"
                            fill="currentColor"/>

                    </svg>

                </div>

                <div class="gm-setting-text">

                    <strong>Appearance</strong>

                    <small>Choose your mobile theme</small>

                </div>

                <span class="gm-setting-arrow">
    <svg class="gm-icon"
         width="16"
         height="16"
         viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="1.8"
         stroke-linecap="round"
         stroke-linejoin="round">
        <path d="m9 18 6-6-6-6"/>
    </svg>
</span>
            </summary>

            <div class="gm-theme-options">

                ${themes.map(t => `

                    <button type="button"
                        class="gm-theme-option
                        ${getTheme() === t.id
                            ? "selected" : ""}"
                        data-theme-choice="${t.id}"
                        aria-pressed="${getTheme() === t.id}">

                        <div class="gm-theme-preview
                            gm-preview-${t.id}">

                            <div></div>
                            <div></div>
                            <div></div>

                        </div>

                        <div class="gm-theme-info">

                            <strong>${t.name}</strong>

                            <small>${t.description}</small>

                        </div>

                        <span class="gm-theme-check"></span>

                    </button>

                `).join("")}

            </div>

        `;

        container.prepend(details);

        details.querySelectorAll("[data-theme-choice]")
            .forEach(button => {

                button.onclick = () => {

                    selectTheme(
                        button.dataset.themeChoice
                    );

                };

            });
    }

    const previousThemeRender = render;

    render = function () {

        previousThemeRender();

        applyTheme(getTheme());

        if (
            mobileScreen.matches &&
            page === "Settings"
        ) {

            addThemeSettings();

        }
    };

    applyTheme(getTheme());

})();
/* =====================================
   DYNAMIC MOBILE OWNER NAME
===================================== */

function updateMobileOwnerName() {

    const element = document.getElementById(
        "gmOwnerFirstName"
    );

    if (!element) return;

    if (typeof ownerProfile === "undefined") return;

    const firstName =
        ownerProfile.firstName?.trim() ||
        ownerProfile.name?.trim().split(/\s+/)[0] ||
        "Owner";

    if (element.textContent !== "GYM OS") {
   element.textContent = "GYM OS";
}
}

const mobileOwnerObserver = new MutationObserver(() => {
    updateMobileOwnerName();
});

mobileOwnerObserver.observe(
    document.getElementById("workspace"),
    {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"]
    }
);

updateMobileOwnerName();
/* =====================================
   OWNER PROFILE EDIT MODE
===================================== */

function setupOwnerProfileEditMode() {

    const form = document.getElementById("profileForm");
    const editBtn = document.getElementById("ownerEditBtn");
    const saveBtn = document.getElementById("ownerSaveBtn");

    if (!form || !editBtn || !saveBtn) return;

    if (form.dataset.editModeReady === "true") return;

    form.dataset.editModeReady = "true";

    const fields = form.querySelectorAll("input[name]");

    function setEditMode(enabled) {

        fields.forEach(input => {
            input.readOnly = !enabled;
        });

        form.classList.toggle("profile-editing", enabled);

        editBtn.disabled = enabled;
        saveBtn.disabled = !enabled;

    }

    setEditMode(false);

    editBtn.onclick = () => {

        setEditMode(true);

        form.querySelector('[name="firstName"]')?.focus();

    };

}

const ownerEditObserver = new MutationObserver(() => {
    setupOwnerProfileEditMode();
});

ownerEditObserver.observe(
    document.getElementById("workspace"),
    {
        childList: true,
        subtree: true
    }
);

setupOwnerProfileEditMode();
/* =====================================
   KEEP SETTINGS SECTIONS OPEN AFTER SAVE
===================================== */

(function () {

    const previousSettingsRender = render;

    render = function (...args) {

        const keepSettingsOpen = page === "Settings";

        const openedSections = new Set();

        const scrollPositions = [];

        if (keepSettingsOpen) {

            document.querySelectorAll(
                "#gmSettingsOptions details[open]"
            ).forEach(section => {

                const title = section
                    .querySelector("summary strong")
                    ?.textContent.trim();

                if (title) openedSections.add(title);

            });

            document.querySelectorAll("#workspace, #app, main")
                .forEach(element => {

                    scrollPositions.push({
                        element,
                        top: element.scrollTop
                    });

                });

        }

        const scrollY = window.scrollY;

        const result = previousSettingsRender.apply(this, args);

        if (keepSettingsOpen && page === "Settings") {

            document.querySelectorAll(
                "#gmSettingsOptions details"
            ).forEach(section => {

                const title = section
                    .querySelector("summary strong")
                    ?.textContent.trim();

                if (openedSections.has(title)) {
                    section.open = true;
                }

            });

            requestAnimationFrame(() => {

                if (page !== "Settings") return;

                scrollPositions.forEach(({ element, top }) => {

                    if (element.isConnected) {
                        element.scrollTop = top;
                    }

                });

                window.scrollTo(0, scrollY);

            });

        }

        return result;

    };

})();
/* =====================================
   QR CODE UPLOAD & LIVE PREVIEW
===================================== */

function setupQRUploadPreview() {

    const fileInput = document.getElementById("qrFile");
    const saveBtn = document.getElementById("qrSave");
    const removeBtn = document.getElementById("qrRemove");

    if (!fileInput || !saveBtn || !removeBtn) return;

    if (fileInput.dataset.previewReady === "true") return;

    fileInput.dataset.previewReady = "true";

    const hasSavedQR = Boolean(ownerProfile.qrImage);

    const uploadBox = document.createElement("div");

    uploadBox.className = "qr-upload-box";

    uploadBox.innerHTML = `
        <button type="button" class="qr-upload-trigger">
            <span class="qr-upload-plus">+</span>
            <strong>Upload QR Code</strong>
            <small>PNG, JPG or WEBP</small>
        </button>

        <div class="qr-live-preview" hidden>
            <img alt="QR Code Preview">
            <strong>QR Code Preview</strong>
        </div>

        <button type="button"
            class="qr-cancel-preview"
            hidden>
            Cancel
        </button>
    `;

    fileInput.before(uploadBox);

    fileInput.hidden = true;

    const trigger = uploadBox.querySelector(".qr-upload-trigger");
    const preview = uploadBox.querySelector(".qr-live-preview");
    const previewImage = preview.querySelector("img");
    const cancelBtn = uploadBox.querySelector(".qr-cancel-preview");

    uploadBox.hidden = hasSavedQR;
    saveBtn.hidden = true;
    removeBtn.hidden = !hasSavedQR;

    trigger.onclick = () => fileInput.click();

    fileInput.addEventListener("change", () => {

        const file = fileInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp"
        ];

        if (
            !allowedTypes.includes(file.type) ||
            file.size > 5 * 1024 * 1024
        ) {
            fileInput.value = "";
            return alert("Choose a PNG, JPG or WEBP under 5 MB.");
        }

        const reader = new FileReader();

        reader.onload = () => {

            if (!fileInput.isConnected) return;
            if (fileInput.files[0] !== file) return;

            previewImage.src = reader.result;

            preview.hidden = false;
            trigger.hidden = true;
            cancelBtn.hidden = false;

            saveBtn.hidden = false;

        };

        reader.onerror = () => {
            alert("Unable to preview this image.");
        };

        reader.readAsDataURL(file);

    });

    cancelBtn.onclick = () => {

        fileInput.value = "";

        previewImage.removeAttribute("src");

        preview.hidden = true;
        cancelBtn.hidden = true;
        trigger.hidden = false;
        saveBtn.hidden = true;

    };

}

const qrPreviewObserver = new MutationObserver(() => {

    setupQRUploadPreview();

});

qrPreviewObserver.observe(
    document.getElementById("workspace"),
    {
        childList: true,
        subtree: true
    }
);

setupQRUploadPreview();
/* =====================================
   DOWNLOAD REPORTS INTERFACE
===================================== */

function setupDownloadReports() {

    const restore = document.getElementById("restore");

    if (!restore) return;

    const panel = restore.closest(".panel");

    if (!panel) return;

    panel.innerHTML = `

        <div class="gym-excel-report">

            <div class="excel-file-icon">XLSX</div>

            <h3>All Members Report</h3>

            <p>Complete membership information</p>

            <small>Excel Workbook (.xlsx)</small>

            <button type="button"
                class="primary"
                id="downloadMembersExcelBtn">

                Download Excel

            </button>

        </div>

    `;

    document.getElementById(
        "downloadMembersExcelBtn"
    ).onclick = downloadMembersExcel;

}

const downloadReportsObserver = new MutationObserver(() => {

    setupDownloadReports();

});

downloadReportsObserver.observe(
    document.getElementById("workspace"),
    {
        childList: true,
        subtree: true
    }
);

setupDownloadReports();
/* =====================================
   GYM OS — MOBILE NAVIGATION MENU
===================================== */

function closeGymMobileMenu() {

    const overlay = document.getElementById("gmMenuOverlay");

    if (!overlay) return;

    if (overlay.classList.contains("gm-menu-closing")) return;

    overlay.classList.add("gm-menu-closing");

    document.querySelector(".gm-menu-button")
        ?.setAttribute("aria-expanded", "false");

    setTimeout(() => {
        overlay.remove();
    }, 300);

}

/* SMART MENU BACK NAVIGATION */

let gmMenuHistory = [];

function openGymMenuPage(nextPage) {

    if (page !== nextPage) {

        gmMenuHistory.push({
            from: page,
            to: nextPage
        });

    }

    closeGymMobileMenu();

    go(nextPage);

}

function getGymMenuBackPage() {

    const last = gmMenuHistory[
        gmMenuHistory.length - 1
    ];

    return last && last.to === page
        ? last.from
        : null;

}

function goBackFromGymMenu() {

    const previousPage = getGymMenuBackPage();

    if (!previousPage) return;

    gmMenuHistory.pop();

    go(previousPage);

}
function toggleGymMobileMenu() {

    if (document.getElementById("gmMenuOverlay")) {

        closeGymMobileMenu();
        return;

    }

    if (!window.matchMedia("(max-width: 767px)").matches) {
        return;
    }


   const menuPages = [

    ["Account",
        '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'
    ],

    ["Settings",
        '<circle cx="12" cy="12" r="4"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 2 3-1 2 4 3-1 1-3 3-1 2-3-2-2 1-3-3-1-1-3z"/>'
    ]

];

    const overlay = document.createElement("div");

    overlay.id = "gmMenuOverlay";

    overlay.innerHTML = `

        <div class="gm-menu-panel">

            <div class="gm-menu-heading">

                <strong>Menu</strong>

                <button class="gm-menu-close"
                    aria-label="Close menu"
                    onclick="closeGymMobileMenu()">

                    <svg viewBox="0 0 24 24"
                        width="22" height="22"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2">

                        <path d="m6 6 12 12M18 6 6 18"/>

                    </svg>

                </button>

            </div>


            <div class="gm-menu-list">

                ${menuPages.map(([name, symbol]) => `

                    <button
                        class="gm-menu-item ${
                            page === name ? "active" : ""
                        }"

                        ${page === name
                            ? 'aria-current="page"'
                            : ""}

                       onclick="openGymMenuPage('${name}')">

                        <svg viewBox="0 0 24 24"
                            width="22" height="22"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round">

                            ${symbol}

                        </svg>

                        <span>${name}</span>

                        <svg class="gm-menu-arrow"
                            viewBox="0 0 24 24"
                            width="17" height="17"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8">

                            <path d="m9 6 6 6-6 6"/>

                        </svg>

                    </button>

                                `).join("")}

            </div>

            <!-- BOTTOM LOGOUT -->

          <div class="gm-menu-bottom">

    ${gymInstallCard()}

    <button type="button"
        class="gm-menu-item gm-menu-logout"
        onclick="signOutOwner()">

                    <svg viewBox="0 0 24 24"
                        width="22"
                        height="22"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round">

                        <path d="M10 3H4v18h6"/>
                        <path d="M10 12h11"/>
                        <path d="m16 7 5 5-5 5"/>

                    </svg>

                    <span>Logout</span>

                    <svg class="gm-menu-arrow"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <path d="m9 6 6 6-6 6"/>

                    </svg>

                </button>

            </div>

        </div>

    `;


    overlay.addEventListener("click", event => {

        if (event.target === overlay) {
            closeGymMobileMenu();
        }

    });


    document.body.append(overlay);

    document.querySelector(".gm-menu-button")
        ?.setAttribute("aria-expanded", "true");

}


document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeGymMobileMenu();
    }

});


window.matchMedia("(max-width: 767px)")
    .addEventListener("change", closeGymMobileMenu);


(function () {

    const previousGo = go;

    go = function (nextPage) {

        closeGymMobileMenu();

        previousGo(nextPage);

    };

})();

/* PREMIUM DETAILS POPUP CONTROLLER */

/* PREMIUM DETAILS POPUP CONTROLLER */

(function () {

    const dialog = document.getElementById("modal");
    const fields = document.getElementById("fields");
    const title = document.getElementById("modalTitle");

    if (!dialog || !fields || !title) return;

    function updateDetailsDesign() {

        const modernDetails =
            !!fields.querySelector(".modern-details");

        const heading = title.textContent.trim();

        const isMember =
            !!fields.querySelector(".gm-member-profile") ||
            (modernDetails && heading === "Member Details");

        const isPayment =
            !!fields.querySelector(".gm-detail-amount") ||
            (modernDetails && heading === "Payment Details");

        dialog.classList.toggle(
            "gm-premium-member", isMember
        );

        dialog.classList.toggle(
            "gm-premium-payment", isPayment
        );

        dialog.classList.toggle(
            "gm-premium-details", isMember || isPayment
        );

    }

    const observer = new MutationObserver(
        updateDetailsDesign
    );

    observer.observe(fields, {
        childList: true,
        subtree: true
    });

    observer.observe(title, {
        childList: true,
        subtree: true,
        characterData: true
    });

    updateDetailsDesign();

})();
/* =========================================
   GYM OS — SETTINGS POPUP SYSTEM
   ========================================= */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function setupSettingsPopups() {

        if (!mobile.matches || page !== "Settings") {
            return;
        }

        document.querySelectorAll(
            "#gmSettingsOptions .gm-setting-item"
        ).forEach(section => {

            if (section.dataset.popupReady) return;

            const summary = section.querySelector("summary");

            const content = section.querySelector(
                ".gm-setting-content"
            );

            if (!summary || !content) return;

            section.dataset.popupReady = "true";

            const title = summary
                .querySelector("strong")
                ?.textContent.trim() || "Settings";

            const popup = document.createElement("dialog");

            popup.className = "gm-settings-popup";

            popup.setAttribute("aria-label", title);

            popup.innerHTML = `
                <div class="gm-popup-header">

                    <h2>${esc(title)}</h2>

                    <button type="button"
                        class="gm-popup-close"
                        aria-label="Close popup">

                        <svg viewBox="0 0 24 24"
                            width="20"
                            height="20"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round">

                            <path d="m6 6 12 12M18 6 6 18"/>

                        </svg>

                    </button>

                </div>

                <div class="gm-popup-body"></div>
            `;

            popup.querySelector(".gm-popup-body")
                .append(content);

            section.after(popup);

            const openPopup = () => {

                if (!popup.open) {
                    popup.showModal();
                }

            };

            const closePopup = () => {

                if (popup.open) {
                    popup.close();
                }

            };

            summary.addEventListener("click", event => {

                event.preventDefault();

                openPopup();

            });

            popup.querySelector(".gm-popup-close")
                .addEventListener("click", closePopup);

            popup.addEventListener("click", event => {

                if (event.target !== popup) return;

                const rect = popup.getBoundingClientRect();

                const outside =
                    event.clientX < rect.left ||
                    event.clientX > rect.right ||
                    event.clientY < rect.top ||
                    event.clientY > rect.bottom;

                if (outside) closePopup();

            });

            section.open = false;

        });

    }

    const previousRender = render;

    render = function (...args) {

        const openedTitle = document.querySelector(
            ".gm-settings-popup[open]"
        )?.getAttribute("aria-label");

        const result = previousRender.apply(this, args);

        setupSettingsPopups();

        if (openedTitle && page === "Settings") {

            const popup = Array.from(
                document.querySelectorAll(
                    ".gm-settings-popup"
                )
            ).find(item =>
                item.getAttribute("aria-label") === openedTitle
            );

            if (popup && !popup.open && mobile.matches) {
                popup.showModal();
            }

        }

        return result;

    };

    mobile.addEventListener("change", () => {

        document.querySelectorAll(
            ".gm-settings-popup[open]"
        ).forEach(popup => popup.close());

        if (page === "Settings") render();

    });

    setupSettingsPopups();

})();
/* =========================================
   GYM OS — SPLIT FLOATING MOBILE HEADER
========================================= */

(function () {

    function splitMobileHeader() {

        const header = document.getElementById("gymMobileHeader");

        if (!header) return;

        if (header.querySelector(".gm-header-left")) return;

        const logo = header.querySelector(".gm-logo");
        const brand = header.querySelector(".gm-brand");

        const buttons = Array.from(
            header.querySelectorAll(".gm-header-button")
        );

        if (!logo || !brand || buttons.length < 2) return;

        const left = document.createElement("div");
        left.className = "gm-header-left";

        const right = document.createElement("div");
        right.className = "gm-header-right";

        left.append(logo, brand);
        right.append(...buttons);

        header.prepend(left);
        header.append(right);

    }

    const observer = new MutationObserver(splitMobileHeader);

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    splitMobileHeader();

})();
/* =====================================
   SMOOTH BOTTOM NAVIGATION INDICATOR
   ===================================== */

(function () {

    let currentNav = null;
    let navObserver = null;

    function updateNavIndicator() {

        const nav = document.getElementById(
            "gymMobileNav"
        );

        if (!nav) return;

        const buttons = Array.from(
            nav.querySelectorAll("button")
        );

        const activeIndex = buttons.findIndex(
            button => button.classList.contains("active")
        );

        nav.style.setProperty(
            "--gn-visible",
            activeIndex >= 0 ? "1" : "0"
        );

        if (activeIndex >= 0) {

            nav.style.setProperty(
                "--gn-index",
                String(activeIndex)
            );

        }

    }

    function connectNavigation() {

        const nav = document.getElementById(
            "gymMobileNav"
        );

        if (nav === currentNav) return;

        if (navObserver) {

            navObserver.disconnect();

        }

        currentNav = nav;

        if (!nav) return;

        updateNavIndicator();

        navObserver = new MutationObserver(
            updateNavIndicator
        );

        navObserver.observe(nav, {

            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["class"]

        });

    }

    connectNavigation();

    const observer = new MutationObserver(
        connectNavigation
    );

    observer.observe(document.body, {

        childList: true,
        subtree: true

    });

})();
/* =========================================
   MOBILE APPEARANCE POPUP
========================================= */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    document.addEventListener("click", function (e) {

        if (!mobile.matches) return;

        const summary = e.target.closest(
            "#gmThemeSettings > summary"
        );

        if (!summary) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        const settings = summary.parentElement;

        settings.open = false;

        const options = settings.querySelector(
            ".gm-theme-options"
        );

        if (!options) return;

        if (document.getElementById(
            "gmAppearancePopup"
        )) return;

        const popup = document.createElement("dialog");

        popup.id = "gmAppearancePopup";

        popup.setAttribute(
            "aria-label",
            "Appearance"
        );

        popup.innerHTML = `

            <div class="gm-appearance-heading">

                <div>
                    <h2>Appearance</h2>
                    <small>Choose your mobile theme</small>
                </div>

               <button type="button"
    class="gm-appearance-close"
    aria-label="Close">

    <svg width="18" height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        aria-hidden="true">

        <path d="M6 6L18 18M18 6L6 18"/>

    </svg>

</button>

            </div>

        `;

        popup.append(options);

        settings.after(popup);

        popup.addEventListener("close", () => {

            settings.append(options);

            settings.open = false;

            popup.remove();

            summary.focus({ preventScroll: true });

        });

        popup.querySelector(
            ".gm-appearance-close"
        ).onclick = () => popup.close();

        popup.addEventListener("click", event => {

            if (event.target !== popup) return;

            const rect = popup.getBoundingClientRect();

            if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            ) {
                popup.close();
            }

        });

        popup.showModal();

        popup.scrollTop = 0;

    }, true);

    mobile.addEventListener("change", () => {

        if (!mobile.matches) {

            const popup = document.getElementById(
                "gmAppearancePopup"
            );

            if (popup?.open) popup.close();

        }

    });

})();
/* =====================================
   MODERN ADD MEMBER POPUP
===================================== */

/* =====================================
   MODERN ADD MEMBER — DESIGN B
===================================== */

(function () {

    const dialog = document.getElementById("modal");

    if (!dialog) return;

    const originalEditMember = editMember;

    editMember = function (memberId) {

        const result = originalEditMember.apply(
            this, arguments
        );

        if (
            memberId ||
            !window.matchMedia("(max-width: 767px)").matches ||
            !dialog.open
        ) {
            return result;
        }

        dialog.classList.add("gm-add-design-b");

        const fields = document.getElementById("fields");

        const name = fields.querySelector('[name="name"]');
        const phone = fields.querySelector('[name="phone"]');
        const fee = fields.querySelector('[name="fee"]');

        const plan = fields.querySelector(".membership-info");

        if (!name || !phone || !fee || !plan) {
            dialog.classList.remove("gm-add-design-b");
            return result;
        }

        const joining = plan.children[0]
            ?.querySelector("strong")?.textContent || "";

        const expiry = plan.children[2]
            ?.querySelector("strong")?.textContent || "";

        const nameLabel = name.closest("label");
        const phoneLabel = phone.closest("label");
        const feeLabel = fee.closest("label");

        document.getElementById("modalTitle")
            .textContent = "Add Member";

        name.placeholder = "Enter full name";
        phone.placeholder = "Mobile number";
        phone.maxLength = 10;
        phone.inputMode = "numeric";

        fee.placeholder = "₹ Amount";

        nameLabel.classList.add("gm-b-field");
        phoneLabel.classList.add("gm-b-field");
        feeLabel.classList.add("gm-b-field");

        nameLabel.firstChild.textContent = "Full Name";
        phoneLabel.firstChild.textContent = "Mobile Number";
        feeLabel.firstChild.textContent = "Monthly Fee (₹)";

        fields.innerHTML = `

            <div class="gm-b-intro">

                <div class="gm-b-icon">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round">

                        <circle cx="9" cy="7" r="4"/>
                        <path d="M2 21v-3a7 7 0 0 1 14 0v3"/>
                        <path d="M19 8v6M16 11h6"/>

                    </svg>

                </div>

                <div>
                    <strong>New Registration</strong>
                    <small>Add a new gym member</small>
                </div>

            </div>

            <div class="gm-b-plan">

                <div class="gm-b-calendar">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round">

                        <rect x="3" y="5"
                            width="18" height="16" rx="3"/>

                        <path d="M7 3v4M17 3v4M3 10h18"/>

                    </svg>

                </div>

                <div class="gm-b-plan-text">
                    <strong>Monthly Membership</strong>
                    <small>Automatic expiry</small>
                </div>

                <div class="gm-b-duration">
                    <strong>30</strong>
                    <small>Days</small>
                </div>

            </div>

            <div class="gm-b-name"></div>

            <div class="gm-b-input-grid"></div>

           <div class="gm-b-dates">

    <div>
        <small>Joining Date</small>

        <input
            type="hidden"
            name="start"
            id="gmJoiningValue"
            value="${esc(joining)}"
        >

        <button
            type="button"
            id="gmJoiningTrigger"
            class="gm-date-trigger"
        >
            <strong id="gmJoiningText"></strong>

            <svg viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8">

                <rect x="3" y="5"
                    width="18" height="16" rx="3"/>

                <path d="M7 3v4M17 3v4M3 10h18"/>

            </svg>

        </button>
    </div>

    <div>
        <small>Expiry Date</small>
        <strong id="gmExpiryText"></strong>
    </div>

</div>

<div id="gmDateOverlay" hidden>

    <section class="gm-date-calendar"
        role="dialog"
        aria-label="Select joining date">

        <div class="gm-date-header">

            <small>Select Joining Date</small>

            <strong id="gmCalendarSelected"></strong>

        </div>

        <div class="gm-date-content">

            <div class="gm-date-navigation">

                <button type="button" id="gmDatePrev"
                    aria-label="Previous month">
                    &#10094;
                </button>

                <strong id="gmCalendarMonth"></strong>

                <button type="button" id="gmDateNext"
                    aria-label="Next month">
                    &#10095;
                </button>

            </div>

            <div class="gm-date-weekdays">
                <span>Su</span>
                <span>Mo</span>
                <span>Tu</span>
                <span>We</span>
                <span>Th</span>
                <span>Fr</span>
                <span>Sa</span>
            </div>

            <div id="gmCalendarDays"></div>

            <div class="gm-date-actions">

                <button type="button" id="gmDateCancel">
                    Cancel
                </button>

                <button type="button" id="gmDateConfirm">
                    Confirm Date
                </button>

            </div>

        </div>

    </section>

</div>

        `;

        fields.querySelector(".gm-b-name")
            .appendChild(nameLabel);

        fields.querySelector(".gm-b-input-grid")
            .append(phoneLabel, feeLabel);
             

        /* CUSTOM JOINING DATE CALENDAR */

const dateValue = fields.querySelector("#gmJoiningValue");
const dateText = fields.querySelector("#gmJoiningText");
const expiryText = fields.querySelector("#gmExpiryText");
const dateOverlay = fields.querySelector("#gmDateOverlay");

const calendarDays = fields.querySelector("#gmCalendarDays");
const calendarMonth = fields.querySelector("#gmCalendarMonth");
const calendarSelected = fields.querySelector("#gmCalendarSelected");

let selectedDate = dateValue.value;

let calendarYear = Number(selectedDate.slice(0, 4));
let calendarMonthIndex = Number(selectedDate.slice(5, 7)) - 1;

// DD/MM/YY FORMAT

function formatGymDate(value) {

    const [year, month, day] = value.split("-");

    return `${day}/${month}/${year.slice(-2)}`;
}

// UPDATE JOINING AND EXPIRY DATE

function updateGymMemberDates() {

    dateText.textContent = formatGymDate(
        dateValue.value
    );

    expiryText.textContent = formatGymDate(
        addMembershipDays(dateValue.value, 30)
    );
}

// RENDER CALENDAR

function renderGymCalendar() {

    calendarMonth.textContent = new Date(
        calendarYear,
        calendarMonthIndex,
        1
    ).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric"
    });

    calendarSelected.textContent =
        formatGymDate(selectedDate);

    const firstDay = new Date(
        calendarYear,
        calendarMonthIndex,
        1
    ).getDay();

    const totalDays = new Date(
        calendarYear,
        calendarMonthIndex + 1,
        0
    ).getDate();

    let html = "";

    for (let i = 0; i < firstDay; i++) {

        html += `<span></span>`;
    }

    for (let day = 1; day <= totalDays; day++) {

        const value =
            `${calendarYear}-` +
            `${String(calendarMonthIndex + 1).padStart(2, "0")}-` +
            `${String(day).padStart(2, "0")}`;

        html += `
            <button
                type="button"
                data-gym-date="${value}"
                class="${value === selectedDate ? "selected" : ""}"
            >
                ${day}
            </button>
        `;
    }

    calendarDays.innerHTML = html;
}

// OPEN CALENDAR

fields.querySelector("#gmJoiningTrigger").onclick = () => {

    selectedDate = dateValue.value;

    calendarYear = Number(selectedDate.slice(0, 4));

    calendarMonthIndex =
        Number(selectedDate.slice(5, 7)) - 1;

    renderGymCalendar();

    dateOverlay.hidden = false;
};

// PREVIOUS MONTH

fields.querySelector("#gmDatePrev").onclick = () => {

    calendarMonthIndex--;

    if (calendarMonthIndex < 0) {

        calendarMonthIndex = 11;
        calendarYear--;
    }

    renderGymCalendar();
};

// NEXT MONTH

fields.querySelector("#gmDateNext").onclick = () => {

    calendarMonthIndex++;

    if (calendarMonthIndex > 11) {

        calendarMonthIndex = 0;
        calendarYear++;
    }

    renderGymCalendar();
};

// SELECT DATE

calendarDays.onclick = (e) => {

    const button = e.target.closest("[data-gym-date]");

    if (!button) return;

    selectedDate = button.dataset.gymDate;

    renderGymCalendar();
};

// CONFIRM DATE

fields.querySelector("#gmDateConfirm").onclick = () => {

    dateValue.value = selectedDate;

    updateGymMemberDates();

    dateOverlay.hidden = true;
};

// CANCEL CALENDAR

fields.querySelector("#gmDateCancel").onclick = () => {

    dateOverlay.hidden = true;
};

// CLOSE ON OUTSIDE CLICK

dateOverlay.addEventListener("click", (e) => {

    if (e.target === dateOverlay) {

        dateOverlay.hidden = true;
    }
});

// DEFAULT DATE

updateGymMemberDates();

        const submit = dialog.querySelector(
            '#form button[type="submit"]'
        ) || dialog.querySelector(
            "#form > button.primary"
        );

        if (submit) {

            const oldText = submit.textContent;

            submit.textContent = "+ Save Member";

            dialog.addEventListener("close", () => {

                submit.textContent = oldText;

            }, { once: true });

        }

        dialog.addEventListener("close", () => {

            dialog.classList.remove("gm-add-design-b");

        }, { once: true });

        dialog.scrollTop = 0;

        return result;

    };

})();
/* ==========================================
   GYM OS — DIGITAL CASH RECEIPT
========================================== */

function openCashReceipt(paymentId) {

    const p = db.payments.find(
        x => x.id === paymentId
    );

    if (!p || paymentPaid(p)) return;

    const m = member(p.memberId);

    if (!m) return;

    const amount = Number(p.dueAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
        return alert("Invalid payment amount.");
    }

    const session = captureSettingsSession();

    if (document.getElementById("cashReceipt")) {
        return;
    }

    const receipt = document.createElement("dialog");

    receipt.id = "cashReceipt";
    receipt.className = "cr-dialog";

    receipt.setAttribute(
        "aria-labelledby",
        "crTitle"
    );

    receipt.innerHTML = `
    <div class="cr-header">
        <span id="crTitle">Cash Collection</span>
        <button type="button" class="cr-close"
            aria-label="Close">×</button>
    </div>

    <div class="cr-amount-card">
        <div class="cr-cash-icon">
            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.6">
                <rect x="3" y="5" width="18"
                    height="15" rx="3"/>
                <path d="M4 5l12-3 2 3"/>
                <path d="M21 10h-5a3 3 0 0 0 0 6h5"/>
            </svg>
        </div>

        <small>Amount to collect</small>
        <strong class="cr-amount">
            ${money(amount)}
        </strong>
        <span class="cr-fee-tag">Membership Fee</span>
    </div>

    <div class="cr-member-card">
        <div class="cr-avatar">
            ${esc((m.name || "M").charAt(0).toUpperCase())}
        </div>

        <div class="cr-member-info">
            <strong>${esc(m.name)}</strong>
            <small>Gym member</small>
        </div>

        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="7" r="4"/>
            <path d="M4 22v-3a8 8 0 0 1 16 0v3z"/>
        </svg>
    </div>

    <div class="cr-method-card">
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.6">
            <rect x="3" y="5" width="18"
                height="15" rx="3"/>
            <path d="M21 10h-5a3 3 0 0 0 0 6h5"/>
        </svg>

        <span>Payment method</span>
        <strong>Cash</strong>
    </div>

    <div class="cr-note">
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.7">
            <path d="M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6z"/>
            <path d="m8 12 3 3 5-6"/>
        </svg>
        <span>Confirm only after receiving the cash.</span>
    </div>

    <button type="button" class="cr-confirm">
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="9"/>
            <path d="m8 12 3 3 5-6"/>
        </svg>
        Confirm &amp; Mark Paid
    </button>

    <button type="button" class="cr-cancel">
        Cancel
    </button>
`;

    document.body.appendChild(receipt);

    let submitting = false;

    function closeReceipt() {

        if (submitting) return;

        receipt.classList.add("cr-closing");

        setTimeout(() => {

            if (receipt.open) {
                receipt.close();
            }

            receipt.remove();

        }, 180);

    }

    receipt.querySelector(".cr-close").onclick =
        closeReceipt;

    receipt.querySelector(".cr-cancel").onclick =
        closeReceipt;

    receipt.addEventListener("cancel", event => {

        event.preventDefault();

        closeReceipt();

    });

    receipt.addEventListener("close", () => {
        receipt.remove();
    });

    receipt.querySelector(".cr-confirm").onclick =
    async function () {
            if (submitting) return;

            if (!isSettingsSessionValid(session) || busy) {

                alert("Session changed or workspace busy.");

                closeReceipt();

                return;
            }

            const latest = db.payments.find(
                x => x.id === paymentId
            );

            if (
                !latest ||
                paymentPaid(latest) ||
                latest.memberId !== p.memberId ||
                Number(latest.dueAmount) !== amount ||
                !member(latest.memberId)
            ) {

                alert("Payment details changed. Please reopen.");

                closeReceipt();

                return;

            }

            submitting = true;

            this.disabled = true;

            this.textContent = "Processing...";

            receipt.close();
            receipt.remove();

            await confirmCashPayment(paymentId, true);

if (!isSettingsSessionValid(session)) return;

const updatedPayment = db.payments.find(
    x => x.id === paymentId
);

if (!updatedPayment || !paymentPaid(updatedPayment)) {
    return;
}

go("Payments");

requestAnimationFrame(() => {

    document.querySelector(
        '[data-pc-action="Paid"]'
    )?.click();

    const list = document.getElementById("gmPaymentList");

    if (list) {

        list.classList.remove("cash-paid-glow");

        void list.offsetWidth;

        list.classList.add("cash-paid-glow");

        setTimeout(() => {
            list.classList.remove("cash-paid-glow");
        }, 2200);

    }

});

        };

    receipt.showModal();

}
/* GYM OS — UPI DIGITAL RECEIPT */

(function () {

    const originalUPIPayment = openUPIPayment;

    openUPIPayment = function (paymentId) {

        if (!window.matchMedia(
            "(max-width: 767px)"
        ).matches) {
            return originalUPIPayment(paymentId);
        }

        const p = db.payments.find(
            x => x.id === paymentId
        );

        if (!p || paymentPaid(p)) return;

        const session = captureSettingsSession();

        originalUPIPayment(paymentId);

        const dialog = document.getElementById("modal");

        const form = document.getElementById("form");

        const fields = document.getElementById("fields");

        if (!dialog.open) return;

        const upi = fields.querySelector(".upi-payment");

        if (!upi) return;

        const reference = fields.querySelector(
            '[name="reference"]'
        );

        const verified = fields.querySelector(
            '[name="verified"]'
        );

        const qr = upi.querySelector(".upi-qr-box");

        const submit = form.querySelector(
    'button[type="submit"]'
) || form.querySelector(
    "button.primary"
);

        if (!reference || !verified || !qr || !submit) {
            return;
        }

        const m = member(p.memberId);

        const referenceLabel = reference.closest("label");

        const verifiedLabel = verified.closest("label");

        const originalSubmit = form.onsubmit;

        const originalText = submit.textContent;

        dialog.classList.add("ur-dialog");

        document.getElementById("modalTitle")
           .textContent = "UPI PAYMENT";

        reference.required = false;

        reference.placeholder = "Enter reference ID";

        fields.innerHTML = `

            <div class="ur-amount-card">

                <small>Amount to receive</small>

                <strong>${money(p.dueAmount)}</strong>

                <p>
                    ${esc(m?.name || "Member")}
                    · Membership Fee
                </p>

            </div>

            <div class="ur-scan-area">

                <div id="urQR"></div>

                <h3>Scan & Pay</h3>

                <div class="ur-app-badges">
    <span>G Pay</span>
    <span>PhonePe</span>
    <span>Paytm</span>
    <span>BHIM</span>
</div>

            </div>

            <div class="ur-perforation"></div>

            <div class="ur-method">

                <span>Payment Method</span>

                <strong>UPI</strong>

            </div>

            <div id="urReference"></div>

            <div id="urVerified"></div>

            <p class="ur-note">
                Confirm only after checking the received
                amount in your UPI app.
            </p>

        `;

        document.getElementById("urQR").append(qr);

        document.getElementById("urReference")
            .append(referenceLabel);

        document.getElementById("urVerified")
            .append(verifiedLabel);

        const scanner = document.createElement("span");

        scanner.className = "ur-scanner";

        qr.append(scanner);

        submit.textContent = "Confirm & Mark Paid";
        submit.classList.add("ur-confirm-button");

requestAnimationFrame(() => {

    if (!dialog.open) return;

    dialog.classList.add("ur-dialog");

    submit.textContent = "Confirm & Mark Paid";

    submit.disabled = !verified.checked;

});
        submit.disabled = !verified.checked;

        verified.onchange = () => {

            submit.disabled = !verified.checked;

        };

        let processing = false;

        form.onsubmit = async function (event) {

            event.preventDefault();

            if (processing || !verified.checked) return;

            if (!isSettingsSessionValid(session) || busy) {
                return alert("Workspace busy. Please try again.");
            }

            const latest = db.payments.find(
                x => x.id === paymentId
            );

            if (
                !latest ||
                latest !== p ||
                paymentPaid(latest) ||
                !member(latest.memberId)
            ) {
                return alert(
                    "Payment details changed. Please reopen."
                );
            }

            processing = true;

            submit.disabled = true;

            try {

                await originalSubmit.call(form, event);

                if (dialog.open) return;

                if (!isSettingsSessionValid(session)) return;

                /* Wait for existing save operation */

                for (let i = 0; busy && i < 200; i++) {

                    await new Promise(
                        resolve => setTimeout(resolve, 100)
                    );

                    if (!isSettingsSessionValid(session)) {
                        return;
                    }

                }

                if (busy) return;

                const updated = db.payments.find(
                    x => x.id === paymentId
                );

                if (
                    !updated ||
                    !paymentPaid(updated) ||
                    updated.method !== "UPI"
                ) return;

                go("Payments");

                requestAnimationFrame(() => {

                    document.querySelector(
                        '[data-pc-action="Paid"]'
                    )?.click();

                    const cards = document.querySelectorAll(
                        "#gmPaymentList [data-payment-id]"
                    );

                    const card = Array.from(cards).find(
                        el => el.dataset.paymentId === paymentId
                    );

                    if (card) {

                        card.scrollIntoView({
                            behavior: "smooth",
                            block: "nearest"
                        });

                        setTimeout(() => {

    const paidCard = Array.from(
        document.querySelectorAll(
            "#gmPaymentList [data-payment-id]"
        )
    ).find(el =>
        el.dataset.paymentId === String(paymentId)
    );

    if (!paidCard) return;

    paidCard.classList.remove("ur-paid-glow");

    void paidCard.offsetWidth;

    paidCard.classList.add("ur-paid-glow");

    setTimeout(() => {

        paidCard.classList.remove("ur-paid-glow");

    }, 2500);

}, 350);

                    }

                });

            } catch (error) {

                console.error("UPI confirmation:", error);

                alert("Unable to confirm payment. Check records.");

            } finally {

                processing = false;

                if (dialog.open) {
                    submit.disabled = !verified.checked;
                }

            }

        };

        dialog.addEventListener("close", () => {

    dialog.classList.remove("ur-dialog");

    submit.classList.remove("ur-confirm-button");

    submit.textContent = originalText;

    submit.disabled = false;

}, { once: true });

        dialog.scrollTop = 0;

    };

})();
/* ==========================================
   SILVER PAYMENT AMOUNT COUNTER
========================================== */

(function () {

    const app = document.getElementById("app");

    if (!app) return;

    const animated = new WeakSet();

    function animateSilverAmount() {

        if (!window.matchMedia(
            "(max-width: 767px)"
        ).matches) return;

        if (window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches) return;

        const element = app.querySelector(
            "[data-sw-amount]"
        );

        if (!element || animated.has(element)) return;

        const amount = Number(
            element.dataset.swAmount
        );

        if (!Number.isFinite(amount)) return;

        animated.add(element);

        const start = performance.now();

        function tick(now) {

            if (!element.isConnected) return;

            const progress = Math.min(
                (now - start) / 850,
                1
            );

            const eased =
                1 - Math.pow(1 - progress, 3);

            element.textContent = money(
                Math.round(amount * eased * 100) / 100
            );

            if (progress < 1) {

                requestAnimationFrame(tick);

            } else {

                element.textContent = money(amount);

            }

        }

        requestAnimationFrame(tick);

    }

    const observer = new MutationObserver(
        animateSilverAmount
    );

    observer.observe(app, {
        childList: true,
        subtree: true
    });

    animateSilverAmount();

})();
/* ==========================================
   GYM OS — MOBILE ACCOUNT PAGE
========================================== */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function mobileAccount() {

      /* ACCOUNT PROFILE */

const profile = typeof ownerProfile !== "undefined"
    ? ownerProfile || {}
    : {};

const accountName = String(
    profile.name ||
    [profile.firstName, profile.lastName]
        .filter(Boolean).join(" ") ||
    "Gym Owner"
).trim();

const initials = accountName
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0] || "")
    .join("")
    .toUpperCase();

/* ACCOUNT ICONS */

const accountIcons = {

    share: `
        <circle cx="18" cy="5" r="3"/>
        <circle cx="6" cy="12" r="3"/>
        <circle cx="18" cy="19" r="3"/>
        <path d="m9 11 6-4M9 13l6 4"/>
    `,

    users: `
        <circle cx="9" cy="7" r="4"/>
        <path d="M2 21v-3a7 7 0 0 1 14 0v3
        M17 4a4 4 0 0 1 0 8
        M18 15a5 5 0 0 1 4 5"/>
    `,

    shield: `
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6
        c0 7 8 11 8 11z"/>
        <path d="m9 12 2 2 4-4"/>
    `,

    device: `
        <rect x="6" y="2" width="12"
            height="20" rx="3"/>
        <path d="M10 18h4"/>
    `,

    history: `
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 6v6l4 2"/>
    `,

    lock: `
        <rect x="4" y="10" width="16"
            height="12" rx="3"/>
        <path d="M8 10V6a4 4 0 0 1 8 0v4
        M12 15v3"/>
    `,

    send: `
        <path d="m22 2-7 20-4-9-9-4 20-7z
        M22 2 11 13"/>
    `,

    sparkles: `
        <path d="m12 3 2.5 6.5L21 12
        l-6.5 2.5L12 21l-2.5-6.5L3 12
        l6.5-2.5L12 3z"/>
    `,

    message: `
        <path d="M21 11a9 9 0 0 1-9 9H3
        l2-5a9 9 0 1 1 16-4z"/>
        <path d="M8 9h8M8 13h5"/>
    `,

    support: `
        <path d="M3 14v-2a9 9 0 0 1 18 0v2"/>
        <rect x="3" y="12" width="4"
            height="7" rx="2"/>
        <rect x="17" y="12" width="4"
            height="7" rx="2"/>
        <path d="M19 19c0 3-3 3-7 3"/>
    `,

    user: `
        <circle cx="12" cy="8" r="4"/>
        <path d="M4 22v-2a8 8 0 0 1 16 0v2"/>
    `,

    database: `
        <ellipse cx="12" cy="5" rx="8" ry="3"/>
        <path d="M4 5v14c0 4 16 4 16 0V5
        M4 12c0 4 16 4 16 0"/>
    `,

    document: `
        <path d="M5 2h9l5 5v15H5z
        M14 2v6h5M8 13h8M8 17h8"/>
    `,

    arrow: `
        <path d="m9 6 6 6-6 6"/>
    `

};

function accountIcon(name) {

    return `
        <svg viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            ${accountIcons[name] || accountIcons.user}

        </svg>
    `;

}

/* ACCOUNT SECTIONS */

const accountSections = [

    {
        title: "Gym & Team",

        items: [

            [
                "share-dashboard",
                "Share Dashboard",
                "Invite your gym trainers",
                "share"
            ],


            [
                "manage-team",
                "Manage Team",
                "Manage trainer accounts",
                "users"
            ],

            [
                "permissions",
                "Roles & Permissions",
                "Control dashboard access",
                "shield"
            ]

        ]

    },

    {
        title: "Security",

        items: [

            [
                "devices",
                "Active Devices",
                "Manage logged-in devices",
                "device"
            ],

            [
                "activity",
                "Activity Logs",
                "Track team activities",
                "history"
            ],

            [
                "security",
                "Change Password",
                "Password & security",
                "lock"
            ]

        ]

    },

    {
        title: "Community & Support",

        items: [

            [
                "share-app",
                "Share GYM OS",
                "Invite other gym owners",
                "send"
            ],

            [
                "updates",
                "What's New",
                "Explore latest updates",
                "sparkles"
            ],

            [
                "feedback",
                "Send Feedback",
                "Help us improve",
                "message"
            ],

            [
                "support",
                "Help & Support",
                "Get assistance",
                "support"
            ]

        ]

    },

    {
        title: "Account & Privacy",

        items: [


            [
                "privacy",
                "Data & Privacy",
                "",
                "database"
            ],

            [
                "terms",
                "Terms & Conditions",
                "",
                "document"
            ]

        ]

    }

];

/* ACCOUNT PAGE RENDER */

document.getElementById("app").innerHTML = `

    <div class="gym-mobile-only
        gm-v2-page gm-account-page">

        <div id="gmAccountContent"
            class="ga-dashboard">

            <!-- OWNER PROFILE -->

            <section class="ga-profile ga-enter"
                style="--ga-delay:0ms">

                <div class="ga-avatar"
                    id="gaOwnerInitials"></div>

                <div class="ga-profile-info">

                    <strong id="gaOwnerName"></strong>

                    <small>Gym Owner</small>

                </div>

                <div class="ga-owner-shield">

                    ${accountIcon("shield")}

                </div>

            </section>

            <!-- ACCOUNT OPTIONS -->

            ${accountSections.map((section, index) => `

                <section class="ga-section ga-enter"
                    style="--ga-delay:${80 + index * 90}ms">

                    <h3 class="ga-section-title">

                        ${section.title}

                    </h3>

                    <div class="ga-group">

                        ${section.items.map(item => `

                            <button type="button"
                                class="ga-item"
                                data-ga-action="${item[0]}">

                                <span class="ga-item-icon">

                                    ${accountIcon(item[3])}

                                </span>

                                <span class="ga-item-info">

                                    <strong>${item[1]}</strong>

                                    ${item[2]
                                        ? `<small>${item[2]}</small>`
                                        : ""
                                    }

                                </span>

                                <span class="ga-arrow">

                                    ${accountIcon("arrow")}

                                </span>

                            </button>

                        `).join("")}

                    </div>

                </section>

            `).join("")}

            <!-- BRAND FOOTER -->

            <footer class="ga-footer ga-enter"
                style="--ga-delay:440ms">

                <strong>GYM OS</strong>

                <small>Your Gym. Your Control.</small>

            </footer>

        </div>

    </div>

`;

/* SET REAL OWNER DETAILS */

document.getElementById("gaOwnerName")
    .textContent = accountName;

document.getElementById("gaOwnerInitials")
    .textContent = initials;
window.renderGymWhatsNew = function () {

    document.getElementById("app").innerHTML = `
        <div class="gym-mobile-only gm-v2-page">
            <div id="gymWhatsNew">

                

                <section class="gwn-hero">

                    <div class="gwn-hero-top">
                        <span class="gwn-spark">✧</span>
                        <span class="gwn-badge">
                            Latest Release
                        </span>
                    </div>

                    <h2>A better GYM OS.</h2>

                    <p>Discover what's new in your workspace.</p>

                    <span class="gwn-version">
                        Version 1.0
                    </span>

                </section>

                <h3 class="gwn-label">NEW FEATURES</h3>

                ${[
                    [
                        "sparkles",
                        "Redesigned Dashboard",
                        "A fresh and modern glass interface."
                    ],
                    [
                        "users",
                        "Team Management",
                        "Manage trainers and their permissions."
                    ],
                    [
                        "shield",
                        "Change Password",
                        "Manage devices and review activity."
                    ],
                    [
                        "device",
                        "Install GYM OS",
                        "Access GYM OS from your home screen."
                    ]
                ].map(item => `
                    <article class="gwn-card">

                        <div class="gwn-icon">
                            ${accountIcon(item[0])}
                        </div>

                        <div class="gwn-card-text">
                            <h4>${item[1]}</h4>
                            <p>${item[2]}</p>
                        </div>

                    </article>
                `).join("")}

                <h3 class="gwn-label">IMPROVEMENTS</h3>

                <article class="gwn-card">
                    <div class="gwn-icon">✓</div>
                    <div class="gwn-card-text">
                        <h4>Improved Experience</h4>
                        <p>Updated layouts and mobile responsiveness.</p>
                    </div>
                </article>

                <h3 class="gwn-label">VERSION HISTORY</h3>

                <details class="gwn-history">
                    <summary>Version 1.0</summary>
                    <p>
                        Dashboard, membership management,
                        payments, reports and team management.
                    </p>
                </details>

                <h3 class="gwn-label">COMING NEXT</h3>

                <article class="gwn-card">
                    <div class="gwn-icon">
                        ${accountIcon("message")}
                    </div>
                    <div class="gwn-card-text">
                        <h4>Feedback & Support</h4>
                        <p>More powerful tools for your workspace.</p>
                    </div>
                </article>

                <footer class="gwn-footer">
                    GYM OS
                </footer>

            </div>
        </div>
    `;

    
    const crumb = document.getElementById("crumb");

    if (crumb) {
        crumb.textContent = "What's New";
    }

}

/* ACCOUNT ACTIONS */

document.querySelectorAll("[data-ga-action]")
    .forEach(button => {

        button.onclick = async () => {

            const action = button.dataset.gaAction;
            if (action === "security") {
    go("Account Security");
    return;
}
            if (action === "activity") {
    go("Activity Logs");
    return;
}
            if (action === "devices") {

    go("Active Devices");

    return;

}
            if (action === "manage-team") {

    go("Manage Team");

    return;

}
            if (action === "permissions") {

    go("Roles & Permissions");

    return;

}
            if (action === "join-gym") {

    go("Join a Gym");

    return;

}
if (action === "share-dashboard") {

    go("Share Dashboard");

    return;

}
            /* SHARE PUBLIC APP LINK */

            if (action === "share-app") {

                const url =
                    "https://tight-truth-8605.aryandhiman6395.workers.dev/";

                try {

                    if (navigator.share) {

                        await navigator.share({

                            title: "GYM OS",

                            text: "Manage your gym with GYM OS.",

                            url: url

                        });

                    } else if (navigator.clipboard) {

                        await navigator.clipboard.writeText(url);

                        alert("GYM OS link copied!");

                    } else {

                        prompt("Copy GYM OS link:", url);

                    }

                } catch (error) {

                    if (error.name !== "AbortError") {

                        prompt("Copy GYM OS link:", url);

                    }

                }

                return;

            }
           
          if (action === "updates") {
    go("What's New");
    return;
}
            /* FEATURES TO BE CONNECTED NEXT */

            const title = button
                .querySelector(".ga-item-info strong")
                .textContent;

            alert(title + " — Coming soon.");

        };

    });

        const crumb = document.getElementById("crumb");

        if (crumb) {
            crumb.textContent = "Account";
        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {
            button.classList.remove("active");
            button.removeAttribute("aria-current");
        });

    }

   const previousRender = render;

render = function (...args) {

   if (mobile.matches && page === "What's New") {

    if (typeof window.renderGymWhatsNew !== "function") {
        mobileAccount();
    }

    window.renderGymWhatsNew();
    return;

}

    if (mobile.matches && page === "Account") {

        mobileAccount();
        return;

    }

    return previousRender.apply(this, args);

};

    mobile.addEventListener("change", () => {

        if (
    !mobile.matches &&
    ["Account", "What's New"].includes(page)
) {
    go("Overview");
}

    });

})();
/* CLEAR MENU HISTORY ON NORMAL NAVIGATION */

/* ==========================================
   GYM OS — UNIVERSAL BACK NAVIGATION
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");
    const app = document.getElementById("app");
    const workspace = document.getElementById("workspace");

    const previousGo = go;

    let goingBack = false;

    gmMenuHistory = [];

    /* CHECK PAYMENT SUBPAGE */

    function recordsOpen() {

        const records = document.getElementById("pcRecords");

        return page === "Payments" &&
            records && !records.hidden;

    }

    /* TRACK PAGE NAVIGATION */

    go = function (nextPage) {

        const currentPage = page;

        if (
            mobile.matches &&
            !workspace.hidden &&
            !goingBack &&
            currentPage !== nextPage
        ) {

            const last = gmMenuHistory[
                gmMenuHistory.length - 1
            ];

            if (
                !last ||
                last.from !== currentPage ||
                last.to !== nextPage
            ) {

                gmMenuHistory.push({
                    from: currentPage,
                    to: nextPage
                });

            }

        }

        if (nextPage === "Overview") {
            gmMenuHistory = [];
        }

        const result = previousGo.apply(this, arguments);

        updateBackButton();

        return result;

    };

    /* MENU NAVIGATION */

    openGymMenuPage = function (nextPage) {

        closeGymMobileMenu();

        go(nextPage);

    };

    /* UNIVERSAL BACK ACTION */

    goBackFromGymMenu = function () {
    /* TRAINER DETAILS BACK NAVIGATION */
const performanceBack =
    document.getElementById("mtPerformanceBack");

if (performanceBack) {

    performanceBack.click();

    return;

}
    const trainerProfile =
        document.getElementById("mtProfile");

    if (
        page === "Manage Team" &&
        trainerProfile &&
        !trainerProfile.hidden
    ) {
        document.getElementById("mtProfileBack")?.click();
        return;
    }
        if (recordsOpen()) {

            document.getElementById("pcBack")?.click();

            return;

        }

        const last = gmMenuHistory[
            gmMenuHistory.length - 1
        ];

        const destination =
            last && last.to === page
                ? last.from
                : "Overview";

        if (last && last.to === page) {
            gmMenuHistory.pop();
        }

        goingBack = true;

        try {

            go(destination);

        } finally {

            goingBack = false;

        }

    };

    /* CREATE BACK BUTTON */

    function updateBackButton() {

        const existing =
            document.getElementById("gmUniversalBack");

        if (
            !mobile.matches ||
            workspace.hidden ||
            page === "Overview" ||
            recordsOpen()
        ) {

            existing?.remove();

            return;

        }

        if (existing) {

            const title = existing.querySelector("strong");

            const displayTitle =
    page === "Manage Team"
        ? "Manage Trainer"
        : page === "Account Security"
            ? "Change Password"
            : page;

if (title.textContent !== displayTitle) {
    title.textContent = displayTitle;
}

            return;

        }

        const bar = document.createElement("div");

        bar.id = "gmUniversalBack";
        bar.className = "gm-universal-back";

        bar.innerHTML = `

            <button type="button"
                class="gm-universal-back-button"
                aria-label="Go back">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <path d="m15 18-6-6 6-6"/>

                </svg>

            </button>

            <strong></strong>

        `;

      bar.querySelector("strong").textContent =
    page === "Manage Team"
        ? "Manage Trainer"
        : page === "Account Security"
            ? "Change Password"
            : page;

        bar.querySelector("button").onclick = () => {

            goBackFromGymMenu();

        };

        app.prepend(bar);

    }

    /* RESTORE BUTTON AFTER PAGE RENDER */

    const observer = new MutationObserver(() => {

        if (workspace.hidden) {
            gmMenuHistory = [];
        }

        updateBackButton();

    });

    observer.observe(workspace, {

        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"]

    });

    mobile.addEventListener("change", () => {

        gmMenuHistory = [];

        updateBackButton();

    });

    updateBackButton();

})();
/* ==========================================
   GYM OS — FROSTED SILVER SHARE DASHBOARD
   DESIGN K
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");

    const icons = {

        mail: `
            <rect x="3" y="5" width="18"
                height="14" rx="3"/>
            <path d="m3 7 9 6 9-6"/>
        `,

        arrow: `
            <path d="M5 12h14m-6-6 6 6-6 6"/>
        `,

        clock: `
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 7v5l3 2"/>
        `,

        check: `
            <circle cx="12" cy="12" r="9"/>
            <path d="m8 12 3 3 5-6"/>
        `,

        expired: `
            <rect x="3" y="5" width="18"
                height="16" rx="3"/>
            <path d="M7 3v4M17 3v4M3 10h18
                m-12 4 6 5m0-5-6 5"/>
        `,

        shield: `
            <path d="M12 22s8-4 8-11V5
                l-8-3-8 3v6c0 7 8 11 8 11z"/>
            <path d="m9 12 2 2 4-4"/>
        `,

        filter: `
            <path d="M4 6h16M7 12h10M10 18h4"/>
        `,

        refresh: `
            <path d="M20 7v5h-5"/>
            <path d="M20 12a8 8 0 1 0-2 5"/>
        `,

        more: `
            <circle cx="12" cy="5" r="1"/>
            <circle cx="12" cy="12" r="1"/>
            <circle cx="12" cy="19" r="1"/>
        `

    };

    function icon(name) {

        return `
            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">

                ${icons[name] || icons.mail}

            </svg>
        `;

    }

    function mobileShareDashboard() {

    const app = document.getElementById("app");

    const session = captureSettingsSession();

    app.innerHTML = `
<div id="gkSharePage"
     class="gym-mobile-only gm-v2-page gs-new">

    <p class="gs-description">
        Share your gym dashboard with trainers
        to give controlled access.
    </p>

    <section class="gs-hero">

        <div class="gs-hero-title">
            <h3>Your Gym Dashboard Link</h3>
            <p>Share your Gym ID with trainers.</p>
        </div>

        <div class="gs-code">
            <strong id="giGymId">Loading...</strong>
        </div>

        <div class="gs-actions">

    <button id="gsRegenerate" type="button">
        View
    </button>

    <button id="giCopy" type="button" disabled>
        <span>Share</span>
    </button>

</div>

        <small id="giMessage" role="status"></small>

    </section>

    <div class="gs-stats">

        <button type="button" id="gsShared">
            <svg viewBox="0 0 24 24">
                <circle cx="9" cy="7" r="4"/>
                <path d="M2 21v-3a7 7 0 0 1 14 0v3
                M17 3a4 4 0 0 1 0 8
                M22 21v-3a6 6 0 0 0-4-6"/>
            </svg>
            <strong id="gsSharedCount">—</strong>
            <small>Shared With</small>
        </button>

        <button type="button" id="gsActive">
            <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9"/>
                <path d="m8 12 3 3 5-6"/>
            </svg>
            <strong id="gsActiveCount">—</strong>
            <small>Active Access</small>
        </button>

        <button type="button" id="gsPending">
            <svg viewBox="0 0 24 24">
                <path d="M6 3h12M6 21h12
                M7 3v4l5 5-5 5v4
                M17 3v4l-5 5 5 5v4"/>
            </svg>
            <strong id="gsPendingCount">—</strong>
            <small>Pending</small>
        </button>

    </div>

    <section class="gs-panel" id="gsRequestsPanel">

        <div class="gs-heading">
            <h3>Join Requests</h3>

            <button id="giRefresh" type="button"
                    aria-label="Refresh requests">
                ↻
            </button>
        </div>

        <div id="giJoinRequests">
            <div class="gi-empty">
                Loading requests...
            </div>
        </div>

    </section>

    <section class="gs-panel" id="gsRecentPanel">

        <div class="gs-heading">
            <h3>Recent Shares</h3>
        </div>

        <div id="giConnectedTrainers">
            <div class="gi-empty">
                Loading trainers...
            </div>
        </div>

    </section>

</div>
`;

    const root = document.getElementById("gkSharePage");
    /* SHARE DASHBOARD — FINAL LIST DESIGN */

const shareFinalRows = [
    {
        countId: "gsSharedCount",
        title: "Shared With",
        description: "Trainers connected to your gym"
    },
    {
        countId: "gsActiveCount",
        title: "Active Access",
        description: "Trainers with access right now"
    },
    {
        countId: "gsPendingCount",
        title: "Pending",
        description: "Join requests waiting for approval"
    }
];

shareFinalRows.forEach(item => {

    const count = root.querySelector("#" + item.countId);
    if (!count) return;

    const button = count.closest("button");
    if (!button) return;

    const svg = button.querySelector("svg");
    if (!svg) return;

    button.parentElement.classList.add("gs-final-list");
    button.classList.add("gs-final-row");

    const icon = document.createElement("span");
    icon.className = "gs-final-icon";
    icon.appendChild(svg);

    const text = document.createElement("span");
    text.className = "gs-final-text";

    text.innerHTML = `
        <span class="gs-final-title">${item.title}</span>
        <span class="gs-final-desc">${item.description}</span>
    `;

    count.classList.add("gs-final-count");

    const arrow = document.createElement("span");
    arrow.className = "gs-final-arrow";

    arrow.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2.2"
             stroke-linecap="round"
             stroke-linejoin="round">
            <path d="m9 6 6 6-6 6"/>
        </svg>
    `;

    button.replaceChildren(icon, text, count, arrow);

});

    const idText = root.querySelector("#giGymId");

    const copyButton = root.querySelector("#giCopy");

    const message = root.querySelector("#giMessage");

    let gymId = "";
/* GYM OS — GYM ID PRIVACY */

const viewButton = root.querySelector("#gsRegenerate");

let gymIdVisible = false;

idText.classList.add("gs-id-blurred");

viewButton.onclick = () => {

    if (!valid() || !gymId) return;

    gymIdVisible = !gymIdVisible;

    idText.classList.toggle(
        "gs-id-blurred",
        !gymIdVisible
    );

    viewButton.textContent =
        gymIdVisible ? "Hide" : "View";

};
    function valid() {

        return root.isConnected &&
            page === "Share Dashboard" &&
            isSettingsSessionValid(session);

    }

    async function loadGymId(result) {

    if (!valid()) return;

    if (!result?.success || !result.gymId) {

        idText.textContent = "Unavailable";
        copyButton.disabled = true;

        return;

    }

    gymId = result.gymId;

    idText.textContent = gymId;

    copyButton.disabled = false;

}

   copyButton.onclick = async () => {

    if (!gymId || !valid()) return;

    const shareText =
        "Join my gym on GYM OS.\n\n" +
        "Gym ID: " + gymId;

    try {

        if (navigator.share) {

            await navigator.share({
                title: "Join my gym",
                text: shareText
            });

        } else {

            await navigator.clipboard.writeText(
                shareText
            );

            if (valid()) {
                message.textContent =
                    "Gym ID copied for sharing.";
            }

        }

    } catch (error) {

        if (error.name === "AbortError") return;

        if (valid()) {
            prompt("Share your Gym ID:", gymId);
        }

    }

};


    /* HEADER AND NAVIGATION */

    const crumb = document.getElementById("crumb");

    if (crumb) crumb.textContent = "Share Dashboard";

    document.querySelectorAll(
        "#gymMobileNav button, #nav button"
    ).forEach(button => {

        button.classList.remove("active");

        button.removeAttribute("aria-current");

    });
/* ==========================================
   LOAD AND MANAGE TRAINER REQUESTS
========================================== */

const requestsList =
    root.querySelector("#giJoinRequests");

const trainersList =
    root.querySelector("#giConnectedTrainers");

const refreshButton =
    root.querySelector("#giRefresh");
if (refreshButton) {
    refreshButton.style.setProperty(
        "display",
        "none",
        "important"
    );
}
let teamWorking = false;
/* SHARE DASHBOARD — INFORMATION PAGES */

let gsRecords = [];
let gsCurrentView = "";

const gsDetail = document.createElement("section");

gsDetail.id = "gsInformationPage";
gsDetail.hidden = true;

root.append(gsDetail);

const gsMainSections = Array.from(root.children)
    .filter(el => el !== gsDetail);

function gsOpenInformation(type) {

    if (!valid()) return;

    gsCurrentView = type;
root.classList.add("gs-subpage-open");
    const titles = {
        shared: "Shared With",
        active: "Active Access",
        pending: "Pending Requests"
    };

    const subtitles = {
        shared: "Total connected trainers",
        active: "Trainers with active access",
        pending: "Awaiting approval"
    };
const shareCrumb = document.getElementById("crumb");

if (shareCrumb) {
    shareCrumb.textContent = titles[type];
}
    const records = gsRecords.filter(record => {

        if (type === "shared") {
            return ["approved", "suspended"]
                .includes(record.status);
        }

        if (type === "active") {
            return record.status === "approved";
        }

        return record.status === "pending";

    });

    gsMainSections.forEach(el => {
        el.hidden = true;
    });

    gsDetail.hidden = false;

    const gsIcons = {

    shared: `
        <circle cx="9" cy="8" r="3"/>
        <path d="M3 20v-2a6 6 0 0 1 12 0v2"/>
        <path d="M16 5a3 3 0 0 1 0 6"/>
        <path d="M17 14a5 5 0 0 1 4 5v1"/>
    `,

    active: `
        <path d="M12 3 21 7v5c0 5-4 8-9 10
                 -5-2-9-5-9-10V7z"/>
        <path d="m8 12 3 3 5-6"/>
    `,

    pending: `
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 7v5l4 2"/>
    `

};

gsDetail.dataset.view = type;

gsDetail.innerHTML = `

    <button type="button" class="gs-info-back">
        <span>
            <svg viewBox="0 0 24 24">
                <path d="m15 6-6 6 6 6"/>
            </svg>
        </span>
        ${titles[type]}
    </button>

    <div class="gs-info-summary">

        <div class="gs-summary-content">
            <strong>${records.length}</strong>
            <span>${subtitles[type]}</span>
        </div>

        <div class="gs-summary-icon">
            <svg viewBox="0 0 24 24">
                ${gsIcons[type]}
            </svg>
        </div>

    </div>

    <div class="gs-info-section-head">

        <h3 class="gs-info-heading">
            ${type === "pending" ? "Join Requests" : "Trainers"}
        </h3>

        <span class="gs-info-count">
            ${records.length}
            ${type === "pending" ? "Requests" : "Trainers"}
        </span>

    </div>

    <div class="gs-info-list"></div>

    <small class="gs-info-message" role="status"></small>

`;

    const list = gsDetail.querySelector(".gs-info-list");

    if (!records.length) {

        list.innerHTML = `

    <div class="gs-premium-empty">

        <div class="gs-empty-icon">
            <svg viewBox="0 0 24 24">
                <path d="M4 4h16l3 10v6H1v-6z"/>
                <path d="M1 14h6l2 3h6l2-3h6"/>
            </svg>
        </div>

        <strong>
            ${type === "pending"
                ? "No pending requests"
                : "No trainers found"}
        </strong>

        <p>
            ${type === "pending"
                ? "New trainer requests will appear here."
                : "Connected trainers will appear here."}
        </p>

    </div>

`;

    } else {

        records.forEach(record => {

            list.append(
                createTeamRow(
                    record,
                    type !== "pending"
                )
            );

        });

    }

    function gsCloseInformation() {

    gsCurrentView = "";

    root.classList.remove("gs-subpage-open");

    gsDetail.hidden = true;

    gsMainSections.forEach(el => {
        el.hidden = false;
    });

    root.querySelector("#gsRecentPanel").hidden = true;

    const shareCrumb = document.getElementById("crumb");

    if (shareCrumb) {
        shareCrumb.textContent = "Share Dashboard";
    }

    window.scrollTo(0, 0);

}

gsDetail.querySelector(".gs-info-back").onclick =
    gsCloseInformation;
    
    /* RESET SUBPAGE SCROLL POSITION */

requestAnimationFrame(() => {

    let parent = root;

    while (parent) {

        parent.scrollTop = 0;

        parent = parent.parentElement;

    }

    window.scrollTo(0, 0);

});

    /* SHARE SUBPAGE — INDIVIDUAL HEADER */

const detailBack = gsDetail.querySelector(".gs-info-back");

if (detailBack) {

    detailBack.style.setProperty(
        "display",
        "flex",
        "important"
    );

    detailBack.setAttribute(
        "aria-label",
        "Back to Share Dashboard"
    );

}

}

root.querySelector("#gsShared").onclick = () => {
    gsOpenInformation("shared");
};

root.querySelector("#gsActive").onclick = () => {
    gsOpenInformation("active");
};

root.querySelector("#gsPending").onclick = () => {
    gsOpenInformation("pending");
};

root.querySelector("#gsRecentPanel").hidden = true;
/* EMPTY STATE */

function teamEmpty(container, text) {

    const empty = document.createElement("div");

    empty.className = "gi-empty";

    empty.textContent = text;

    container.replaceChildren(empty);

}


/* APPROVE / REJECT / REMOVE */

/* GYM OS — REMOVE ACCESS CONFIRMATION */

function gsConfirmRemove(name) {

    return new Promise(resolve => {

        if (document.getElementById("gsRemoveDialog")) {
            resolve(false);
            return;
        }

        const dialog = document.createElement("dialog");

        dialog.id = "gsRemoveDialog";

        dialog.setAttribute(
            "aria-labelledby",
            "gsRemoveTitle"
        );

        dialog.innerHTML = `

            <div class="gs-remove-icon">

                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.7"
                     stroke-linecap="round">

                    <circle cx="9" cy="7" r="4"/>
                    <path d="M2 21v-3a7 7 0 0 1 14 0v3"/>
                    <path d="M16 10h6"/>

                </svg>

            </div>

            <h2 id="gsRemoveTitle">Remove Access?</h2>

            <p class="gs-remove-description">
                Are you sure you want to remove
                dashboard access for
                <strong id="gsRemoveName"></strong>?
            </p>

            <div class="gs-remove-warning">

                This trainer will no longer have
                access to your gym dashboard.

            </div>

            <div class="gs-remove-actions">

                <button type="button"
                        id="gsRemoveCancel"
                        autofocus>
                    Cancel
                </button>

                <button type="button"
                        id="gsRemoveConfirm">
                    Remove
                </button>

            </div>

        `;

        dialog.querySelector("#gsRemoveName")
            .textContent = name || "this trainer";

        document.body.appendChild(dialog);

        dialog.addEventListener("close", () => {

            const confirmed =
                dialog.returnValue === "remove";

            dialog.remove();

            resolve(confirmed);

        }, { once: true });

        dialog.querySelector("#gsRemoveCancel")
            .onclick = () => dialog.close("cancel");

        dialog.querySelector("#gsRemoveConfirm")
            .onclick = () => dialog.close("remove");

        dialog.addEventListener("cancel", event => {

            event.preventDefault();

            dialog.close("cancel");

        });

        dialog.showModal();

    });

}

async function updateTrainer(record, action) {

    if (!valid() || teamWorking) return;

    const confirmation = {

        approve:
            "Approve " + record.name + " as a trainer?",

        reject:
            "Reject this join request?",

        revoke:
            "Remove access for " + record.name + "?"

    }[action];

  const confirmed = action === "revoke"
    ? await gsConfirmRemove(record.name)
    : confirm(confirmation);

if (!confirmed || !valid() || teamWorking) return;

    if (!valid()) return;

    teamWorking = true;

    root.querySelectorAll("[data-team-action]")
        .forEach(button => {

            button.disabled = true;

        });

    try {

        const result = await secureRequest(

            "/api/team/requests/" +
            encodeURIComponent(record.id),

            "PATCH",

            { action }

        );

        if (!valid()) return;

        if (!result.success) {

            throw new Error("Unable to update request.");

        }

        message.textContent = {

            approve: "Trainer approved successfully.",

            reject: "Join request rejected.",

            revoke: "Trainer access removed."

        }[action];

       await loadTeam(true);

    } catch (error) {

        if (!valid()) return;

        message.textContent = error.message;

        await loadTeam(true);

    } finally {

        teamWorking = false;

        if (valid()) {

            root.querySelectorAll("[data-team-action]")
                .forEach(button => {

                    button.disabled = false;

                });

        }

    }

}


/* CREATE TRAINER ROW */

function createTeamRow(record, connected = false) {

    /* PREMIUM TRAINER CARD — DESIGN 2 */

if (connected && gsCurrentView &&
    ["shared", "active"].includes(gsCurrentView)) {

    const card = document.createElement("div");
    card.className = "gs-v2-trainer";

    const avatar = document.createElement("div");
    avatar.className = "gs-v2-avatar";

    avatar.textContent = (record.name || "Trainer")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();

    const info = document.createElement("div");
    info.className = "gs-v2-info";

    const name = document.createElement("strong");
    name.textContent = record.name || "Trainer";

    const status = document.createElement("span");
    status.className = "gs-v2-status";

    status.dataset.status = record.status;

    status.textContent =
        record.status === "approved"
            ? "Approved"
            : "Suspended";

   info.append(name);

if (gsCurrentView !== "shared") {
    info.append(status);
}

    const remove = document.createElement("button");

    remove.type = "button";
    remove.className = "gs-v2-remove";
    remove.textContent = "Remove";
    remove.dataset.teamAction = "revoke";

    remove.title = record.email || record.name || "Trainer";

    remove.onclick = () => {
        updateTrainer(record, "revoke");
    };

    card.append(avatar, info);

if (gsCurrentView === "shared") {

    card.style.setProperty(
        "grid-template-columns",
        "42px minmax(0, 1fr)",
        "important"
    );

} else {

    card.append(remove);

}

    return card;
}

    const row = document.createElement("div");

    row.className = "gi-team-record";

    const header = document.createElement("div");

    header.className = "gi-team-header";

    const info = document.createElement("div");

    info.className = "gi-team-info";

    const name = document.createElement("strong");

    name.textContent = record.name || "Trainer";

    const email = document.createElement("small");

    email.textContent = record.email || "";

    info.append(name, email);

    const status = document.createElement("span");

    status.className =

    "gi-team-status " +

    (
        record.status === "suspended"

            ? "suspended"

            : connected

                ? "approved"

                : "pending"
    );


status.textContent = ({

    approved: "Approved",

    suspended: "Suspended",

    pending: "Pending"

})[record.status] || "Unavailable";

    header.append(info, status);

    row.append(header);


    /* ACTION BUTTONS */

    const actions = document.createElement("div");

    actions.className = "gi-team-actions";

    if (connected) {

        const remove = document.createElement("button");

        remove.type = "button";

        remove.className = "gi-remove";

        remove.dataset.teamAction = "revoke";

        remove.textContent = "Remove";

        remove.onclick = () => {

            updateTrainer(record, "revoke");

        };

        actions.append(remove);

    } else {

        const reject = document.createElement("button");

        reject.type = "button";

        reject.className = "gi-reject";

        reject.dataset.teamAction = "reject";

        reject.textContent = "Reject";

        reject.onclick = () => {

            updateTrainer(record, "reject");

        };


        const approve = document.createElement("button");

        approve.type = "button";

        approve.className = "gi-approve";

        approve.dataset.teamAction = "approve";

        approve.textContent = "Approve";

        approve.onclick = () => {

            updateTrainer(record, "approve");

        };

        actions.append(reject, approve);

    }

    row.append(actions);

    return row;

}


/* FETCH TEAM RECORDS */

let teamLoading = false;

async function loadTeam(force = false) {

    if (!valid() || teamLoading) return;

    teamLoading = true;

    refreshButton.disabled = true;

    refreshButton.textContent = "Loading...";

    try {

        const result = await gymShareRequest(
    "/api/team/share-dashboard",
    force
);

if (!valid()) return;

if (
    !result.success ||
    !Array.isArray(result.requests)
) {
    throw new Error("Unable to load Share Dashboard.");
}

await loadGymId(result);

        const records = result.requests || [];
        gsRecords = records;

        const pending = records.filter(
            record => record.status === "pending"
        );

        const approved = records.filter(

    record =>

        ["approved", "suspended"]
            .includes(record.status)

);
/* SHARE DASHBOARD — LIVE STATISTICS */

const sharedCount = root.querySelector("#gsSharedCount");
const activeCount = root.querySelector("#gsActiveCount");
const pendingCount = root.querySelector("#gsPendingCount");

if (sharedCount) {
    sharedCount.textContent = approved.length;
}

if (activeCount) {
    activeCount.textContent = approved.filter(
        record => record.status === "approved"
    ).length;
}

if (pendingCount) {
    pendingCount.textContent = pending.length;
}

        /* JOIN REQUESTS */

        requestsList.replaceChildren();

        if (!pending.length) {

            teamEmpty(
                requestsList,
                "No pending requests"
            );

        } else {

            pending.forEach(record => {

                requestsList.append(
                    createTeamRow(record)
                );

            });

        }


        /* CONNECTED TRAINERS */

        trainersList.replaceChildren();

        if (!approved.length) {

            teamEmpty(
                trainersList,
                "No connected trainers"
            );

        } else {

            approved.forEach(record => {

                trainersList.append(
                    createTeamRow(record, true)
                );

            });

        }
     if (gsCurrentView) {
    gsOpenInformation(gsCurrentView);
}   

    } catch (error) {

        if (!valid()) return;

        teamEmpty(
            requestsList,
            "Unable to load requests. Tap Refresh."
        );

        teamEmpty(
            trainersList,
            "Unable to load trainers."
        );

    } finally {

        teamLoading = false;

        if (valid()) {

            refreshButton.disabled = false;

           refreshButton.innerHTML = icon("refresh");

        }

    }

}

refreshButton.onclick = () => {

    if (!teamWorking) loadTeam(true);

};

loadTeam();

}

    /* CONNECT NEW PAGE */

    const previousRender = render;

    render = function (...args) {

        if (
            mobile.matches &&
            page === "Share Dashboard"
        ) {

            mobileShareDashboard();

            return;

        }

        return previousRender.apply(this, args);

    };

    mobile.addEventListener("change", () => {

        if (
            !mobile.matches &&
            page === "Share Dashboard"
        ) {

            go("Overview");

        }

    });

})();
/* ==========================================
   GYM OS — JOIN A GYM INTERFACE
========================================== */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function mobileJoinGym() {

        const session = captureSettingsSession();

        document.getElementById("app").innerHTML = `

            <div id="gjPage"
                class="gym-mobile-only gm-v2-page">
                <!-- JOIN GYM PREMIUM BANNER -->

<div class="gj-premium-banner">

    <div class="gj-banner-content">

        <h2>Join a Gym</h2>

        <p>
            Connect with your gym using a Gym ID
            and request access to its dashboard.
        </p>

    </div>

    <div class="gj-banner-icon">

        <svg viewBox="0 0 64 64"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round">

            <path d="M8 24L14 10H50L56 24"/>
            <path d="M8 24H56"/>
            <path d="M13 25V54H51V25"/>
            <path d="M24 39H40"/>
            <path d="M20 33V45"/>
            <path d="M24 30V48"/>
            <path d="M40 30V48"/>
            <path d="M44 33V45"/>

        </svg>

    </div>

</div>

                <section class="gj-section">

                    <div class="gj-find-heading">

    <div class="gj-heading-icon">

        <svg viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round">

            <path d="M8 3H5A2 2 0 0 0 3 5V8"/>
            <path d="M16 3H19A2 2 0 0 1 21 5V8"/>
            <path d="M3 16V19A2 2 0 0 0 5 21H8"/>
            <path d="M21 16V19A2 2 0 0 1 19 21H16"/>
            <rect x="7" y="8" width="10" height="8" rx="2"/>

        </svg>

    </div>

    <div>
        <h2>Find your gym</h2>
        <p>Enter the Gym ID shared by your gym owner.</p>
    </div>

</div>

                    <form id="gjForm">

                        <label for="gjCode">
                            Gym ID
                        </label>

                        <input
                            id="gjCode"
                            type="text"
                            placeholder="GYM-XXXXXXXX"
                            maxlength="12"
                            autocomplete="off"
                            spellcheck="false"
                            required>

                        <button type="submit"
                            id="gjFind">

                            Find Dashboard

                        </button>

                    </form>

                    <small id="gjMessage"
                        role="status"></small>

                    <div id="gjResult" hidden>

                        <div class="gj-gym-info">

                            <div class="gj-gym-icon">

                                <svg viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.8">

                                    <path d="M3 9v6M7 5v14M17 5v14M21 9v6M7 12h10"/>

                                </svg>

                            </div>

                            <div class="gj-gym-details">

                                <strong id="gjGymName"></strong>

                                <small id="gjOwner"></small>

                                <small id="gjGymCode"></small>

                            </div>

                        </div>

                        <button type="button"
                            id="gjRequest">

                            Request to Join

                        </button>

                    </div>

                </section>

                <section class="gj-section">

                    <div class="gj-heading">

                        <h3>My workspaces</h3>

                        <button type="button"
                            id="gjRefresh">

                            Refresh

                        </button>

                    </div>

                    <div id="gjWorkspaces">

                        <p>Loading workspaces...</p>

                    </div>

                </section>

                <footer class="gj-footer">

                    G Y M &nbsp; O S

                </footer>

            </div>

        `;

        const root = document.getElementById("gjPage");

        const form = root.querySelector("#gjForm");

        const input = root.querySelector("#gjCode");

        const find = root.querySelector("#gjFind");

        const message = root.querySelector("#gjMessage");

        const resultBox = root.querySelector("#gjResult");

        const request = root.querySelector("#gjRequest");

        let selectedGym = null;

        function valid() {

            return root.isConnected &&
                page === "Join a Gym" &&
                isSettingsSessionValid(session);

        }

        input.oninput = () => {

            input.value = input.value.toUpperCase();

            selectedGym = null;

            resultBox.hidden = true;

            message.textContent = "";

        };


        /* LOAD CONNECTED WORKSPACES */

        async function loadWorkspaces() {

            try {

                const result = await secureRequest(
                    "/api/team/my-workspaces"
                );

                if (!valid()) return;

                const list = root.querySelector(
                    "#gjWorkspaces"
                );

                list.replaceChildren();

                const workspaces = result.workspaces || [];

                if (!workspaces.length) {

                    const empty = document.createElement("p");

                    empty.className = "gj-empty";

                    empty.textContent =
                        "No connected workspaces";

                    list.append(empty);

                    return;

                }

                workspaces.forEach(gym => {

                    const row = document.createElement("div");

                    row.className = "gj-record";

                    const info = document.createElement("div");

                    const name = document.createElement("strong");

                    name.textContent = gym.name;

                    const code = document.createElement("small");

                    code.textContent = gym.code;

                    info.append(name, code);

                    const status = document.createElement("span");

                    status.className = "gj-status";

                   status.textContent = ({

    pending: "Pending",

    approved: "Approved",

    suspended: "Suspended",

    rejected: "Rejected",

    revoked: "Removed"

})[gym.status] || "Unavailable";


status.classList.toggle(

    "suspended",

    gym.status === "suspended"

);
                    status.classList.toggle(
                        "approved",
                        gym.status === "approved"
                    );

                    row.append(info, status);

if (gym.status === "approved") {

    const openButton = document.createElement("button");

    openButton.type = "button";

    openButton.className = "gj-open-workspace";

    openButton.textContent = "Open Dashboard";

    openButton.onclick = () => {

        if (!valid()) return;

        openTrainerWorkspace(gym.code);

    };

    const wrapper = document.createElement("div");

    wrapper.className = "gj-workspace-wrapper";

    wrapper.append(row, openButton);

    list.append(wrapper);

} else if (gym.status === "suspended") {

    const wrapper = document.createElement("div");

    wrapper.className = "gj-workspace-wrapper";

    const notice = document.createElement("p");

    notice.className = "gj-suspended-notice";

    notice.textContent =

        "Your dashboard access is temporarily suspended. Contact your gym owner.";

    wrapper.append(row, notice);

    list.append(wrapper);

} else {

    list.append(row);

}
                });

            } catch {

                if (!valid()) return;

                root.querySelector("#gjWorkspaces")
                    .textContent =
                    "Unable to load workspaces.";

            }

        }


        /* FIND DASHBOARD */

        form.onsubmit = async event => {

            event.preventDefault();

            if (!valid() || find.disabled) return;

            const code = input.value.trim().toUpperCase();

            if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

                message.textContent = "Enter a valid Gym ID.";

                return;

            }

            find.disabled = true;

            find.textContent = "Finding...";

            selectedGym = null;

            resultBox.hidden = true;

            message.textContent = "";

            try {

                const result = await secureRequest(
                    "/api/team/find/" +
                    encodeURIComponent(code)
                );

                if (!valid() || input.value.trim() !== code) {
                    return;
                }

                if (!result.found) {

                    message.textContent = result.ownGym
                        ? "This is your own gym."
                        : "Gym not found.";

                    return;

                }

                selectedGym = result.gym;

                root.querySelector("#gjGymName")
                    .textContent = selectedGym.name;

                root.querySelector("#gjOwner")
                    .textContent =
                    "Owner: " + selectedGym.ownerName;

                root.querySelector("#gjGymCode")
                    .textContent = selectedGym.code;

                request.disabled = false;

                request.textContent = "Request to Join";

                resultBox.hidden = false;

            } catch {

                if (valid()) {

                    message.textContent =
                        "Unable to find dashboard. Try again.";

                }

            } finally {

                if (valid()) {

                    find.disabled = false;

                    find.textContent = "Find Dashboard";

                }

            }

        };


        /* REQUEST TO JOIN */

        request.onclick = async () => {

            if (!selectedGym || !valid() || request.disabled) {
                return;
            }

            const code = selectedGym.code;

            request.disabled = true;

            request.textContent = "Sending...";

            try {

                const result = await secureRequest(
                    "/api/team/join",
                    "POST",
                    { code }
                );

                if (!valid()) return;

                if (!result.success) {

                    throw new Error("Request failed.");

                }

                if (selectedGym?.code === code) {

                    request.textContent = ({
                        pending: "Approval Pending",
                        approved: "Already Approved",
                        rejected: "Request Rejected",
                        revoked: "Access Removed"
                    })[result.status] || "Request recorded";

                }

                await loadWorkspaces();

            } catch {

                if (!valid()) return;

                request.disabled = false;

                request.textContent = "Request to Join";

                message.textContent =
                    "Unable to send request. Try again.";

            }

        };

        root.querySelector("#gjRefresh").onclick =
            loadWorkspaces;

        const crumb = document.getElementById("crumb");

        if (crumb) crumb.textContent = "Join a Gym";

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");

            button.removeAttribute("aria-current");

        });

        loadWorkspaces();

    }


    /* CONNECT JOIN GYM PAGE */

    const previousRender = render;

    render = function (...args) {

        if (mobile.matches && page === "Join a Gym") {

            mobileJoinGym();

            return;

        }

        return previousRender.apply(this, args);

    };

    mobile.addEventListener("change", () => {

        if (!mobile.matches && page === "Join a Gym") {

            go("Overview");

        }

    });

})();
/* ==========================================
   GYM OS — TRAINER WORKSPACE ENGINE
========================================== */

(function () {

    let trainerSession = null;

    let trainerTimer = null;

    let trainerGeneration = 0;

    let trainerLoading = false;

    let trainerPage = "Overview";

    let trainerSearch = "";


    /* SECURITY SESSION CHECK */

   function trainerSessionValid(session) {

    return Boolean(

        session &&

        trainerSession === session &&

        session.generation === trainerGeneration &&

        firebaseAuth?.currentUser?.uid === session.uid &&

        firebaseAuth.currentUser.emailVerified &&

        sessionGeneration === session.authGeneration &&

        (
            session.direct

                ? isDirectTrainerSession(session.code)

                : activeUID === session.uid &&
                  !workspace.hidden
        )

    );

}
    /* CLOSE TRAINER WORKSPACE */

    window.closeTrainerWorkspace = function () {

        trainerGeneration++;

        trainerSession = null;

        trainerLoading = false;

        clearInterval(trainerTimer);

        trainerTimer = null;

        const screen = document.getElementById(
            "gtWorkspace"
        );

        if (screen?.open) {

            screen.close();

        }

        screen?.remove();

    };


    /* OPEN APPROVED WORKSPACE */

    window.openTrainerWorkspace = async function (
    code,
    direct = false
) {

    if (direct) {

        if (!isDirectTrainerSession(code)) return;

    } else {

        if (
            !activeUID ||
            busy ||
            authWorking ||
            workspace.hidden
        ) return;

    }

    closeTrainerWorkspace();

    const session = {

        direct,

        uid: direct
            ? firebaseAuth.currentUser.uid
            : activeUID,

            authGeneration: sessionGeneration,

            generation: trainerGeneration,

            code,

            gym: null,

            members: []

        };

        trainerSession = session;

        trainerPage = "Overview";

        trainerSearch = "";
        trainerReportMonth = "";
        const screen = document.createElement("dialog");

        screen.id = "gtWorkspace";

        screen.innerHTML = `

            <div class="gt-loading">

                <div class="gt-spinner"></div>

                <strong>Opening dashboard...</strong>

                <button type="button"
                    id="gtCancel">

                    Cancel

                </button>

            </div>

        `;

        document.body.append(screen);

        screen.addEventListener("cancel", event => {

            event.preventDefault();

            closeTrainerWorkspace();

        });

        /* SHOW DASHBOARD ONLY WHEN READY */

if (!direct) {
    screen.showModal();
}

screen.querySelector("#gtCancel").onclick =
    closeTrainerWorkspace;

await refreshTrainerWorkspace(true);

if (!trainerSessionValid(session)) return;

if (direct && screen.isConnected && !screen.open) {
    screen.showModal();
}

        trainerTimer = setInterval(() => {

            refreshTrainerWorkspace();

        }, 10000);

    };


    /* FETCH PERMITTED GYM DATA */

    async function refreshTrainerWorkspace(initial = false) {

        const session = trainerSession;

        if (!trainerSessionValid(session)) {

            closeTrainerWorkspace();

            return;

        }

        if (trainerLoading) return;

        trainerLoading = true;

        try {

            const result = await secureRequest(

                "/api/team/workspace/" +

                encodeURIComponent(session.code)

            );

            if (!trainerSessionValid(session)) return;

            if (
                !result.success ||
                result.permissions?.viewMembers !== true ||
                !Array.isArray(result.members)
            ) {

                throw new Error("Access denied.");

            }

          const previous = JSON.stringify([

    session.members,

    session.permissions,

    session.pendingPayments,

    session.qrImage,

    session.financialReport

]);

            session.gym = result.gym;

            session.members = result.members;
            session.permissions = result.permissions || {};
            session.pendingPayments =
    Array.isArray(result.pendingPayments)
        ? result.pendingPayments
        : [];

session.qrImage = result.qrImage || "";
session.financialReport =

    session.permissions.viewRevenue === true

        ? result.financialReport || null

        : null;
if (
    session.permissions.collectPayments !== true
) {

    document.getElementById(
        "gtPaymentEditor"
    )?.remove();

}
            if (initial) {

                renderTrainerWorkspace();

            } else {

                const title = document.getElementById(
                    "gtGymName"
                );

                if (title) {

                    title.textContent = session.gym.name;

                }

             if (
    previous !== JSON.stringify([

        session.members,

        session.permissions,

        session.pendingPayments,

        session.qrImage,

        session.financialReport

    ])
) {

    renderTrainerContent();

}

            }

      } catch (error) {

    if (!trainerSessionValid(session)) return;

    if (session.direct) {

        await handleTrainerAccessLost(

            session.code,

            session.gym?.name || "Gym"

        );

        return;

    }

    closeTrainerWorkspace();

    alert(
        error.message === "Access denied."
            ? "Your access to this gym is unavailable."
            : "Unable to verify gym access. Please reopen the dashboard."
    );

} finally {

            if (trainerSession === session) {

                trainerLoading = false;

            }

        }

    }


    /* TRAINER MAIN INTERFACE */

    function renderTrainerWorkspace() {

        const session = trainerSession;

        if (!trainerSessionValid(session)) return;

        const screen = document.getElementById(
            "gtWorkspace"
        );

        if (!screen) return;

        screen.innerHTML = `

            <header class="gt-header">

                <div class="gt-brand">

                    <div class="gt-logo">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2">

                            <path d="M3 9v6M7 5v14M17 5v14M21 9v6M7 12h10"/>

                        </svg>

                    </div>

                    <div>

                        <strong id="gtGymName"></strong>

                        <small>Trainer workspace</small>

                    </div>

                </div>

                <button type="button"
                    id="gtMenuButton"
                    aria-label="Workspace menu">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2">

                        <path d="M4 6h16M4 12h16M4 18h16"/>

                    </svg>

                </button>

            </header>


            <div id="gtMenu" hidden>

                <strong>Workspace</strong>

                <small id="gtWorkspaceCode"></small>

                <div class="gt-theme-heading">
    APPEARANCE
</div>

<div class="gt-theme-options">

    <button type="button"
        data-gt-theme="default">

        <span class="gt-theme-preview gt-theme-blue"></span>

        Blue App

    </button>

    <button type="button"
        data-gt-theme="black">

        <span class="gt-theme-preview gt-theme-black"></span>

        Black Mode

    </button>

</div>

                <button type="button"
                    id="gtSwitch">

                    Switch to My Workspace

                </button>

                <button type="button"
                    id="gtRefresh">

                    Refresh Dashboard

                </button>

            </div>


            <main id="gtContent"></main>


            <nav class="gt-navigation">

                <button data-gt-page="Overview">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>

                    </svg>

                    <span>Overview</span>

                </button>

                <button data-gt-page="Members">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <circle cx="9" cy="7" r="4"/>

                        <path d="M2 21v-3a7 7 0 0 1 14 0v3M17 3a4 4 0 0 1 0 8M22 21v-3a6 6 0 0 0-4-6"/>

                    </svg>

                    <span>Members</span>

                </button>

                <button data-gt-page="Payments">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <rect x="3" y="5"
                            width="18" height="15" rx="3"/>

                        <path d="M21 11h-6v5h6"/>

                    </svg>

                    <span>Payments</span>

                </button>

                <button data-gt-page="Reports">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <path d="M4 20V12M12 20V4M20 20V8"/>

                    </svg>

                    <span>Reports</span>

                </button>

            </nav>

        `;

        screen.querySelector("#gtGymName")
            .textContent = session.gym.name;

            /* TRAINER APPEARANCE MANAGEMENT */

const trainerThemeKey =
    "gymos_trainer_theme_" + session.uid;

function applyTrainerTheme(theme) {

    theme = theme === "black"
        ? "black"
        : "default";

    screen.dataset.trainerTheme = theme;

    screen.querySelectorAll("[data-gt-theme]")
        .forEach(button => {

            const selected =
                button.dataset.gtTheme === theme;

            button.classList.toggle(
                "selected",
                selected
            );

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );

        });

}

let savedTrainerTheme = "default";

try {

    savedTrainerTheme =
        localStorage.getItem(trainerThemeKey)
        || "default";

} catch (error) {

    console.warn("Trainer theme unavailable.");

}

applyTrainerTheme(savedTrainerTheme);

screen.querySelectorAll("[data-gt-theme]")
    .forEach(button => {

        button.onclick = () => {

            const theme = button.dataset.gtTheme;

            applyTrainerTheme(theme);

            try {

                localStorage.setItem(
                    trainerThemeKey,
                    theme
                );

            } catch (error) {

                console.warn(
                    "Trainer theme could not be saved."
                );

            }

        };

    });

        screen.querySelector("#gtWorkspaceCode")
            .textContent = session.code;

       /* GYM OS — TRAINER SLIDE MENU */

const trainerMenu = screen.querySelector("#gtMenu");
const trainerMenuButton = screen.querySelector("#gtMenuButton");

/* PRESERVE EXISTING THEME AND LOGOUT FUNCTIONS */

const oldSwitch = trainerMenu.querySelector("#gtSwitch");
const oldRefresh = trainerMenu.querySelector("#gtRefresh");
const oldCode = trainerMenu.querySelector("#gtWorkspaceCode");

const themeButtons = Array.from(
    trainerMenu.querySelectorAll("[data-gt-theme]")
);

/* NEW MENU LAYOUT */

trainerMenu.innerHTML = `

    <div class="gtm-header">

        <div class="gtm-brand">
            <strong>GYM OS</strong>
            <small>Trainer workspace</small>
        </div>

        <button type="button" id="gtMenuClose"
            aria-label="Close menu">×</button>

    </div>

    <div class="gtm-list">

        <button type="button" id="gtMenuAccount"
            class="gtm-item">

            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="8" r="4"/>
                <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
            </svg>

            <span>Account</span>
            <b>›</b>

        </button>

        <button type="button" id="gtMenuSettings"
            class="gtm-item">

            <svg viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 2v4M12 18v4M2 12h4
                M18 12h4M5 5l3 3M16 16l3 3
                M5 19l3-3M16 8l3-3"/>
            </svg>

            <span>Settings</span>
            <b>›</b>

        </button>

    </div>

    <div class="gtm-footer"></div>

`;

if (oldSwitch) {
    trainerMenu.querySelector(".gtm-footer")
        .appendChild(oldSwitch);
}

if (oldRefresh) {
    oldRefresh.hidden = true;
    trainerMenu.appendChild(oldRefresh);
}

if (oldCode) {
    oldCode.hidden = true;
    trainerMenu.appendChild(oldCode);
}

/* BACKGROUND OVERLAY */

const menuOverlay = document.createElement("div");

menuOverlay.id = "gtMenuOverlay";
menuOverlay.hidden = true;

screen.appendChild(menuOverlay);

/* APPEARANCE AND ACCOUNT POPUP */

const menuPopup = document.createElement("div");

menuPopup.id = "gtMenuPopup";
menuPopup.hidden = true;

menuPopup.innerHTML = `

    <div class="gtmp-panel">

        <div class="gtmp-header">
            <h2 id="gtmpTitle">Appearance</h2>
            <button type="button" id="gtmpClose"
                aria-label="Close popup">×</button>
        </div>

        <div id="gtmpAppearance">

            <p>Choose your app theme</p>

            <div id="gtmpThemes"></div>

        </div>

        <div id="gtmpAccount" hidden>

            <div class="gtmp-account-card">
                <small>Gym workspace</small>
                <strong id="gtmpGymName"></strong>
            </div>

            <div class="gtmp-account-card">
                <small>Account role</small>
                <strong>Trainer</strong>
            </div>

            <div class="gtmp-account-card">
                <small>Gym ID</small>
                <strong id="gtmpGymCode"></strong>
            </div>

        </div>

    </div>

`;

screen.appendChild(menuPopup);

menuPopup.querySelector("#gtmpGymName")
    .textContent = session.gym.name;

menuPopup.querySelector("#gtmpGymCode")
    .textContent = session.code;

/* OWNER STYLE TRAINER APPEARANCE */

themeButtons.forEach(button => {

    const isBlack =
        button.dataset.gtTheme === "black";

    button.innerHTML = `

        <div class="gt-theme-preview
            ${isBlack ? "gt-preview-black" : "gt-preview-blue"}">

            <div class="gt-preview-header"></div>

            <div class="gt-preview-grid">
                <div></div>
                <div></div>
                <div></div>
                <div></div>
            </div>

            <div class="gt-preview-bottom"></div>

        </div>

        <div class="gt-theme-info">

            <strong>
                ${isBlack ? "Black App" : "Blue App"}
            </strong>

            <small>
                ${isBlack ? "Dark appearance" : "Blue glass appearance"}
            </small>

        </div>

        <span class="gt-theme-radio"></span>

    `;

    menuPopup.querySelector("#gtmpThemes")
        .appendChild(button);

});

/* MENU OPEN / CLOSE */

function setTrainerMenu(open) {

    trainerMenu.hidden = !open;
    menuOverlay.hidden = !open;

    screen.classList.toggle("gt-menu-open", open);

    trainerMenuButton.setAttribute(
        "aria-expanded",
        String(open)
    );

}

function closeTrainerMenuPopup() {

    menuPopup.hidden = true;
    screen.classList.remove("gt-menu-popup-open");

}

trainerMenuButton.onclick = () => {

    closeTrainerMenuPopup();

    setTrainerMenu(trainerMenu.hidden);

};

trainerMenu.querySelector("#gtMenuClose")
    .onclick = () => setTrainerMenu(false);

menuOverlay.onclick = () => setTrainerMenu(false);

/* OPEN ACCOUNT OR APPEARANCE */

function openTrainerMenuPopup(type) {

    setTrainerMenu(false);

    const appearance = type === "appearance";

    menuPopup.querySelector("#gtmpTitle")
        .textContent = appearance
            ? "Appearance"
            : "Account";

    menuPopup.querySelector("#gtmpAppearance")
        .hidden = !appearance;

    menuPopup.querySelector("#gtmpAccount")
        .hidden = appearance;

    menuPopup.hidden = false;

    screen.classList.add("gt-menu-popup-open");

}

trainerMenu.querySelector("#gtMenuAccount")
    .onclick = () => openTrainerMenuPopup("account");

trainerMenu.querySelector("#gtMenuSettings")
    .onclick = () => openTrainerMenuPopup("appearance");

menuPopup.querySelector("#gtmpClose")
    .onclick = closeTrainerMenuPopup;

menuPopup.onclick = event => {

    if (event.target === menuPopup) {
        closeTrainerMenuPopup();
    }

};

/* CLOSE MENU WITH ESCAPE */

screen.addEventListener("keydown", event => {

    if (event.key !== "Escape") return;

    if (!menuPopup.hidden || !trainerMenu.hidden) {

        event.preventDefault();
        event.stopPropagation();

        closeTrainerMenuPopup();
        setTrainerMenu(false);

    }

}, true);

/* INITIAL STATE */

setTrainerMenu(false);

        const switchButton =
    screen.querySelector("#gtSwitch");

if (session.direct) {

    switchButton.textContent = "Logout";

    switchButton.onclick = () => {

        document.getElementById(
            "grsTrainerSignOut"
        )?.click();

    };

} else {

    switchButton.onclick =
        closeTrainerWorkspace;

}

        screen.querySelector("#gtRefresh")
            .onclick = () => {

                refreshTrainerWorkspace();

            };

        screen.querySelectorAll("[data-gt-page]")
            .forEach(button => {

                button.onclick = () => {

                    trainerPage = button.dataset.gtPage;

                    trainerSearch = "";

                    setTrainerMenu(false);
closeTrainerMenuPopup();

renderTrainerContent();
                };

            });

        renderTrainerContent();

    }


    /* PAGE CONTENT */

    /* ==========================================
   TRAINER — OVERVIEW FULL SCREEN POPUP
========================================== */

function openTrainerPagePopup(page) {

    const workspace =
        document.getElementById("gtWorkspace");

    if (!workspace) return;

    if (!["Members", "Payments", "Reports"]
        .includes(page)) return;

    if (!trainerSessionValid(trainerSession)) return;

    workspace.classList.add("gt-page-popup-open");

    trainerPage = page;
    trainerSearch = "";

    renderTrainerContent();

    const header =
        workspace.querySelector(".gt-header");

    if (!header) return;

    workspace.querySelector("#gtPagePopupHeader")
        ?.remove();

    const popupHeader = document.createElement("div");

    popupHeader.id = "gtPagePopupHeader";

    popupHeader.innerHTML = `

        <strong>${page}</strong>

        <button type="button"
            id="gtPagePopupClose"
            aria-label="Close page">

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round">

                <path d="M6 6l12 12M18 6L6 18"/>

            </svg>

        </button>

    `;

    header.after(popupHeader);

    popupHeader.querySelector("#gtPagePopupClose")
        .onclick = closeTrainerPagePopup;

    const content =
        document.getElementById("gtContent");

    if (content) content.scrollTop = 0;

}

function closeTrainerPagePopup() {

    const workspace =
        document.getElementById("gtWorkspace");

    if (!workspace) return;

    workspace.classList.remove("gt-page-popup-open");

    workspace.querySelector("#gtPagePopupHeader")
        ?.remove();

    trainerPage = "Overview";
    trainerSearch = "";

    renderTrainerContent();

    const content =
        document.getElementById("gtContent");

    if (content) content.scrollTop = 0;

}

    function renderTrainerContent() {

        const session = trainerSession;

        if (!trainerSessionValid(session)) return;

        const content = document.getElementById(
            "gtContent"
        );

        if (!content) return;

        document.querySelectorAll("[data-gt-page]")
            .forEach(button => {

                button.classList.toggle(

                    "active",

                    button.dataset.gtPage === trainerPage

                );

            });

        const members = session.members;


        /* OVERVIEW — PREMIUM TRAINER DASHBOARD */

/* TRAINER — CLEAN OVERVIEW DASHBOARD */

if (trainerPage === "Overview") {

    const active = members.filter(m =>
    ["Active", "Expiring"].includes(
        m.membershipStatus
    )
).length;

    const total = members.length;
    const inactive = total - active;

    const percentage = total
        ? Math.round((active / total) * 100)
        : 0;

    const cards = [
        ["Members", "View gym members"],
        ["Payments", "Manage payments"],
        ["Reports", "Track performance"],
        ["Settings", "Manage preferences"]
    ];

    const icons = {
        Members: `<circle cx="9" cy="7" r="3"/>
                  <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M21 21v-3a6 6 0 0 0-4-5"/>`,

        Payments: `<rect x="3" y="5" width="18" height="15" rx="3"/>
                   <path d="M21 11h-6v5h6"/>`,

        Reports: `<path d="M5 20V12M12 20V4M19 20V8"/>`,

        Settings: `<circle cx="12" cy="12" r="4"/>
           <path d="M12 2v4M12 18v4
                    M2 12h4M18 12h4
                    M5 5l3 3M16 16l3 3
                    M5 19l3-3M16 8l3-3"/>`
    };

    content.innerHTML = `

        <div class="gt-final-overview">

            <section class="gt-final-hero">

                <div class="gt-final-main">

                    <div>
                        <small>Membership overview</small>
                        <strong class="gt-final-total">
                            ${total}
                        </strong>
                        <span>Total members</span>
                    </div>

                    <div class="gt-final-ring"
                         style="--progress:${percentage}%">

                        <div class="gt-final-ring-inner">
                            <strong>${percentage}%</strong>
                            <small>Active</small>
                        </div>

                    </div>

                </div>

                <div class="gt-final-stats">

                    <div>
                        <small>● Active</small>
                        <strong>${active}</strong>
                    </div>

                    <div>
                        <small>● Inactive</small>
                        <strong>${inactive}</strong>
                    </div>

                </div>

            </section>

            <div class="gt-final-grid">

                ${cards.map(([name, description]) => `

                    <button type="button"
                            class="gt-final-tile"
                            data-gt-shortcut="${name}">

                        <span class="gt-final-icon">

                            <svg viewBox="0 0 24 24"
                                 fill="none"
                                 stroke="currentColor"
                                 stroke-width="1.8"
                                 stroke-linecap="round"
                                 stroke-linejoin="round">

                                ${icons[name]}

                            </svg>

                        </span>

                        <strong>${name}</strong>
                        <small>${description}</small>

                        <span class="gt-final-arrow">›</span>

                    </button>

                `).join("")}

            </div>

        </div>

    `;

    content.querySelectorAll("[data-gt-shortcut]")
    .forEach(button => {

        button.onclick = () => {

            const page = button.dataset.gtShortcut;

            if (page === "Settings") {

                document.getElementById(
                    "gtMenuSettings"
                )?.click();

                return;
            }

            openTrainerPagePopup(page);

        };

    });

    return;
}

       /* MEMBERS */

if (trainerPage === "Members") {

    const permissions = session.permissions || {};

    const existingSearch =
        content.querySelector("#gtSearch");

    if (existingSearch) {

        const addButton = content.querySelector(
            "#gtAddMember"
        );

        if (addButton) {

            addButton.hidden =
                permissions.addMembers !== true;

        }

        renderTrainerMembers(
            filterTrainerMembers()
        );

        return;

    }

    content.innerHTML = `

        <div class="gt-members-heading">

            <h1>Members</h1>

            <button type="button"
                id="gtAddMember"
                class="gt-action-button">

                + Add Member

            </button>

        </div>

        <input type="search"
            id="gtSearch"
            placeholder="Search members..."
            
            autocomplete="off">

<div id="gtMemberFilters">

    <button type="button" data-filter="all"
        class="selected">
        All (0)
    </button>

    <button type="button" data-filter="active">
        Active (0)
    </button>

    <button type="button" data-filter="inactive">
        Inactive (0)
    </button>

</div>

<div id="gtMemberList"></div>

    `;

    const addButton = content.querySelector(
        "#gtAddMember"
    );

    addButton.hidden =
        permissions.addMembers !== true;

    addButton.onclick = () => {

        openTrainerMemberEditor();

    };

    const search = content.querySelector(
        "#gtSearch"
    );

    search.value = trainerSearch;

    search.oninput = () => {

        trainerSearch = search.value;

        renderTrainerMembers(
            filterTrainerMembers()
        );

    };

    renderTrainerMembers(
        filterTrainerMembers()
    );

    return;

}
/* TRAINER PAYMENTS */

if (
    trainerPage === "Payments" &&
    session.permissions?.collectPayments === true
) {

    renderTrainerPayments(content);

    return;

}
/* TRAINER FINANCIAL REPORTS */

if (
    trainerPage === "Reports" &&
    session.permissions?.viewRevenue === true &&
    session.financialReport
) {

    renderTrainerReports(content);

    return;

}
        /* RESTRICTED PAGES */

        content.innerHTML = `

            <h1>${trainerPage}</h1>

            <div class="gt-restricted">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5">

                    <rect x="4" y="10"
                        width="16" height="12" rx="3"/>

                    <path d="M8 10V6a4 4 0 0 1 8 0v4"/>

                </svg>

                <h2>Restricted access</h2>

                <p>
                    Permission required from gym owner.
                </p>

            </div>

        `;

    }


    /* SEARCH MEMBERS */

    function filterTrainerMembers() {

    const members = trainerSession.members || [];

    const isActive = m =>
        ["Active", "Expiring"].includes(
            m.membershipStatus
        );

    const activeCount = members.filter(isActive).length;
    const inactiveCount = members.length - activeCount;

    const filters = document.getElementById(
        "gtMemberFilters"
    );

    const selected =
        filters?.dataset.selected || "all";

    if (filters) {

        const counts = {
            all: members.length,
            active: activeCount,
            inactive: inactiveCount
        };

        const labels = {
            all: "All",
            active: "Active",
            inactive: "Inactive"
        };

        filters.querySelectorAll("button")
            .forEach(button => {

                const key = button.dataset.filter;

                button.textContent =
                    `${labels[key]} (${counts[key]})`;

                button.classList.toggle(
                    "selected",
                    key === selected
                );

                button.setAttribute(
                    "aria-pressed",
                    String(key === selected)
                );

                button.onclick = () => {

                    filters.dataset.selected = key;

                    renderTrainerMembers(
                        filterTrainerMembers()
                    );

                };

            });

    }

    const term = trainerSearch
        .trim()
        .toLowerCase();

    return members.filter(m => {

        const matchesSearch =
            String(m.name || "")
                .toLowerCase().includes(term) ||
            String(m.phone || "").includes(term);

        const matchesFilter =
            selected === "all" ||
            (selected === "active" && isActive(m)) ||
            (selected === "inactive" && !isActive(m));

        return matchesSearch && matchesFilter;

    });

}


    /* READ-ONLY MEMBER LIST */
/* ==========================================
   TRAINER — OWNER STYLE MEMBER DETAILS
========================================== */

function openTrainerMemberDetails(memberId) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        session.permissions?.viewMembers !== true
    ) return;

    const member = session.members.find(
        m => m.id === memberId
    );

    if (!member) return;

    const screen = document.getElementById("gtWorkspace");

    if (!screen) return;

    screen.querySelector("#gtOwnerDetails")?.remove();

   const memberStatus =
    member.membershipStatus;

const displayStatus =
    ["Active", "Expiring"].includes(memberStatus)
        ? "Active"
        : "Inactive";

    const day = 86400000;

    const start = Date.parse(member.start);
    const end = Date.parse(member.end);

    const duration = Number.isFinite(end - start)
        ? Math.max(1, Math.round((end - start) / day))
        : 30;

    const remaining = Number.isFinite(end)
        ? Math.max(0, Math.ceil((end - Date.now()) / day))
        : 0;

    const percentage = Math.min(
        100,
        Math.round(remaining / duration * 100)
    );

    const overlay = document.createElement("div");

    overlay.id = "gtOwnerDetails";

    overlay.innerHTML = `

        <section class="gtd-panel">

            <div class="gtd-heading">

                <h2>Member Details</h2>

                <button type="button" class="gtd-close">✕</button>

            </div>

            <div class="gtd-profile">

                <div class="gtd-avatar"></div>

                <div class="gtd-person">
                    <strong class="gtd-name"></strong>
                    <small class="gtd-id"></small>
                </div>

                <span class="gtd-member-status"></span>

            </div>

            <div class="gtd-hero">

                <small>Membership</small>

                <strong>${duration} Days</strong>

                <span>${remaining} Days Remaining</span>

                <div class="gtd-progress-row">

                    <div class="gtd-progress">

                        <i style="width:${percentage}%"></i>

                    </div>

                    <b>${percentage}%</b>

                </div>

            </div>

            <div class="gtd-stats">

                <div>
                    <span>Joined</span>
                    <strong class="gtd-start"></strong>
                </div>

                <div>
                    <span>Expiry</span>
                    <strong class="gtd-end"></strong>
                </div>

                <div>
                    <span>Monthly Fee</span>
                    <strong class="gtd-fee"></strong>
                </div>

            </div>

            <div class="gtd-phone">

                <span>Phone</span>

                <strong></strong>

            </div>

            <div class="gtd-actions-section" hidden>

                <h3>Member Actions</h3>

                <div class="gtd-actions"></div>

            </div>

        </section>

    `;

    const find = selector => overlay.querySelector(selector);

    find(".gtd-avatar").textContent =
        String(member.name || "M")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

    find(".gtd-name").textContent = member.name;

    find(".gtd-id").textContent =
        "Member ID: " + member.id;

    const state = find(".gtd-member-status");

    state.textContent = displayStatus;

    state.dataset.state = displayStatus.toLowerCase();

    find(".gtd-start").textContent =
        trainerDetailDate(member.start);

    find(".gtd-end").textContent =
        trainerDetailDate(member.end);

    find(".gtd-fee").textContent =
        member.fee == null
            ? "—"
            : trainerMoney(member.fee);

    find(".gtd-phone strong").textContent =
        member.phone || "—";

    find(".gtd-close").onclick = () => overlay.remove();

    const actions = find(".gtd-actions");

    function addAction(label, callback, danger = false) {

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = label;

        if (danger) button.classList.add("gtd-danger");

        button.onclick = () => {

            if (!trainerSessionValid(session)) return;

            overlay.remove();

            callback();

        };

        actions.append(button);

    }

    if (session.permissions?.editMembers === true) {

        addAction("Edit Member", () => {
            openTrainerMemberEditor(member.id);
        });

    }

    if (session.permissions?.deleteMembers === true) {

        addAction("Delete Member", () => {
            deleteTrainerMember(member.id);
        }, true);

    }

    find(".gtd-actions-section").hidden =
        !actions.children.length;

    screen.append(overlay);

}

    function renderTrainerMembers(members) {

        const list = document.getElementById(
            "gtMemberList"
        );

        if (!list) return;

        list.replaceChildren();

        if (!members.length) {

            const empty = document.createElement("p");

            empty.className = "gt-empty";

            empty.textContent = "No members found.";

            list.append(empty);

            return;

        }

       [...members].sort((a, b) =>
    String(a.name || "").trim().localeCompare(
        String(b.name || "").trim(),
        "en",
        { sensitivity: "base" }
    )
).forEach(m => {

            const row = document.createElement("div");

           row.className = "gt-member gt-owner-member-card";

            const avatar = document.createElement("div");

            avatar.className = "gt-avatar";

           avatar.textContent = String(m.name || "M")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join("")
    .toUpperCase();

            const info = document.createElement("div");

            info.className = "gt-member-info";

            const name = document.createElement("strong");

            name.textContent = m.name;

            const phone = document.createElement("small");

            phone.textContent = m.phone;

            const expiry = document.createElement("small");

            expiry.textContent = "Expiry: " + m.end;

            phone.textContent = "+91 " + String(m.phone || "")
    .replace(/^\+91\s*/, "");

expiry.textContent = "ID: " +
    String(m.id || "")
        .slice(-8)
        .toUpperCase();

info.append(name, phone, expiry);

            const state = document.createElement("span");

           const memberStatus = m.membershipStatus;

const isActive = [
    "Active",
    "Expiring"
].includes(memberStatus);

state.className =
    "gt-status " +
    (isActive ? "active" : "inactive");

state.textContent =
    isActive ? "Active" : "Inactive";
    memberStatus === "Expired"
        ? "Inactive"
        : memberStatus;

            row.append(avatar, info, state);
          if (trainerPage === "Members") {

    const permissions =
        trainerSession.permissions || {};

    const actions = document.createElement("div");

    actions.className = "gt-member-actions";

    if (permissions.editMembers === true) {

        const edit = document.createElement("button");

        edit.type = "button";

        edit.setAttribute("aria-label", "Edit member");

        edit.innerHTML = `

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7">

                <path d="m14 5 5 5M4 20l5-1L21 7l-5-5L4 14z"/>

            </svg>

        `;

        edit.onclick = () => {

            openTrainerMemberEditor(m.id);

        };

        actions.append(edit);

    }

    if (permissions.deleteMembers === true) {

        const remove = document.createElement("button");

        remove.type = "button";

        remove.className = "gt-delete-member";

        remove.setAttribute("aria-label", "Delete member");

        remove.innerHTML = `

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7">

                <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>

            </svg>

        `;

        remove.onclick = () => {

            deleteTrainerMember(m.id);

        };

        actions.append(remove);

    }

    if (actions.children.length) {

        row.append(actions);

    }

}

row.style.cursor = "pointer";

row.addEventListener("click", event => {

    if (event.target.closest("button")) return;

    openTrainerMemberDetails(m.id);

});

            list.append(row);

        });

    }

/* ==========================================
   TRAINER MEMBER EDITOR
========================================== */

let trainerMemberSaving = false;


function openTrainerMemberEditor(memberId = null) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        trainerMemberSaving
    ) return;

    const editing = Boolean(memberId);

    const permission = editing
        ? "editMembers"
        : "addMembers";

    if (
        session.permissions?.[permission] !== true
    ) {

        alert("Permission required.");

        return;

    }

    const member = editing

        ? session.members.find(m => m.id === memberId)

        : null;

    if (editing && !member) return;

    const newMemberId = editing
        ? memberId
        : crypto.randomUUID();

    const screen = document.getElementById(
        "gtWorkspace"
    );

    if (!screen) return;

    screen.querySelector("#gtMemberEditor")?.remove();

    const overlay = document.createElement("div");

    overlay.id = "gtMemberEditor";

    overlay.innerHTML = `

        <form class="gt-editor-panel">

            <div class="gt-editor-heading">

                <h2>
                    ${editing ? "Edit Member" : "Add Member"}
                </h2>

                <button type="button"
                    id="gtEditorClose"
                    aria-label="Close">

                    ✕

                </button>

            </div>

            <label>

                Full Name

                <input name="name"
                    maxlength="100"
                    placeholder="Enter full name"
                    required>

            </label>

            <label>

                Mobile Number

                <input name="phone"
                    type="tel"
                    inputmode="numeric"
                    pattern="[0-9]{10}"
                    maxlength="10"
                    placeholder="Enter mobile number"
                    required>

            </label>

            <label>

                Monthly Membership Fee (₹)

                <input name="fee"
                    type="number"
                    min="0.01"
                    max="1000000"
                    step="any"
                    placeholder="Enter amount"
                    required>

            </label>

            <div class="gt-editor-duration">

                <span>Membership duration</span>

                <strong>30 Days</strong>

            </div>

            <p id="gtEditorMessage"
                role="status">
            </p>

            <button type="submit"
                class="gt-action-button"
                id="gtEditorSave">

                ${editing ? "Save Changes" : "Add Member"}

            </button>

        </form>

    `;

    screen.append(overlay);

    const form = overlay.querySelector("form");

    const saveButton = overlay.querySelector(
        "#gtEditorSave"
    );

    const message = overlay.querySelector(
        "#gtEditorMessage"
    );

    form.elements.name.value = member?.name || "";

    form.elements.phone.value = member?.phone || "";

    form.elements.fee.value = member?.fee || "";


    overlay.querySelector("#gtEditorClose")
        .onclick = () => {

            if (!trainerMemberSaving) {

                overlay.remove();

            }

        };


    form.onsubmit = async event => {

        event.preventDefault();

        if (
            !trainerSessionValid(session) ||
            trainerMemberSaving ||
            session.permissions?.[permission] !== true
        ) return;

        const values = Object.fromEntries(
            new FormData(form)
        );

        const payload = {

            name: values.name.trim(),

            phone: values.phone.trim(),

            fee: Number(values.fee)

        };

        if (editing) {

            payload.expected = {

                name: member.name,

                phone: member.phone,

                fee: Number(member.fee || 0),

                start: member.start,

                end: member.end

            };

        } else {

            payload.memberId = newMemberId;

        }

        trainerMemberSaving = true;

        saveButton.disabled = true;

        saveButton.textContent = "Saving...";

        message.textContent = "";

        try {

            const base =

                "/api/team/workspace/" +

                encodeURIComponent(session.code) +

                "/members";

            const result = await secureRequest(

                editing

                    ? base + "/" +
                        encodeURIComponent(memberId)

                    : base,

                editing ? "PATCH" : "POST",

                payload

            );

            if (!trainerSessionValid(session)) return;

            if (!result.success) {

                throw new Error(
                    "Unable to save member."
                );

            }

            overlay.remove();

            trainerPage = "Members";

            trainerSearch = "";

            await refreshTrainerWorkspace();

            if (trainerSessionValid(session)) {

                renderTrainerContent();

            }

        } catch (error) {

            if (
                trainerSessionValid(session) &&
                overlay.isConnected
            ) {

                message.textContent =

                    error.message ||

                    "Unable to save member.";

            }

        } finally {

            trainerMemberSaving = false;

            if (overlay.isConnected) {

                saveButton.disabled = false;

                saveButton.textContent = editing

                    ? "Save Changes"

                    : "Add Member";

            }

        }

    };

}


/* ==========================================
   TRAINER DELETE MEMBER
========================================== */
/* GYM OS — TRAINER DELETE GLASS POPUP */

function trainerDeletePopup(mode, message) {

    return new Promise(resolve => {

        if (document.getElementById("gtDeleteDialog")) {
            resolve(false);
            return;
        }

        const dialog = document.createElement("dialog");

        dialog.id = "gtDeleteDialog";
        dialog.dataset.mode = mode;

        const isConfirm = mode === "confirm";
        const isSuccess = mode === "success";

        dialog.innerHTML = `

            <div class="gtd-panel">

                <button type="button"
                    class="gtd-close"
                    aria-label="Close">×</button>

                <div class="gtd-icon">

                    ${isSuccess ? `

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2">

                            <circle cx="12" cy="12" r="10"/>
                            <path d="m7 12 3 3 7-7"/>

                        </svg>

                    ` : `

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8">

                            <path d="M3 6h18"/>
                            <path d="M8 6V3h8v3"/>
                            <path d="M5 6l1 15h12l1-15"/>
                            <path d="M10 10v7M14 10v7"/>

                        </svg>

                    `}

                </div>

                <h2 id="gtdTitle"></h2>

                <p id="gtdDescription"></p>

                ${isConfirm ? `

                    <div class="gtd-member-card">

                        <div id="gtdAvatar"></div>

                        <div class="gtd-member-info">
                            <strong id="gtdMemberName"></strong>
                            <small>Gym member</small>
                        </div>

                    </div>

                    <div class="gtd-warning">
                        Confirmed payments will remain in
                        financial reports. Pending fees
                        will be removed.
                        This action cannot be undone.
                    </div>

                ` : ""}

                <button type="button"
                    class="gtd-primary">

                    ${isConfirm ? "Delete Member" : "Done"}

                </button>

                ${isConfirm ? `

                    <button type="button"
                        class="gtd-cancel"
                        autofocus>

                        Cancel

                    </button>

                ` : ""}

            </div>

        `;

        dialog.setAttribute(
            "aria-labelledby", "gtdTitle"
        );

        dialog.querySelector("#gtdTitle").textContent =
            isConfirm
                ? "Delete Member?"
                : isSuccess
                    ? "Member Deleted"
                    : "Unable to Delete";

        dialog.querySelector("#gtdDescription").textContent =
            isConfirm
                ? "Are you sure you want to remove this member?"
                : message;

        if (isConfirm) {

            dialog.querySelector("#gtdMemberName")
                .textContent = message;

            dialog.querySelector("#gtdAvatar")
                .textContent = String(message || "M")
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map(word => word[0])
                    .join("")
                    .toUpperCase();

        }

        let finished = false;

        function finish(value) {

            if (finished) return;

            finished = true;

            dialog.close();
            dialog.remove();

            resolve(value);

        }

        dialog.querySelector(".gtd-primary").onclick =
            () => finish(true);

        dialog.querySelector(".gtd-close").onclick =
            () => finish(false);

        const cancel = dialog.querySelector(".gtd-cancel");

        if (cancel) {
            cancel.onclick = () => finish(false);
        }

        dialog.addEventListener("cancel", event => {

            event.preventDefault();
            finish(false);

        });

        dialog.addEventListener("close", () => {
            finish(false);
        });

        document.body.appendChild(dialog);

        dialog.showModal();

        if (cancel) cancel.focus();

    });

}
async function deleteTrainerMember(memberId) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        trainerMemberSaving ||
        session.permissions?.deleteMembers !== true
    ) return;

    const member = session.members.find(

        m => m.id === memberId

    );

    if (!member) return;

   const confirmed = await trainerDeletePopup(
    "confirm",
    member.name
);

    if (!confirmed) return;

   if (
    !trainerSessionValid(session) ||
    trainerMemberSaving ||
    session.permissions?.deleteMembers !== true
) return;

trainerMemberSaving = true;

    try {

        const result = await secureRequest(

            "/api/team/workspace/" +

            encodeURIComponent(session.code) +

            "/members/" +

            encodeURIComponent(memberId),

            "DELETE"

        );

        if (!trainerSessionValid(session)) return;

        if (!result.success) {

            throw new Error(
                "Unable to delete member."
            );

        }

        await refreshTrainerWorkspace();

if (trainerSessionValid(session)) {

    await trainerDeletePopup(
        "success",
        `${member.name} has been successfully removed.`
    );

}

    } catch (error) {

        if (trainerSessionValid(session)) {

           await trainerDeletePopup(
    "error",
    error.message
);

        }

    } finally {

        trainerMemberSaving = false;

    }

}
/* ==========================================
   TRAINER PAYMENT MANAGEMENT
========================================== */

let trainerPaymentSaving = false;


function trainerMoney(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2

    }).format(Number(amount || 0));

}


/* PAYMENT DASHBOARD */

function renderTrainerPayments(content) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        session.permissions?.collectPayments !== true
    ) return;

    const payments = session.pendingPayments || [];

    const total = payments.reduce(

        (sum, p) => sum + Number(p.dueAmount),

        0

    );

    content.innerHTML = `

       

        <section class="gt-payment-balance">

            <span>Outstanding Balance</span>

            <strong id="gtPendingTotal"></strong>

            <small id="gtPendingCount"></small>

        </section>

        <h2 class="gt-payment-title">

            Collect Payments

        </h2>

        <div id="gtPaymentList"></div>

    `;

    content.querySelector("#gtPendingTotal")
        .textContent = trainerMoney(total);

    content.querySelector("#gtPendingCount")
        .textContent =
            payments.length + " pending payments";

    const list = content.querySelector(
        "#gtPaymentList"
    );

    if (!payments.length) {

        list.innerHTML = `

            <div class="gt-payment-empty">

                <strong>All payments cleared</strong>

                <small>No pending payments.</small>

            </div>

        `;

        return;

    }

    payments.forEach(payment => {

        const member = session.members.find(

            m => m.id === payment.memberId

        );

        if (!member) return;

        const row = document.createElement("div");

        row.className = "gt-payment-row";

        row.innerHTML = `

            <div class="gt-payment-avatar"></div>

            <div class="gt-payment-info">

                <strong></strong>

                <small></small>

            </div>

            <button type="button"
                class="gt-action-button">

                Collect

            </button>

        `;

        row.querySelector(".gt-payment-avatar")
            .textContent =

            String(member.name || "M")
                .charAt(0)
                .toUpperCase();

        row.querySelector(".gt-payment-info strong")
            .textContent = member.name;

        row.querySelector(".gt-payment-info small")
            .textContent =

          (payment.type === "Renewal"
    ? "Renewal due · "
    : "Pending · ") +

trainerMoney(payment.dueAmount);

        row.querySelector("button").onclick = () => {

            openTrainerPaymentDetails(payment.id);

        };

        list.append(row);

    });

}


/* PAYMENT COLLECTION POPUP */

/* ==========================================
   TRAINER — OWNER STYLE PAYMENT DETAILS
========================================== */

function openTrainerPaymentDetails(paymentId) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        trainerPaymentSaving ||
        session.permissions?.collectPayments !== true
    ) return;

    const payment = session.pendingPayments.find(
        p => p.id === paymentId
    );

    if (!payment) return;

    const member = session.members.find(
        m => m.id === payment.memberId
    );

    if (!member) return;

    const screen = document.getElementById("gtWorkspace");

    if (!screen) return;

    screen.querySelector("#gtOwnerDetails")?.remove();

    const overlay = document.createElement("div");

    overlay.id = "gtOwnerDetails";

    overlay.innerHTML = `

        <section class="gtd-panel">

            <div class="gtd-heading">

                <h2>Payment Details</h2>

                <button type="button" class="gtd-close">✕</button>

            </div>

            <div class="gtd-profile">

                <div class="gtd-avatar"></div>

                <div class="gtd-person">
                    <strong class="gtd-name"></strong>
                    <small class="gtd-id"></small>
                </div>

                <span class="gtd-due">Payment Due</span>

            </div>

            <div class="gtd-hero">

                <small>Amount Due</small>

                <strong class="gtd-amount"></strong>

                <span>Membership fee pending</span>

                <div class="gtd-hero-icon">
                    <svg viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="1.6">
                        <rect x="3" y="5" width="18"
                            height="15" rx="3"/>
                        <path d="M21 11h-6v5h6"/>
                    </svg>
                </div>

            </div>

            <div class="gtd-stats">

                <div>
                    <span>Cycle Start</span>
                    <strong class="gtd-start"></strong>
                </div>

                <div>
                    <span>Expiry</span>
                    <strong class="gtd-end"></strong>
                </div>

                <div>
                    <span>Cycle</span>
                    <strong>30 Days</strong>
                </div>

            </div>

            <h3>Choose Payment Method</h3>

            <div class="gtd-methods">

                <button type="button" data-gtd-method="Cash">

                    <svg viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="1.7">
                        <rect x="3" y="5" width="18"
                            height="15" rx="3"/>
                        <path d="M21 11h-6v5h6"/>
                    </svg>

                    <strong>Cash Payment</strong>
                    <small>Mark as paid</small>

                </button>

                <button type="button" data-gtd-method="UPI">

                    <svg viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" stroke-width="1.7">
                        <rect x="3" y="3" width="7" height="7" rx="1"/>
                        <rect x="14" y="3" width="7" height="7" rx="1"/>
                        <rect x="3" y="14" width="7" height="7" rx="1"/>
                        <path d="M14 14h3v3h4v4h-7z"/>
                    </svg>

                    <strong>Pay via UPI</strong>
                    <small>Scan & confirm</small>

                </button>

            </div>

        </section>

    `;

    const find = selector => overlay.querySelector(selector);

    find(".gtd-avatar").textContent =
        String(member.name || "M")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

    find(".gtd-name").textContent = member.name;

    find(".gtd-id").textContent =
        "Member ID: " + member.id;

    find(".gtd-amount").textContent =
        trainerMoney(payment.dueAmount);

    find(".gtd-start").textContent =
        trainerDetailDate(payment.cycleStart || member.start);

    find(".gtd-end").textContent =
        trainerDetailDate(payment.cycleEnd || member.end);

    find(".gtd-close").onclick = () => overlay.remove();

    overlay.querySelectorAll("[data-gtd-method]")
        .forEach(button => {

            button.onclick = () => {

                if (!trainerSessionValid(session)) return;

                const method = button.dataset.gtdMethod;

                overlay.remove();

                openTrainerPayment(paymentId);

                screen.querySelector(
                    `#gtPaymentEditor [data-method="${method}"]`
                )?.click();

            };

        });

    screen.append(overlay);

}


function trainerDetailDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}
/* GYM OS — TRAINER PAYMENT SUCCESS POPUP */

function showTrainerPaymentSuccess(name, amount, method) {

    const screen = document.getElementById("gtWorkspace");

    if (!screen) return;

    screen.querySelector("#gtPaymentSuccess")?.remove();

    const overlay = document.createElement("div");

    overlay.id = "gtPaymentSuccess";

    overlay.innerHTML = `

        <div class="gtps-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gtpsTitle">

            <div class="gtps-icon">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <circle cx="12" cy="12" r="10"/>
                    <path d="m7 12 3 3 7-7"/>

                </svg>

            </div>

            <h2 id="gtpsTitle">Payment Successful</h2>

            <p class="gtps-subtitle">
                Payment recorded successfully
            </p>

            <div class="gtps-amount-card">

                <small>Amount Received</small>

                <strong id="gtpsAmount"></strong>

            </div>

            <div class="gtps-details">

                <div>
                    <span>Member</span>
                    <strong id="gtpsMember"></strong>
                </div>

                <div>
                    <span>Payment Method</span>
                    <strong id="gtpsMethod"></strong>
                </div>

                <div>
                    <span>Status</span>
                    <strong class="gtps-paid">Paid</strong>
                </div>

            </div>

            <button type="button" id="gtpsDone">
                Done
            </button>

        </div>

    `;

    overlay.querySelector("#gtpsMember").textContent =
        name || "Gym Member";

    overlay.querySelector("#gtpsAmount").textContent =
        Number(amount).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR"
        });

    overlay.querySelector("#gtpsMethod").textContent =
        method;

    overlay.querySelector("#gtpsDone").onclick = () => {
        overlay.remove();
    };

    screen.appendChild(overlay);

    overlay.querySelector("#gtpsDone").focus();

}
function openTrainerPayment(paymentId) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        trainerPaymentSaving ||
        session.permissions?.collectPayments !== true
    ) return;

    const payment = session.pendingPayments.find(

        p => p.id === paymentId

    );

    if (!payment) return;

    const member = session.members.find(

        m => m.id === payment.memberId

    );

    if (!member) return;

    const screen = document.getElementById(
        "gtWorkspace"
    );

    if (!screen) return;

    screen.querySelector("#gtPaymentEditor")?.remove();

    const overlay = document.createElement("div");

    overlay.id = "gtPaymentEditor";
overlay.innerHTML = `

    <form class="gt-editor-panel gtc-panel"
        data-collection="Cash">

        <div class="gt-editor-heading">

            <h2 id="gtCollectionTitle">
                Cash Collection
            </h2>

            <button type="button"
                id="gtPaymentClose"
                aria-label="Close">

                ✕

            </button>

        </div>

        <!-- INTERNAL PAYMENT METHOD CONTROLS -->

        <div class="gt-payment-methods gtc-hidden-methods">

            <button type="button"
                data-method="Cash"
                class="active">Cash</button>

            <button type="button"
                data-method="UPI">UPI</button>

        </div>

        <!-- AMOUNT CARD -->

        <div class="gt-payment-summary gtc-amount-card">

            <div class="gtc-wallet-icon">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <rect x="3" y="5"
                        width="18" height="15" rx="3"/>

                    <path d="M21 11h-6v5h6"/>

                </svg>

            </div>

            <small id="gtcAmountLabel">
                Amount to collect
            </small>

            <strong id="gtPayAmount"></strong>

            <span class="gtc-fee-badge">
                Membership Fee
            </span>

            <small id="gtcUPIMember"></small>

            <div class="gtc-upi-decoration">

                <span>UPI</span>

                <b>✓</b>

            </div>

        </div>

        <!-- CASH MEMBER DETAILS -->

        <div class="gtc-cash-only">

            <div class="gtc-member-card">

                <div class="gtc-avatar"
                    id="gtcMemberAvatar"></div>

                <div class="gtc-member-info">

                    <strong id="gtPayMember"></strong>

                    <small>Gym member</small>

                </div>

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6">

                    <circle cx="12" cy="7" r="4"/>

                    <path d="M4 22v-3a8 8 0 0 1 16 0v3z"/>

                </svg>

            </div>

            <div class="gtc-method-row">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7">

                    <rect x="3" y="5"
                        width="18" height="15" rx="3"/>

                    <path d="M21 11h-6v5h6"/>

                </svg>

                <span>Payment method</span>

                <strong>Cash</strong>

            </div>

        </div>

        <!-- UPI QR SECTION -->

        <div id="gtPayQRSection" hidden>

            <div class="gtc-qr-card">

                <div class="gtc-qr-frame">

                    <img id="gtPayQR"
                        alt="Gym owner's UPI QR code"
                        hidden>

                </div>

                <strong class="gtc-scan-title">
                    Scan & Pay
                </strong>

                <div class="gtc-upi-apps">

                    <span>G Pay</span>
                    <span>PhonePe</span>
                    <span>Paytm</span>
                    <span>BHIM</span>

                </div>

                <p id="gtQRMessage"></p>

            </div>

            <label class="gtc-reference">

                UPI Reference ID (Optional)

                <input name="reference"
                    maxlength="100"
                    placeholder="Enter reference ID">

            </label>

        </div>

        <!-- PAYMENT CONFIRMATION -->

        <label class="gt-payment-confirm gtc-confirm">

            <input type="checkbox"
                name="confirmed"
                required>

            <span id="gtConfirmText">

                I have received the cash payment.

            </span>

        </label>

        <p class="gtc-verification-note">

            Confirm only after checking the received
            amount in your UPI app.

        </p>

        <p id="gtPayMessage"
            role="status"></p>

        <button type="submit"
            id="gtConfirmPayment"
            class="gt-action-button">

            Confirm & Mark Paid

        </button>

        <button type="button"
            id="gtcCancel"
            class="gtc-cancel">

            Cancel

        </button>

    </form>

`;
    screen.append(overlay);

    let method = "Cash";

    const form = overlay.querySelector("form");

    const find = selector =>
        overlay.querySelector(selector);

    const submit = find("#gtConfirmPayment");

    const message = find("#gtPayMessage");

    const qrSection = find("#gtPayQRSection");

    const qr = find("#gtPayQR");

    find("#gtPayMember").textContent =
        member.name;
find("#gtcMemberAvatar").textContent =
    String(member.name || "M")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();

find("#gtcUPIMember").textContent =
    member.name + " · Membership Fee";


function updateCollectionDesign() {

    const isUPI = method === "UPI";

    form.dataset.collection = method;

    find("#gtCollectionTitle").textContent =
        isUPI ? "UPI PAYMENT" : "Cash Collection";

    find("#gtcAmountLabel").textContent =
        isUPI ? "Amount to receive" : "Amount to collect";

    find("#gtConfirmText").textContent =
        isUPI
            ? "I have verified the payment received."
            : "I have received the cash payment.";

    submit.textContent = "Confirm & Mark Paid";

    submit.disabled =
        trainerPaymentSaving ||
        !form.elements.confirmed.checked ||
        (isUPI && !hasQR);

}


form.elements.confirmed.addEventListener(
    "change",
    updateCollectionDesign
);


find("#gtcCancel").onclick = () => {

    if (!trainerPaymentSaving) {

        overlay.remove();

    }

};
    find("#gtPayAmount").textContent =
        trainerMoney(payment.dueAmount);

    const originalQR = session.qrImage;

    const hasQR =

        typeof originalQR === "string" &&

        /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/
            .test(originalQR);

    if (hasQR) {

        qr.src = originalQR;

        qr.hidden = false;

        find("#gtQRMessage").textContent = "";

    } else {

        find("#gtQRMessage").textContent =
            "Owner has not uploaded a valid UPI QR.";

    }
updateCollectionDesign();

    /* SELECT PAYMENT METHOD */

    overlay.querySelectorAll("[data-method]")
        .forEach(button => {

            button.onclick = () => {

                if (trainerPaymentSaving) return;

                method = button.dataset.method;
               find("#gtCollectionTitle").textContent =
    method === "Cash"
        ? "Cash Collection"
        : "UPI PAYMENT";
    method === "Cash"
        ? "Cash Collection"
        : "UPI Payment";

                overlay.querySelectorAll("[data-method]")
                    .forEach(item => {

                        item.classList.toggle(

                            "active",

                            item === button

                        );

                    });

                qrSection.hidden = method !== "UPI";

                form.elements.confirmed.checked = false;

                find("#gtConfirmText").textContent =

                    method === "Cash"

                        ? "I have received the cash payment."

                        : "I verified the UPI payment in the receiving account.";

              updateCollectionDesign();
                message.textContent = "";

            };

        });


    /* CLOSE POPUP */
    find("#gtPaymentClose").onclick = () => {

        if (!trainerPaymentSaving) {

            overlay.remove();

        }

    };


    /* CONFIRM PAYMENT */

    form.onsubmit = async event => {

        event.preventDefault();

        if (
            !trainerSessionValid(session) ||
            trainerPaymentSaving ||
            session.permissions?.collectPayments !== true ||
            !form.elements.confirmed.checked
        ) return;

        if (
            method === "UPI" &&
            (!hasQR || session.qrImage !== originalQR)
        ) {

            message.textContent =
                "QR unavailable or changed. Reopen payment.";

            return;

        }

        trainerPaymentSaving = true;

        submit.disabled = true;

        submit.textContent = "Processing...";

        message.textContent = "";

        overlay.querySelectorAll("[data-method]")
            .forEach(button => {

                button.disabled = true;

            });

        try {

            const result = await secureRequest(

                "/api/team/workspace/" +

                encodeURIComponent(session.code) +

                "/payments/" +

                encodeURIComponent(paymentId) +

                "/collect",

                "POST",

                {

                    method,

                    expectedAmount:
                        Number(payment.dueAmount),

                    confirmed: true,

                    reference: method === "UPI"

                        ? form.elements.reference.value.trim()

                        : ""

                }

            );

            if (!trainerSessionValid(session)) return;

            if (!result.success) {

                throw new Error(
                    "Unable to record payment."
                );

            }

            // Remove confirmed payment locally.

            session.pendingPayments =
                session.pendingPayments.filter(

                    p => p.id !== paymentId

                );

            overlay.remove();

            trainerPage = "Payments";

            renderTrainerContent();

            await refreshTrainerWorkspace();

            if (trainerSessionValid(session)) {

                showTrainerPaymentSuccess(
    member.name,
    payment.dueAmount,
    method
);

            }

        } catch (error) {

            if (
                trainerSessionValid(session) &&
                overlay.isConnected
            ) {

                message.textContent =

                    error.message ||

                    "Unable to record payment.";

            }

        } finally {

            trainerPaymentSaving = false;

            if (overlay.isConnected) {

              updateCollectionDesign();

                overlay.querySelectorAll("[data-method]")
                    .forEach(button => {

                        button.disabled = false;

                    });

            }

        }

    };

}

/* ==========================================
   GYM OS — TRAINER FINANCIAL REPORTS UI
========================================== */

let trainerReportMonth = "";


/* MONTH CALCULATION */

function trainerReportMonthKey(base, offset) {

    const date = new Date(
        base + "-01T12:00:00Z"
    );

    date.setUTCMonth(
        date.getUTCMonth() + offset
    );

    return date.toISOString().slice(0, 7);

}


/* MONTH LABEL */

function trainerReportMonthLabel(key) {

    return new Date(
        key + "-01T12:00:00Z"
    ).toLocaleDateString("en-GB", {

        month: "short",

        timeZone: "UTC"

    });

}


/* RENDER REPORTS */

function renderTrainerReports(content) {

    const session = trainerSession;

    if (
        !trainerSessionValid(session) ||
        session.permissions?.viewRevenue !== true ||
        !session.financialReport
    ) return;

    const report = session.financialReport;

    const selected =

        /^\d{4}-(0[1-9]|1[0-2])$/
            .test(trainerReportMonth)

            ? trainerReportMonth

            : report.currentMonth;

    const monthly = report.monthly || {};

    const current = monthly[selected] || {

        revenue: 0,

        cash: 0,

        upi: 0,

        other: 0,

        transactions: 0

    };

    const membership = report.membership;

    const months = Array.from(

        { length: 6 },

        (_, i) => {

            const key = trainerReportMonthKey(

                selected,

                i - 5

            );

            return {

                key,

                label: trainerReportMonthLabel(key),

                value: Number(
                    monthly[key]?.revenue || 0
                )

            };

        }

    );

    const highest = Math.max(

        1,

        ...months.map(m => m.value)

    );


    /* REPORT DASHBOARD */

    content.innerHTML = `

        <div class="gt-report-heading">

            <h1>Reports</h1>

            <input type="month"
                id="gtReportMonth"
                aria-label="Select report month">

        </div>

        <section class="gt-report-revenue">

            <span>Money Received</span>

            <strong id="gtReportRevenue"></strong>

            <small id="gtReportTransactions"></small>

        </section>

        <section class="gt-report-pending">

            <div>

                <span>Pending Fees</span>

                <strong id="gtReportPending"></strong>

                <small>Current outstanding fees</small>

            </div>

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6">

                <circle cx="12" cy="12" r="9"/>

                <path d="M12 6v6l4 2"/>

            </svg>

        </section>

        <div class="gt-report-grid">

            <section class="gt-report-card">

                <span>Cash Revenue</span>

                <strong id="gtReportCash"></strong>

            </section>

            <section class="gt-report-card">

                <span>UPI Revenue</span>

                <strong id="gtReportUPI"></strong>

            </section>

            <section class="gt-report-card">

                <span>Total Members</span>

                <strong id="gtReportMembers"></strong>

            </section>

            <section class="gt-report-card">

                <span>Inactive Members</span>
<strong id="gtReportExpired"></strong>

            </section>

        </div>

        <section class="gt-report-card gt-chart-card">

            <h2>Revenue Performance</h2>

            <small>Last 6 months</small>

            <div id="gtRevenueChart"></div>

        </section>

        <section class="gt-report-card">

            <h2>Membership Overview</h2>

            <small>Current membership status</small>

            <div id="gtMembershipBar"></div>

            <div id="gtMembershipRows"></div>

        </section>

        <p class="gt-report-footer">

            Read-only financial reports

        </p>

    `;

    const find = selector =>
        content.querySelector(selector);

    find("#gtReportRevenue").textContent =
        trainerMoney(current.revenue);

    find("#gtReportTransactions").textContent =

        current.transactions +

        " confirmed payments";

    find("#gtReportPending").textContent =
        trainerMoney(report.pending);

    find("#gtReportCash").textContent =
        trainerMoney(current.cash);

    find("#gtReportUPI").textContent =
        trainerMoney(current.upi);

    find("#gtReportMembers").textContent =
        membership.total;

    find("#gtReportExpired").textContent =
        membership.expired;


    /* SHOW OTHER PAYMENT METHODS IF PRESENT */

    if (current.other > 0) {

        const note = document.createElement("small");

        note.textContent =

            "Other payments: " +

            trainerMoney(current.other);

        find(".gt-report-revenue").append(note);

    }


    /* MONTH FILTER */

    const monthInput = find("#gtReportMonth");

    monthInput.value = selected;

    monthInput.max = report.currentMonth;

    monthInput.onchange = () => {

        if (!trainerSessionValid(session)) return;

        trainerReportMonth =

            monthInput.value ||

            report.currentMonth;

        renderTrainerReports(content);

    };

/* GYM OS — CUSTOM REPORT MONTH PICKER */

const monthNames = [
    "January", "February", "March",
    "April", "May", "June",
    "July", "August", "September",
    "October", "November", "December"
];

const monthTrigger = document.createElement("button");

monthTrigger.type = "button";
monthTrigger.id = "gtMonthTrigger";

const [selectedYear, selectedMonth] =
    selected.split("-").map(Number);

monthTrigger.innerHTML = `

    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.8">

        <rect x="3" y="5" width="18"
            height="16" rx="3"/>

        <path d="M7 3v4M17 3v4M3 10h18"/>

    </svg>

    <span>
        ${monthNames[selectedMonth - 1]} ${selectedYear}
    </span>

    <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.8">

        <path d="m7 10 5 5 5-5"/>

    </svg>

`;

monthInput.hidden = true;
monthInput.after(monthTrigger);

monthTrigger.onclick = () => {

    if (!trainerSessionValid(session)) return;

   const existingPicker =
    document.getElementById("gtMonthPicker");

if (existingPicker) {

    existingPicker.remove();

    workspace.classList.remove(
        "gt-month-picker-open"
    );

    return;
}

    let pickerYear = selectedYear;
    let pickerValue = selected;

    const currentYear =
        Number(report.currentMonth.split("-")[0]);

    const picker = document.createElement("div");

    picker.id = "gtMonthPicker";

    picker.innerHTML = `

        <div class="gtmp-date-panel"
            role="dialog"
            aria-label="Select report month">

            <div class="gtmp-date-header">

                <h2>Select Month</h2>

                <button type="button"
                    id="gtMonthClose"
                    aria-label="Close">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round">

                        <path d="M6 6l12 12M18 6L6 18"/>

                    </svg>

                </button>

            </div>

            <div class="gtmp-year-row">

                <button type="button"
                    id="gtPrevYear"
                    aria-label="Previous year">‹</button>

                <strong id="gtPickerYear"></strong>

                <button type="button"
                    id="gtNextYear"
                    aria-label="Next year">›</button>

            </div>

            <div id="gtPickerMonths"></div>

            <button type="button"
                id="gtApplyMonth">

                Apply

            </button>

            <button type="button"
                id="gtCurrentMonth">

                Current Month

            </button>

        </div>

    `;

    const workspace =
        document.getElementById("gtWorkspace");

    workspace.appendChild(picker);

    workspace.classList.add("gt-month-picker-open");

    const get = selector =>
        picker.querySelector(selector);

    function closeMonthPicker() {

        picker.remove();

        workspace.classList.remove(
            "gt-month-picker-open"
        );

    }

    function renderPickerMonths() {

        get("#gtPickerYear").textContent = pickerYear;

        get("#gtNextYear").disabled =
            pickerYear >= currentYear;

        const grid = get("#gtPickerMonths");

        grid.innerHTML = "";

        monthNames.forEach((name, index) => {

            const value =
                pickerYear + "-" +
                String(index + 1).padStart(2, "0");

            const button =
                document.createElement("button");

            button.type = "button";

            button.textContent = name.slice(0, 3);

            button.disabled =
                value > report.currentMonth;

            button.classList.toggle(
                "selected",
                value === pickerValue
            );

            button.onclick = () => {

                pickerValue = value;

                renderPickerMonths();

            };

            grid.appendChild(button);

        });

    }

    get("#gtPrevYear").onclick = () => {

        pickerYear--;

        renderPickerMonths();

    };

    get("#gtNextYear").onclick = () => {

        if (pickerYear >= currentYear) return;

        pickerYear++;

        renderPickerMonths();

    };

    function applyMonth(value) {



        if (!trainerSessionValid(session)) return;

        trainerReportMonth = value;

        const liveContent =
            document.getElementById("gtContent");

        if (liveContent && trainerPage === "Reports") {

            renderTrainerReports(liveContent);

        }

    }

    get("#gtApplyMonth").onclick = () => {

        applyMonth(pickerValue);

    };

    get("#gtCurrentMonth").onclick = () => {

        applyMonth(report.currentMonth);

    };

    get("#gtMonthClose").onclick = closeMonthPicker;

    picker.onclick = event => {

        if (event.target === picker) {

            closeMonthPicker();

        }

    };

    renderPickerMonths();

};
    /* REVENUE BAR CHART */

    const chart = find("#gtRevenueChart");

    months.forEach((record, index) => {

        const column = document.createElement("div");

        column.className = "gt-chart-column";

        const amount = document.createElement("small");

        amount.className = "gt-chart-amount";

        amount.textContent = new Intl.NumberFormat(

            "en-IN",

            {

                notation: "compact",

                maximumFractionDigits: 1

            }

        ).format(record.value);

        const track = document.createElement("div");

        track.className = "gt-chart-track";

        const bar = document.createElement("div");

        bar.className = "gt-chart-bar";

        if (index === months.length - 1) {

            bar.classList.add("selected");

        }

        bar.style.height =

            (record.value / highest * 100) + "%";

        bar.title =

            record.key + ": " +

            trainerMoney(record.value);

        track.append(bar);

        const label = document.createElement("small");

        label.textContent = record.label;

        column.append(amount, track, label);

        chart.append(column);

    });


    /* MEMBERSHIP STATUS */

    const rows = [

        ["Active Members", membership.active, "active"],

        ["Expiring Soon", membership.expiring, "expiring"],

        ["Inactive Members", membership.expired, "expired"],

        ["Frozen Members", membership.frozen, "frozen"]

    ];

    const membershipBar = find("#gtMembershipBar");

    const membershipRows = find("#gtMembershipRows");

    rows.forEach(([label, count, tone]) => {

        const segment = document.createElement("div");

        segment.className =

            "gt-membership-segment " + tone;

        segment.style.width =

            (

                membership.total

                    ? count / membership.total * 100

                    : 0

            ) + "%";

        membershipBar.append(segment);

        const row = document.createElement("div");

        row.className = "gt-membership-row";

        const dot = document.createElement("i");

        dot.className =

            "gt-membership-dot " + tone;

        const name = document.createElement("span");

        name.textContent = label;

        const value = document.createElement("strong");

        value.textContent = count;

        row.append(dot, name, value);

        membershipRows.append(row);

    });

}
    /* CLOSE ON ACCOUNT SESSION CHANGE */

    const observer = new MutationObserver(() => {

        if (
            trainerSession &&
            !trainerSessionValid(trainerSession)
        ) {

            closeTrainerWorkspace();

        }

    });

    observer.observe(workspace, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

    document.addEventListener(
        "visibilitychange",
        () => {

            if (!document.hidden && trainerSession) {

                refreshTrainerWorkspace();

            }

        }
    );

})();
/* ==========================================
   GYM OS — MOBILE ROLES & PERMISSIONS
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");

    const permissionOptions = [

        [
            "viewMembers",
            "View Members",
            "View member records and status"
        ],

        [
            "addMembers",
            "Add Members",
            "Register new gym members"
        ],

        [
            "editMembers",
            "Edit Members",
            "Update member information"
        ],

        [
            "collectPayments",
            "Collect Payments",
            "Record cash and UPI payments"
        ],

        [
            "viewRevenue",
            "View Reports",
            "Access financial reports"
        ],

        [
            "deleteMembers",
            "Delete Members",
            "Remove member records"
        ]

    ];


    function mobileRolesPermissions() {

        const app = document.getElementById("app");

        const session = captureSettingsSession();

        let trainers = [];

        let selected = null;

        let saving = false;

        let loading = false;


        app.innerHTML = `

            <div id="gpPage"
                class="gym-mobile-only">

                <section class="gp-section">

                    <div class="gp-heading">

                        <h2>Connected trainers</h2>

                        <button type="button"
                            id="gpRefresh">

                            Refresh

                        </button>

                    </div>

                    <div id="gpTrainers">

                        <p class="gp-empty">
                            Loading trainers...
                        </p>

                    </div>

                </section>


                <section id="gpEditor"
                    class="gp-section"
                    hidden>

                    <div class="gp-selected">

                        <div id="gpAvatar"
                            class="gp-avatar">
                        </div>

                        <div class="gp-person">

                            <strong id="gpName"></strong>

                            <small id="gpEmail"></small>

                        </div>

                        <span class="gp-role">
                            Trainer
                        </span>

                    </div>

                    <div id="gpPermissions"></div>

                    <div class="gp-owner-note">

                        Owner settings and team management
                        remain restricted.

                    </div>

                    <button type="button"
                        id="gpSave">

                        Save Permissions

                    </button>

                </section>

                <p id="gpMessage"
                    role="status">
                </p>

                <footer class="gp-footer">

                    GYM OS

                </footer>

            </div>

        `;


        const root = document.getElementById("gpPage");

        const find = selector =>
            root.querySelector(selector);

        const editor = find("#gpEditor");

        const list = find("#gpTrainers");

        const message = find("#gpMessage");

        const saveButton = find("#gpSave");

      function hasPermissionChanges() {

    if (!selected) return false;

    const inputs = root.querySelectorAll(
        "#gpPermissions input[type='checkbox']"
    );

    return Array.from(inputs).some(input => {

        const key = input.dataset.permission;

        const original =
            selected.permissions?.[key] === true;

        return input.checked !== original;

    });
}

function updatePermissionSaveButton() {

    const changed = hasPermissionChanges();

    const enabled = changed && !saving && !loading;

    saveButton.disabled = !enabled;

    saveButton.classList.toggle(
        "gp-has-changes",
        enabled
    );

    saveButton.style.setProperty(
        "background",
        enabled ? "#168cff" : "#555555",
        "important"
    );

    saveButton.style.setProperty(
        "filter",
        "none",
        "important"
    );

    saveButton.style.setProperty(
        "opacity",
        "1",
        "important"
    );

    saveButton.style.setProperty(
        "background-image",
        "none",
        "important"
    );

    saveButton.style.setProperty(
        "color",
        "#ffffff",
        "important"
    );

    saveButton.style.cursor =
        enabled ? "pointer" : "not-allowed";
}
saveButton.disabled = true;

        /* ROLES & PERMISSIONS — SEPARATE SCREEN */

let permissionDetailOpen = false;

const permissionBack = document.createElement("button");

permissionBack.type = "button";
permissionBack.id = "gpDetailBack";
permissionBack.hidden = true;

permissionBack.innerHTML = `
    <svg viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="2"
         stroke-linecap="round"
         stroke-linejoin="round">
        <path d="m15 18-6-6 6-6"/>
    </svg>
    <span>Back</span>
`;

/* PERMISSIONS — TOP HEADER */

const permissionHeader = document.createElement("div");

permissionHeader.id = "gpDetailHeader";

const permissionTitle = document.createElement("h2");

permissionTitle.textContent = "Manage Permissions";

permissionHeader.appendChild(permissionBack);
permissionHeader.appendChild(permissionTitle);

editor.before(permissionHeader);

function showPermissionDetail(open) {

    permissionDetailOpen = open;

    root.classList.toggle(
        "gp-detail-open",
        open
    );

    list.hidden = open;
    editor.hidden = !open;
    permissionBack.hidden = !open;

    if (open) {

        list.style.setProperty(
            "display", "none", "important"
        );

        editor.style.setProperty(
            "display", "block", "important"
        );

    } else {

        list.style.removeProperty("display");

        editor.style.setProperty(
            "display", "none", "important"
        );

    }

   requestAnimationFrame(() => {

    let parent = root.parentElement;

    while (parent) {

        parent.scrollTop = 0;
        parent = parent.parentElement;

    }

    root.scrollTop = 0;

    window.scrollTo(0, 0);

});

}
/* ROLES & PERMISSIONS — UNSAVED CHANGES */

const permissionBackButton =
    root.querySelector("#gpDetailBack");

function openUnsavedPermissionPopup() {

    if (document.getElementById("gpUnsavedPopup")) return;

    const popup = document.createElement("div");

    popup.id = "gpUnsavedPopup";

    popup.innerHTML = `
        <div class="gp-unsaved-card">

            <div class="gp-unsaved-icon">
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round">
                    <path d="M12 8v4m0 4h.01"/>
                    <circle cx="12" cy="12" r="9"/>
                </svg>
            </div>

            <h2>Save changes?</h2>

            <p>You have unsaved permission changes.
            Would you like to save them before leaving?</p>

            <button type="button" id="gpPopupSave">
                Save Changes
            </button>

            <button type="button" id="gpPopupDiscard">
                Discard Changes
            </button>

            <button type="button" id="gpPopupCancel">
                Cancel
            </button>

        </div>
    `;

    document.body.appendChild(popup);

    const closePopup = () => popup.remove();

    popup.querySelector("#gpPopupCancel").onclick =
        closePopup;

    popup.querySelector("#gpPopupDiscard").onclick = () => {

        root.querySelectorAll("input[data-permission]")
            .forEach(input => {

                input.checked =
                    selected?.permissions?.[
                        input.dataset.permission
                    ] === true;

            });

        enforceDependencies();
        updatePermissionSaveButton();

        closePopup();

        showPermissionDetail(false);
    };

    popup.querySelector("#gpPopupSave").onclick = async () => {

        if (saving || loading) return;

        closePopup();

        await saveButton.onclick();

        if (valid() && !hasPermissionChanges()) {

            showPermissionDetail(false);

        }
    };
}

if (permissionBackButton) {

    permissionBackButton.type = "button";

    permissionBackButton.onclick = function (event) {

        event.preventDefault();
        event.stopPropagation();

        if (saving || loading) return;

        if (hasPermissionChanges()) {

            openUnsavedPermissionPopup();

            return;
        }

        showPermissionDetail(false);
    };
}

        function valid() {

            return root.isConnected &&

                page === "Roles & Permissions" &&

                !workspace.hidden &&

                isSettingsSessionValid(session);

        }


        function showMessage(text, error = false) {

            if (!valid()) return;

            message.textContent = text;

            message.classList.toggle(
                "gp-error",
                error
            );

        }


        /* CREATE TRAINER LIST */

        function renderTrainers() {

            if (!valid()) return;

            list.replaceChildren();

            if (!trainers.length) {

                const empty = document.createElement("p");

                empty.className = "gp-empty";

                empty.textContent =
                    "No connected trainers.";

                list.append(empty);

                return;

            }

            trainers.forEach(trainer => {

                const button =
                    document.createElement("button");

                button.type = "button";

                button.className = "gp-trainer";

                button.disabled = saving;

                button.classList.toggle(

                    "active",

                    selected?.id === trainer.id

                );

                button.innerHTML = `

                    <div class="gp-avatar"></div>

                    <div class="gp-person">

                        <strong></strong>

                        <small></small>

                    </div>

                    <svg viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8">

                        <path d="m9 5 7 7-7 7"/>

                    </svg>

                `;

                button.querySelector(".gp-avatar")
                    .textContent =

                    String(trainer.name || "T")
                        .charAt(0)
                        .toUpperCase();

                button.querySelector("strong")
                    .textContent =
                        trainer.name || "Trainer";

                button.querySelector("small")
                    .textContent =
                        trainer.email || "";

               button.onclick = () => {

    if (!valid() || saving || loading) return;

    selectTrainer(trainer);

    showPermissionDetail(true);

};

                list.append(button);

            });

        }


        /* SELECT TRAINER */

        function selectTrainer(trainer) {

            if (!valid()) return;

            selected = trainer;

            editor.hidden = false;

            find("#gpName").textContent =
                trainer.name || "Trainer";

            find("#gpEmail").textContent =
                trainer.email || "";

            find("#gpAvatar").textContent =

                String(trainer.name || "T")
                    .charAt(0)
                    .toUpperCase();

            const container = find("#gpPermissions");

            container.replaceChildren();

            permissionOptions.forEach(
                ([key, title, description]) => {

                    const row =
                        document.createElement("label");

                    row.className = "gp-permission";

                    row.innerHTML = `

                        <div class="gp-permission-info">

                            <strong></strong>

                            <small></small>

                        </div>

                        <div class="gp-toggle">

                            <input type="checkbox">

                            <span></span>

                        </div>

                    `;

                    row.querySelector("strong")
                        .textContent = title;

                    row.querySelector("small")
                        .textContent = description;

                    const input =
                        row.querySelector("input");

                    input.dataset.permission = key;

                    input.checked =

                        trainer.permissions?.[key] === true;

                   input.onchange = () => {

    enforceDependencies();

    showMessage("");

    updatePermissionSaveButton();

};
                    container.append(row);

                }
            );

            enforceDependencies();

            renderTrainers();

            showMessage("");
            updatePermissionSaveButton();

        }


        /* PERMISSION DEPENDENCIES */

        function enforceDependencies() {

            const view = find(
                '[data-permission="viewMembers"]'
            );

            if (!view) return;

            root.querySelectorAll("[data-permission]")
                .forEach(input => {

                    if (
                        input.dataset.permission ===
                        "viewMembers"
                    ) return;

                    input.disabled = !view.checked;

                    if (!view.checked) {

                        input.checked = false;

                    }

                });

        }


        /* LOAD APPROVED TRAINERS */

        async function loadTrainers() {

            if (!valid() || saving || loading) return;

            loading = true;

            find("#gpRefresh").disabled = true;

            saveButton.disabled = true;

            root.querySelectorAll(".gp-trainer")
                .forEach(button => {

                    button.disabled = true;

                });

            try {

                const result = await secureRequest(

                    "/api/team/requests"

                );

                if (!valid()) return;

                if (!Array.isArray(result.requests)) {

                    throw new Error(
                        "Invalid trainer records."
                    );

                }

                trainers = result.requests.filter(

                    trainer =>
                        trainer.status === "approved"

                );

                const directSelection =
    window.gymSelectedPermissionTrainer;

window.gymSelectedPermissionTrainer = null;

const directTrainerId =
    directSelection?.ownerUid === activeUID
        ? directSelection.id
        : null;

if (directTrainerId) {

    root.dataset.directTrainerId = directTrainerId;

}

const targetTrainerId =
    root.dataset.directTrainerId || selected?.id;

const current = trainers.find(

    trainer => trainer.id === targetTrainerId

);

                if (current) {

    selectTrainer(current);

} else {

    selected = null;

    editor.hidden = true;

}

renderTrainers();

/* Direct trainer permission mode */

if (root.dataset.directTrainerId) {

    root.querySelectorAll(".gp-trainer")
        .forEach(button => {

            button.style.setProperty(
                "display",
                "none",
                "important"
            );

        });

    if (!current) {

        showMessage(
            "Selected trainer is no longer available.",
            true
        );

    }

}

            } catch (error) {

                if (!valid()) return;

                trainers = [];

                selected = null;

                editor.hidden = true;

                renderTrainers();

                showMessage(error.message, true);

            } finally {

                loading = false;

                if (valid()) {

                    find("#gpRefresh").disabled = false;

                    updatePermissionSaveButton();

                }

            }

        }


        /* SAVE TRAINER PERMISSIONS */

        saveButton.onclick = async () => {
            if (!hasPermissionChanges()) return;

            if (
                !valid() ||
                !selected ||
                saving ||
                loading
            ) return;

            const trainerId = selected.id;

            const permissions = {};

            root.querySelectorAll("[data-permission]")
                .forEach(input => {

                    permissions[input.dataset.permission] =
                        input.checked;

                });

            if (
                permissions.deleteMembers &&
                !confirm(
                    "Allow this trainer to delete members?"
                )
            ) return;

            if (!valid()) return;

            saving = true;

            saveButton.disabled = true;

            saveButton.textContent = "Saving...";

            find("#gpRefresh").disabled = true;

            root.querySelectorAll(
                "[data-permission], .gp-trainer"
            ).forEach(element => {

                element.disabled = true;

            });

            try {

                const result = await secureRequest(

                    "/api/team/permissions/" +

                    encodeURIComponent(trainerId),

                    "PATCH",

                    { permissions }

                );

                if (!valid()) return;

                if (!result.success) {

                    throw new Error(
                        "Unable to save permissions."
                    );

                }

                selected.permissions =
                    result.permissions;

                showMessage(
                    "Permissions saved successfully."
                );

            } catch (error) {

                showMessage(error.message, true);

            } finally {

                saving = false;

                if (valid()) {

                    saveButton.disabled = false;

                    saveButton.textContent =
                        "Save Permissions";

                    find("#gpRefresh").disabled = false;

                    root.querySelectorAll(
                        "[data-permission], .gp-trainer"
                    ).forEach(element => {

                        element.disabled = false;

                    });

                    enforceDependencies();
                    updatePermissionSaveButton();

                }

            }

        };


        find("#gpRefresh").onclick = loadTrainers;
        showPermissionDetail(false);


        const crumb = document.getElementById("crumb");

        if (crumb) {

            crumb.textContent = "Roles & Permissions";

        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");

            button.removeAttribute("aria-current");

        });

        loadTrainers();

    }


    /* CONNECT NEW PAGE */

    const previousRender = render;

    render = function (...args) {

        if (
            mobile.matches &&
            page === "Roles & Permissions"
        ) {

            mobileRolesPermissions();

            return;

        }

        return previousRender.apply(this, args);

    };


    mobile.addEventListener("change", () => {

        if (
            !mobile.matches &&
            page === "Roles & Permissions"
        ) {

            go("Overview");

        }

    });

})();
/* ==========================================
   GYM OS — MANAGE TEAM
   MODERN MINIMAL DESIGN
========================================== */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function mobileManageTeam() {

        const app = document.getElementById("app");

        const session = captureSettingsSession();

        let trainers = [];

        let selectedFilter = "All";

        let loading = false;


        app.innerHTML = `

            <div id="mtPage"
                class="gym-mobile-only">

                <div id="mtDirectory">

                    <div class="mt-heading">

                        <h1>Trainer Overview</h1>

                        <p>Your people, one workspace.</p>

                    </div>

                    <!-- TEAM STATISTICS -->

                    <section class="mt-statistics">

                        <div>

                            <strong id="mtTotal">—</strong>

                            <span>Total Trainers</span>

                        </div>

                        <div>

                            <strong id="mtActive">—</strong>

                            <span>Active</span>

                        </div>

                        <div>

                            <strong id="mtSuspended">—</strong>

                            <span>Suspended</span>

                        </div>

                    </section>

                    <!-- SEARCH -->

                    <div class="mt-search">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8">

                            <circle cx="10.5"
                                cy="10.5" r="6.5"/>

                            <path d="m16 16 5 5"/>

                        </svg>

                        <input type="search"
                            id="mtSearch"
                            placeholder="Search trainers"
                            aria-label="Search trainers">

                    </div>

                    <!-- FILTERS -->

                    <div class="mt-filters">

                        <button type="button"
                            class="active"
                            data-mt-filter="All">

                            All

                        </button>

                        <button type="button"
                            data-mt-filter="Active">

                            Active

                        </button>

                        <button type="button"
                            data-mt-filter="Suspended">

                            Suspended

                        </button>

                    </div>

                    <!-- DIRECTORY -->

                    <div class="mt-section-heading">

                        <h2>Trainers</h2>

                        <button type="button"
                            id="mtRefresh"
                            aria-label="Refresh team">

                            <svg viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.8">

                                <path d="M20 7v5h-5"/>

                                <path d="M4 17v-5h5"/>

                                <path d="M5 8a8 8 0 0 1 13-3l2 7"/>

                                <path d="M19 16a8 8 0 0 1-13 3l-2-7"/>

                            </svg>

                        </button>

                    </div>

                    <div id="mtTeamList"></div>

                    <p id="mtMessage"
                        role="status"></p>

                </div>

                <!-- STAFF PROFILE -->

                <div id="mtProfile" hidden></div>

            </div>

        `;


        const root = document.getElementById("mtPage");

        const find = selector =>
            root.querySelector(selector);


        function valid() {

            return root.isConnected &&

                page === "Manage Team" &&

                !workspace.hidden &&

                isSettingsSessionValid(session);

        }


        function initials(name) {

            return String(name || "Trainer")

                .trim()

                .split(/\s+/)

                .slice(0, 2)

                .map(word => word[0] || "")

                .join("")

                .toUpperCase();

        }


        function staffStatus(trainer) {

            return trainer.status === "suspended"

                ? "Suspended"

                : "Active";

        }


        function staffRole(trainer) {

            return trainer.staffRole || "Trainer";

        }


        /* CREATE SAFE TEXT ELEMENT */

        function element(tag, className, text) {

            const node = document.createElement(tag);

            if (className) {

                node.className = className;

            }

            if (text !== undefined) {

                node.textContent = text;

            }

            return node;

        }


        /* UPDATE STATISTICS */

        function updateStatistics() {

            find("#mtTotal").textContent =
                trainers.length;

            find("#mtActive").textContent =

                trainers.filter(t =>
                    t.status === "approved"
                ).length;

            find("#mtSuspended").textContent =

                trainers.filter(t =>
                    t.status === "suspended"
                ).length;

        }


        /* RENDER TEAM DIRECTORY */

        function renderDirectory() {

            if (!valid()) return;

            const list = find("#mtTeamList");

            list.replaceChildren();

            const search = find("#mtSearch")

                .value.trim().toLowerCase();

            const records = trainers.filter(trainer => {

                const matchesSearch =

                    String(trainer.name || "")
                        .toLowerCase().includes(search) ||

                    String(trainer.email || "")
                        .toLowerCase().includes(search);

                const matchesFilter =

                    selectedFilter === "All" ||

                    staffStatus(trainer) === selectedFilter;

                return matchesSearch && matchesFilter;

            });


            if (!records.length) {

                const empty = element(
                    "div",
                    "mt-empty"
                );

                empty.append(

                    element(
                        "strong",
                        "",
                        "No team members found"
                    ),

                    element(
                        "p",
                        "",
                        trainers.length

                            ? "Try another search or filter."

                            : "Approve trainers from Share Dashboard."

                    )

                );

                list.append(empty);

                return;

            }


            records.forEach(trainer => {

                const row = element(
                    "button",
                    "mt-staff-row"
                );

                row.type = "button";

                const avatar = element(

                    "div",

                    "mt-avatar",

                    initials(trainer.name)

                );

                const info = element(
                    "div",
                    "mt-staff-info"
                );

                const state = element(

                    "span",

                    "mt-status " +

                    staffStatus(trainer).toLowerCase(),

                    staffStatus(trainer)

                );

                info.append(

                    element(
                        "strong",
                        "",
                        trainer.name || "Trainer"
                    ),

                    element(
                        "small",
                        "",
                        staffRole(trainer)
                    ),

                    state

                );

                const arrow = element(
                    "span",
                    "mt-chevron",
                    "›"
                );

                row.append(avatar, info, arrow);

                row.onclick = () => {

                    if (valid()) {

                        openStaffProfile(trainer);

                    }

                };

                list.append(row);

            });

        }


        /* STAFF PROFILE */

        function openStaffProfile(trainer) {

            if (!valid()) return;

            find("#mtDirectory").hidden = true;

            const profile = find("#mtProfile");

            profile.hidden = false;

            profile.innerHTML = `

                <button type="button"
                    id="mtProfileBack"
                    class="mt-back">

                    ← Manage Trainer

                </button>

              <section class="mt-profile-header"
    id="mtOpenTrainerInfo"
    role="button"
    tabindex="0"
    aria-label="View trainer information">

                    <div id="mtProfileAvatar"
                        class="mt-profile-avatar"></div>

                    <h2 id="mtProfileName"></h2>

                    <p id="mtProfileRole"></p>

                    <span id="mtProfileStatus"></span>

                </section>

             

                  <section class="mt-performance-card">

    <section class="mt-profile-stats">

        <div>
            <strong id="mtMembersAdded">—</strong>
            <small>Members Added</small>
            <button type="button"
    id="mtViewMembers"
    class="mt-view-btn"
    disabled>
    View ›
</button>
        </div>

        <div>
            <strong id="mtFeesCollected">—</strong>
            <small>Fees Collected</small>
            <button type="button"
    id="mtViewFees"
    class="mt-view-btn"
    disabled>
    View ›
</button>
        </div>

    </section>

    <section class="mt-performance-breakdown">

        <div class="mt-performance-row">
            <span>Cash Collection</span>
            <strong id="mtCashCollection">—</strong>
        </div>

        <div class="mt-performance-row">
            <span>UPI Collection</span>
            <strong id="mtUPICollection">—</strong>
        </div>

        <div class="mt-performance-row"
     style="display: none !important;">
    <span>Received Transaction</span>
    <strong id="mtTransactions">—</strong>
</div>

    </section>

</section>

<p id="mtPerformanceMessage"
   class="mt-note"
   role="status">

    Loading staff performance...

</p>

                  <div class="mt-group-title">
    TRAINER INFORMATION
</div>

                <div class="mt-detail-row">

                    <span>Email</span>

                    <strong id="mtProfileEmail"></strong>

                </div>

                <div class="mt-detail-row">

                    <span>Role</span>

                    <strong id="mtRoleValue"></strong>

                </div>

                <div class="mt-detail-row">

                    <span>Request Date</span>

                    <strong id="mtJoinedDate"></strong>

                </div>

                <div class="mt-group-title">

                    TRAINER MANAGEMENT

                </div>
                     
                <button type="button"
    class="mt-action-row"
    id="mtEditRole">

    <span>Edit Staff Role</span>

    <span>›</span>

</button>

<div id="mtRoleEditor" hidden>

    <label for="mtRoleSelect">
        Staff Role
    </label>

    <select id="mtRoleSelect">

        <option value="Trainer">
            Trainer
        </option>

        <option value="Senior Trainer">
            Senior Trainer
        </option>

        <option value="Manager">
            Manager
        </option>

    </select>

    <div class="mt-editor-buttons">

        <button type="button"
            id="mtCancelRole">

            Cancel

        </button>

        <button type="button"
            id="mtSaveRole">

            Save Changes

        </button>

    </div>

</div>

                <button type="button"
                    class="mt-action-row"
                    id="mtPermissions">

                    <span>Roles & Permissions</span>

                    <span>›</span>


                </button>
<button type="button"
    class="mt-action-row"
    id="mtActivityHistory">

    <span>Activity History</span>

    <span>›</span>

</button>
                <div class="mt-group-title">

                    ACCESS CONTROL

                </div>
                      
                <button type="button"
    class="mt-action-row"
    id="mtToggleAccess">

    <span id="mtAccessLabel"></span>

    <span>›</span>

</button>

                <button type="button"
                    class="mt-action-row mt-danger"
                    id="mtRemoveTrainer">

                    <span>Remove from Team</span>

                    <span>›</span>

                </button>

                <p id="mtProfileMessage"
                    role="status"></p>

            `;

/* ==========================================
   MT.4 — LOAD STAFF PERFORMANCE
========================================== */
/* ==========================================
   MT.5 — TRAINER PERFORMANCE DETAILS
========================================== */

let trainerPerformanceData = null;

function openPerformanceDetails(type) {

    if (!valid() || !trainerPerformanceData) return;

    const isMembers = type === "members";

    const records = isMembers
        ? trainerPerformanceData.memberDetails || []
        : trainerPerformanceData.paymentDetails || [];

    const detail = element("section", "mt-detail-screen");

    detail.id = "mtPerformanceDetails";

    const previousNodes = Array.from(profile.children)
        .map(node => ({
            node,
            display: node.style.getPropertyValue("display"),
            priority: node.style.getPropertyPriority("display")
        }));

    previousNodes.forEach(item => {
        item.node.style.setProperty(
            "display", "none", "important"
        );
    });

    const formatMoney = value =>
        Number(value || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });

    const formatDate = value => {

        if (!value) return "Date unavailable";

        const d = new Date(value);

        return Number.isFinite(d.getTime())
            ? d.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            })
            : "Date unavailable";
    };

    /* TOP NAVIGATION */

    const heading = element("div", "mt-detail-heading");

    const back = element(
        "button",
        "mt-detail-back",
        "‹"
    );

    back.type = "button";
    back.id = "mtPerformanceBack";
    back.setAttribute("aria-label", "Go back");

    const titleBox = element("div", "mt-detail-title");

    titleBox.append(
        element(
            "h2",
            "",
            isMembers ? "Members Added" : "Fees Collected"
        ),
        element(
            "small",
            "",
            isMembers
                ? `Total ${records.length} Members Added`
                : `Total ${formatMoney(
                    trainerPerformanceData.feesCollected
                )} Collected`
        )
    );

    heading.append(back, titleBox);
    detail.append(heading);

    back.onclick = () => {

        detail.remove();

        previousNodes.forEach(item => {

            if (item.display) {

                item.node.style.setProperty(
                    "display",
                    item.display,
                    item.priority
                );

            } else {

                item.node.style.removeProperty("display");

            }

        });

        profile.scrollTop = 0;
    };

    /* PAYMENT FILTERS */

    let selectedMethod = "All";

    const filters = element("div", "mt-detail-filters");

    if (!isMembers) {

        ["All", "Cash", "UPI"].forEach(method => {

            const count = method === "All"
                ? records.length
                : records.filter(
                    r => r.method === method
                ).length;

            const button = element(
                "button",
                "mt-filter-btn" +
                    (method === "All" ? " active" : ""),
                `${method} (${count})`
            );

            button.type = "button";

            button.onclick = () => {

                selectedMethod = method;

                filters.querySelectorAll("button")
                    .forEach(b =>
                        b.classList.toggle(
                            "active", b === button
                        )
                    );

                renderRecords();
            };

            filters.append(button);

        });

        detail.append(filters);
    }

    /* SEARCH BAR */

    const search = element("input", "mt-detail-search");

    search.type = "search";

    search.placeholder = isMembers
        ? "Search member..."
        : "Search transaction...";

    search.setAttribute("aria-label", search.placeholder);

    detail.append(search);

    const list = element("div", "mt-detail-list");

    detail.append(list);

    /* MEMBER AND PAYMENT CARDS */

    function renderRecords() {

        const keyword = search.value.trim().toLowerCase();

        const filtered = records.filter(record => {

            const matchesSearch = [
                record.name,
                record.phone,
                record.method,
                record.amount
            ].join(" ").toLowerCase().includes(keyword);

            const matchesMethod =
                isMembers ||
                selectedMethod === "All" ||
                record.method === selectedMethod;

            return matchesSearch && matchesMethod;

        }).sort((a, b) =>
            String(b.joinedAt || b.date || "")
                .localeCompare(
                    String(a.joinedAt || a.date || "")
                )
        );

        list.replaceChildren();

        if (!filtered.length) {

            list.append(
                element(
                    "div",
                    "mt-detail-empty",
                    isMembers
                        ? "No members found"
                        : "No payment transactions found"
                )
            );

            return;
        }

        filtered.forEach(record => {

            const card = element(
                "article",
                "mt-detail-card"
            );

            const avatar = element(
                "div",
                "mt-detail-avatar",
                initials(record.name || "Member")
            );

            const info = element("div", "mt-detail-info");

            info.append(
                element(
                    "strong",
                    "",
                    record.name || "Unknown Member"
                ),
                element(
                    "small",
                    "",
                    isMembers
                        ? record.phone || "No mobile number"
                        : formatDate(record.date)
                )
            );

            const right = element(
                "div",
                "mt-detail-right"
            );

            if (isMembers) {

                right.append(
                    element(
                        "span",
                        "mt-detail-badge",
                        "Added"
                    ),
                    element(
                        "small",
                        "",
                        formatDate(record.joinedAt)
                    )
                );

            } else {

                right.append(
                    element(
                        "strong",
                        "",
                        formatMoney(record.amount)
                    ),
                    element(
                        "span",
                        "mt-detail-badge " +
                        (record.method === "UPI"
                            ? "upi" : "cash"),
                        record.method
                    )
                );

            }

            card.append(avatar, info, right);

            list.append(card);

        });

    }

    search.oninput = renderRecords;

    profile.append(detail);

    profile.scrollTop = 0;

    renderRecords();

}
async function loadStaffPerformance() {

    if (!valid()) return;

    const message =
        find("#mtPerformanceMessage");

    try {

        const result = await secureRequest(

            "/api/team/staff/" +

            encodeURIComponent(trainer.id) +

            "/performance"

        );

        if (
            !valid() ||
            !message.isConnected ||
            profile.hidden
        ) {

            return;

        }

        if (
            !result.success ||
            !result.performance
        ) {

            throw new Error(
                "Unable to load performance."
            );

        }

      const stats = result.performance;

trainerPerformanceData = stats;
const viewMembers = find("#mtViewMembers");
const viewFees = find("#mtViewFees");

viewMembers.disabled = !Array.isArray(
    stats.memberDetails
);

viewFees.disabled = !Array.isArray(
    stats.paymentDetails
);

viewMembers.onclick = () =>
    openPerformanceDetails("members");

viewFees.onclick = () =>
    openPerformanceDetails("fees");

        const currency = value =>

            Number(value || 0).toLocaleString(

                "en-IN",

                {

                    style: "currency",

                    currency: "INR",

                    maximumFractionDigits: 2,

                    minimumFractionDigits: 0

                }

            );


        find("#mtMembersAdded").textContent =
            stats.membersAdded;

        find("#mtFeesCollected").textContent =
            currency(stats.feesCollected);

        find("#mtCashCollection").textContent =
            currency(stats.cashCollection);

        find("#mtUPICollection").textContent =
            currency(stats.upiCollection);

        find("#mtTransactions").textContent =
            stats.transactions;

       message.textContent = "";

    } catch (error) {

        if (valid() && message.isConnected) {

            message.textContent =

                error.message ||

                "Unable to load performance.";

        }

    }

}

loadStaffPerformance();

/* TRAINER INFORMATION PAGE */

const infoPanel = document.createElement("div");

infoPanel.id = "mtTrainerInfoPage";
infoPanel.hidden = true;

const infoBack = element(
    "button",
    "mt-back",
    "← Trainer Information"
);

infoBack.type = "button";
infoBack.id = "mtInfoBack";
infoBack.innerHTML = `
    <span class="mt-info-back-icon">
        <svg viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round">

            <path d="m15 6-6 6 6 6"/>

        </svg>
    </span>

    <span class="mt-info-back-title">
        Trainer Information
    </span>
`;

infoPanel.append(infoBack);

const infoFields = [
    ["Name", trainer.name],
    ["Age", trainer.age],
    ["Gender", trainer.gender],
    ["City", trainer.city],
    ["State", trainer.state],
    ["Role", staffRole(trainer)]
];

infoFields.forEach(([label, value]) => {

    const row = element("div", "mt-detail-row");

    row.append(
        element("span", "", label),
        element("strong", "", value ?? "Not provided")
    );

    infoPanel.append(row);

});

/* Hide old information and management sections */

const oldInfoStart = Array.from(
    profile.querySelectorAll(".mt-group-title")
).find(node =>
    node.textContent.trim() === "TRAINER INFORMATION"
);

const trainerRemoveAction = find("#mtRemoveTrainer");

if (oldInfoStart && trainerRemoveAction) {

    let currentNode = oldInfoStart;

    while (
        currentNode &&
        currentNode !== trainerRemoveAction
    ) {

        currentNode.style.setProperty(
            "display",
            "none",
            "important"
        );

        currentNode = currentNode.nextElementSibling;

    }

}

profile.append(infoPanel);

let savedProfileDisplay = [];

function openTrainerInformation() {

    if (!valid()) return;

    savedProfileDisplay = [];

    Array.from(profile.children).forEach(node => {

        if (node === infoPanel) return;

        savedProfileDisplay.push({
            node,
            value: node.style.getPropertyValue("display"),
            priority: node.style.getPropertyPriority("display")
        });

        node.style.setProperty(
            "display",
            "none",
            "important"
        );

    });

    infoPanel.hidden = false;
    profile.scrollTop = 0;

}

const trainerInfoCard = find("#mtOpenTrainerInfo");


trainerInfoCard.onclick = openTrainerInformation;

trainerInfoCard.onkeydown = event => {

    if (event.key === "Enter" || event.key === " ") {

        event.preventDefault();
        openTrainerInformation();

    }

};

infoBack.onclick = () => {

    infoPanel.hidden = true;

    savedProfileDisplay.forEach(item => {

        if (item.value) {

            item.node.style.setProperty(
                "display",
                item.value,
                item.priority
            );

        } else {

            item.node.style.removeProperty("display");

        }

    });

    profile.scrollTop = 0;

};


            find("#mtProfileAvatar").textContent =
                initials(trainer.name);

            find("#mtProfileName").textContent =
                trainer.name || "Trainer";

            find("#mtProfileRole").textContent =
                staffRole(trainer);

            find("#mtProfileStatus").textContent =
                staffStatus(trainer);

            find("#mtProfileStatus").className =

                "mt-status " +

                staffStatus(trainer).toLowerCase();

            find("#mtProfileEmail").textContent =
                trainer.email || "Unavailable";

            find("#mtRoleValue").textContent =
                staffRole(trainer);


            const joined = new Date(trainer.createdAt);

            find("#mtJoinedDate").textContent =

                Number.isFinite(joined.getTime())

                    ? joined.toLocaleDateString("en-IN", {

                        day: "numeric",

                        month: "short",

                        year: "numeric"

                    })

                    : "Unavailable";


            find("#mtProfileBack").onclick = () => {

                profile.hidden = true;

                profile.replaceChildren();

                find("#mtDirectory").hidden = false;

            };

find("#mtActivityHistory").onclick = () => {

    if (!valid()) return;

    openActivityHistory(trainer);

};
           find("#mtPermissions").onclick = () => {

    if (!valid()) return;

    window.gymSelectedPermissionTrainer = {
        id: trainer.id,
        ownerUid: activeUID
    };

    go("Roles & Permissions");

};

/* ==========================================
   MT.2 — STAFF ROLE AND ACCESS CONTROL
========================================== */

let staffUpdating = false;

const roleEditor = find("#mtRoleEditor");

const roleSelect = find("#mtRoleSelect");

const editRoleButton = find("#mtEditRole");

const accessButton = find("#mtToggleAccess");
/* Hide unwanted trainer actions */

profile.querySelectorAll("button").forEach(btn => {

    if (
        /^(Activity History|Suspend Access|Reactivate Access)\s*[›→>]?$/i
        .test(btn.textContent.trim())
    ) {
        btn.style.setProperty(
            "display",
            "none",
            "important"
        );
    }

});

accessButton.style.setProperty(
    "display",
    "none",
    "important"
);

const permissionsButton = find("#mtPermissions");

roleSelect.value = staffRole(trainer);

find("#mtAccessLabel").textContent =

    trainer.status === "suspended"

        ? "Reactivate Access"

        : "Suspend Access";

permissionsButton.disabled =
    trainer.status !== "approved";


/* OPEN ROLE EDITOR */

editRoleButton.onclick = () => {

    if (!valid() || staffUpdating) return;

    roleEditor.hidden = !roleEditor.hidden;

    roleSelect.value = staffRole(trainer);

};


find("#mtCancelRole").onclick = () => {

    if (staffUpdating) return;

    roleEditor.hidden = true;

};


/* SECURE STAFF UPDATE */

async function updateStaff(action, extra = {}) {

    if (!valid() || staffUpdating) return;

    staffUpdating = true;

    const message = find("#mtProfileMessage");

    const controls = Array.from(
        profile.querySelectorAll("button, select")
    );

    const previousStates = controls.map(
        control => control.disabled
    );

    controls.forEach(control => {

        control.disabled = true;

    });

    message.textContent = "Updating staff...";

    try {

        const result = await secureRequest(

            "/api/team/staff/" +
                encodeURIComponent(trainer.id),

            "PATCH",

            {

                action,

                ...extra

            }

        );

        if (!valid() || !message.isConnected) return;

        if (!result.success) {

            throw new Error(
                "Unable to update staff."
            );

        }

        trainer.status = result.status;

        trainer.staffRole = result.staffRole;

        trainers = trainers.map(item =>

            item.id === trainer.id

                ? {

                    ...item,

                    status: result.status,

                    staffRole: result.staffRole

                }

                : item

        );

        updateStatistics();

        renderDirectory();

        openStaffProfile(trainer);

        find("#mtProfileMessage").textContent =

            action === "role"

                ? "Staff role updated successfully."

                : action === "suspend"

                    ? "Trainer access suspended."

                    : "Trainer access restored.";

    } catch (error) {

        if (valid() && message.isConnected) {

            message.textContent =

                error.message ||
                "Unable to update staff.";

        }

    } finally {

        staffUpdating = false;

        controls.forEach((control, index) => {

            if (control.isConnected) {

                control.disabled =
                    previousStates[index];

            }

        });

    }

}


/* SAVE STAFF ROLE */

find("#mtSaveRole").onclick = async () => {

    const selectedRole = roleSelect.value;

    if (
        !["Trainer", "Senior Trainer", "Manager"]
            .includes(selectedRole)
    ) return;

    await updateStaff("role", {

        staffRole: selectedRole

    });

};


/* SUSPEND OR REACTIVATE ACCESS */
accessButton.classList.add("mt-hide-access");
accessButton.onclick = async () => {

    if (!valid() || staffUpdating) return;

    const suspended =
        trainer.status === "suspended";

    const confirmed = confirm(

        suspended

            ? "Restore this trainer's dashboard access?"

            : "Suspend this trainer's dashboard access? Their existing permissions will be preserved."

    );

    if (!confirmed) return;

    await updateStaff(

        suspended

            ? "reactivate"

            : "suspend"

    );

};

            /* REMOVE TRAINER */

            const removeButton = find("#mtRemoveTrainer");

            removeButton.disabled =

    !["approved", "suspended"]
        .includes(trainer.status);
            removeButton.onclick = async () => {

                if (!valid() || removeButton.disabled) return;

                const confirmed = confirm(

                    "Remove " +

                    (trainer.name || "this trainer") +

                    " from your gym team? " +

                    "Their dashboard access will be revoked."

                );

                if (!confirmed) return;

                removeButton.disabled = true;

                const message = find("#mtProfileMessage");

                try {

                    message.textContent =
                        "Removing trainer...";

                    const result = await secureRequest(

                        "/api/team/requests/" +

                        encodeURIComponent(trainer.id),

                        "PATCH",

                        {

                            action: "revoke"

                        }

                    );

                    if (!valid()) return;

                    if (!result.success) {

                        throw new Error(
                            "Unable to remove trainer."
                        );

                    }

                    trainers = trainers.filter(

                        t => t.id !== trainer.id

                    );

                    profile.hidden = true;

                    profile.replaceChildren();

                    find("#mtDirectory").hidden = false;

                    updateStatistics();

                    renderDirectory();

                    await loadTeam();

                } catch (error) {

                    if (valid() && message.isConnected) {

                        message.textContent =

                            error.message ||

                            "Unable to remove trainer.";

                    }

                } finally {

                    if (removeButton.isConnected) {

                        removeButton.disabled = false;

                    }

                }

            };

        }
/* ==========================================
   MT.5 — STAFF ACTIVITY HISTORY
========================================== */

async function openActivityHistory(trainer) {

    if (!valid()) return;

    const profile = find("#mtProfile");

    profile.innerHTML = `

        <button type="button"
            class="mt-back"
            id="mtActivityBack">

            ← Staff Profile

        </button>

        <div class="mt-heading">

            <h1>Activity History</h1>

            <p>Track staff operations and updates.</p>

        </div>

        <section class="mt-activity-person">

            <div class="mt-avatar"
                id="mtActivityAvatar"></div>

            <div>

                <strong id="mtActivityName"></strong>

                <small id="mtActivityRole"></small>

                <small id="mtLastActive">

                    Loading last activity...

                </small>

            </div>

        </section>

        <div class="mt-filters">

            <button type="button"
                class="active"
                data-mt-activity="All">All</button>

            <button type="button"
                data-mt-activity="Members">Members</button>

            <button type="button"
                data-mt-activity="Payments">Payments</button>

            <button type="button"
                data-mt-activity="Access">Access</button>

        </div>

        <div class="mt-section-heading">

            <h2>Recent Activity</h2>

            <small id="mtActivityCount"></small>

        </div>

        <div id="mtActivityList"></div>

        <p class="mt-note"
            id="mtActivityMessage"
            role="status">

            Loading activity history...

        </p>

    `;

    const list = find("#mtActivityList");

    let activities = [];

    let selected = "All";

    find("#mtActivityAvatar").textContent =
        initials(trainer.name);

    find("#mtActivityName").textContent =
        trainer.name || "Trainer";

    find("#mtActivityRole").textContent =
        staffRole(trainer);

    find("#mtActivityBack").onclick = () => {

        if (valid()) {

            openStaffProfile(trainer);

        }

    };

    function activityValid() {

        return valid() && list.isConnected;

    }

    function formatDate(value) {

        if (!value) return "Not recorded yet";

        const date = new Date(value);

        if (!Number.isFinite(date.getTime())) {
            return "Unavailable";
        }

        return date.toLocaleString("en-IN", {

            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZone: "Asia/Kolkata"

        });

    }

    const activityInfo = {

        member_added: {
            title: "Member Added",
            category: "Members",
            symbol: "+"
        },

        member_updated: {
            title: "Member Updated",
            category: "Members",
            symbol: "↻"
        },

        member_deleted: {
            title: "Member Deleted",
            category: "Members",
            symbol: "−"
        },

        payment_collected: {
            title: "Payment Collected",
            category: "Payments",
            symbol: "₹"
        },

        role_updated: {
            title: "Staff Role Updated",
            category: "Access",
            symbol: "✓"
        },

        access_suspended: {
            title: "Access Suspended",
            category: "Access",
            symbol: "Ⅱ"
        },

        access_reactivated: {
            title: "Access Reactivated",
            category: "Access",
            symbol: "✓"
        }

    };

    function renderActivities() {

        if (!activityValid()) return;

        list.replaceChildren();

        const records = activities.filter(activity =>

            selected === "All" ||

            activityInfo[activity.type]?.category === selected

        );

        find("#mtActivityCount").textContent =
            records.length + " records";

        if (!records.length) {

            list.append(
                element(
                    "p",
                    "mt-empty",
                    "No activity recorded."
                )
            );

            return;

        }

        records.forEach(activity => {

            const info = activityInfo[activity.type] || {
                title: "Staff Activity",
                symbol: "•"
            };

            const details = activity.details || {};

            let title = info.title;

            let description = details.memberName || "";

            if (activity.type === "payment_collected") {

                title = details.method === "UPI"
                    ? "UPI Payment Collected"
                    : "Cash Payment Collected";

                description =

                    Number(details.amount || 0)
                        .toLocaleString("en-IN", {
                            style: "currency",
                            currency: "INR"
                        }) +

                    (
                        details.memberName
                            ? " · " + details.memberName
                            : ""
                    );

            }

            if (activity.type === "role_updated") {

                description =

                    (details.previousRole || "Trainer") +

                    " → " +

                    (details.newRole || "Trainer");

            }

            const row = element(
                "div",
                "mt-activity-row"
            );

            const symbol = element(
                "div",
                "mt-activity-icon",
                info.symbol
            );

            const content = element(
                "div",
                "mt-activity-content"
            );

            content.append(
                element("strong", "", title)
            );

            if (description) {

                content.append(
                    element("small", "", description)
                );

            }

            content.append(

                element(
                    "small",
                    "mt-activity-time",
                    formatDate(activity.createdAt)
                )

            );

            row.append(symbol, content);

            list.append(row);

        });

    }

    profile.querySelectorAll("[data-mt-activity]")
        .forEach(button => {

            button.onclick = () => {

                selected = button.dataset.mtActivity;

                profile.querySelectorAll(
                    "[data-mt-activity]"
                ).forEach(item => {

                    item.classList.toggle(
                        "active",
                        item === button
                    );

                });

                renderActivities();

            };

        });

    try {

        const result = await secureRequest(

            "/api/team/staff/" +

            encodeURIComponent(trainer.id) +

            "/activity"

        );

        if (!activityValid()) return;

        if (
            !result.success ||
            !Array.isArray(result.activities)
        ) {

            throw new Error(
                "Unable to load activity history."
            );

        }

        activities = result.activities;

        find("#mtLastActive").textContent =

            "Last recorded activity: " +

            formatDate(result.lastActiveAt);

        find("#mtActivityMessage").textContent =

            "Showing up to 100 recent recorded activities.";

        renderActivities();

    } catch (error) {

        if (activityValid()) {

            find("#mtActivityMessage").textContent =

                error.message ||

                "Unable to load activity history.";

        }

    }

}

        /* LOAD REAL TEAM RECORDS */

        async function loadTeam() {

            if (!valid() || loading) return;

            loading = true;

            find("#mtRefresh").disabled = true;

            find("#mtMessage").textContent =
                "Loading team...";

            try {

                const result = await secureRequest(
                    "/api/team/requests"
                );

                if (!valid()) return;

                if (
                    !result.success ||
                    !Array.isArray(result.requests)
                ) {

                    throw new Error(
                        "Unable to load team."
                    );

                }

                trainers = result.requests.filter(

                    trainer =>

                        ["approved", "suspended"]

                            .includes(trainer.status)

                );

                updateStatistics();

                renderDirectory();

                find("#mtMessage").textContent = "";

            } catch (error) {

                if (valid()) {

                    trainers = [];

                    find("#mtTotal").textContent = "—";

                    find("#mtActive").textContent = "—";

                    find("#mtSuspended").textContent = "—";

                    find("#mtTeamList").replaceChildren();

                    find("#mtMessage").textContent =

                        error.message ||

                        "Unable to load team.";

                }

            } finally {

                loading = false;

                if (valid()) {

                    find("#mtRefresh").disabled = false;

                }

            }

        }


        /* SEARCH AND FILTER EVENTS */

        find("#mtSearch").oninput = renderDirectory;

        root.querySelectorAll("[data-mt-filter]")

            .forEach(button => {

                button.onclick = () => {

                    selectedFilter =
                        button.dataset.mtFilter;

                    root.querySelectorAll(
                        "[data-mt-filter]"
                    ).forEach(item => {

                        item.classList.toggle(

                            "active",

                            item === button

                        );

                    });

                    renderDirectory();

                };

            });


        find("#mtRefresh").onclick = loadTeam;


        const crumb = document.getElementById("crumb");

        if (crumb) {

            crumb.textContent = "Manage Team";

        }


        document.querySelectorAll(

            "#gymMobileNav button, #nav button"

        ).forEach(button => {

            button.classList.remove("active");

            button.removeAttribute("aria-current");

        });


        loadTeam();

    }


    /* CONNECT MANAGE TEAM PAGE */

    const previousRender = render;

    render = function (...args) {

        if (

            mobile.matches &&

            page === "Manage Team"

        ) {

            mobileManageTeam();

            return;

        }

        return previousRender.apply(this, args);

    };


    mobile.addEventListener("change", () => {

        if (

            !mobile.matches &&

            page === "Manage Team"

        ) {

            go("Overview");

        }

    });

})();
/* ==========================================
   AD.2 — ACTIVE DEVICES PAGE
========================================== */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function mobileActiveDevices() {

        const app = document.getElementById("app");

        const session = captureSettingsSession();

        let loading = false;

        const icons = {

            laptop: `
                <rect x="4" y="3" width="16"
                    height="14" rx="2"/>
                <path d="M2 21h20M4 17l-2 4M20 17l2 4"/>
            `,

            phone: `
                <rect x="6" y="2" width="12"
                    height="20" rx="3"/>
                <path d="M11 18h2"/>
            `,

            shield: `
                <path d="M12 2 3 6v6c0 5 9 10 9 10
                    s9-5 9-10V6z"/>
                <path d="m8 12 3 3 5-6"/>
            `,

            refresh: `
                <path d="M20 7v5h-5M4 17v-5h5"/>
                <path d="M5 8a8 8 0 0 1 13-3l2 3
                    M4 16l2 3a8 8 0 0 0 13-3"/>
            `,

            chevron: `
                <path d="m9 6 6 6-6 6"/>
            `

        };

        function icon(name) {

            return `
                <svg viewBox="0 0 24 24"
                    width="24"
                    height="24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true">

                    ${icons[name] || icons.laptop}

                </svg>
            `;

        }

        app.innerHTML = `

            <div id="adPage"
                class="gym-mobile-only">

                <div class="ad-heading">

                    <h1>Active Devices</h1>

                    <p>Manage your account sessions.</p>

                </div>

                <section class="ad-summary">

                    <div>

                        <span>Registered Sessions</span>

                        <strong id="adTotal">—</strong>

                        <small>Across your devices</small>

                    </div>

                    <div class="ad-summary-icon">

                        ${icon("laptop")}

                    </div>

                </section>

                <div class="ad-section-heading">

                    <span>THIS DEVICE</span>

                    <button type="button"
                        id="adRefresh"
                        style="background: #38a5ff !important; opacity: 1 !important;"
                        aria-label="Refresh devices">

                        ${icon("refresh")}

                    </button>

                </div>

                <div id="adCurrent"></div>

                <div class="ad-section-heading">

                    <span>OTHER DEVICES</span>

                </div>

                <div id="adOthers"></div>
<button type="button"
    id="adLogoutOthers"
    class="ad-logout-all"
    disabled>

    Sign Out All Other Devices

</button>
                <p id="adMessage"
                    class="ad-message"
                    role="status">

                    Loading your devices...

                </p>

                <div class="ad-security-note">

                    ${icon("shield")}

                    <p>
                        Review your registered devices
                        regularly to keep your account secure.
                    </p>

                </div>

                <dialog id="adDetails">

                    <div class="ad-details-heading">

                        <h2>Device Information</h2>

                        <button type="button"
                            id="adClose"
                            aria-label="Close details">

                            ×

                        </button>

                    </div>

                    <div id="adDetailsContent"></div>

                </dialog>

            </div>

        `;

        const root = document.getElementById("adPage");

        const find = selector =>
            root.querySelector(selector);

        function valid() {

            return root.isConnected &&

                page === "Active Devices" &&

                !workspace.hidden &&

                isSettingsSessionValid(session);

        }

        function element(tag, className, text) {

            const node = document.createElement(tag);

            if (className) {
                node.className = className;
            }

            if (text !== undefined) {
                node.textContent = text;
            }

            return node;

        }

        function formatDate(value) {

            if (!value) return "Unavailable";

            const date = new Date(value);

            if (!Number.isFinite(date.getTime())) {
                return "Unavailable";
            }

            return date.toLocaleString("en-IN", {

                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                timeZone: "Asia/Kolkata"

            });

        }

        function lastActive(value) {

            if (!Number.isFinite(value)) {
                return "Unavailable";
            }

            const minutes = Math.max(
                0,
                Math.floor((Date.now() - value) / 60000)
            );

            if (minutes < 1) {
                return "Just now";
            }

            if (minutes < 60) {
                return minutes + " min ago";
            }

            if (minutes < 1440) {
                return Math.floor(minutes / 60) +
                    " hours ago";
            }

            return formatDate(value);

        }

        function deviceIcon(device) {

            return ["Android", "iOS"].includes(device.os)
                ? "phone"
                : "laptop";

        }
/* AD.3 — REMOTE DEVICE LOGOUT */

let deviceActionWorking = false;

async function revokeDevice(device) {

    if (!valid() || deviceActionWorking) return;

    if (device?.current) return;

    const all = !device;

    const confirmed = confirm(

        all

            ? "Sign out all other devices?"

            : "Sign out " + device.device + "?"

    );

    if (!confirmed) return;

    deviceActionWorking = true;

    const message = find("#adMessage");

    const buttons = root.querySelectorAll("button");

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {

        const result = await secureRequest(

            all
                ? "/api/devices/revoke-others"
                : "/api/devices/revoke",

            "POST",

            all ? {} : { id: device.id }

        );

        if (!valid()) return;

        if (!result.success) {

            throw new Error(
                "Unable to sign out device."
            );

        }

        const dialog = find("#adDetails");

        if (dialog.open) dialog.close();

        await loadDevices();

        if (valid()) {

            message.textContent = all

                ? "Other devices signed out."

                : "Device signed out successfully.";

        }

    } catch (error) {

        if (valid()) {

            message.textContent = error.message;

        }

    } finally {

        deviceActionWorking = false;

        if (valid()) {

            buttons.forEach(button => {

                button.disabled = false;

            });

            find("#adLogoutOthers").disabled =
                !find("#adOthers")
                    .querySelector(".ad-device-row");

        }

    }

}
        /* DEVICE DETAILS POPUP */

        function openDeviceDetails(device) {

            if (!valid()) return;

            const dialog = find("#adDetails");

            const content = find("#adDetailsContent");

            content.replaceChildren();

            const avatar = element(
                "div",
                "ad-detail-avatar"
            );

            avatar.innerHTML = icon(deviceIcon(device));

            content.append(avatar);

            content.append(

                element(
                    "h3",
                    "ad-detail-name",
                    device.device
                )

            );

            const information = [

                ["Device", device.device],

                ["Operating System", device.os],

                ["Browser", device.browser],

                ["Registered At",
                    formatDate(device.loginAt)],

                ["Last Activity",
                    formatDate(device.lastActiveAt)],

                ["Session",
                    device.current
                        ? "Current session"
                        : "Registered session"]

            ];

            information.forEach(([label, value]) => {

                const row = element(
                    "div",
                    "ad-detail-row"
                );

                row.append(

                    element("span", "", label),

                    element("strong", "", value)

                );

                content.append(row);

            });
if (!device.current) {

    const logout = element(

        "button",

        "ad-device-logout",

        "Sign Out This Device"

    );

    logout.type = "button";

    logout.onclick = () => {

        revokeDevice(device);

    };

    content.append(logout);

}
            if (!dialog.open) {

                dialog.showModal();

            }

        }

        find("#adClose").onclick = () => {

            find("#adDetails").close();

        };

        /* DEVICE LIST ROW */

        function createDeviceRow(device) {

            const row = element(
                "button",
                "ad-device-row"
            );

            row.type = "button";

            const symbol = element(
                "div",
                "ad-device-icon"
            );

            symbol.innerHTML = icon(
                deviceIcon(device)
            );

            const content = element(
                "div",
                "ad-device-content"
            );

            content.append(

                element(
                    "strong",
                    "",
                    device.device
                ),

                element(
                    "small",
                    "",
                    device.browser + " · " + device.os
                )

            );

            if (device.current) {

                content.append(

                    element(
                        "span",
                        "ad-current-label",
                        "● Current session"
                    )

                );

            }

            content.append(

                element(
                    "small",
                    "",
                    "Last active: " +
                    lastActive(device.lastActiveAt)
                )

            );

            const arrow = element(
                "div",
                "ad-device-arrow"
            );

            arrow.innerHTML = icon(
                device.current ? "shield" : "chevron"
            );

            row.append(symbol, content, arrow);

            row.onclick = () => {

                openDeviceDetails(device);

            };

            return row;

        }

        /* LOAD REAL FIREBASE DEVICES */

        async function loadDevices() {

            if (!valid() || loading) return;

            loading = true;

            const refresh = find("#adRefresh");

            const message = find("#adMessage");

            refresh.disabled = true;

            message.textContent =
                "Loading your devices...";

            try {

                const result = await secureRequest(
                    "/api/devices"
                );

                if (!valid()) return;

                if (
                    !result.success ||
                    !Array.isArray(result.devices)
                ) {

                    throw new Error(
                        "Unable to load devices."
                    );

                }

                const devices = result.devices;

                find("#adTotal").textContent =
                    String(devices.length).padStart(2, "0");

                const current = find("#adCurrent");

                const others = find("#adOthers");

                current.replaceChildren();

                others.replaceChildren();

                devices.forEach(device => {

                    const row = createDeviceRow(device);

                    if (device.current) {

                        current.append(row);

                    } else {

                        others.append(row);

                    }

                });

                if (!current.children.length) {

                    current.append(

                        element(
                            "p",
                            "ad-empty",
                            "Current session unavailable."
                        )

                    );

                }

                if (!others.children.length) {

                    others.append(

                        element(
                            "p",
                            "ad-empty",
                            "No other registered devices."
                        )

                    );

                }
find("#adLogoutOthers").disabled =
    !devices.some(device => !device.current);
                message.textContent =
                    "Device information updated.";

            } catch (error) {

                if (valid()) {

                    message.textContent =
                        error.message ||
                        "Unable to load devices.";

                }

            } finally {

                loading = false;

                if (valid()) {

                    refresh.disabled = false;

                }

            }

        }

        find("#adRefresh").onclick = loadDevices;
find("#adLogoutOthers").onclick = () => {

    revokeDevice(null);

};
        const crumb = document.getElementById("crumb");

        if (crumb) {

            crumb.textContent = "Active Devices";

        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");

            button.removeAttribute("aria-current");

        });

        loadDevices();

    }

    /* CONNECT ACTIVE DEVICES PAGE */

    const previousRender = render;

    render = function (...args) {

        if (

            mobile.matches &&

            page === "Active Devices"

        ) {

            mobileActiveDevices();

            return;

        }

        return previousRender.apply(this, args);

    };

    mobile.addEventListener("change", () => {

        if (

            !mobile.matches &&

            page === "Active Devices"

        ) {

            go("Overview");

        }

    });

})();
/* =========================================
   GYM OS — ACTIVITY LOGS
========================================= */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function mobileActivityLogs() {

        const app = document.getElementById("app");
        const session = captureSettingsSession();

        app.innerHTML = `
            <div id="alPage" class="gym-mobile-only">

                <div class="ad-heading">
                    <h1>Activity Logs</h1>
                    <p>Monitor your account activities.</p>
                </div>

                <section class="ad-summary">
                    <div>
                        <span>Recent Activities</span>
                        <strong id="alTotal">—</strong>
                        <small>Latest 50 activities</small>
                    </div>

                    <div class="ad-summary-icon">
                        <svg width="28" height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.7">
                            <circle cx="12" cy="12" r="9"/>
                            <path d="M12 6v6l4 2"/>
                        </svg>
                    </div>
                </section>

                <div class="ad-section-heading">
                    <span>RECENT ACTIVITY</span>

                   <button type="button"
    id="alRefresh"
    aria-label="Refresh activities">

    <svg viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.3"
        stroke-linecap="round"
        stroke-linejoin="round">

        <path d="M20 7v5h-5"/>
        <path d="M4 17v-5h5"/>
        <path d="M6 8a7 7 0 0 1 12-2l2 3"/>
        <path d="M4 15l2 3a7 7 0 0 0 12-2"/>

    </svg>

</button>
                </div>

                <div id="alList"></div>

                <p id="alMessage"
                    class="ad-message"
                    role="status">
                    Loading activities...
                </p>

            </div>
        `;

        const root = document.getElementById("alPage");
        const list = root.querySelector("#alList");
        const message = root.querySelector("#alMessage");
        const refresh = root.querySelector("#alRefresh");
        const total = root.querySelector("#alTotal");

        let loading = false;

        function valid() {

            return root.isConnected &&
                page === "Activity Logs" &&
                !workspace.hidden &&
                isSettingsSessionValid(session);

        }

        const activityTypes = {

            login: {
                title: "Successful Login",
                icon: "↪",
                tone: "success"
            },

            logout: {
                title: "Account Logout",
                icon: "↗",
                tone: "neutral"
            },

            device_revoked: {
                title: "Device Removed",
                icon: "×",
                tone: "danger"
            },

            other_devices_revoked: {
                title: "Other Devices Signed Out",
                icon: "×",
                tone: "danger"
            }

        };

        function formatTime(value) {

            if (!value) return "Time unavailable";

            const time = new Date(
                value._seconds
                    ? value._seconds * 1000
                    : value
            );

            if (Number.isNaN(time.getTime())) {
                return "Time unavailable";
            }

            return time.toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit"
            });

        }

        async function loadActivities() {

            if (loading || !valid()) return;

            loading = true;
            refresh.disabled = true;

            message.textContent =
                "Loading activities...";

            try {

                const result = await secureRequest(
                    "/api/activity-logs"
                );

                if (!valid()) return;

                if (!Array.isArray(result?.logs)) {
                    throw new Error(
                        "Invalid activity response."
                    );
                }

                const logs = result.logs;

                total.textContent = String(
                    logs.length
                ).padStart(2, "0");

                list.innerHTML = "";

                logs.forEach(log => {

                    const info = activityTypes[log.type] || {
                        title: String(
                            log.type || "Account Activity"
                        ).replace(/_/g, " "),
                        icon: "•",
                        tone: "neutral"
                    };

                    const row =
                        document.createElement("article");

                    row.className = "al-row";

                    row.innerHTML = `
                        <div class="al-icon ${info.tone}">
                            ${esc(info.icon)}
                        </div>

                        <div class="al-info">
                            <strong>
                                ${esc(info.title)}
                            </strong>

                            <small>
                                ${esc(
                                    log.deviceName ||
                                    log.device?.name ||
                                    "Account activity"
                                )}
                            </small>

                            <time>
                                ${esc(
                                    formatTime(log.createdAt)
                                )}
                            </time>
                        </div>
                    `;

                    list.appendChild(row);

                });

                message.textContent = logs.length
                    ? "Showing recent account activities."
                    : "No activity recorded yet.";

            } catch (error) {

                if (valid()) {

                    message.textContent =
                        error.message ||
                        "Unable to load activities.";

                }

            } finally {

                loading = false;

                if (valid()) {
                    refresh.disabled = false;
                }

            }

        }

        refresh.onclick = loadActivities;

        const crumb = document.getElementById("crumb");

        if (crumb) {
            crumb.textContent = "Activity Logs";
        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");
            button.removeAttribute("aria-current");

        });

        loadActivities();

    }

    const previousRender = render;

    render = function (...args) {

        if (page === "Activity Logs") {

            if (mobile.matches) {
                mobileActivityLogs();
                return;
            }

            go("Overview");
            return;

        }

        return previousRender.apply(this, args);

    };

    mobile.addEventListener("change", () => {

        if (!mobile.matches &&
            page === "Activity Logs") {

            go("Overview");

        }

    });

})();
/* ==========================================
   GYM OS — ACCOUNT SECURITY
========================================== */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function renderAccountSecurity() {

        const user = firebaseAuth?.currentUser;

        if (!user || user.uid !== activeUID) return;

        const app = document.getElementById("app");

        const providers = user.providerData.map(
            item => item.providerId
        );

        const hasPassword = providers.includes("password");

        const methods = providers.map(provider => {

            if (provider === "google.com") {
                return "Google";
            }

            if (provider === "password") {
                return "Email & Password";
            }

            return provider;

        }).join(", ");

        function item(id, icon, title, description) {

            return `
                <button type="button"
                    class="as-item"
                    id="${id}">

                    <span class="as-icon">
                        ${icon}
                    </span>

                    <span class="as-info">
                        <strong>${title}</strong>
                        <small>${description}</small>
                    </span>

                    <span class="as-arrow">›</span>

                </button>
            `;

        }

        app.innerHTML = `

            <div id="asPage" class="gym-mobile-only">

                <div class="ad-heading">
                    <h1>Change Password</h1>
                    <p>Manage and protect your account.</p>
                </div>

                <section class="as-summary">

                    <small>Account Protection</small>

                    <h2>
                        ${user.emailVerified
                            ? "Email Verified"
                            : "Email Not Verified"}
                    </h2>

                    <p id="asEmail"></p>

                </section>

                <h3 class="as-label">
                    AUTHENTICATION
                </h3>

                <div class="as-group">

                    ${item(
                        "asVerify",
                        "✓",
                        "Email Verification",
                        user.emailVerified
                            ? "Verified email address"
                            : "Verify your email"
                    )}

                    ${item(
                        "asPassword",
                        "⚿",
                        "Account Security",
                        hasPassword
                            ? "Reset your account password"
                            : "Manage Google account password"
                    )}

                   

                </div>

                <h3 class="as-label">
                    SECURITY MANAGEMENT
                </h3>

                <div class="as-group">

                    ${item(
                        "asDevices",
                        "▣",
                        "Active Devices",
                        "Manage connected devices"
                    )}

                    ${item(
                        "asActivity",
                        "◷",
                        "Activity Logs",
                        "Review account activities"
                    )}

                </div>

                <h3 class="as-label">
                    ACCOUNT ACTIONS
                </h3>

                <button type="button"
                    id="asSignOutOthers"
                    class="as-danger">

                    Manage Sign Out Other Devices

                </button>

                <p id="asMessage"
                    role="status"></p>

            </div>

        `;

        const root = document.getElementById("asPage");

        const session = captureSettingsSession();

        function valid() {

            return root.isConnected &&
                page === "Account Security" &&
                !workspace.hidden &&
                firebaseAuth.currentUser?.uid === user.uid &&
                isSettingsSessionValid(session);

        }

        const message = root.querySelector("#asMessage");

        root.querySelector("#asEmail").textContent =
            user.email || "";

        root.querySelector("#asVerify").onclick =
            async function () {

                if (!valid()) return;

                this.disabled = true;

                try {

                   if (user.emailVerified) {

    message.textContent = "";

    gymShowEmailVerified();

} else {

                        await user.sendEmailVerification();

                        if (valid()) {
                            message.textContent =
                                "Verification email sent.";
                        }

                    }

                } catch (error) {

                    if (valid()) {
                        message.textContent =
                            "Unable to verify email. Try again.";
                    }

                } finally {

                    this.disabled = false;

                }

            };

        root.querySelector("#asPassword").onclick = function () {

    if (!valid()) return;

    if (!hasPassword) {
        message.textContent =
            "Manage your password through your Google Account.";
        return;
    }

    if (!user.email) return;

    if (document.getElementById("gymResetPopup")) return;

    const trigger = this;

    const popup = document.createElement("dialog");

    popup.id = "gymResetPopup";

    popup.setAttribute("aria-labelledby", "grpTitle");

    popup.innerHTML = `
        <div class="grp-card">

            <button type="button" class="grp-close"
                aria-label="Close">×</button>

            <div class="grp-icon">
                <svg viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <rect x="4" y="10" width="16"
                        height="11" rx="3"/>

                    <path d="M8 10V7a4 4 0 0 1 8 0v3"/>

                    <path d="M12 14v3"/>
                </svg>
            </div>

            <h2 id="grpTitle">Change Password</h2>

            <p class="grp-description">
                We'll send a secure password reset link
                to your registered email address.
            </p>

            <div class="grp-email-box">

                <svg viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="1.8">

                    <rect x="3" y="5" width="18"
                        height="14" rx="3"/>

                    <path d="m3 7 9 6 9-6"/>
                </svg>

                <div>
                    <small>Registered email</small>
                    <strong id="grpEmail"></strong>
                </div>

            </div>

            <p id="grpMessage" role="status"></p>

            <button type="button" id="grpSend">
                Send Reset Link
            </button>

            <button type="button" id="grpCancel">
                Cancel
            </button>

            <div class="grp-security">
                ✓ Secure password recovery
            </div>

        </div>
    `;

    document.body.appendChild(popup);

    popup.querySelector("#grpEmail").textContent =
        user.email;

    let sending = false;

    function closePopup() {

        if (sending) return;

        popup.close();
    }

    popup.addEventListener("close", () => {

        popup.remove();

        if (trigger.isConnected) trigger.focus();

    });

    popup.addEventListener("cancel", (e) => {

        if (sending) e.preventDefault();

    });

    popup.querySelector(".grp-close").onclick =
        closePopup;

    popup.querySelector("#grpCancel").onclick =
        closePopup;

    popup.querySelector("#grpSend").onclick =
        async function () {

            if (!valid()) {
                closePopup();
                return;
            }

            if (sending) return;

            sending = true;

            const sendButton = this;

            sendButton.disabled = true;
            sendButton.textContent = "Sending...";

            popup.querySelector("#grpCancel").disabled = true;

            popup.querySelector(".grp-close").disabled = true;

            popup.querySelector("#grpMessage").textContent = "";

            try {

                await firebaseAuth.sendPasswordResetEmail(
                    user.email
                );

                sending = false;

                if (!valid()) {
                    closePopup();
                    return;
                }

                popup.querySelector(".grp-card").innerHTML = `

                    <div class="grp-icon grp-success">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.2"
                            stroke-linecap="round"
                            stroke-linejoin="round">

                            <path d="m5 12 4 4L19 6"/>

                        </svg>

                    </div>

                    <h2 id="grpTitle">Check your email</h2>

                    <p class="grp-description">
                        A password reset link has been sent
                        to your registered email address.
                    </p>

                    <button type="button" id="grpDone">
                        Done
                    </button>

                `;

                popup.querySelector("#grpDone").onclick =
                    closePopup;

                popup.querySelector("#grpDone").focus();

            } catch (error) {

                sending = false;

                if (!valid()) {
                    closePopup();
                    return;
                }

                popup.querySelector("#grpMessage").textContent =
                    "Unable to send reset link. Please try again.";

                sendButton.disabled = false;

                sendButton.textContent = "Send Reset Link";

                popup.querySelector("#grpCancel").disabled = false;

                popup.querySelector(".grp-close").disabled = false;

            }

        };

    popup.showModal();

};

       

        root.querySelector("#asDevices").onclick = () => {

            if (valid()) go("Active Devices");

        };

        root.querySelector("#asActivity").onclick = () => {

            if (valid()) go("Activity Logs");

        };

        root.querySelector("#asSignOutOthers").onclick = () => {

            if (valid()) go("Active Devices");

        };

        const crumb = document.getElementById("crumb");

        if (crumb) {
            crumb.textContent = "Change Password";
        }

    }

    const previousRender = render;

    render = function (...args) {

        if (page === "Account Security") {

            if (mobile.matches) {

                renderAccountSecurity();
                return;

            }

            go("Overview");
            return;

        }

        return previousRender.apply(this, args);

    };

    mobile.addEventListener("change", () => {

        if (!mobile.matches &&
            page === "Account Security") {

            go("Overview");

        }

    });

})();

/* HOME QUICK ACTION NAVIGATION */

let gymQuickPage = null;

function openGymHomePage(name) {

    gymQuickPage = [
        "Members",
        "Payments",
        "Reports"
    ].includes(name) ? name : null;

    go(name);
}

const gymOriginalGo = go;

go = function (nextPage) {

    if (nextPage !== gymQuickPage) {
        gymQuickPage = null;
    }

    const result = gymOriginalGo.apply(this, arguments);

    document.body.classList.toggle(
        "gym-quick-page-open",
        gymQuickPage !== null && page === gymQuickPage
    );

    return result;
};
/* =========================================
   SHARE DASHBOARD — TRAINER AVATARS
========================================= */

(function () {

    const app = document.getElementById("app");

    if (!app) return;

    function upgradeTrainerAvatars() {

        if (!matchMedia("(max-width: 767px)").matches) return;

        const root = document.getElementById("gkSharePage");

        if (!root) return;

        root.querySelectorAll(".gi-team-header").forEach(header => {

            if (header.querySelector(".gi-trainer-avatar")) return;

            const name = header.querySelector(".gi-team-info strong");

            if (!name) return;

            const initials = name.textContent
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map(word => word.charAt(0))
                .join("")
                .toUpperCase();

            const avatar = document.createElement("div");

            avatar.className = "gi-trainer-avatar";
            avatar.textContent = initials || "T";
            avatar.setAttribute("aria-hidden", "true");

            header.prepend(avatar);

        });

    }

    const observer = new MutationObserver(upgradeTrainerAvatars);

    observer.observe(app, {
        childList: true,
        subtree: true
    });

    upgradeTrainerAvatars();

})();
/* =========================================
   OWNER PROFILE — FINAL PREMIUM UI
========================================= */

(function () {

    function applyOwnerProfileDesign(popup) {

        if (!matchMedia("(max-width: 767px)").matches) return;

        const dark =
            document.documentElement.dataset.gymTheme === "black";

        function css(element, styles) {

            if (!element) return;

            Object.entries(styles).forEach(([key, value]) => {
                element.style.setProperty(key, value, "important");
            });

        }

        // Main popup
        css(popup, {
           "background": dark
    ? "#171717"
    : "linear-gradient(155deg,#1257ad 0%,#153b91 48%,#292780 100%)",
            "padding": "0",
            "width": "calc(100% - 28px)",
            "max-width": "440px",
            "max-height": "90dvh",
            "border-radius": "24px",
            "border": "none",
            "box-sizing": "border-box",
            "overflow-y": "auto"
        });

        // Header
        css(popup.querySelector(".gm-popup-header"), {
            "background": "transparent",
            "padding": "18px",
            "margin": "0",
            "border-bottom": dark
                ? "1px solid #303030"
                : "1px solid #ffffff25"
        });

        css(popup.querySelector(".gm-popup-header h2"), {
            "color": "#ffffff",
            "font-size": "21px",
            "font-weight": "750"
        });

        // Remove unnecessary inner spacing
        css(popup.querySelector(".gm-popup-body"), {
            "padding": "16px",
            "background": "transparent"
        });

        popup.querySelectorAll(
            ".gm-setting-content, .gm-preserved-panel, .ps-user"
        ).forEach(el => {

            css(el, {
                "padding": "0",
                "margin": "0",
                "background": "transparent",
                "border": "none",
                "box-shadow": "none"
            });

        });

        // Form
        const form = popup.querySelector("#profileForm");

        css(form, {
            "display": "grid",
            "gap": "16px",
            "padding": "0",
            "margin": "0"
        });

        // Labels
        popup.querySelectorAll("#profileForm label").forEach(el => {

            css(el, {
                "font-size": "13px",
                "font-weight": "600",
                "color": dark ? "#dddddd" : "#d5e5ff"
            });

        });

        // Input fields
        popup.querySelectorAll("#profileForm input").forEach(el => {

            css(el, {
                "background": dark ? "#252525" : "#ffffff18",
                "border": dark
                    ? "1px solid #383838"
                    : "1px solid #cbdcf5",
                "border-radius": "12px",
                "height": "46px",
                "width": "100%",
                "padding": "0 12px",
                "font-size": "16px",
                "color": "#ffffff",
                "opacity": "1",
                "box-shadow": "none",
                "box-sizing": "border-box"
            });

        });

        // Edit button
        css(popup.querySelector("#ownerEditBtn"), {
            "background": dark ? "#252525" : "#ffffff18",
            "color": "#0869ed",
            "border": "1px solid #ffffff35",
            "border-radius": "12px",
            "height": "46px",
            "font-weight": "700"
        });

        // Save Changes button
        const saveBtn = popup.querySelector("#ownerSaveBtn");

        if (saveBtn) {

            css(saveBtn, {
                "background": saveBtn.disabled
                    ? "#a8c4eb"
                    : "linear-gradient(135deg,#159aff,#0048d9)",
                "color": "#ffffff",
                "border": "none",
                "border-radius": "12px",
                "height": "46px",
                "font-weight": "700",
                "opacity": "1"
            });

        }

        css(popup.querySelector(".owner-profile-actions"), {
            "display": "grid",
            "grid-template-columns": "1fr 1fr",
            "gap": "12px",
            "margin-top": "6px"
        });

    }

    function updateProfilePopup() {

        const popup = document.querySelector(
            'dialog.gm-settings-popup[aria-label="Owner Profile"][open]'
        );

        if (popup) {
            applyOwnerProfileDesign(popup);
        }

    }

    const observer = new MutationObserver(updateProfilePopup);

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
            "open",
            "disabled",
            "readonly",
            "data-gym-theme"
        ]
    });

    updateProfilePopup();

})();
/* ==========================================
   GYM OS — BENTO OWNER PROFILE
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");

    const icons = {
        gym: '<path d="M6 5v14M18 5v14M3 9v6M21 9v6M6 12h12"/>',
        state: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
        city: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
        email: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
        phone: '<path d="M5 3h4l2 5-3 2a13 13 0 0 0 6 6l2-3 5 2v4c0 5-18-1-18-14a2 2 0 0 1 2-2Z"/>',
        edit: '<path d="m14 5 5 5M4 20l5-1L21 7l-5-5L4 14z"/>'
    };

    function icon(name) {
        return `
            <svg viewBox="0 0 24 24"
                width="21" height="21"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round">
                ${icons[name] || ""}
            </svg>
        `;
    }

    function safe(value) {
        const el = document.createElement("span");
        el.textContent = String(value || "");
        return el.innerHTML;
    }

    function upgradeProfile() {

        if (!mobile.matches) return;

        const popup = document.querySelector(
            'dialog.gm-settings-popup[aria-label="Owner Profile"][open]'
        );

        if (!popup) return;

        if (popup.querySelector(".ob-bento")) return;

        const body = popup.querySelector(".gm-popup-body");

        const form = popup.querySelector("#profileForm");

        const editButton = popup.querySelector("#ownerEditBtn");

        if (!body || !form || !editButton) return;

        const panel = form.closest(".gm-preserved-panel") || form;

        function value(name) {
            return form.querySelector(
                `[name="${name}"]`
            )?.value?.trim() || "";
        }

        const firstName = value("firstName");
        const lastName = value("lastName");

        const fullName =
            `${firstName} ${lastName}`.trim() || "Gym Owner";

        const initials = (
            (firstName[0] || "") +
            (lastName[0] || "")
        ).toUpperCase() || "GO";

        const gymName = value("gymName");
        const state = value("state");
        const city = value("city");

        const email =
            value("email") ||
            form.querySelector('input[type="email"]')?.value ||
            "";

        const contact = value("contact");

        function infoCard(type, label, data, wide = false) {

            return `
                <div class="ob-info ${wide ? "ob-wide" : ""}">
                    <div class="ob-icon">
                        ${icon(type)}
                    </div>

                    <div class="ob-info-text">
                        <small>${label}</small>
                        <strong>
                            ${safe(data || "Not added")}
                        </strong>
                    </div>
                </div>
            `;
        }

        const bento = document.createElement("div");

        bento.className = "ob-bento";

        bento.innerHTML = `

            <div class="ob-identity">

                <div class="ob-avatar">
                    ${safe(initials)}
                </div>

                <div class="ob-identity-text">
                    <h3>${safe(fullName)}</h3>
                    <span>Gym Owner</span>
                </div>

            </div>

            <div class="ob-gym-card">

                <div class="ob-gym-icon">
                    ${icon("gym")}
                </div>

                <div>
                    <small>Gym Name</small>
                    <strong>
                        ${safe(gymName || "Not added")}
                    </strong>
                </div>

            </div>

            <div class="ob-grid">

                ${infoCard("state", "State", state)}

                ${infoCard("city", "City", city)}

                ${infoCard(
                    "email",
                    "Email Address",
                    email,
                    true
                )}

                ${infoCard(
                    "phone",
                    "Contact Number",
                    contact,
                    true
                )}

            </div>

            <button type="button" class="ob-edit">
                ${icon("edit")}
                Edit Profile
            </button>

        `;

        popup.classList.add("ob-profile-popup");

        panel.classList.add("ob-original-form");

        panel.style.setProperty(
            "display", "none", "important"
        );

        body.prepend(bento);

        bento.querySelector(".ob-edit").onclick = function () {

            bento.style.setProperty(
                "display", "none", "important"
            );

            panel.style.removeProperty("display");

            popup.classList.add("ob-editing");

            // Use existing edit functionality.
            editButton.click();

        };

        popup.addEventListener("close", function resetBento() {

            bento.remove();

            panel.style.removeProperty("display");

            panel.classList.remove("ob-original-form");

            popup.classList.remove(
                "ob-profile-popup",
                "ob-editing"
            );

        }, { once: true });

    }

    const observer = new MutationObserver(upgradeProfile);

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["open"]
    });

    upgradeProfile();

})();
/* ==========================================
   GYM OS — CUSTOM PROFILE CONFIRMATION
========================================== */

(function () {

    let confirming = false;

    window.gymProfilePopup = function (success = false) {

        return new Promise(resolve => {

            const popup = document.createElement("dialog");

            popup.className = "gym-save-popup";

            popup.setAttribute(
                "aria-labelledby", "gymSaveTitle"
            );

            popup.innerHTML = `
                <div class="gsp-icon">

                    ${success ? `
                        <svg viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="9"/>
                            <path d="m8 12 3 3 5-6"/>
                        </svg>
                    ` : `
                        <svg viewBox="0 0 24 24">
                            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z"/>
                            <path d="M7 3v6h10V3M7 21v-8h10v8"/>
                        </svg>
                    `}

                </div>

                <h2 id="gymSaveTitle">
                    ${success ? "Changes Saved!" : "Save Changes?"}
                </h2>

                <p>
                    ${success
                        ? "Your owner profile has been updated successfully."
                        : "Are you sure you want to update your owner profile?"
                    }
                </p>

                <div class="gsp-actions">

                    ${success ? "" : `
                        <button type="button"
                            class="gsp-cancel">
                            Cancel
                        </button>
                    `}

                    <button type="button"
                        class="gsp-ok">
                        OK
                    </button>

                </div>
            `;

            document.body.appendChild(popup);

            function finish(result) {

                popup.close();
                popup.remove();
                resolve(result);

            }

            popup.querySelector(".gsp-ok").onclick =
                () => finish(true);

            const cancel = popup.querySelector(".gsp-cancel");

            if (cancel) {
                cancel.onclick = () => finish(false);
            }

            popup.addEventListener("cancel", e => {

                e.preventDefault();
                finish(false);

            });

            popup.showModal();

        });

    };

    /* Confirmation before profile saving */

    const approvedForms = new WeakSet();

    document.addEventListener("submit", async function (e) {

        const form = e.target;

        if (form.id !== "profileForm") return;

        if (!matchMedia("(max-width: 767px)").matches) return;

        if (approvedForms.has(form)) {

            approvedForms.delete(form);
            return;

        }

        e.preventDefault();
        e.stopImmediatePropagation();

        if (confirming) return;

        confirming = true;

        try {

            const approved = await gymProfilePopup(false);

            if (!approved || !form.isConnected) return;

            approvedForms.add(form);

            try {
                form.requestSubmit();
            } finally {
                approvedForms.delete(form);
            }

        } finally {

            confirming = false;

        }

    }, true);

})();
/* Hide headings on main dashboard pages */

(function () {

    function updateMainPageHeading() {

        const bar = document.getElementById("gmUniversalBack");

        if (!bar) return;

        const heading = bar.querySelector("strong")
            ?.textContent.trim();

        const hideHeading = window.innerWidth <= 767 &&
            ["Members", "Payments", "Reports"].includes(heading);

        bar.style.setProperty(
            "display",
            hideHeading ? "none" : "",
            hideHeading ? "important" : ""
        );
    }

    const observer = new MutationObserver(
        updateMainPageHeading
    );

    observer.observe(
        document.getElementById("workspace"),
        {
            childList: true,
            subtree: true,
            characterData: true
        }
    );

    window.addEventListener("resize", updateMainPageHeading);

    updateMainPageHeading();

})();
/* ==========================================
   GYM OS — PREMIUM REPORTS DASHBOARD
========================================== */

(function () {

    const oldReports = renderFinancialReports;
    function svg(name) {

    const icons = {

        chart: `
            <path d="M3 3v18h18"/>
            <rect x="7" y="12" width="3" height="6" rx="1"/>
            <rect x="12" y="8" width="3" height="10" rx="1"/>
            <rect x="17" y="4" width="3" height="14" rx="1"/>
        `,

        users: `
            <circle cx="9" cy="7" r="3"/>
            <path d="M3 21v-3a6 6 0 0 1 12 0v3"/>
            <path d="M16 4a3 3 0 0 1 0 6"/>
            <path d="M17 13a5 5 0 0 1 4 5v3"/>
        `,

        check: `
            <circle cx="12" cy="12" r="9"/>
            <path d="m8 12 3 3 5-6"/>
        `,

        clock: `
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 7v5l4 2"/>
        `,

        wallet: `
            <rect x="3" y="5" width="18" height="15" rx="3"/>
            <path d="M3 10h18"/>
            <path d="M16 15h2"/>
        `
    };

    return `
        <svg xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round">

            ${icons[name] || icons.chart}

        </svg>
    `;
}
    let selectedMonth = month();
    let reportScreen = "Overview";
    let chartMode = "Month";
    let expiryMode = "Expiring";
    let paymentMode = "All";

    const reportIcons = {
        Revenue: "chart",
        Member: "users",
        Payment: "wallet",
        Expiry: "clock"
    };
/* ==========================================
   GYM OS — LIFETIME FINANCE GRAPH
========================================== */
const formatAmount = value =>
    Number(value || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

let lifetimePeriod = 12;

window.gymLifetimePeriod = function (months) {

    months = Number(months);

    if (![3, 6, 12].includes(months)) return;

    lifetimePeriod = months;

    renderPremiumReports();

};

function lifetimeFinanceGraph(data) {

    const now = new Date();

    const months = Array.from(
        { length: lifetimePeriod },
        (_, i) => {

            const d = new Date(
                now.getFullYear(),
                now.getMonth() - lifetimePeriod + 1 + i,
                1
            );

            return {

                key: d.getFullYear() + "-" +
                    String(d.getMonth() + 1).padStart(2, "0"),

                label: d.toLocaleDateString("en-GB", {
                    month: "short"
                })

            };

        }
    );

    const records = data.paid.filter(p =>
        months.some(m =>
            String(p.date || "").startsWith(m.key)
        )
    );

    const values = months.map(m =>
        sum(records.filter(p =>
            String(p.date || "").startsWith(m.key)
        ))
    );

    const cash = sum(records.filter(p =>
        String(p.method || "").toLowerCase() === "cash"
    ));

    const upi = sum(records.filter(p =>
        String(p.method || "").toLowerCase() === "upi"
    ));

    const total = sum(records);

    const highest = Math.max(0, ...values);

    const step = Math.pow(
        10,
        Math.floor(Math.log10(Math.max(highest / 4, 1)))
    );

    const max = Math.max(
        100,
        Math.ceil(highest / (step * 4)) * step * 4
    );

    const left = 46;
    const right = 330;
    const top = 28;
    const bottom = 180;

    const points = values.map((value, i) => ({

        x: left + (i / (values.length - 1)) *
            (right - left),

        y: bottom - (value / max) *
            (bottom - top),

        value

    }));

    let line = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length; i++) {

        const a = points[i - 1];
        const b = points[i];

        const mid = (a.x + b.x) / 2;

        line += ` C ${mid} ${a.y},
                    ${mid} ${b.y},
                    ${b.x} ${b.y}`;

    }

    const area = line +
        ` L ${right} ${bottom}
          L ${left} ${bottom} Z`;

    const compact = value => {

        if (value >= 100000) {
            return Number((value / 100000).toFixed(1)) + "L";
        }

        if (value >= 1000) {
            return Number((value / 1000).toFixed(1)) + "K";
        }

        return Math.round(value);

    };

    return `

        <div class="glf-dashboard">

            <div class="glf-filters">

                ${[3, 6, 12].map(n => `

                    <button type="button"
                        class="glf-filter ${
                            lifetimePeriod === n ? "selected" : ""
                        }"
                        onclick="gymLifetimePeriod(${n})">

                        ${n} Months

                    </button>

                `).join("")}

            </div>

            <section class="glf-graph-card">

                <div class="glf-graph-heading">

                    <span>Revenue</span>

                    <strong id="glf-selected-amount">
                        ${formatAmount(total)}
                    </strong>

                    <small id="glf-selected-month">
                        Last ${lifetimePeriod} months
                    </small>

                </div>

                <svg class="glf-chart"
                    viewBox="0 0 350 220"
                    xmlns="http://www.w3.org/2000/svg">

                    <defs>

                        <linearGradient id="glf-area"
                            x1="0%" y1="0%"
                            x2="0%" y2="100%">

                            <stop offset="0%"
                                stop-color="#00c8ff"
                                stop-opacity=".48"/>

                            <stop offset="100%"
                                stop-color="#00c8ff"
                                stop-opacity=".015"/>

                        </linearGradient>

                    </defs>

                    ${Array.from({length: 5}, (_, i) => {

                        const y = top +
                            (bottom - top) * i / 4;

                        return `

                            <line
                                x1="${left}"
                                y1="${y}"
                                x2="${right}"
                                y2="${y}"
                                stroke="#ffffff"
                                stroke-opacity=".12"
                                stroke-dasharray="4 5"/>

                            <text
                                x="36"
                                y="${y + 4}"
                                text-anchor="end"
                                class="glf-axis">

                                ${compact(max * (1 - i / 4))}

                            </text>

                        `;

                    }).join("")}

                    <path
                        d="${area}"
                        fill="url(#glf-area)"/>

                    <path
                        d="${line}"
                        fill="none"
                        stroke="#00bfff"
                        stroke-width="7"
                        opacity=".14"/>

                    <path
                        d="${line}"
                        fill="none"
                        stroke="#60e5ff"
                        stroke-width="2.8"
                        stroke-linecap="round"
                        class="glf-line"/>

                    ${points.map((p, i) => `

                        <circle
                            cx="${p.x}"
                            cy="${p.y}"
                            r="3.5"
                            fill="#ffffff"
                            stroke="#35d6ff"
                            stroke-width="2"/>

                        <circle
                            cx="${p.x}"
                            cy="${p.y}"
                            r="13"
                            fill="transparent"
                            class="glf-point"
                            role="button"
                            tabindex="0"
                            aria-label="${months[i].key}: ${p.value} rupees"
                            onclick="gymLifetimePoint(
                                ${p.value},
                                '${months[i].key}'
                            )"
                            onkeydown="if(event.key==='Enter'||event.key===' '){
                                event.preventDefault();
                                this.dispatchEvent(new MouseEvent('click'));
                            }"/>

                        ${(lifetimePeriod !== 12 ||
                            i % 2 === 0 ||
                            i === 11) ? `

                            <text
                                x="${p.x}"
                                y="205"
                                text-anchor="middle"
                                class="glf-axis">

                                ${months[i].label}

                            </text>

                        ` : ""}

                    `).join("")}

                </svg>

            </section>

           <div class="glf-info">

    <div class="glf-info-icon">

        <svg viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round">

            <circle cx="12" cy="12" r="9"/>
            <path d="M12 11v6"/>
            <circle cx="12" cy="7.5" r=".7"
                fill="currentColor"/>

        </svg>

    </div>

    <p>
        This graph shows your gym’s monthly revenue
        from confirmed payments. Select a time period
        to view trends and tap any point to see
        the monthly amount.
    </p>

</div>

</div>

`;

}

window.gymLifetimePoint = function (value, month) {

    const amount = document.getElementById(
        "glf-selected-amount"
    );

    const label = document.getElementById(
        "glf-selected-month"
    );

    if (amount) {

        amount.textContent = formatAmount(value);

    }

    if (label) {

        label.textContent = new Date(
            month + "-01T12:00:00"
        ).toLocaleDateString("en-GB", {

            month: "long",
            year: "numeric"

        });

    }

};
    function reportData() {

        const paid = db.payments.filter(paymentPaid);

        const monthly = paid.filter(p =>
            String(p.date || "").startsWith(selectedMonth)
        );

        const members = Array.from(
            new Map(db.members.map(m => [m.id, m])).values()
        );

        const active = members.filter(m =>
            status(m) === "Active"
        );

        const expired = members.filter(m =>
            status(m) === "Expired"
        );

        const expiring = members.filter(m =>
            status(m) === "Expiring"
        );

        const inactive = members.filter(m =>
            !["Active", "Expired", "Expiring"].includes(status(m))
        );

        const pending = members
            .map(m => currentPayment(m))
            .filter(p => p && !paymentPaid(p))
            .reduce((s, p) =>
                s + Number(p.dueAmount || 0), 0
            );

        const cash = sum(monthly.filter(p =>
            String(p.method).toLowerCase() === "cash"
        ));

        const upi = sum(monthly.filter(p =>
            String(p.method).toLowerCase() === "upi"
        ));

        return {
            paid,
            monthly,
            members,
            active,
            expired,
            expiring,
            inactive,
            pending,
            cash,
            upi,
            revenue: sum(monthly)
        };
    }

    function monthKey(offset = 0) {

        const d = new Date(selectedMonth + "-01T12:00:00");

        d.setMonth(d.getMonth() + offset);

        return d.getFullYear() + "-" +
            String(d.getMonth() + 1).padStart(2, "0");
    }

    function monthLabel(key) {

        return new Date(key + "-01T12:00:00")
            .toLocaleDateString("en-GB", {
                month: "short",
                year: "numeric"
            });
    }

    function monthPicker() {

        return `
            <input type="month"
                class="gr-month"
                aria-label="Report month"
                value="${esc(selectedMonth)}"
                onchange="gymReportMonth(this.value)">
        `;
    }

    function metric(icon, value, label, color) {

        return `
            <div class="gr-metric">
                <span class="gr-icon ${color}">
                    ${svg(icon)}
                </span>

                <div>
                    <strong>${value}</strong>
                    <small>${label}</small>
                </div>
            </div>
        `;
    }

    function revenueCard(data) {

        const previous = sum(data.paid.filter(p =>
            String(p.date || "").startsWith(monthKey(-1))
        ));

        const growth = previous > 0
            ? ((data.revenue - previous) / previous * 100)
            : null;

        return `
            <section class="gr-hero">

              <span>Money Received</span>

                <strong>${money(data.revenue)}</strong>

                <div class="gr-growth">

                    <b class="${growth !== null && growth < 0
                        ? "gr-negative" : ""}">

                        ${growth === null
                            ? "No comparison"
                            : `${growth >= 0 ? "↑ +" : "↓ "}${growth.toFixed(1)}%`
                        }

                    </b>

                    <small>vs ${monthLabel(monthKey(-1))}</small>

                </div>

                <div class="gr-bars" aria-hidden="true">
                    <i></i>
                    <i></i>
                    <i></i>
                    <i></i>
                </div>

            </section>
        `;
    }

    function revenueChart(data) {

        let points = [];

        if (chartMode === "Week") {

            const lastDay = new Date(
                Number(selectedMonth.slice(0, 4)),
                Number(selectedMonth.slice(5, 7)),
                0
            ).getDate();

            points = Array.from(
                { length: Math.ceil(lastDay / 7) },
                (_, i) => {

                    const start = i * 7 + 1;
                    const end = Math.min(start + 6, lastDay);

                    return {
                        label: `W${i + 1}`,
                        value: sum(data.monthly.filter(p => {
                            const day = Number(
                                String(p.date || "").slice(8, 10)
                            );
                            return day >= start && day <= end;
                        }))
                    };
                }
            );

        } else if (chartMode === "Year") {

            points = Array.from({ length: 12 }, (_, i) => {

                const key = selectedMonth.slice(0, 4) +
                    "-" + String(i + 1).padStart(2, "0");

                return {
                    label: monthLabel(key).split(" ")[0],
                    value: sum(data.paid.filter(p =>
                        String(p.date || "").startsWith(key)
                    ))
                };
            });

        } else {

            points = Array.from({ length: 6 }, (_, i) => {

                const key = monthKey(i - 5);

                return {
                    label: monthLabel(key).split(" ")[0],
                    value: sum(data.paid.filter(p =>
                        String(p.date || "").startsWith(key)
                    ))
                };
            });
        }

        const highest = Math.max(
            1, ...points.map(p => p.value)
        );

        const step = Math.max(
            1, Math.ceil(highest / 4)
        );

        const max = step * 4;

        const coords = points.map((p, i) => ({
            x: 45 + i * 275 / Math.max(1, points.length - 1),
            y: 145 - p.value / max * 115,
            ...p
        }));

        const line = coords.map((p, i) =>
            `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`
        ).join(" ");

        const area = line + " L 320 145 L 45 145 Z";

        return `
            <section class="gr-card gr-chart-card">

                <div class="gr-section-head">

                    <h3>${svg("chart")} Revenue Trend</h3>

                    <div class="gr-switch">
                        ${["Week", "Month", "Year"].map(mode => `
                            <button
                                class="${chartMode === mode ? "selected" : ""}"
                                onclick="gymReportChart('${mode}')">
                                ${mode}
                            </button>
                        `).join("")}
                    </div>

                </div>

                <svg class="gr-chart"
                    viewBox="0 0 345 175"
                    role="img"
                    aria-label="Revenue trend chart">

                    <defs>
                        <linearGradient id="grChartFill"
                            x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%"
                                stop-color="#168aff"
                                stop-opacity=".38"/>
                            <stop offset="100%"
                                stop-color="#168aff"
                                stop-opacity=".02"/>
                        </linearGradient>
                    </defs>

                    ${Array.from({ length: 5 }, (_, i) => {

                        const y = 30 + i * 28.75;
                        const value = max - i * step;

                        return `
                            <line x1="45" y1="${y}"
                                x2="325" y2="${y}"
                                stroke="currentColor"
                                opacity=".12"/>

                            <text x="36" y="${y + 4}"
                                text-anchor="end"
                                font-size="10"
                                fill="currentColor">

                                ${value >= 1000
                                    ? (value / 1000).toFixed(1).replace(/\.0$/, "") + "K"
                                    : value}

                            </text>
                        `;
                    }).join("")}

                    <path d="${area}"
                        fill="url(#grChartFill)"/>

                    <path d="${line}"
                        fill="none"
                        stroke="#087aff"
                        stroke-width="2.8"
                        stroke-linejoin="round"
                        stroke-linecap="round"/>

                    ${coords.map(p => `
                        <circle cx="${p.x}" cy="${p.y}"
                            r="3.8" fill="#087aff"
                            stroke="white" stroke-width="1.5">
                            <title>${p.label}: ${money(p.value)}</title>
                        </circle>

                        <text x="${p.x}" y="164"
                            text-anchor="middle"
                            font-size="${chartMode === "Year" ? 8 : 11}"
                            fill="currentColor">
                            ${p.label}
                        </text>
                    `).join("")}

                </svg>

            </section>
        `;
    }

    function downloadButton(type) {

        return `
            <button class="gr-download"
                onclick="gymReportDownload('${type}')">
                ↓ Download ${type === "Full" ? "Full Report" : "Report"} (PDF)
            </button>
        `;
    }
function reportChevron() {

    return `
        <svg class="gor-report-arrow"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">

            <path d="m9 5 7 7-7 7"/>

        </svg>
    `;

}
   function overview(data) {

    const formatAmount = value =>
        Number(value || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        });

    const inactiveCount =
        data.expired.length + data.inactive.length;

    return `

        <div class="gor-dashboard">

            <div class="gor-heading">

                <h2>Reports</h2>

                <div class="gor-month-picker">

                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="1.8">
                        <rect x="3" y="5" width="18"
                              height="16" rx="3"/>
                        <path d="M7 3v4M17 3v4M3 10h18"/>
                    </svg>

                    <span>
                        ${new Date(selectedMonth + "-01T12:00:00")
                            .toLocaleDateString("en-GB", {
                                month: "long",
                                year: "numeric"
                            })}
                    </span>

                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2">
                        <path d="m6 9 6 6 6-6"/>
                    </svg>

                   <input type="month"
       class="gor-month-input"
       aria-label="Report month"
       value="${esc(selectedMonth)}"
       onchange="gymReportMonth(this.value)">
                </div>

            </div>
<!-- MEMBERS OVERVIEW -->

<div class="gor-grid gor-members-top">

    <button type="button"
        class="gor-card gor-small gor-clickable"
        onclick="gymOpenReport('Member')">

        <span>Total Members</span>

        <strong>${data.members.length}</strong>

        ${reportChevron()}

    </button>

    <button type="button"
        class="gor-card gor-small gor-clickable"
        onclick="gymReportExpiry('Expired'); gymOpenReport('Expiry')">

        <span>Inactive Members</span>

        <strong>${inactiveCount}</strong>

        ${reportChevron()}

    </button>

</div>

<div class="gor-finance-row" style="
    background: transparent !important;
    background-image: none !important;
    border: none !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
">

<!-- MONEY RECEIVED -->

<button type="button"
    class="gor-card gor-revenue gor-clickable gor-equal-card"
    onclick="gymOpenReport('Revenue')">

    <span>Money Received</span>

    <strong>${formatAmount(data.revenue)}</strong>

    <small>
        ${data.monthly.length} confirmed payments
    </small>

    ${reportChevron()}

</button>

<!-- PENDING FEES -->

<button type="button"
    class="gor-card gor-pending gor-clickable gor-equal-card"
    onclick="gymOpenReport('Pending')">

    <span>Pending Fees</span>

    <strong>${formatAmount(data.pending)}</strong>

    <small>Current outstanding fees</small>

    ${reportChevron()}

</button>

</div>

<!-- TOTAL LIFETIME RECEIVED -->

<button type="button"
    class="gor-card gor-lifetime gor-clickable gor-equal-card"
    onclick="gymOpenReport('Lifetime')">

    <div class="gor-lifetime-content">

        <span>Total Received</span>

        <strong>${formatAmount(sum(data.paid))}</strong>

        <small>Lifetime revenue</small>

    </div>

    ${reportChevron()}

</button>

            <!-- OWNER REPORT DOWNLOAD -->

            <button type="button"
                    class="gor-download"
                    onclick="gymReportDownload('Full')">

                <svg viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     stroke-linecap="round"
                     stroke-linejoin="round">

                    <path d="M12 3v12m-5-5 5 5 5-5"/>
                    <path d="M4 16v4h16v-4"/>

                </svg>

                Download Reports

            </button>

        </div>

    `;
}

   function detailHeader(title) {

    return `
        <div class="gr-detail-head ${title === "Lifetime" ? "glf-detail-head" : ""}">

            <button type="button"
                class="gr-back"
                aria-label="Back to reports"
                onclick="gymOpenReport('Overview')">

                <svg viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <path d="m15 18-6-6 6-6"/>

                </svg>

            </button>

            ${["Member", "Expiry", "Pending"].includes(title)
    ? `<h2 class="gor-inline-detail-title">${
        {
            Member: "Total Members",
            Expiry: "Inactive Members",
            Pending: "Pending Fees"
        }[title]
    }</h2>`
    : ""
}

          ${title === "Lifetime"
    ? `<h2 class="glf-page-title">Total Received</h2>`
    : title === "Revenue"
        ? `<h2 class="gor-inline-detail-title">Money Received</h2>`
        : title === "Payment"
            ? monthPicker()
            : ""
}

        </div>
    `;
}
    function reportRow(label, value) {

        return `
            <div class="gr-row">
                <span>${label}</span>
                <strong>${value}</strong>
            </div>
        `;
    }

    function memberRows(members) {

        return members.length
            ? members.map(m => `
                <div class="gr-row">

                    <span>
                        <strong>${esc(m.name || "Member")}</strong>
                    </span>

                    <b class="gr-status">
                ${["Active", "Expiring"].includes(status(m))
    ? "Active"
    : "Inactive"}
                    </b>

                </div>
            `).join("")
            : `<p class="gr-empty">No members found.</p>`;
    }

    function grNewIcon(name) {
    const icons = {
        cash: `<rect x="3" y="5" width="18" height="14" rx="3"/>
               <circle cx="12" cy="12" r="3"/>`,

        upi: `<path d="M5 4l14 8-14 8 4-8z"/>`,

        wallet: `<rect x="3" y="5" width="18" height="15" rx="3"/>
                 <path d="M16 10h5v5h-5a2.5 2.5 0 010-5z"/>`,

        users: `<circle cx="9" cy="7" r="4"/>
                <path d="M2 21v-3a7 7 0 0114 0v3M17 4a4 4 0 010 8M22 21v-3a6 6 0 00-4-5"/>`,

        active: `<circle cx="12" cy="12" r="9"/>
                 <path d="m8 12 3 3 5-6"/>`,

        inactive: `<circle cx="12" cy="12" r="9"/>
                   <path d="m9 9 6 6m0-6-6 6"/>`,

        calendar: `<rect x="3" y="5" width="18" height="16" rx="3"/>
                   <path d="M7 3v4M17 3v4M3 10h18M8 15h3m3 0h2"/>`,

        chart: `<path d="M3 3v18h18M7 17v-5h3v5M12 17V8h3v9M17 17V4h3v13"/>`,

        layers: `<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>`
    };

    return `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="1.8"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">
            ${icons[name] || icons.wallet}
        </svg>
    `;
}

function grNewInitials(name) {
    return String(name || "Member")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();
}

function grNewEmpty(icon, title, description) {
    return `
        <div class="grn-empty">
            <div class="grn-empty-icon">
                ${grNewIcon(icon)}
            </div>

            <strong>${title}</strong>
            <p>${description}</p>
        </div>
    `;
}

function detail(data) {

    let content = "";

    const activeCount =
        data.active.length + data.expiring.length;

    const inactiveCount =
        data.members.length - activeCount;

    const inactiveMembers = data.members.filter(m =>
        !data.active.includes(m) &&
        !data.expiring.includes(m)
    );

    function newMemberRows(members) {

        if (!members.length) {
            return grNewEmpty(
                "users",
                "No members found",
                "No members are available in this list."
            );
        }

        return members.map(m => {

            const name = m.name || "Member";

            const isActive =
                data.active.includes(m) ||
                data.expiring.includes(m);

            return `
                <div class="grn-list-row">

                    <div class="grn-avatar">
                        ${esc(grNewInitials(name))}
                    </div>

                    <div class="grn-list-info">
                        <strong>${esc(name)}</strong>
                    </div>

                    <span class="grn-status ${
                        isActive ? "active" : "inactive"
                    }">
                        ${isActive ? "Active" : "Inactive"}
                    </span>

                </div>
            `;
        }).join("");
    }

    // =====================================
    // REVENUE REPORT
    // =====================================

 if (reportScreen === "Revenue") {

    const icons = {

        wallet: `
            <rect x="3" y="6" width="18"
                  height="15" rx="3"/>
            <path d="m4 6 13-4 2 4"/>
            <path d="M21 11h-6v5h6"/>
        `,

        cash: `
            <rect x="2" y="5" width="20"
                  height="14" rx="2"/>
            <path d="M9 9h6M9 12h6
                     M10 9c5 0 5 6 0 6l5 3"/>
            <path d="M5 9V8M19 16v-1"/>
        `,

        upi: `
            <path d="m4 3 16 9-16 9 4-9-4-9Z"/>
            <path d="M8 12h12"/>
        `,

        layers: `
            <path d="m12 2 10 6-10 6L2 8Z"/>
            <path d="m2 12 10 6 10-6"/>
            <path d="m2 16 10 6 10-6"/>
        `,

        arrow: `
            <path d="m9 5 7 7-7 7"/>
        `

    };

    const svg = name => `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="1.8"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">

            ${icons[name]}

        </svg>
    `;

    const rows = [
        ["cash", "Cash", data.cash, "Cash"],
        ["upi", "UPI", data.upi, "UPI"],
        [
            "layers",
            "Other Payments",
            data.revenue - data.cash - data.upi,
            "Other"
        ]
    ];

    content = `

     <section id="gymMoneyClean" class="gmv4-simple">

    <!-- MONTH SELECTOR -->

    


    <!-- TOTAL RECEIVED -->

    <div class="gmv4-total">

        <span>Total Received</span>

        <strong>
            ${money(data.revenue)}
        </strong>

        <svg class="gmv4-curve"
             viewBox="0 0 360 60"
             preserveAspectRatio="none"
             aria-hidden="true">

            <path
                d="M0 55 Q180 55 360 5"
                fill="none"
                stroke="#75adff"
                stroke-opacity=".55"
                stroke-width="1.2"/>

        </svg>

    </div>


    <!-- PAYMENT BREAKDOWN -->

    <div class="gmv4-list">

        ${rows.map(([icon, label, value]) => `

            <div class="gmv4-row">

                <span class="gmv4-icon">
                    ${svg(icon)}
                </span>

                <span class="gmv4-label">
                    ${label}
                </span>

                <strong class="gmv4-amount">
                    ${money(value)}
                </strong>

            </div>

        `).join("")}

    </div>

</section>

    `;

}

    // =====================================
    // MEMBER REPORT
    // =====================================

    else if (reportScreen === "Member") {

    content = `

        <section class="gor-premium-members">

            <div class="gor-premium-members-heading">

                <h2>Total Members</h2>

                <span>
                    ${data.members.length} Members
                </span>

            </div>

            <div class="gor-premium-members-list">

                ${newMemberRows(data.members)}

            </div>

        </section>

    `;

}

    // =====================================
    // PAYMENT REPORT
    // =====================================

    else if (reportScreen === "Payment") {

        const records = data.monthly.filter(p => {

    const method = String(
        p.method || ""
    ).toLowerCase();

    if (paymentMode === "All") {
        return true;
    }

    if (paymentMode === "Other") {
        return method !== "cash" &&
               method !== "upi";
    }

    return method === paymentMode.toLowerCase();

});

        const totals = {
            All: data.revenue,
            Cash: data.cash,
            UPI: data.upi
        };

        content = `
            <div class="grn-payment-tabs">

                ${["All", "Cash", "UPI"].map(mode => `
                    <button
                        class="${paymentMode === mode ? "selected" : ""}"
                        onclick="gymReportPayment('${mode}')">

                        <strong>${mode}</strong>

                        <small>${money(totals[mode])}</small>

                    </button>
                `).join("")}

            </div>

            <div class="grn-payment-total">

                <div class="grn-wallet-art">
                    ${grNewIcon("wallet")}
                </div>

                <div>

                    <span>Total Received</span>

                    <strong>${money(sum(records))}</strong>

                </div>

            </div>

            <section class="grn-panel">

                <div class="grn-panel-heading">

                    ${grNewIcon("wallet")}

                    <strong>Payment Records</strong>

                </div>

                <div class="grn-list">

                    ${records.length
                        ? records.slice().sort((a, b) =>
                            String(b.date || "").localeCompare(
                                String(a.date || "")
                            )
                        ).map(p => {

                            const name =
                                member(p.memberId)?.name ||
                                p.memberName ||
                                "Member";

                            return `
                                <div class="grn-list-row">

                                    <div class="grn-avatar">
                                        ${esc(grNewInitials(name))}
                                    </div>

                                    <div class="grn-list-info">

                                        <strong>${esc(name)}</strong>

                                        <small>
                                            ${esc(p.date || "")}
                                            ·
                                            ${esc(p.method || "")}
                                        </small>

                                    </div>

                                    <strong class="grn-received">
                                        ${money(p.amount)}
                                    </strong>

                                </div>
                            `;

                        }).join("")
                        : grNewEmpty(
                            "wallet",
                            "No payments found",
                            "No payment records for this selection."
                        )
                    }

                </div>

            </section>
        `;
    }

    // =====================================
    // EXPIRY REPORT
    // =====================================
/* PENDING FEES DETAILS */

else if (reportScreen === "Pending") {

    const records = data.members.map(m => ({
        member: m,
        payment: currentPayment(m)
    })).filter(({ payment }) =>
        payment &&
        !paymentPaid(payment) &&
        Number(payment.dueAmount || 0) > 0
    );

    content = `

        <section class="gor-premium-members">

            <div class="gor-premium-members-heading">

                <h2>Pending Fees</h2>

                <span>
                    ${records.length} Members
                </span>

            </div>

            <div class="gor-premium-members-list gor-pending-members-list">

                ${records.length
                    ? records.map(({ member: m, payment: p }) => `

                        <div class="grn-list-row">

                            <div class="grn-avatar">
                                ${esc(grNewInitials(m.name))}
                            </div>

                            <div class="grn-list-info">

                                <strong>
                                    ${esc(m.name || "Member")}
                                </strong>

                            </div>

                            <strong class="gor-pending-amount">
                                ${money(p.dueAmount)}
                            </strong>

                        </div>

                    `).join("")
                    : grNewEmpty(
                        "wallet",
                        "No pending fees",
                        "All payments are cleared."
                    )
                }

            </div>

        </section>

    `;



}


/* LIFETIME PAYMENT DETAILS */

else if (reportScreen === "Lifetime") {

    content = lifetimeFinanceGraph(data);

}
   else if (reportScreen === "Expiry") {

    const members = inactiveMembers;

    content = `

        <section class="gor-premium-members">

            <div class="gor-premium-members-heading">

                <h2>Inactive Members</h2>

                <span>
                    ${members.length} Members
                </span>

            </div>

            <div class="gor-premium-members-list">

                ${members.length
                    ? newMemberRows(members)
                    : grNewEmpty(
                        "users",
                        "No inactive members",
                        "There are no inactive members."
                    )
                }

            </div>

        </section>

    `;

}
    return detailHeader(reportScreen) + `
        <div class="grn-detail grn-${reportScreen.toLowerCase()}">
            ${content}
        </div>
    `;
}

    function renderPremiumReports() {

        const data = reportData();

        document.getElementById("app").innerHTML = `
            <div class="gr-dashboard">

                ${reportScreen === "Overview"
                    ? overview(data)
                    : detail(data)}

            </div>
        `;
    }

    window.gymOpenReport = function (screen) {

        reportScreen = screen;

        renderPremiumReports();

       window.scrollTo(0, 0);

document.getElementById("app").scrollTop = 0;

document.querySelector("#workspace main").scrollTop = 0;
    };

    window.gymReportMonth = function (value) {

        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return;

        selectedMonth = value;
        renderPremiumReports();
    };

    window.gymReportChart = function (mode) {

        chartMode = mode;
        renderPremiumReports();
    };

    window.gymReportExpiry = function (mode) {

        expiryMode = mode;
        renderPremiumReports();
    };

    window.gymReportPayment = function (mode) {

        paymentMode = mode;
        renderPremiumReports();
    };

    window.gymReportDownload = function (type) {

        const data = reportData();

        const payments = data.monthly.filter(p =>
            type !== "Payment" ||
            paymentMode === "All" ||
            String(p.method).toLowerCase() === paymentMode.toLowerCase()
        );

        const paymentRows = payments.map(p => `
            <tr>
                <td>${esc(p.date || "")}</td>
                <td>${esc(member(p.memberId)?.name ||
                    p.memberName || "Member")}</td>
                <td>${esc(p.method || "")}</td>
                <td>${money(p.amount)}</td>
            </tr>
        `).join("");

        const members = type === "Expiry"
            ? expiryMode === "Expired"
               ? [...data.expired, ...data.inactive]
: data.expiring
            : data.members;

        const memberTable = members.map(m => `
            <tr>
                <td>${esc(m.name || "Member")}</td>
                <td>${esc(status(m))}</td>
            </tr>
        `).join("");

        const printWindow = window.open("", "_blank");

if (!printWindow) {
    alert("Please allow popups to preview your report.");
    return;
}

printWindow.opener = null;

printWindow.document.write(`
<!DOCTYPE html>
<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta name="viewport"
        content="width=device-width, initial-scale=1">

    <title>GYM OS - ${esc(type)} Report</title>
<script src="${window.location.origin}/html2pdf.bundle.min.js"><\/script>
    <style>

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            background: #edf2f9;
            color: #14213d;
            font-family: -apple-system, BlinkMacSystemFont,
                "Segoe UI", Arial, sans-serif;
            -webkit-font-smoothing: antialiased;
        }

        /* STICKY TOP BAR */

        .preview-header {
            position: sticky;
            top: 0;
            z-index: 100;
            background: #10449b;
            color: #fff;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 14px 18px;
            box-shadow: 0 4px 16px #0002;
        }

        .preview-title {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 16px;
            font-weight: 700;
        }

        .preview-back {
            display: grid;
            place-items: center;
            border: none;
            background: transparent;
            color: white;
            padding: 4px;
            cursor: pointer;
        }

        .preview-download {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            border: none;
            background: white;
            color: #10449b;
            padding: 11px 15px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 750;
            white-space: nowrap;
            cursor: pointer;
        }

        /* REPORT DOCUMENT */

        .report-paper {
            width: calc(100% - 32px);
            max-width: 850px;
            margin: 24px auto;
            padding: 32px;
            background: white;
            border-radius: 16px;
            box-shadow: 0 5px 25px #123b8310;
        }

        .report-brand {
            display: flex;
            align-items: center;
            gap: 13px;
            padding-bottom: 20px;
            border-bottom: 1px solid #dce5f1;
        }

        .report-logo {
            width: 48px;
            height: 48px;
            flex-shrink: 0;
            display: grid;
            place-items: center;
            background: #1264db;
            color: white;
            border-radius: 13px;
        }

        .report-brand h1 {
            margin: 0;
            color: #123b83;
            font-size: 24px;
        }

        .report-brand p {
            margin: 5px 0 0;
            font-size: 12px;
            color: #64748b;
        }

        .report-heading {
            margin: 24px 0;
        }

        .report-heading h2 {
            margin: 0 0 8px;
            font-size: 24px;
        }

        .report-heading p {
            margin: 5px 0;
            color: #64748b;
            font-size: 13px;
        }

        /* FINANCIAL SUMMARY */

        .report-revenue {
            padding: 22px;
            border-radius: 14px;
            background: #edf4ff;
            border: 1px solid #dce8ff;
            margin-bottom: 12px;
        }

        .report-revenue span {
            display: block;
            color: #31568a;
            font-size: 14px;
        }

        .report-revenue strong {
            display: block;
            margin-top: 12px;
            font-size: clamp(26px, 6vw, 38px);
            color: #10449b;
            overflow-wrap: anywhere;
        }

        .report-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
        }

        .report-card {
            padding: 17px;
            border: 1px solid #dce5f1;
            border-radius: 12px;
            min-width: 0;
        }

        .report-card span {
            display: block;
            font-size: 13px;
            color: #64748b;
        }

        .report-card strong {
            display: block;
            font-size: clamp(17px, 4vw, 23px);
            margin-top: 10px;
            overflow-wrap: anywhere;
        }

        /* REPORT TABLES */

        .report-section {
            margin-top: 28px;
        }

        .report-section h3 {
            font-size: 18px;
            margin: 0 0 14px;
        }

        .report-table-wrap {
            width: 100%;
            overflow-x: auto;
        }

        .report-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
        }

        .report-table th,
        .report-table td {
            padding: 13px 10px;
            text-align: left;
            border-bottom: 1px solid #e2e8f0;
            overflow-wrap: anywhere;
        }

        .report-table th {
            background: #edf4ff;
            color: #123b83;
        }

        .report-table tr {
            break-inside: avoid;
        }

        .report-footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #dce5f1;
            text-align: center;
            font-size: 12px;
            color: #64748b;
        }

        /* MOBILE RESPONSIVENESS */

        @media screen and (max-width: 600px) {

            .preview-header {
                padding: 12px;
            }

            .preview-title {
                font-size: 14px;
                gap: 7px;
            }

            .preview-download {
                padding: 10px;
                font-size: 12px;
            }

            .report-paper {
                width: calc(100% - 20px);
                margin: 12px auto;
                padding: 17px;
                border-radius: 13px;
            }

            .report-grid {
                gap: 8px;
            }

            .report-card {
                padding: 13px;
            }

            .report-heading h2 {
                font-size: 21px;
            }

            .report-table,
            .report-table tbody {
                display: block;
                width: 100%;
            }

            .report-table thead {
                display: none;
            }

            .report-table tbody tr {
                display: block;
                border: 1px solid #dce5f1;
                border-radius: 12px;
                margin-bottom: 10px;
                padding: 8px 12px;
            }

            .report-table td {
                display: grid;
                grid-template-columns: 85px minmax(0, 1fr);
                gap: 10px;
                padding: 9px 0;
                text-align: right;
                font-size: 13px;
            }

            .report-table td:last-child {
                border-bottom: none;
            }

            .report-table td::before {
                text-align: left;
                color: #64748b;
                font-weight: 500;
            }

            .payment-table td:nth-child(1)::before {
                content: "Date";
            }

            .payment-table td:nth-child(2)::before {
                content: "Member";
            }

            .payment-table td:nth-child(3)::before {
                content: "Method";
            }

            .payment-table td:nth-child(4)::before {
                content: "Amount";
            }

            .member-table td:nth-child(1)::before {
                content: "Member";
            }

            .member-table td:nth-child(2)::before {
                content: "Status";
            }

        }

        /* FINAL A4 PDF DESIGN */

        @page {
            size: A4;
            margin: 12mm;
        }

        @media print {

            body {
                background: white !important;
                color: #14213d !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }

            .preview-header {
                display: none !important;
            }

            .report-paper {
                width: 100%;
                max-width: none;
                margin: 0;
                padding: 0;
                border-radius: 0;
                box-shadow: none;
            }

            .report-revenue,
            .report-card,
            tr {
                break-inside: avoid;
            }

            .report-table-wrap {
                overflow: visible;
            }

            thead {
                display: table-header-group;
            }

            h3 {
                break-after: avoid;
            }

        }

    </style>

</head>

<body>

    <header class="preview-header">

        <div class="preview-title">

            <button class="preview-back"
                aria-label="Close report preview"
                onclick="window.close()">

                <svg width="22" height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round">

                    <path d="M19 12H5m7-7-7 7 7 7"/>

                </svg>

            </button>

            Report Preview

        </div>

        <button class="preview-download"
            onclick="downloadGymReportPDF()">

            <svg width="17" height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round">

                <path d="M12 3v12m-5-5 5 5 5-5"/>
                <path d="M4 16v4h16v-4"/>

            </svg>

            Download PDF

        </button>

    </header>

    <main class="report-paper">

        <div class="report-brand">

            <div class="report-logo">

                <svg width="29" height="29"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round">

                    <path d="M3 9v6M7 5v14M17 5v14M21 9v6M7 12h10"/>

                </svg>

            </div>

            <div>

                <h1>GYM OS</h1>

                <p>Financial & Membership Report</p>

            </div>

        </div>

        <div class="report-heading">

            <h2>${esc(type)} Report</h2>

            <p>${esc(monthLabel(selectedMonth))}</p>

            <p>Membership figures reflect current status.</p>

        </div>

        ${["Full", "Revenue"].includes(type) ? `

            <div class="report-revenue">

                <span>Money Received</span>

                <strong>${money(data.revenue)}</strong>

            </div>

            <div class="report-grid">

                <div class="report-card">
                    <span>Cash Revenue</span>
                    <strong>${money(data.cash)}</strong>
                </div>

                <div class="report-card">
                    <span>UPI Revenue</span>
                    <strong>${money(data.upi)}</strong>
                </div>

                <div class="report-card">
                    <span>Pending Fees</span>
                    <strong>${money(data.pending)}</strong>
                </div>

                <div class="report-card">
                    <span>Total Members</span>
                    <strong>${data.members.length}</strong>
                </div>

            </div>

        ` : ""}

        ${["Full", "Payment"].includes(type) ? `

            <section class="report-section">

                <h3>Payment Records</h3>

                <div class="report-table-wrap">

                    <table class="report-table payment-table">

                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Member</th>
                                <th>Method</th>
                                <th>Amount</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${paymentRows}
                        </tbody>

                    </table>

                    ${!payments.length
                        ? "<p>No payment records found.</p>"
                        : ""}

                </div>

            </section>

        ` : ""}

        ${["Full", "Member", "Expiry"].includes(type) ? `

            <section class="report-section">

                <h3>Membership Records</h3>

                <div class="report-table-wrap">

                    <table class="report-table member-table">

                        <thead>
                            <tr>
                                <th>Member</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${memberTable}
                        </tbody>

                    </table>

                    ${!members.length
                        ? "<p>No membership records found.</p>"
                        : ""}

                </div>

            </section>

        ` : ""}

        <footer class="report-footer">

            Generated by GYM OS

        </footer>

   </main>

<script>

    async function downloadGymReportPDF() {

        const button = document.querySelector(
            ".preview-download"
        );

        const report = document.querySelector(
            ".report-paper"
        );

        const originalContent = button.innerHTML;

        if (typeof html2pdf === "undefined") {

            alert(
                "PDF service could not load. Please check your internet connection and reopen the report."
            );

            return;
        }

        button.disabled = true;
        button.textContent = "Generating PDF...";

        try {

            await document.fonts.ready;

            const options = {

                margin: 8,

                filename:
                    "GYM-OS-${esc(type)}-${selectedMonth}.pdf",

                image: {
                    type: "jpeg",
                    quality: 0.98
                },

                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: "#ffffff",
                    scrollY: 0
                },

                jsPDF: {
                    unit: "mm",
                    format: "a4",
                    orientation: "portrait"
                },

                pagebreak: {
                    mode: ["css", "legacy"],
                    avoid: [
                        "tr",
                        ".report-card",
                        ".report-revenue"
                    ]
                }

            };

            await html2pdf()
                .set(options)
                .from(report)
                .save();

        } catch (error) {

            console.error("PDF download failed:", error);

            alert(
                "Unable to download PDF. Please try again."
            );

        } finally {

            button.disabled = false;
            button.innerHTML = originalContent;

        }

    }

<\/script>

</body>

</html>
`);

printWindow.document.close();
printWindow.focus();
    };

   renderFinancialReports = function () {

    if (!matchMedia("(max-width: 767px)").matches) {
        return oldReports.apply(this, arguments);
    }

    reportScreen = "Overview";

    renderPremiumReports();

};

const previousPremiumRender = render;

render = function (...args) {

    const result = previousPremiumRender.apply(this, args);

    if (
        matchMedia("(max-width: 767px)").matches &&
        page === "Reports" &&
        !document.getElementById("workspace").hidden &&
        !document.querySelector("#app .gr-dashboard")
    ) {

        renderPremiumReports();

    }

    return result;

};

})();
/* =========================================
   GYM OS — HOME QUICK ACTION POPUP
========================================= */

(function () {

    const workspace = document.getElementById("workspace");
    const mobile = matchMedia("(max-width: 767px)");

    const popupPages = [
    "Members",
    "Payments",
    "Reports",
    "Manage Team",
    "Settings"
];

    const previousGo = go;
    const previousRender = render;

    let popupPage = null;

    function updateQuickPopup() {

        const active =
            mobile.matches &&
            !workspace.hidden &&
            popupPage !== null &&
            page === popupPage;

        document.body.classList.toggle(
            "gym-action-popup-open",
            active
        );

        let shell = document.getElementById(
            "gymActionPopupShell"
        );

        if (!active) {
            shell?.remove();
            return;
        }

        if (!shell) {

            shell = document.createElement("div");

            shell.id = "gymActionPopupShell";

            shell.innerHTML = `
                <div class="gap-backdrop"></div>

                <div class="gap-panel">

                    <div class="gap-header">

                        <div class="gap-title">
                            <strong id="gapPageTitle"></strong>
                        </div>

                        <button type="button"
                            class="gap-close"
                            aria-label="Close popup"
                            onclick="closeGymActionPopup()">

                            <svg viewBox="0 0 24 24"
                                width="22"
                                height="22"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2.4"
                                stroke-linecap="round">

                                <path d="M6 6l12 12M18 6L6 18"/>

                            </svg>

                        </button>

                    </div>

                </div>
            `;

            workspace.appendChild(shell);
        }

        document.getElementById(
    "gapPageTitle"
).textContent =
    popupPage === "Manage Team"
        ? "Manage Trainer"
        : popupPage;

    }

    window.openGymHomePage = function (name) {
        if (name === "Manage Trainer") {
    name = "Manage Team";
}

        if (
            !mobile.matches ||
            !popupPages.includes(name)
        ) {
            popupPage = null;
            gymQuickPage = null;
            go(name);
            return;
        }

        popupPage = name;
        gymQuickPage = name;

        go(name);

        updateQuickPopup();

    };

    window.closeGymActionPopup = function () {

        popupPage = null;
        gymQuickPage = null;

        document.body.classList.remove(
            "gym-action-popup-open"
        );

        document.getElementById(
            "gymActionPopupShell"
        )?.remove();

        go("Overview");

    };

    go = function (nextPage) {

        if (nextPage !== popupPage) {
            popupPage = null;
        }

        const result = previousGo.apply(
            this, arguments
        );

        updateQuickPopup();

        return result;

    };

    render = function () {

        const result = previousRender.apply(
            this, arguments
        );

        updateQuickPopup();

        return result;

    };

    document.addEventListener("keydown", e => {

        if (
            e.key === "Escape" &&
            popupPage &&
            !document.querySelector("dialog[open]")
        ) {
            closeGymActionPopup();
        }

    });

    mobile.addEventListener(
        "change",
        updateQuickPopup
    );

})();
/* GYM OS - CUSTOM REPORT MONTH PICKER */

(function () {

    const months = [
        "January", "February", "March",
        "April", "May", "June",
        "July", "August", "September",
        "October", "November", "December"
    ];

    const calendarIcon = `
        <svg viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="16" rx="3"/>
            <path d="M7 3v4M17 3v4M3 10h18"/>
            <path d="M8 14h1M15 14h1M8 17h1M15 17h1"/>
        </svg>
    `;

    function openReportMonthPicker(input) {

        const existingPopup =
    document.getElementById("gymMonthPopup");

if (existingPopup) {

    if (existingPopup.open) {
        existingPopup.close();
    }

    existingPopup.remove();

    return;
}

        const today = new Date();

        const values = input.value
            ? input.value.split("-").map(Number)
            : [today.getFullYear(), today.getMonth() + 1];

        let year = values[0];
        let month = values[1] - 1;
        let firstYear = year - 2;

        const popup = document.createElement("dialog");

        popup.id = "gymMonthPopup";

        popup.innerHTML = `
            <div class="gmp-sheet">

                <div class="gmp-handle"></div>

                <div class="gmp-heading">

                    <span class="gmp-icon">
                        ${calendarIcon}
                    </span>

                    <strong>Select Month & Year</strong>

                    <button type="button" id="gmpClose"
                        aria-label="Close">×</button>

                </div>

                <div class="gmp-year-navigation">

                    <button type="button" id="gmpPrev"
                        aria-label="Previous years">‹</button>

                    <div id="gmpYears"></div>

                    <button type="button" id="gmpNext"
                        aria-label="Next years">›</button>

                </div>

                <div id="gmpMonths"></div>

                <button type="button" id="gmpApply">
                    ✓ &nbsp; Apply
                </button>

            </div>
        `;

        document.body.appendChild(popup);

        function renderPicker() {

            popup.querySelector("#gmpYears").innerHTML =
                Array.from({ length: 4 }, (_, i) => {

                    const value = firstYear + i;

                    return `
                        <button type="button"
                            data-year="${value}"
                            class="${value === year ? "selected" : ""}">
                            ${value}
                        </button>
                    `;

                }).join("");

            popup.querySelector("#gmpMonths").innerHTML =
                months.map((name, index) => `
                    <button type="button"
                        data-month="${index}"
                        class="${index === month ? "selected" : ""}">

                        ${name.slice(0, 3)}
                        ${index === month ? " ✓" : ""}

                    </button>
                `).join("");

        }

        function closePicker() {
            popup.close();
        }

        popup.addEventListener("close", () => {
            popup.remove();
        });

        popup.querySelector("#gmpClose").onclick = closePicker;

        /* Close date picker on outside tap */

popup.addEventListener("click", event => {

    if (!event.target.closest(".gmp-sheet")) {

        event.preventDefault();
        event.stopPropagation();

        

    }

});

        popup.querySelector("#gmpPrev").onclick = () => {
            firstYear -= 4;
            renderPicker();
        };

        popup.querySelector("#gmpNext").onclick = () => {
            firstYear += 4;
            renderPicker();
        };

        popup.querySelector("#gmpYears").onclick = (e) => {

            const button = e.target.closest("[data-year]");

            if (!button) return;

            year = Number(button.dataset.year);

            renderPicker();

        };

        popup.querySelector("#gmpMonths").onclick = (e) => {

            const button = e.target.closest("[data-month]");

            if (!button) return;

            month = Number(button.dataset.month);

            renderPicker();

        };

        popup.querySelector("#gmpApply").onclick = () => {

            const selected =
                `${year}-${String(month + 1).padStart(2, "0")}`;

            input.value = selected;

            closePicker();

            input.dispatchEvent(
                new Event("input", { bubbles: true })
            );

            input.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            updateReportMonthButtons();

        };

        renderPicker();

        popup.showModal();

    }

    function updateReportMonthButtons() {

        if (!matchMedia("(max-width: 767px)").matches) return;

        if (typeof page === "undefined" || page !== "Reports") return;

        document.querySelectorAll(
            '#app input[type="month"]'
        ).forEach(input => {

           if (input.id === "gtReportMonth") return;

/* Owner Reports — prevent duplicate month button */

const ownerPicker = input.closest(".gor-month-picker");

if (ownerPicker) {

    ownerPicker.querySelectorAll(
        ".gym-report-month-button"
    ).forEach(button => button.remove());

    input.classList.remove("gym-report-month-original");

    ownerPicker.onclick = event => {

        event.preventDefault();

        openReportMonthPicker(input);

    };

    return;
}

            let button = input.previousElementSibling;

            if (!button ||
                !button.classList.contains("gym-report-month-button")) {

                button = document.createElement("button");

                button.type = "button";

                button.className = "gym-report-month-button";

                input.before(button);

                input.classList.add("gym-report-month-original");

                button.onclick = () => {
                    openReportMonthPicker(input);
                };

            }

            const today = new Date();

            const values = input.value
                ? input.value.split("-").map(Number)
                : [today.getFullYear(), today.getMonth() + 1];

            const label = `${months[values[1] - 1]} ${values[0]}`;

            if (button.dataset.label === label) return;

            button.dataset.label = label;

            button.innerHTML = `
                <span class="grm-calendar">
                    ${calendarIcon}
                </span>

                <strong>${label}</strong>

                <svg class="grm-arrow" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <path d="m6 9 6 6 6-6"/>

                </svg>
            `;

        });

    }

    const app = document.getElementById("app");

    if (app) {

        new MutationObserver(updateReportMonthButtons)
            .observe(app, {
                childList: true,
                subtree: true
            });

    }

    document.addEventListener(
        "change",
        updateReportMonthButtons
    );

    window.addEventListener(
        "resize",
        updateReportMonthButtons
    );

    updateReportMonthButtons();

})();
/* =====================================
   EMAIL VERIFIED POPUP
===================================== */

function gymShowEmailVerified() {

    if (document.getElementById("gymEmailVerifiedPopup")) {
        return;
    }

    const popup = document.createElement("dialog");

    popup.id = "gymEmailVerifiedPopup";

    popup.setAttribute("aria-labelledby", "gevTitle");
    popup.setAttribute("aria-describedby", "gevMessage");

    popup.innerHTML = `

        <button type="button"
            class="gev-close"
            aria-label="Close">
            ×
        </button>

        <div class="gev-icon">

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round">

                <path d="M5 12l4 4L19 6"/>

            </svg>

        </div>

        <h3 id="gevTitle">Email Verified</h3>

        <p id="gevMessage">
            Your email address is already verified.
        </p>

        <button type="button" class="gev-ok">
            OK
        </button>

    `;

    document.body.appendChild(popup);

    popup.querySelector(".gev-ok").onclick = () => {
        popup.close();
    };

    popup.querySelector(".gev-close").onclick = () => {
        popup.close();
    };

    popup.addEventListener("close", () => {
        popup.remove();
    }, { once: true });

    popup.showModal();

}
/* =====================================
   PAYMENTS — GLASS TAB FUNCTIONALITY
===================================== */

document.addEventListener("click", function (e) {

    const tab = e.target.closest("[data-glass-tab]");

    if (!tab) return;

    const dashboard = tab.closest(".pd-dashboard");

    if (!dashboard) return;

    const selected = tab.dataset.glassTab;

    dashboard.querySelectorAll(".pd-glass-tab")
        .forEach(button => {

            const active =
                button.dataset.glassTab === selected;

            button.classList.toggle("active", active);

            button.setAttribute("aria-pressed", active);

        });

    const pending = dashboard.querySelector(
        ".pd-glass-pending"
    );

    const recent = dashboard.querySelector(
        ".pd-glass-recent"
    );

    if (pending) {
        pending.hidden = selected !== "pending";
    }

    if (recent) {
        recent.hidden = selected !== "recent";
    }

});
/* ==========================================
   GYM OS — PHASE 2 SEND FEEDBACK
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");

    function renderFeedbackPage() {

        const app = document.getElementById("app");

        app.innerHTML = `
            <div id="gfFeedbackPage" class="gym-mobile-only">

                <section class="gf-hero">

                    <div class="gf-hero-icon">
                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.7">
                            <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4A8.5 8.5 0 1 1 21 11.5Z"/>
                            <path d="M8 10h9M8 14h6"/>
                        </svg>
                    </div>

                    <h2>Help us improve.</h2>

                    <p>
                        Your feedback helps us build
                        a better GYM OS.
                    </p>

                </section>

                <form id="gfFeedbackForm" class="gf-form">

                    <label for="gfCategory">
                        Feedback category
                    </label>

                    <select id="gfCategory" required>

                        <option value="" disabled selected>
                            Select category
                        </option>

                        <option value="bug">
                            Bug Report
                        </option>

                        <option value="feature">
                            Feature Request
                        </option>

                        <option value="suggestion">
                            Suggestion
                        </option>

                        <option value="other">
                            Other
                        </option>

                    </select>

                    <label for="gfSubject">Subject</label>

                    <input
                        id="gfSubject"
                        type="text"
                        maxlength="100"
                        placeholder="Enter feedback subject"
                        required
                    >

                    <label for="gfDescription">
                        Description
                    </label>

                    <textarea
                        id="gfDescription"
                        maxlength="1000"
                        minlength="10"
                        placeholder="Tell us about your experience..."
                        required
                    ></textarea>

                    <div class="gf-counter">
                        <span id="gfCount">0</span> / 1000
                    </div>

                    <button
                        type="submit"
                        id="gfSubmit">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8">
                            <path d="m22 2-7 20-4-9-9-4Z"/>
                            <path d="M22 2 11 13"/>
                        </svg>

                        Submit Feedback

                    </button>

                    <p id="gfMessage"
                        role="status"
                        aria-live="polite"></p>

                </form>

                <div class="gf-footer">
                    Help us make GYM OS better.
                </div>

            </div>
        `;

        const root = document.getElementById("gfFeedbackPage");

        const description = root.querySelector("#gfDescription");

        description.addEventListener("input", () => {

            root.querySelector("#gfCount").textContent =
                description.value.length;

        });

        /* ==========================================
   FEEDBACK SUBMISSION
========================================== */

let feedbackSubmitting = false;

let feedbackRequestId = crypto.randomUUID();

const feedbackForm = root.querySelector("#gfFeedbackForm");

const feedbackButton = root.querySelector("#gfSubmit");

const feedbackMessage = root.querySelector("#gfMessage");

const originalButtonHTML = feedbackButton.innerHTML;

feedbackForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (feedbackSubmitting) return;

    const category = root.querySelector("#gfCategory").value;

    const subject = root.querySelector("#gfSubject")
        .value.trim();

    const description = root.querySelector("#gfDescription")
        .value.trim();

    if (!category || subject.length < 3 || description.length < 10) {

        feedbackMessage.className = "gf-error";

        feedbackMessage.textContent =
            "Please complete all fields correctly.";

        return;

    }

    feedbackSubmitting = true;

    feedbackButton.disabled = true;

    feedbackMessage.textContent = "";

    feedbackMessage.className = "";

    feedbackButton.innerHTML = `
        <span class="gf-spinner"></span>
        Submitting...
    `;

    const fields = feedbackForm.querySelectorAll(
        "input, select, textarea"
    );

    fields.forEach(field => field.disabled = true);

    try {

        const result = await secureRequest(

            "/api/feedback",

            "POST",

            {
                category,
                subject,
                description,
                requestId: feedbackRequestId
            }

        );

        if (!result.success) {

            throw new Error(
                result.message || "Unable to submit feedback."
            );

        }

        if (!root.isConnected) return;

        feedbackForm.reset();

        root.querySelector("#gfCount").textContent = "0";

        feedbackRequestId = crypto.randomUUID();

        feedbackMessage.className = "gf-success";

        feedbackMessage.innerHTML = `
            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2">

                <circle cx="12" cy="12" r="9"/>

                <path d="m8 12 3 3 5-6"/>

            </svg>

            <div>
                <strong>Feedback submitted!</strong>

                <small>
                    Thank you for helping us improve GYM OS.
                </small>
            </div>
        `;

    } catch (error) {

        if (!root.isConnected) return;

        feedbackMessage.className = "gf-error";

        feedbackMessage.textContent =
            error.message || "Something went wrong. Try again.";

    } finally {

        feedbackSubmitting = false;

        feedbackButton.disabled = false;

        feedbackButton.innerHTML = originalButtonHTML;

        fields.forEach(field => field.disabled = false);

    }

});

        const crumb = document.getElementById("crumb");

        if (crumb) {
            crumb.textContent = "Send Feedback";
        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");
            button.removeAttribute("aria-current");

        });

        app.scrollTop = 0;

        const main = document.querySelector("#workspace main");

        if (main) main.scrollTop = 0;

    }

    /* PAGE RENDER */

    const previousRender = render;

    render = function (...args) {

        if (mobile.matches && page === "Send Feedback") {

            renderFeedbackPage();
            return;

        }

        return previousRender.apply(this, args);

    };

    /* CONNECT ACCOUNT FEEDBACK BUTTON */

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            '[data-ga-action="feedback"]'
        );

        if (!button || !mobile.matches) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        go("Send Feedback");

    }, true);

})();
/* ==========================================
   GYM OS — HELP & SUPPORT
   PHASE 1
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");

    const icons = {

        support: `
            <path d="M3 14v-3a9 9 0 0 1 18 0v3"/>
            <rect x="3" y="12" width="4" height="7" rx="2"/>
            <rect x="17" y="12" width="4" height="7" rx="2"/>
            <path d="M19 19c0 3-3 3-7 3"/>
        `,

        search: `
            <circle cx="10" cy="10" r="7"/>
            <path d="m15 15 6 6"/>
        `,

        book: `
            <path d="M12 5v16M3 4c4-1 7 0 9 2
            2-2 5-3 9-2v15c-4-1-7 0-9 2
            -2-2-5-3-9-2z"/>
        `,

        help: `
            <circle cx="12" cy="12" r="9"/>
            <path d="M9 9a3 3 0 1 1 5 2
            c-2 1-2 2-2 3M12 17h.01"/>
        `,

        ticket: `
            <rect x="3" y="5" width="18"
                height="14" rx="3"/>
            <path d="M12 9v6M9 12h6"/>
        `,

        history: `
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 6v6l4 3"/>
        `,

        mail: `
            <rect x="3" y="5" width="18"
                height="14" rx="3"/>
            <path d="m3 7 9 6 9-6"/>
        `,

        arrow: `
            <path d="m9 6 6 6-6 6"/>
        `

    };

    function supportIcon(name) {

        return `
            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">

                ${icons[name] || icons.help}

            </svg>
        `;

    }

    const helpItems = [

        [
            "book",
            "Getting Started",
            "Learn how to use GYM OS",
            "Getting Started"
        ],

        [
            "help",
            "FAQs",
            "Find answers to common questions",
            "FAQs"
        ]

    ];

    const supportItems = [

        [
            "ticket",
            "Create Support Ticket",
            "Report an issue",
            "Create Support Ticket"
        ],

        [
            "history",
            "My Support Tickets",
            "Track your requests",
            "My Support Tickets"
        ],

        [
            "mail",
            "Contact Support",
            "Get in touch with us",
            "Contact Support"
        ]

    ];

    function supportCard(item) {

        return `

            <button type="button"
                class="ghs-card"
                data-ghs-page="${item[3]}">

                <div class="ghs-icon">
                    ${supportIcon(item[0])}
                </div>

                <div class="ghs-card-text">

                    <strong>${item[1]}</strong>

                    <small>${item[2]}</small>

                </div>

                <div class="ghs-arrow">
                    ${supportIcon("arrow")}
                </div>

            </button>

        `;

    }

    function updateSupportPage(title) {

        const crumb = document.getElementById("crumb");

        if (crumb) {
            crumb.textContent = title;
        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");
            button.removeAttribute("aria-current");

        });

        const app = document.getElementById("app");
        const main = document.querySelector("#workspace main");

        if (app) app.scrollTop = 0;
        if (main) main.scrollTop = 0;

        window.scrollTo(0, 0);

    }

    function renderHelpSupport() {

        const app = document.getElementById("app");

        app.innerHTML = `

            <div class="gym-mobile-only gm-v2-page">

                <div id="gymHelpSupport">

                    <section class="ghs-hero">

                        <div class="ghs-hero-icon">
                            ${supportIcon("support")}
                        </div>

                        <h2>How can we help?</h2>

                        <p>
                            Find answers and get support
                            for your workspace.
                        </p>

                        <div class="ghs-search">

                            ${supportIcon("search")}

                            <input
                                type="search"
                                id="ghsSearch"
                                aria-label="Search help"
                                placeholder="Search for help..."
                                autocomplete="off">

                        </div>

                    </section>

                    <section class="ghs-group">

                        <h3 class="ghs-label">
                            HELP CENTER
                        </h3>

                        ${helpItems.map(supportCard).join("")}

                    </section>

                    <section class="ghs-group">

                        <h3 class="ghs-label">
                            SUPPORT
                        </h3>

                        ${supportItems.map(supportCard).join("")}

                    </section>

                    <div id="ghsEmpty" hidden>

                        ${supportIcon("search")}

                        <strong>No results found</strong>

                        <p>Try a different search.</p>

                    </div>

                    <footer class="ghs-footer">
                        GYM OS
                    </footer>

                </div>

            </div>

        `;

        const root =
            document.getElementById("gymHelpSupport");

        root.querySelectorAll("[data-ghs-page]")
            .forEach(button => {

                button.onclick = () => {

                    go(button.dataset.ghsPage);

                };

            });

        /* WORKING SEARCH */

        root.querySelector("#ghsSearch")
            .addEventListener("input", event => {

                const query = event.target.value
                    .trim()
                    .toLowerCase();

                let total = 0;

                root.querySelectorAll(".ghs-group")
                    .forEach(group => {

                        let visible = 0;

                        group.querySelectorAll(".ghs-card")
                            .forEach(card => {

                                const match = card.textContent
                                    .toLowerCase()
                                    .includes(query);

                                card.hidden = !match;

                                if (match) visible++;

                            });

                        group.hidden = visible === 0;

                        total += visible;

                    });

                root.querySelector("#ghsEmpty")
                    .hidden = total !== 0;

            });

        updateSupportPage("Help & Support");

    }

    /* SUPPORT SUBPAGES */

    function renderSupportSubpage(title) {

        const item = [...helpItems, ...supportItems]
            .find(entry => entry[3] === title);

        if (!item) return;

        document.getElementById("app").innerHTML = `

            <div class="gym-mobile-only gm-v2-page">

                <div id="gymHelpSupport">

                    <section class="ghs-hero">

                        <div class="ghs-hero-icon">
                            ${supportIcon(item[0])}
                        </div>

                        <h2>${item[1]}</h2>

                        <p>${item[2]}</p>

                    </section>

                    <section class="ghs-placeholder">

                        ${supportIcon(item[0])}

                        <strong>Coming soon</strong>

                        <p>
                            This feature will be available
                            in the next update.
                        </p>

                    </section>

                    <footer class="ghs-footer">
                        GYM OS
                    </footer>

                </div>

            </div>

        `;

        updateSupportPage(title);

    }

    /* PAGE RENDER INTEGRATION */

    const previousRender = render;

    render = function (...args) {

        if (mobile.matches) {

            if (page === "Help & Support") {

                renderHelpSupport();
                return;

            }

            if (
                [...helpItems, ...supportItems]
                    .some(item => item[3] === page)
            ) {

                renderSupportSubpage(page);
                return;

            }

        }

        return previousRender.apply(this, args);

    };

    /* CONNECT ACCOUNT SUPPORT BUTTON */

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            '[data-ga-action="support"]'
        );

        if (!button || !mobile.matches) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        go("Help & Support");

    }, true);

})();
/* ==========================================
   GYM OS — ACCOUNT INFORMATION
========================================== */

(function () {

    const mobile = matchMedia("(max-width: 767px)");

    function renderAccountInformation() {

        const app = document.getElementById("app");
        const user = firebaseAuth?.currentUser;

        if (!user || user.uid !== activeUID) return;

        const profile = ownerProfile || {};

        const name = String(
            user.displayName ||
            profile.name ||
            "Gym Owner"
        ).trim();

        const email = user.email || "Not available";

        const gymName = profile.gymName || "Not configured";

        const verified = user.emailVerified === true;

        const initials = name
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

        const providers = (user.providerData || [])
            .map(item => {

                if (item.providerId === "google.com") {
                    return "Google";
                }

                if (item.providerId === "password") {
                    return "Email & Password";
                }

                return item.providerId;

            }).join(", ") || "Not available";

        function formatDate(value) {

            if (!value) return "Not available";

            const date = new Date(value);

            if (isNaN(date.getTime())) {
                return "Not available";
            }

            return date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        }

        const shield = `
            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round">

                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/>
                <path d="m8 12 3 3 5-6"/>

            </svg>
        `;

        function infoRow(label, value) {

            return `
                <div class="gai-row">

                    <span>${esc(label)}</span>

                    <strong>${esc(String(value))}</strong>

                </div>
            `;

        }

        app.innerHTML = `

            <div class="gym-mobile-only gm-v2-page"
                id="gymAccountInformation">

                <!-- PROFILE CARD -->

                <section class="gai-profile">

                    <div class="gai-avatar">
                        ${esc(initials)}
                    </div>

                    <div class="gai-profile-details">

                        <h2>${esc(name)}</h2>

                        <p>Gym Owner</p>

                        <span class="gai-badge ${
                            verified ? "verified" : "unverified"
                        }">

                            ${shield}

                            ${
                                verified
                                    ? "Verified account"
                                    : "Email not verified"
                            }

                        </span>

                    </div>

                </section>

                <!-- PERSONAL INFORMATION -->

                <h3 class="gai-label">
                    PERSONAL INFORMATION
                </h3>

                <section class="gai-card">

                    ${infoRow("Full name", name)}

                    ${infoRow("Email address", email)}

                </section>

                <!-- GYM INFORMATION -->

                <h3 class="gai-label">
                    GYM INFORMATION
                </h3>

                <section class="gai-card">

                    ${infoRow("Gym name", gymName)}

                </section>

                <!-- ACCOUNT DETAILS -->

                <h3 class="gai-label">
                    ACCOUNT DETAILS
                </h3>

                <section class="gai-card">

                    ${infoRow(
                        "Account status",
                        verified ? "Verified" : "Unverified"
                    )}

                    ${infoRow("Sign-in method", providers)}

                    ${infoRow(
                        "Member since",
                        formatDate(user.metadata?.creationTime)
                    )}

                    ${infoRow(
                        "Last sign-in",
                        formatDate(user.metadata?.lastSignInTime)
                    )}

                </section>

    

                <footer class="gai-footer">
                    GYM OS
                </footer>

            </div>

        `;

       
        const crumb = document.getElementById("crumb");

        if (crumb) {
            crumb.textContent = "Account Information";
        }

        document.querySelectorAll(
            "#gymMobileNav button, #nav button"
        ).forEach(button => {

            button.classList.remove("active");
            button.removeAttribute("aria-current");

        });

        app.scrollTop = 0;

        const main = document.querySelector("#workspace main");

        if (main) main.scrollTop = 0;

    }

    /* CONNECT PAGE RENDER */

    const previousRender = render;

    render = function (...args) {

        if (mobile.matches &&
            page === "Account Information") {

            renderAccountInformation();
            return;

        }

        return previousRender.apply(this, args);

    };

    /* CONNECT ACCOUNT BUTTON */

    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            '[data-ga-action="information"]'
        );

        if (!button || !mobile.matches) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        go("Account Information");

    }, true);

    mobile.addEventListener("change", () => {

        if (!mobile.matches &&
            page === "Account Information") {

            go("Overview");

        }

    });

})();
/* =========================================
   GYM OS — EDIT MEMBER DESIGN 3
========================================= */

(function () {

    const dialog = document.getElementById("modal");

    if (!dialog) return;

    const previousEditMember = editMember;

    const icons = {

        name: `
            <circle cx="12" cy="7" r="4"/>
            <path d="M4 21v-3a8 8 0 0 1 16 0v3Z"/>
        `,

        phone: `
            <path d="M5 3h4l2 5-3 2
            a15 15 0 0 0 6 6l2-3 5 2v4
            a2 2 0 0 1-2 2C10 21 3 14 3 5
            a2 2 0 0 1 2-2Z"/>
        `,

        fee: `
            <path d="M5 4h14M5 9h14
            M7 4c10 0 10 10 0 10H5l12 8"/>
        `

    };

    editMember = function (memberId) {

        dialog.classList.remove("gm-edit-design-3");

        const result = previousEditMember.apply(
            this,
            arguments
        );

        if (
            !memberId ||
            !dialog.open ||
            !window.matchMedia(
                "(max-width: 767px)"
            ).matches
        ) {
            return result;
        }

        const fields = document.getElementById("fields");

        if (!fields.querySelector(".membership-info")) {
            return result;
        }

        dialog.classList.add("gm-edit-design-3");

        document.getElementById("modalTitle")
            .textContent = "Edit Member";

        const labels = {

            name: "Full Name",
            phone: "Mobile Number",
            fee: "Monthly Membership Fee (₹)"

        };

        Object.keys(icons).forEach(key => {

            const input = fields.querySelector(
                `[name="${key}"]`
            );

            if (!input) return;

            const label = input.closest("label");

            if (!label) return;

            if (label.firstChild?.nodeType === 3) {

                label.firstChild.textContent = labels[key];

            }

            label.querySelector(".ged-icon")?.remove();

            const icon = document.createElement("span");

            icon.className = "ged-icon";

            icon.innerHTML = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    ${icons[key]}

                </svg>
            `;

            label.prepend(icon);

        });

        const saveButton = dialog.querySelector(
            'button[type="submit"]'
        );

        if (saveButton) {

            saveButton.textContent = "✓  Save Details";

        }

        return result;

    };

    dialog.addEventListener("close", () => {

        if (!dialog.open) {

            dialog.classList.remove("gm-edit-design-3");

        }

    });

})();
/* =========================================
   EDIT MEMBER — DATE & MOBILE NUMBER FIX
========================================= */

(function () {

    const dialog = document.getElementById("modal");

    if (!dialog) return;

    const originalEdit = editMember;

    editMember = function (memberId) {

        const result = originalEdit.apply(this, arguments);

        if (!memberId || !dialog.open) {
            return result;
        }

        /* DATE FORMAT — DD/MM/YY */

        dialog.querySelectorAll(
            ".membership-info strong"
        ).forEach(element => {

            const value = element.textContent.trim();

            const match = value.match(
                /^(\d{4})-(\d{2})-(\d{2})$/
            );

            if (match) {

                element.textContent =
                    `${match[3]}/${match[2]}/${match[1].slice(-2)}`;

            }

        });

        /* EXACTLY 10 DIGIT MOBILE NUMBER */

        const phone = dialog.querySelector(
            'input[name="phone"]'
        );

        if (phone) {

            phone.type = "tel";
            phone.inputMode = "numeric";
            phone.maxLength = 10;
            phone.minLength = 10;
            phone.pattern = "[0-9]{10}";
            phone.required = true;

            phone.title = "Enter exactly 10 digits";

            function validatePhone() {

                phone.setCustomValidity(
                    /^[0-9]{10}$/.test(phone.value)
                        ? ""
                        : "Enter exactly 10 digits."
                );

            }

            phone.addEventListener("input", function () {

                this.value = this.value
                    .replace(/[^0-9]/g, "")
                    .slice(0, 10);

                validatePhone();

            });

            validatePhone();

        }

        return result;

    };

})();
/* =========================================
   GYM OS — RENEW MEMBERSHIP DESIGN 2
========================================= */

(function () {

    const dialog = document.getElementById("modal");

    if (!dialog) return;

    const originalRenew = renewMembership;

    function formatRenewDate(value) {

        const match = String(value || "").match(
            /^(\d{4})-(\d{2})-(\d{2})$/
        );

        return match
            ? `${match[3]}/${match[2]}/${match[1].slice(-2)}`
            : "—";

    }

    renewMembership = function (memberId) {

        const m = member(memberId);

        const result = originalRenew.apply(
            this,
            arguments
        );

        if (
            !m ||
            !dialog.open ||
            !window.matchMedia("(max-width: 767px)").matches ||
            document.getElementById("modalTitle")
                .textContent.trim().toLowerCase() !== "renew membership"
        ) {
            return result;
        }

        dialog.classList.remove("gm-edit-design-3");
        dialog.classList.add("gm-renew-design-2");

        document.getElementById("modalTitle")
            .textContent = "Renew Membership";

        const fields = document.getElementById("fields");

        const oldCard = fields.querySelector(
            ".membership-info"
        );

        const start = m.end > date()
            ? m.end
            : date();

        const expiry = addMembershipDays(start);

        const initials = String(m.name || "M")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

        if (oldCard) {

            oldCard.outerHTML = `

                <div class="grn-member">

                    <div class="grn-avatar">
                        ${esc(initials)}
                    </div>

                    <div class="grn-member-info">
                        <strong>${esc(m.name)}</strong>
                        <small>Gym Member</small>
                    </div>

                    <span class="grn-badge">
                        Renewal
                    </span>

                </div>

                <div class="grn-plan">

                    <div class="grn-plan-heading">

                        <div>
                            <small>Membership Plan</small>
                            <strong>30 Days</strong>
                        </div>

                        <div class="grn-calendar">

                            <svg viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.8"
                                stroke-linecap="round">

                                <rect x="3" y="5"
                                    width="18" height="16"
                                    rx="3"/>

                                <path d="M7 2v6M17 2v6M3 11h18"/>

                            </svg>

                        </div>

                    </div>

                    <div class="grn-dates">

                        <div>
                            <small>New Start Date</small>
                            <strong>
                                ${formatRenewDate(start)}
                            </strong>
                        </div>

                        <div>
                            <small>New Expiry Date</small>
                            <strong>
                                ${formatRenewDate(expiry)}
                            </strong>
                        </div>

                    </div>

                </div>

            `;

        }

        const fee = fields.querySelector(
            'input[name="fee"]'
        );

        if (fee) {

            fee.min = "0.01";
            fee.inputMode = "decimal";

            const label = fee.closest("label");

            if (label) {
                label.classList.add("grn-fee");
            }

        }

        const note = document.createElement("div");

        note.className = "grn-note";

        note.textContent =
            "Membership will be extended for another 30 days.";

        fields.append(note);

        const submit = dialog.querySelector(
            'button[type="submit"]'
        );

        if (submit) {

            submit.textContent = "Confirm Renewal";

        }

        return result;

    };

    dialog.addEventListener("close", () => {

        if (!dialog.open) {

            dialog.classList.remove(
                "gm-renew-design-2"
            );

        }

    });

})();
/* GYM OS — DELETE MEMBER DESIGN 2 */

window.openGymDeleteMember = function (memberId) {

    const m = member(memberId);

    if (!m) return;

    if (document.getElementById("gymDeleteDialog")) return;

    const dialog = document.createElement("dialog");

    dialog.id = "gymDeleteDialog";

    dialog.innerHTML = `
        <div class="gdm-header">

            <div class="gdm-trash">
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <path d="M3 6h18M9 6V3h6v3
                    M5 6l1 15h12l1-15
                    M10 10v7M14 10v7"/>

                </svg>
            </div>

            <h2>Delete Member</h2>

            <p>This action cannot be undone.</p>

        </div>

        <div class="gdm-body">

            <div class="gdm-member">

                <div class="gdm-avatar"></div>

                <div class="gdm-member-info">
                    <strong class="gdm-name"></strong>
                    <small>Gym Member</small>
                </div>

            </div>

            <div class="gdm-warning">

                <strong>Before you delete</strong>

                <p>Confirmed payments will remain
                in financial reports.</p>

                <p>Pending fees will be removed.</p>

            </div>

            <button type="button" id="gdmConfirm">
                Delete Member
            </button>

            <button type="button" id="gdmCancel">
                Cancel
            </button>

        </div>
    `;

    dialog.querySelector(".gdm-name").textContent =
        m.name;

    dialog.querySelector(".gdm-avatar").textContent =
        String(m.name || "Member")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word[0])
            .join("")
            .toUpperCase();

    document.body.appendChild(dialog);

    document.documentElement.classList.add(
        "gym-delete-open"
    );

    dialog.addEventListener("close", () => {

        document.documentElement.classList.remove(
            "gym-delete-open"
        );

        dialog.remove();

    }, { once: true });

    dialog.querySelector("#gdmCancel").onclick = () => {
        dialog.close();
    };

    dialog.querySelector("#gdmConfirm").onclick = () => {

        dialog.querySelector("#gdmConfirm").disabled = true;

        dialog.close();

        removeRecord("members", memberId, true);

    };

    dialog.showModal();

};
/* ==========================================
   GYM OS — UNIVERSAL SCROLL RESTORATION
========================================== */

(function () {

    const previousGo = go;
    const previousBack = goBackFromGymMenu;

    const scrollPositions = new Map();

    let returningBack = false;
    let navigationVersion = 0;

    const mobile = matchMedia("(max-width: 767px)");

    function getScrollElements() {

        const workspace =
            document.getElementById("workspace");

        return [...new Set([
            document.scrollingElement,
            workspace,
            document.getElementById("app"),
            ...(workspace
                ? workspace.querySelectorAll("*")
                : [])
        ])].filter(Boolean);

    }

    /* SAVE CURRENT PAGE SCROLL */

    function saveScroll(pageName) {

        const positions = getScrollElements()
            .filter(el => el.scrollTop > 0)
            .map(el => ({
                element: el,
                id: el.id,
                top: el.scrollTop
            }));

        scrollPositions.set(pageName, positions);

    }

    /* RESTORE PREVIOUS PAGE SCROLL */

    function restoreScroll(pageName, version) {

        const positions =
            scrollPositions.get(pageName) || [];

        requestAnimationFrame(() => {

            requestAnimationFrame(() => {

                if (
                    page !== pageName ||
                    version !== navigationVersion
                ) return;

                positions.forEach(item => {

                    const el = item.element.isConnected
                        ? item.element
                        : item.id
                            ? document.getElementById(item.id)
                            : null;

                    if (!el) return;

                    el.scrollTo({
                        top: item.top,
                        behavior: "instant"
                    });

                });

            });

        });

    }

    /* TRACK ALL PAGE NAVIGATION */

    go = function (nextPage) {

        const currentPage = page;

        if (
            !mobile.matches ||
            currentPage === nextPage
        ) {
            return previousGo.apply(this, arguments);
        }

        const version = ++navigationVersion;

        saveScroll(currentPage);

        const history = Array.isArray(gmMenuHistory)
            ? gmMenuHistory
            : [];

        const last = history[history.length - 1];

        const isBack = returningBack || (
            last &&
            last.from === nextPage &&
            last.to === currentPage
        );

        const result =
            previousGo.apply(this, arguments);

        if (isBack) {

            restoreScroll(nextPage, version);

        }

        return result;

    };

    /* PRESERVE EXISTING BACK FUNCTION */

    goBackFromGymMenu = function () {

        returningBack = true;

        try {

            return previousBack.apply(this, arguments);

        } finally {

            returningBack = false;

        }

    };

})();
/* =========================================
   GYM OS — SHARE DASHBOARD GLASS POPUP
========================================= */

window.openGymSharePopup = async function () {

    if (document.getElementById("gymSharePopup")) return;

    const session = captureSettingsSession();

    const popup = document.createElement("dialog");

    popup.id = "gymSharePopup";

    popup.setAttribute("aria-labelledby", "gspTitle");

    popup.innerHTML = `
        <div class="gsp-panel">

            <button type="button"
        class="gsp-close gsp-close-fixed"
        aria-label="Close">

    <svg viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="2"
         stroke-linecap="round"
         aria-hidden="true">

        <path d="M6 6L18 18M18 6L6 18"/>

    </svg>

</button>
            <div class="gsp-icon">
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round">
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M2 21v-3a7 7 0 0 1 14 0v3"/>
                    <path d="M17 3a4 4 0 0 1 0 8
                             M22 21v-3a6 6 0 0 0-4-6"/>
                </svg>
            </div>

            <h2 id="gspTitle">Share Dashboard</h2>

            <p class="gsp-description">
                Invite your gym trainers to access your gym.
            </p>

            <div class="gsp-code-box">

                <label>Your Gym Code</label>

                <div class="gsp-code-row">

                    <strong id="gspCode">Loading...</strong>

                    <button id="gspCopy" type="button"
                        aria-label="Copy Gym Code" disabled>

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8">
                            <rect x="8" y="3" width="12"
                                height="15" rx="2"/>
                            <path d="M16 21H5V7"/>
                        </svg>

                    </button>

                </div>

            </div>

            <div class="gsp-actions">

             <button id="gspWhatsApp" disabled>

    <svg class="gsp-wa-original"
         viewBox="0 0 24 24"
         xmlns="http://www.w3.org/2000/svg">

        <path fill="#25D366"
              d="M12 0a12 12 0 0 0-10.4 18L0 24l6.2-1.6A12 12 0 1 0 12 0Z"/>

        <path fill="#FFFFFF"
              d="M12 3a9 9 0 0 0-7.7 13.7L3 21l4.4-1.2A9 9 0 1 0 12 3Zm0 1.6a7.4 7.4 0 1 1-4.3 13.5l-.3-.2-2.2.6.6-2.2-.2-.3A7.4 7.4 0 0 1 12 4.6Z"/>

        <path fill="#FFFFFF"
              d="M8.5 7.5c-.3 0-.6.1-.8.4-.3.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.9 4.5 4 .6.3 1.1.4 1.5.5.6.2 1.2.1 1.6 0 .5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.3-.2-.6-.3l-1.8-.9c-.3-.1-.5-.2-.7.1l-.9 1c-.2.2-.4.2-.7.1-1.5-.7-2.6-1.6-3.4-3-.2-.3 0-.5.1-.6l.6-.7c.1-.2.2-.4.1-.6L9 7.9c-.1-.3-.3-.4-.5-.4Z"/>

    </svg>

    <small>WhatsApp</small>

</button>
                <button id="gspLink" disabled>
                    <svg viewBox="0 0 24 24"
                        fill="none" stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round">
                        <path d="M10 13a4 4 0 0 0 6 0l4-4
                        a4 4 0 0 0-6-6l-2 2"/>
                        <path d="M14 11a4 4 0 0 0-6 0l-4 4
                        a4 4 0 0 0 6 6l2-2"/>
                    </svg>
                    <small>Copy Link</small>
                </button>

                <button id="gspMore" disabled>
                    <svg viewBox="0 0 24 24"
                        fill="none" stroke="currentColor"
                        stroke-width="1.8">
                        <circle cx="18" cy="5" r="3"/>
                        <circle cx="6" cy="12" r="3"/>
                        <circle cx="18" cy="19" r="3"/>
                        <path d="m9 10 6-4M9 14l6 4"/>
                    </svg>
                    <small>More</small>
                </button>

            </div>

            <div class="gsp-info">
                <span>ⓘ</span>
                <p>
                    Share this code with your trainer.
                    They can join your gym using
                    the Join Gym option.
                </p>
            </div>

            <small id="gspMessage" role="status"></small>

            <button type="button" id="gspManage">
                Manage Access & Requests
            </button>

        </div>
    `;

    document.body.appendChild(popup);

    const find = selector => popup.querySelector(selector);

    let gymCode = "";

    const appLink =
        "https://tight-truth-8605.aryandhiman6395.workers.dev/";

    function valid() {
        return popup.isConnected &&
            popup.open &&
            isSettingsSessionValid(session);
    }

    function closePopup() {
        popup.close();
        popup.remove();
    }

    popup.addEventListener("close", () => popup.remove());

    find(".gsp-close").onclick = closePopup;

    popup.addEventListener("click", event => {
        if (event.target === popup) closePopup();
    });

    find("#gspManage").onclick = () => {
        closePopup();
        go("Share Dashboard");
    };

    popup.showModal();

    function message(text) {
        if (valid()) {
            find("#gspMessage").textContent = text;
        }
    }

    function shareText() {
        return "Join my gym on GYM OS.\n\n" +
            "Gym Code: " + gymCode +
            "\n\n" + appLink;
    }

    async function copyText(text, successMessage) {

        if (!valid() || !gymCode) return;

        try {
            await navigator.clipboard.writeText(text);
            message(successMessage);
        } catch {
            if (valid()) prompt("Copy:", text);
        }
    }

    find("#gspCopy").onclick = () => {
        copyText(gymCode, "Gym Code copied!");
    };

    find("#gspLink").onclick = () => {
        copyText(appLink, "App link copied!");
    };

    find("#gspWhatsApp").onclick = () => {

        if (!valid() || !gymCode) return;

        window.open(
            "https://wa.me/?text=" +
            encodeURIComponent(shareText()),
            "_blank",
            "noopener,noreferrer"
        );
    };

    find("#gspMore").onclick = async () => {

        if (!valid() || !gymCode) return;

        try {

            if (navigator.share) {

                await navigator.share({
                    title: "Join my gym",
                    text: shareText()
                });

            } else {
                await copyText(
                    shareText(),
                    "Invitation copied!"
                );
            }

        } catch (error) {

            if (error.name !== "AbortError") {
                await copyText(
                    shareText(),
                    "Invitation copied!"
                );
            }
        }
    };

    /* LOAD REAL GYM CODE */

    try {

        const result = await gymShareRequest(
    "/api/team/share-dashboard",
    true
);

        if (!valid()) return;

        if (!result.success || !result.gymId) {
            throw new Error("Gym Code unavailable");
        }

        gymCode = result.gymId;

        find("#gspCode").textContent = gymCode;

        popup.querySelectorAll("button[disabled]")
            .forEach(button => {
                button.disabled = false;
            });

    } catch (error) {

        if (!valid()) return;

        find("#gspCode").textContent = "Unavailable";

        message("Unable to load Gym Code.");

    }
};
/* GYM OS — SHARE POPUP AUTO SCROLL LOCK */

(() => {

    function syncSharePopupScroll() {

        const popup = document.getElementById("gspWhatsApp");

        const isOpen = !!(
            popup &&
            popup.getClientRects().length &&
            getComputedStyle(popup).visibility !== "hidden"
        );

        document.documentElement.classList.toggle(
            "gsp-scroll-lock", isOpen
        );

        document.body.classList.toggle(
            "gsp-scroll-lock", isOpen
        );

    }

    const observer = new MutationObserver(
        syncSharePopupScroll
    );

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "hidden"]
    });

    document.addEventListener("touchmove", (e) => {

        if (document.body.classList.contains("gsp-scroll-lock")) {
            if (e.cancelable) e.preventDefault();
        }

    }, { passive: false });

    document.addEventListener("wheel", (e) => {

        if (document.body.classList.contains("gsp-scroll-lock")) {
            if (e.cancelable) e.preventDefault();
        }

    }, { passive: false });

    syncSharePopupScroll();

})();

/* =========================================
   GYM OS — ONE TIME NOTIFICATION BADGE
   ========================================= */

(function () {

    const screen = window.matchMedia(
        "(max-width: 767px)"
    );

    const lifetime = 14 * 86400000;

    let checking = false;
    let previousPage = null;
    let previousUID = null;
    let showDot = false;
    let navigationVersion = 0;

    function visible() {

        const workspace =
            document.getElementById("workspace");

        return screen.matches &&
            !document.hidden &&
            workspace &&
            !workspace.hidden &&
            typeof activeUID !== "undefined" &&
            Boolean(activeUID);
    }

    function paintDot() {

        const bell = document.querySelector(
            '#gymMobileHeader button[aria-label="Notifications"]'
        );

        if (!bell) return;

        bell.querySelectorAll(".gm-dot")
            .forEach(dot => dot.remove());

        if (showDot && page !== "Notifications") {

            const dot = document.createElement("i");

            dot.className = "gm-dot gon-trainer-dot";

            bell.appendChild(dot);
        }
    }

    async function checkNotifications() {

        if (!visible() || checking) return;

        const session = captureSettingsSession();
        const uid = activeUID;
        const version = navigationVersion;

        checking = true;

        try {

            const now = Date.now();

            const key =
                "gymos_notification_delivered_v1_" + uid;

            let seen = {};

            try {

                seen = JSON.parse(
                    localStorage.getItem(key) || "{}"
                ) || {};

            } catch {

                seen = {};
            }

            const alerts = [];

            db.members.forEach(m => {

                const state = status(m);

                if (!["Expiring", "Expired"]
                    .includes(state)) return;

                const time = Date.parse(m.end) -
                    (state === "Expiring"
                        ? 2 * 86400000 : 0);

                alerts.push({
                    id: `member:${m.id}:${m.end}:${state}`,
                    time
                });
            });

            const result = await secureRequest(
                "/api/team/share-dashboard",
                "GET"
            );

            if (!visible() ||
                !isSettingsSessionValid(session) ||
                activeUID !== uid) return;

            if (result.success &&
                Array.isArray(result.requests)) {

                result.requests
                    .filter(r => r.status === "pending")
                    .forEach(r => {

                        const time =
                            typeof r.createdAt === "number"
                                ? r.createdAt
                                : Date.parse(r.createdAt);

                        alerts.push({
                            id: `trainer:${r.id}:${time}`,
                            time
                        });
                    });
            }

            const recent = alerts.filter(item =>

                Number.isFinite(item.time) &&
                now >= item.time &&
                now - item.time < lifetime

            );

            let hasNew = false;

            recent.forEach(item => {

                if (!seen[item.id]) {

                    hasNew = true;

                    seen[item.id] = item.time;
                }
            });

            Object.keys(seen).forEach(id => {

                if (now - seen[id] >= lifetime) {
                    delete seen[id];
                }
            });

            localStorage.setItem(
                key,
                JSON.stringify(seen)
            );

            if (
                hasNew &&
                page !== "Notifications" &&
                version === navigationVersion
            ) {
                showDot = true;
            }

            if (page === "Notifications") {
                showDot = false;
            }

            paintDot();

        } catch (error) {

            console.warn(
                "Notification check:",
                error.message
            );

        } finally {

            checking = false;
        }
    }

    const oldRender = render;

    render = function (...args) {

        if (
            previousPage !== page ||
            previousUID !== activeUID
        ) {

            showDot = false;

            navigationVersion++;

            previousPage = page;
            previousUID = activeUID;
        }

        const result = oldRender.apply(this, args);

        paintDot();

        checkNotifications();

        return result;
    };

    setInterval(checkNotifications, 15000);

    document.addEventListener(
        "visibilitychange",
        () => {

            showDot = false;

            navigationVersion++;

            if (!document.hidden) {

                paintDot();

                checkNotifications();
            }
        }
    );

})();