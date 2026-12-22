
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

        const alerts = db.members.filter(m =>
            ["Expiring", "Expired"].includes(status(m))
        ).length;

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
                    <span>${label}</span>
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
        ["Expired Members", expired, "expired"],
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

            <!-- REVENUE AND PENDING -->

            <section class="sa-card sa-finance">

                <div class="sa-row">
                    <span>Revenue · ${monthLabel(selected)}</span>
                    ${icon("wallet")}
                </div>

                <strong class="sa-revenue"
                    data-sa-count="${revenue}"
                    data-currency="true">
                    ${money(revenue)}
                </strong>

                <div class="sa-divider"></div>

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

        if (page === "Reports") {

            renderMobileReports();

        }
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

    const expiring = db.members.filter(m =>
        status(m) === "Expiring"
    ).length;

    const expired = db.members.filter(m =>
        status(m) === "Expired"
    ).length;

    const joined = db.members.filter(m =>
        firstJoin(m).startsWith(month())
    ).length;
const healthTotal = db.members.length;

const healthInactive = db.members.filter(m =>
    ["Expired", "Frozen"].includes(status(m))
).length;

const healthActive = healthTotal - healthInactive;

const healthExpired = db.members.filter(m =>
    status(m) === "Expired"
).length;

const healthPercent = healthTotal
    ? Math.round((healthActive / healthTotal) * 100)
    : 0;

const healthCircle = 2 * Math.PI * 48;

const healthOffset = healthCircle *
    (1 - healthPercent / 100);
    $("#app").innerHTML = `

        <div class="gym-mobile-only gm-v2-page gm-new-home">

           <!-- MEMBERSHIP HEALTH CARD -->

<section class="gm-health-card">

    <div class="gm-health-header">

        <div>
            <h2>Membership Health</h2>
            <small>Live membership overview</small>
        </div>

        <button type="button"
            class="gm-health-link"
            onclick="go('Members')"
            aria-label="View members">

            ↗

        </button>

    </div>

    <div class="gm-health-content">

        <div class="gm-health-ring">

            <svg viewBox="0 0 120 120">

                <circle
                    class="gm-health-track"
                    cx="60"
                    cy="60"
                    r="48"/>

                <circle
                    class="gm-health-progress"
                    cx="60"
                    cy="60"
                    r="48"
                    stroke-dasharray="${healthCircle}"
                    stroke-dashoffset="${healthOffset}"
                    style="
                        --ring-length:${healthCircle};
                        --ring-offset:${healthOffset};
                    "/>

            </svg>

            <div class="gm-health-percent">

                <strong>${healthPercent}%</strong>
                <small>Active</small>

            </div>

        </div>

        <div class="gm-health-stats">

            <div class="gm-health-stat">
                <span>
                    <i class="health-dot total"></i>
                    Total Members
                </span>
                <strong>${healthTotal}</strong>
            </div>

            <div class="gm-health-stat">
                <span>
                    <i class="health-dot active"></i>
                    Active
                </span>
                <strong>${healthActive}</strong>
            </div>

            <div class="gm-health-stat">
                <span>
                    <i class="health-dot inactive"></i>
                    Inactive
                </span>
                <strong>${healthInactive}</strong>
            </div>

            <div class="gm-health-stat">
                <span>
                    <i class="health-dot expired"></i>
                    Expired
                </span>
                <strong>${healthExpired}</strong>
            </div>

        </div>

    </div>

    <div class="gm-health-footer ${
        healthTotal && healthInactive === 0
        ? "healthy"
        : "attention"
    }">

        <span class="gm-health-indicator"></span>

        <span>
            ${
                healthTotal === 0
                ? "Add your first gym member"
                : healthInactive === 0
                ? "All memberships are active"
                : healthInactive + " inactive memberships"
            }
        </span>

    </div>

</section>
            <section class="gm-quick-access">

                <div class="gm-quick-grid">

                    <button type="button"
                        class="gm-quick-card qa-members"
                       data-quick-page="Members">

                        <div class="gm-quick-top">
                            <div class="gm-quick-icon">
                                ${svg("users")}
                            </div>
                            <span>↗</span>
                        </div>

                        <strong>Members</strong>
                        <small>Manage members</small>

                    </button>

                    <button type="button"
                        class="gm-quick-card qa-payments"
                     data-quick-page="Payments">

                        <div class="gm-quick-top">
                            <div class="gm-quick-icon">
                                ${svg("wallet")}
                            </div>
                            <span>↗</span>
                        </div>

                        <strong>Payments</strong>
                        <small>Manage fees</small>

                    </button>

                    <button type="button"
                        class="gm-quick-card qa-reports"
                       data-quick-page="Reports">

                        <div class="gm-quick-top">
                            <div class="gm-quick-icon">
                                <svg viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.8">
                                    <rect x="3" y="13"
                                        width="4" height="8" rx="1"/>
                                    <rect x="10" y="3"
                                        width="4" height="18" rx="1"/>
                                    <rect x="17" y="8"
                                        width="4" height="13" rx="1"/>
                                </svg>
                            </div>
                            <span>↗</span>
                        </div>

                        <strong>Reports</strong>
                        <small>Financial reports</small>

                    </button>

                    <button type="button"
                        class="gm-quick-card qa-settings"
                      data-quick-page="Settings">

                        <div class="gm-quick-top">
                            <div class="gm-quick-icon">
                                <svg viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.8"
                                    stroke-linecap="round">
                                    <path d="M4 6h16M4 12h16M4 18h16"/>
                                    <circle cx="8" cy="6" r="2"
                                        fill="currentColor"/>
                                    <circle cx="16" cy="12" r="2"
                                        fill="currentColor"/>
                                    <circle cx="10" cy="18" r="2"
                                        fill="currentColor"/>
                                </svg>
                            </div>
                            <span>↗</span>
                        </div>

                        <strong>Settings</strong>
                        <small>Manage workspace</small>

                    </button>

                </div>
<button type="button"
    class="gm-home-add-member"
    id="gmHomeAddMember"
    onclick="editMember()">

    <span class="gm-home-plus">
        <svg viewBox="0 0 24 24"
            width="22" height="22"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round">

            <path d="M12 5v14M5 12h14"/>

        </svg>
    </span>

    <span class="gm-home-add-text">
        <strong>Add Member</strong>
        <small>Register a new gym member</small>
    </span>

    <span class="gm-home-add-arrow">
        <svg viewBox="0 0 24 24"
            width="18" height="18"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round">

            <path d="m9 6 6 6-6 6"/>

        </svg>
    </span>

</button>
            </section>

        </div>
    `;

    document.querySelectorAll(
        ".gm-new-home [data-quick-page]"
    ).forEach(button => {

        button.addEventListener("click", () => {

            go(button.dataset.quickPage);

        });

    });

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

    if (status(m) === "Expired") {
        return "Inactive";
    }

    if (status(m) === "Frozen") {
        return "Inactive";
    }

    return "Active";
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

                <button class="gm-black-button gm-member-fab"
                    onclick="editMember()">
                    + Add Member
                </button>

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

        delete: () => removeRecord("members", m.id)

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
const visiblePayments = db.payments.filter(p =>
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
        $("#app").innerHTML = `

            <div class="gym-mobile-only gm-v2-page">

                <h1 class="gm-title">Payments</h1>

                <p class="gm-subtitle">
                    Track membership payments and due amounts.
                </p>

                <!-- PAYMENT COMMAND CENTER -->

<section class="pc-performance">

    <div class="pc-header">
        <span>Collection Performance</span>
        <span class="pc-live">● Live</span>
    </div>

    <div class="pc-percentage">
        <strong>${commandPercent}%</strong>
        <span>Members Paid</span>
    </div>

    <div class="pc-bars">

        ${Array.from({ length: 40 }, (_, i) => `
            <span
                class="${i < Math.round(commandPercent * .4)
                    ? "filled" : ""}"
                style="--bar-delay:${i * 18}ms">
            </span>
        `).join("")}

    </div>

    <div class="pc-counts">

        <div>
            <small>Paid Members</small>
            <strong>${commandPaid.length}</strong>
        </div>

        <div>
            <small>Unpaid Members</small>
            <strong>${commandDue.length}</strong>
        </div>

        <div>
            <small>Total Members</small>
            <strong>${commandTotal}</strong>
        </div>

    </div>

</section>

<section class="pc-balance">

    <div class="pc-header">
        <span>Outstanding Balance</span>
        <span>↗</span>
    </div>

    <strong class="pc-amount">
        ${money(commandBalance)}
    </strong>

    <small class="pc-pending">
        ● ${commandDue.length} payments require attention
    </small>

    <button type="button"
        class="pc-collect"
        data-pc-action="Unpaid">

        ${svg("wallet")}
        Collect Payments

    </button>

</section>

<section class="pc-workspace">

    <h2>Payment Workspace</h2>

    <div class="pc-grid">

        ${[
            ["Paid", "Paid Records", "check", "green"],
            ["Unpaid", "Pending Dues", "clock", "orange"],
            ["Cash", "Cash Records", "wallet", "blue"],
            ["UPI", "UPI Records", "wallet", "purple"]
        ].map(([action, label, icon, tone]) => `

            <button type="button"
                class="pc-card pc-${tone}"
                data-pc-action="${action}">

                <div class="pc-card-top">

                    <span class="pc-icon">
                        ${svg(icon)}
                    </span>

                    <span class="pc-arrow">↗</span>

                </div>

                <strong>${label}</strong>

                <small>View records</small>

            </button>

        `).join("")}

    </div>

</section>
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

               const m = member(p.memberId);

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
        !paymentPaid(p)) ||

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
        Paid: "Paid Records",
        Unpaid: "Pending Dues",
        Cash: "Cash Records",
        UPI: "UPI Records"
    };

    document.querySelectorAll(
        ".pc-performance, .pc-balance, .pc-workspace"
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
        ".pc-performance, .pc-balance, .pc-workspace"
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
notificationFilter = "All";
        const expiring = db.members.filter(m =>
            status(m) === "Expiring"
        );

        const expired = db.members.filter(m =>
            status(m) === "Expired"
        );

        const allAlerts = [...expired, ...expiring];

        $("#app").innerHTML = `

            <div class="gym-mobile-only gm-v2-page">

                <h1 class="gm-title">
                    Notifications
                </h1>

                <p class="gm-subtitle">
                    Stay updated with your gym.
                </p>

            

                <div class="gm-tabs gm-alert-tabs">

                    ${[
                        ["All", "All Alerts", allAlerts.length],
                        ["Expiring", "Expiring", expiring.length],
                        ["Expired", "Expired", expired.length]
                    ].map(([value, label, count]) => `

                        <button
                            data-alert-filter="${value}"
                            class="${
                                notificationFilter === value
                                    ? "active" : ""
                            }">

                            ${label} (${count})

                        </button>

                    `).join("")}

                </div>

                <div class="gm-section-head gm-alert-heading">

                   <h2>Notifications</h2>

                    <span class="gm-live-label">
                        <i></i> Live
                    </span>

                </div>

                <div id="gmAlertList"></div>

            </div>
        `;

        function updateAlerts() {

          const records = allAlerts;

            $("#gmAlertList").innerHTML = records.length
                ? records.map(m => {

                    const isExpired =
                        status(m) === "Expired";

                    const remaining = days(m);

                    const message = isExpired
                        ? remaining === 0
                            ? "Membership expired today"
                            : "Expired " +
                              Math.abs(remaining) +
                              (Math.abs(remaining) === 1
                                  ? " day ago" : " days ago")
                        : remaining === 1
                            ? "Membership expires tomorrow"
                            : "Expires in " +
                              remaining + " days";

                    const phone = String(m.phone || "")
                        .replace(/\D/g, "");

                    const number = phone.length === 10
                        ? "91" + phone
                        : phone;

                    const reminder = isExpired
                        ? `Hello ${m.name}, your gym membership has expired. Please renew your membership.`
                        : `Hello ${m.name}, your gym membership expires on ${formatDate(m.end)}. Please renew before expiry.`;

                    const whatsapp =
                        "https://wa.me/" +
                        number +
                        "?text=" +
                        encodeURIComponent(reminder);

                    return `

                        <article class="gm-alert-card">

                            <div class="gm-alert-main">

                                <div class="gm-icon-box
                                    gm-tone-${
                                        isExpired
                                            ? "red" : "orange"
                                    }">

                                    ${svg(isExpired
                                        ? "expired" : "clock")}

                                </div>

                                <div class="gm-alert-info">

                                    <strong>
                                        ${esc(m.name)}
                                    </strong>

                                    <span class="${
                                        isExpired
                                            ? "gm-negative"
                                            : "gm-orange-text"
                                    }">
                                        ${esc(message)}
                                    </span>

                                    <small>
                                        ${svg("phone")}
                                        ${esc(m.phone || "")}
                                    </small>

                                </div>

                                <span class="gm-status
                                    gm-tone-${
                                        isExpired
                                            ? "red" : "orange"
                                    }">

                                    ${isExpired
                                        ? "Expired" : "Expiring"}

                                </span>

                            </div>

                            <div class="gm-alert-date">

                                ${svg("calendar")}

                                Expiry: ${formatDate(m.end)}

                            </div>

                            <div class="gm-alert-actions">

                                ${number.length >= 10 &&
                                  number.length <= 15 ? `

                                    <a class="gm-reminder-button"
                                        href="${esc(whatsapp)}"
                                        target="_blank"
                                        rel="noopener noreferrer">

                                        ${svg("message")}
                                        Send Reminder

                                    </a>

                                ` : ""}

                                <button
                                    class="gm-alert-view"
                                    data-view-member="${esc(m.id)}">

                                    View Member
                                    ${svg("arrow")}

                                </button>

                            </div>

                        </article>

                    `;

                }).join("")

                : `

                    <div class="gm-alert-empty">

                        <div class="gm-empty-icon">
                            ${svg("check")}
                        </div>

                        <h2>You're all caught up!</h2>

                        <p>
                            No ${
                                notificationFilter === "All"
                                    ? "membership"
                                    : notificationFilter.toLowerCase()
                            } alerts right now.
                        </p>

                    </div>

                `;

            document.querySelectorAll("[data-view-member]")
                .forEach(button => {

                    button.onclick = () => {

                        const m = member(
                            button.dataset.viewMember
                        );

                        if (!m) return;

                        go("Members");

                        filter = "All";
                        query = m.name;

                        render();
                    };
                });
        }

        document.querySelectorAll("[data-alert-filter]")
            .forEach(button => {

                button.onclick = () => {

                    notificationFilter =
                        button.dataset.alertFilter;

                    document.querySelectorAll(
                        "[data-alert-filter]"
                    ).forEach(item => {

                        item.classList.toggle(
                            "active",
                            item.dataset.alertFilter ===
                            notificationFilter
                        );
                    });

                    updateAlerts();
                };
            });

        updateAlerts();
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

            {
                title: "Account",
                description: "Manage your account session",
                icon: "shield",
                panel: accountPanel
            }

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
        name: "Light Mode",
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

                <span class="gm-setting-arrow">›</span>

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

    if (element.textContent !== firstName) {
    element.textContent = firstName;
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

    document.getElementById("gmMenuOverlay")?.remove();

    document.querySelector(".gm-menu-button")
        ?.setAttribute("aria-expanded", "false");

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

    ["Settings",
        '<circle cx="12" cy="12" r="4"/><path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 2 3-1 2 4 3-1 1-3 3-1 2-3-2-2 1-3-3-1-1-3z"/>']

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

                        onclick="closeGymMobileMenu(); go('${name}')">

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
/* GYM OS — INSTAGRAM SWIPE MOVEMENT */

(function () {

    const swipePages = [
        "Overview",
        "Members",
        "Payments",
        "Reports"
    ];

    const workspace = document.getElementById("workspace");
    const app = document.getElementById("app");

    const mobile = matchMedia("(max-width: 767px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    let startX = 0;
    let startY = 0;
    let startPage = "";
    let tracking = false;
    let dragging = false;
    let moving = false;
    let offset = 0;
    function paymentRecordsOpen() {

    const records = document.getElementById("pcRecords");

    return page === "Payments" &&
        records &&
        !records.hidden;

}
    function allowed(target) {

        if (!mobile.matches || moving) return false;
        if (workspace.hidden || workspace.inert) return false;
        if (!swipePages.includes(page)) return false;
        if (document.querySelector("dialog[open]")) return false;
        if (document.getElementById("gmMenuOverlay")) return false;
        if (!target.closest("#app")) return false;

      if (target.closest(
    "input, textarea, select, " +
    "[contenteditable], dialog, .gm-filters"
)) {
    return false;
}

        let el = target;

        while (el && el !== workspace) {

            if (
                /auto|scroll/.test(getComputedStyle(el).overflowX) &&
                el.scrollWidth > el.clientWidth + 2
            ) return false;

            el = el.parentElement;

        }

        return true;

    }

    function reset() {

        tracking = false;
        dragging = false;
        offset = 0;

        app.style.transform = "";
        app.style.transition = "";
        app.style.willChange = "";

    }

    workspace.addEventListener("touchstart", e => {

        if (moving) return;

        reset();

        if (e.touches.length !== 1) return;
        if (!allowed(e.target)) return;

        const touch = e.touches[0];

        if (
            touch.clientX < 22 ||
            touch.clientX > innerWidth - 22
        ) return;

        startX = touch.clientX;
        startY = touch.clientY;
        startPage = page;
        tracking = true;

    }, { passive: true });

    workspace.addEventListener("touchmove", e => {

        if (!tracking) return;

        if (e.touches.length !== 1 || page !== startPage) {
            reset();
            return;
        }

        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;

        if (!dragging) {

            if (Math.abs(dy) > 12 &&
                Math.abs(dy) > Math.abs(dx)) {
                reset();
                return;
            }

            if (Math.abs(dx) < 12) return;

            dragging = true;

        }

        if (e.cancelable) e.preventDefault();

        const index = swipePages.indexOf(page);

        const edge = paymentRecordsOpen()
    ? dx < 0
    : (
        (index === 0 && dx > 0) ||
        (index === swipePages.length - 1 && dx < 0)
    );
        offset = edge ? dx * .18 : dx;

        if (!reduced.matches) {

            app.style.willChange = "transform";
            app.style.transition = "none";

            app.style.transform =
                `translate3d(${offset}px,0,0)`;

        }

    }, { passive: false });

    workspace.addEventListener("touchend", async e => {

        if (!tracking) return;

        tracking = false;

        if (!dragging || page !== startPage) {
            reset();
            return;
        }

        const dx = e.changedTouches[0].clientX - startX;
        const index = swipePages.indexOf(page);

       const next = dx < 0 ? index + 1 : index - 1;

const recordsOpen = paymentRecordsOpen();

const backToPayments = recordsOpen && dx > 0;

const valid =
    Math.abs(dx) > Math.min(85, innerWidth * .22) &&
    (
        recordsOpen
            ? backToPayments
            : next >= 0 && next < swipePages.length
    );
        if (e.cancelable) {
    e.preventDefault();
}

moving = true;

        try {

            if (!valid) {

                if (!reduced.matches) {

                    await app.animate([
                        { transform: `translateX(${offset}px)` },
                        { transform: "translateX(0)" }
                    ], {
                        duration: 220,
                        easing: "ease-out"
                    }).finished;

                }

                return;

            }

            const direction = dx < 0 ? -1 : 1;

            if (!reduced.matches) {

                await app.animate([
                    { transform: `translateX(${offset}px)` },
                    { transform: `translateX(${direction * innerWidth}px)` }
                ], {
                    duration: 160,
                    easing: "ease-in"
                }).finished;

            }

            if (page !== startPage || workspace.hidden) return;

            reset();

         if (backToPayments) {

    document.getElementById("pcBack")?.click();

} else {

    go(swipePages[next]);

}

            if (!reduced.matches) {

                await app.animate([
                    { transform: `translateX(${-direction * innerWidth}px)` },
                    { transform: "translateX(0)" }
                ], {
                    duration: 280,
                    easing: "cubic-bezier(.22,.8,.25,1)"
                }).finished;

            }

        } finally {

            reset();
            moving = false;

        }

    }, { passive: false });

    workspace.addEventListener("touchcancel", reset);

})();
/* PREMIUM DETAILS POPUP CONTROLLER */

(function () {

    const dialog = document.getElementById("modal");
    const fields = document.getElementById("fields");

    if (!dialog || !fields) return;

    function updateDetailsDesign() {

        const isMember = !!fields.querySelector(
            ".gm-member-profile"
        );

        const isPayment = !!fields.querySelector(
            ".gm-detail-amount"
        );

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
                    &times;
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
                    <strong>${esc(joining)}</strong>
                </div>

                <div>
                    <small>Expiry Date</small>
                    <strong>${esc(expiry)}</strong>
                </div>

            </div>

        `;

        fields.querySelector(".gm-b-name")
            .appendChild(nameLabel);

        fields.querySelector(".gm-b-input-grid")
            .append(phoneLabel, feeLabel);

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

            <span>CASH COLLECTION</span>

            <button type="button"
                class="cr-close"
                aria-label="Close">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round">

                    <path d="m6 6 12 12M18 6 6 18"/>

                </svg>

            </button>

        </div>

        <div class="cr-amount-card">

            <div class="cr-cash-icon">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <rect x="2" y="5"
                        width="20" height="14" rx="3"/>

                    <circle cx="12" cy="12" r="3"/>

                    <path d="M6 12h.01M18 12h.01"/>

                </svg>

            </div>

            <h2 id="crTitle">
                Confirm Cash Payment
            </h2>

            <small>Amount Received</small>

            <strong class="cr-amount">
                ${money(amount)}
            </strong>

        </div>

        <div class="cr-perforation"></div>

        <div class="cr-information">

            <div class="cr-row">

                <span>Received from</span>

                <strong>${esc(m.name)}</strong>

            </div>

            <div class="cr-row">

                <span>Payment type</span>

                <strong>Membership Fee</strong>

            </div>

            <div class="cr-row">

                <span>Method</span>

                <strong>Cash</strong>

            </div>

        </div>

        <div class="cr-note">

            Confirm only after receiving the cash.

        </div>

        <button type="button"
            class="cr-confirm">

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round">

                <circle cx="12" cy="12" r="9"/>

                <path d="m8 12 3 3 5-6"/>

            </svg>

            Confirm &amp; Mark Paid

        </button>

        <button type="button"
            class="cr-cancel">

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
            .textContent = "UPI COLLECTION";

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

                <small>
                    Google Pay · PhonePe · Paytm · BHIM
                </small>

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